import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentStatus, PaymentValidationStatus, Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateEnrollmentDto } from '../enrollments/dto/enrollment.dto';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { remainingAmountXof, totalPaidXof } from '../payments/balance.util';
import { PaymentsService } from '../payments/payments.service';
import { buildLogicalPaymentReference } from '../payments/receipt-pdf.service';
import { PrismaService } from '../prisma/prisma.service';
import { AgentCollectPaymentDto } from './dto/agent-desk.dto';

@Injectable()
export class AgentDeskService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly enrollments: EnrollmentsService,
    private readonly payments: PaymentsService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  private isAdmin(user: AuthenticatedUser): boolean {
    return user.role === 'ADMIN';
  }

  private assertSprintAllowed(user: AuthenticatedUser, sprintId: number): void {
    if (this.isAdmin(user) || user.allSprintsAccess) return;
    const allowed = user.allowedSprintIds ?? [];
    if (!allowed.includes(sprintId)) {
      throw new ForbiddenException({
        code: 'SPRINT_SCOPE_FORBIDDEN',
        message: "Vous n'avez pas acces a cette formation.",
      });
    }
  }

  private sprintScopeFilter(user: AuthenticatedUser): Prisma.SprintWhereInput {
    if (this.isAdmin(user) || user.allSprintsAccess) return {};
    const allowed = user.allowedSprintIds ?? [];
    return { id: { in: allowed.length > 0 ? allowed : [-1] } };
  }

  async listAllowedSprints(user: AuthenticatedUser) {
    const now = new Date();
    const sprints = await this.prisma.sprint.findMany({
      where: {
        status: 'ACTIVE',
        endAt: { gt: now },
        ...this.sprintScopeFilter(user),
      },
      orderBy: { startAt: 'asc' },
      include: {
        offers: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        },
        enrollments: {
          where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
          select: { plan: true, seatsCount: true },
        },
      },
    });

    return sprints.map((s) => {
      const seatsTaken = s.enrollments.reduce(
        (sum, e) =>
          sum + (e.seatsCount > 0 ? e.seatsCount : e.plan === 'DUO' ? 2 : 1),
        0,
      );
      const { enrollments: _e, ...rest } = s;
      void _e;
      return {
        ...rest,
        seatsTaken,
        seatsRemaining:
          s.capacity != null ? Math.max(0, s.capacity - seatsTaken) : null,
      };
    });
  }

  async listOrSearchEnrollments(
    user: AuthenticatedUser,
    filters: {
      sprintId?: number;
      q?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    if (!this.isAdmin(user)) {
      if (!user.canSearchEnrollments && !user.canViewSprintEnrollments) {
        throw new ForbiddenException({
          code: 'AGENT_PERMISSION_DENIED',
          message:
            "Votre compte n'est pas autorise a consulter les inscriptions.",
        });
      }
      if (!user.canViewSprintEnrollments) {
        const q = (filters.q ?? '').trim();
        if (q.length < 2) {
          throw new BadRequestException({
            code: 'SEARCH_QUERY_REQUIRED',
            message:
              'Saisissez au moins 2 caracteres (nom, e-mail ou telephone) pour rechercher un adherent.',
          });
        }
      }
    }

    if (filters.sprintId) {
      this.assertSprintAllowed(user, filters.sprintId);
    }

    const take = Math.min(Math.max(filters.limit ?? 30, 1), 100);
    const skip = (Math.max(filters.page ?? 1, 1) - 1) * take;
    const tokens = (filters.q ?? '')
      .trim()
      .split(/\s+/)
      .filter((t) => t.length > 0);

    const allowedIds = user.allowedSprintIds ?? [];
    const where: Prisma.EnrollmentWhereInput = {
      status: { not: 'CANCELLED' },
      ...(filters.sprintId
        ? { sprintId: filters.sprintId }
        : !this.isAdmin(user) && !user.allSprintsAccess
          ? { sprintId: { in: allowedIds.length > 0 ? allowedIds : [-1] } }
          : {}),
      ...(tokens.length > 0
        ? {
            AND: tokens.map((token) => ({
              OR: [
                {
                  student: {
                    OR: [
                      { firstName: { contains: token, mode: 'insensitive' } },
                      { lastName: { contains: token, mode: 'insensitive' } },
                      { email: { contains: token, mode: 'insensitive' } },
                      { phone: { contains: token, mode: 'insensitive' } },
                    ],
                  },
                },
              ],
            })),
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.enrollment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          student: true,
          sprint: {
            select: {
              id: true,
              name: true,
              slug: true,
              priceXof: true,
              minimumPaymentXof: true,
            },
          },
          offer: {
            select: {
              id: true,
              label: true,
              priceXof: true,
              minimumPaymentXof: true,
              seatsCount: true,
            },
          },
          payments: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              reference: true,
              amountXof: true,
              status: true,
              channel: true,
              validationStatus: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.enrollment.count({ where }),
    ]);

    return {
      items: items.map((e) => ({
        ...e,
        totalPaidXof: totalPaidXof(e.payments),
        remainingAmountXof: remainingAmountXof(e.totalAmountXof, e.payments),
      })),
      total,
      page: Math.floor(skip / take) + 1,
      limit: take,
    };
  }

  async createEnrollment(user: AuthenticatedUser, dto: CreateEnrollmentDto) {
    if (!this.isAdmin(user) && !user.canCreateEnrollments) {
      throw new ForbiddenException({
        code: 'AGENT_PERMISSION_DENIED',
        message:
          "Votre compte n'est pas autorise a creer de nouvelles inscriptions.",
      });
    }
    this.assertSprintAllowed(user, dto.sprintId);

    const { enrollment } = await this.enrollments.create(
      dto.sprintId,
      dto.student,
      dto.plan,
      {
        firstName: dto.partnerFirstName,
        lastName: dto.partnerLastName,
        phone: dto.partnerPhone,
      },
      dto.offerId,
      user.id,
    );

    return { enrollment };
  }

  async collectPayment(
    user: AuthenticatedUser,
    dto: AgentCollectPaymentDto,
    origin?: string,
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: dto.enrollmentId },
      select: { id: true, sprintId: true },
    });
    if (!enrollment) {
      throw new NotFoundException({
        code: 'ENROLLMENT_NOT_FOUND',
        message: 'Inscription introuvable.',
      });
    }
    this.assertSprintAllowed(user, enrollment.sprintId);

    if (!this.isAdmin(user)) {
      if (dto.channel === 'CASH' && !user.canCollectCash) {
        throw new ForbiddenException({
          code: 'AGENT_CHANNEL_FORBIDDEN',
          message: "Vous n'etes pas autorise a encaisser en especes.",
        });
      }
      if (
        dto.channel === 'MOBILE_MONEY_AGENT' &&
        !user.canCollectMobileMoney
      ) {
        throw new ForbiddenException({
          code: 'AGENT_CHANNEL_FORBIDDEN',
          message:
            "Vous n'etes pas autorise a encaisser par Mobile Money sur votre compte.",
        });
      }
      if (
        (dto.channel === 'PAYSTACK_STUDENT' ||
          dto.channel === 'PAYSTACK_AGENT_PERSONAL') &&
        !user.canCollectPaystack
      ) {
        throw new ForbiddenException({
          code: 'AGENT_CHANNEL_FORBIDDEN',
          message: "Vous n'etes pas autorise a initier un paiement Paystack.",
        });
      }
    }

    if (dto.channel === 'CASH' || dto.channel === 'MOBILE_MONEY_AGENT') {
      return this.payments.createManualCollection({
        enrollmentId: dto.enrollmentId,
        amountXof: dto.amountXof,
        channel: dto.channel,
        collectedById: user.id,
        externalReference: dto.externalReference,
        collectionNote: dto.collectionNote,
        partialTermsAccepted: true,
      });
    }

    let callbackUrl: string | undefined;
    const nodeEnv =
      this.config?.get<string>('NODE_ENV') ?? process.env.NODE_ENV;
    if (nodeEnv !== 'production' && origin) {
      const cleanOrigin = origin.trim().replace(/\/$/, '');
      const allowed = (this.config?.get<string>('FRONTEND_URL') ?? '')
        .split(',')
        .map((s) => s.trim().replace(/\/$/, ''))
        .filter(Boolean);
      if (allowed.includes(cleanOrigin)) {
        callbackUrl = `${cleanOrigin}/paiement/retour`;
      }
    }

    return this.payments.initialize(dto.enrollmentId, dto.amountXof, {
      channel: dto.channel,
      collectedById: user.id,
      collectionNote: dto.collectionNote,
      provider: dto.provider,
      phone: dto.phone,
      partialTermsAccepted: true,
      callbackUrl,
    });
  }

  async listMyCollections(
    user: AuthenticatedUser,
    filters: {
      sprintId?: number;
      status?: PaymentStatus;
      validationStatus?: PaymentValidationStatus;
      page?: number;
      limit?: number;
    } = {},
  ) {
    if (filters.sprintId) {
      this.assertSprintAllowed(user, filters.sprintId);
    }

    const take = Math.min(Math.max(filters.limit ?? 30, 1), 100);
    const skip = (Math.max(filters.page ?? 1, 1) - 1) * take;
    const where: Prisma.PaymentWhereInput = {
      collectedById: user.id,
      ...(filters.sprintId
        ? { enrollment: { sprintId: filters.sprintId } }
        : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.validationStatus
        ? { validationStatus: filters.validationStatus }
        : {}),
    };

    const [items, total, grouped] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          validatedBy: { select: { id: true, name: true } },
          enrollment: {
            include: {
              student: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
              sprint: { select: { id: true, name: true } },
              payments: { select: { status: true, amountXof: true } },
            },
          },
        },
      }),
      this.prisma.payment.count({ where }),
      this.prisma.payment.groupBy({
        by: ['status', 'validationStatus', 'channel'],
        where: { collectedById: user.id },
        _count: { _all: true },
        _sum: { amountXof: true },
      }),
    ]);

    const summary = {
      pendingValidationCount: 0,
      pendingValidationXof: 0,
      approvedManualXof: 0,
      paystackSuccessXof: 0,
      rejectedCount: 0,
    };
    for (const row of grouped) {
      const amount = row._sum.amountXof ?? 0;
      if (row.status === 'PENDING' && row.validationStatus === 'PENDING_ADMIN') {
        summary.pendingValidationCount += row._count._all;
        summary.pendingValidationXof += amount;
      } else if (row.status === 'SUCCESS') {
        if (row.validationStatus === 'APPROVED') {
          summary.approvedManualXof += amount;
        } else {
          summary.paystackSuccessXof += amount;
        }
      } else if (row.validationStatus === 'REJECTED') {
        summary.rejectedCount += row._count._all;
      }
    }

    return {
      items: items.map((p) => {
        const remaining = p.enrollment
          ? remainingAmountXof(
              p.enrollment.totalAmountXof,
              p.enrollment.payments ?? [],
            )
          : 0;
        const receiptReference = buildLogicalPaymentReference({
          paymentId: p.id,
          sprintName: p.enrollment?.sprint?.name ?? 'FORM',
          remainingAmountXof: remaining,
          channel: p.channel ?? null,
        });
        return { ...p, receiptReference };
      }),
      total,
      page: Math.floor(skip / take) + 1,
      limit: take,
      summary,
    };
  }
}

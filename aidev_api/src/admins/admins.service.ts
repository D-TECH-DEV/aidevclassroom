import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizeAdmin } from '../auth/auth.service';

export interface AgentPermissionsInput {
  role?: 'ADMIN' | 'AGENT';
  allSprintsAccess?: boolean;
  sprintIds?: number[];
  canCreateEnrollments?: boolean;
  canSearchEnrollments?: boolean;
  canViewSprintEnrollments?: boolean;
  canCollectCash?: boolean;
  canCollectMobileMoney?: boolean;
  canCollectPaystack?: boolean;
}

@Injectable()
export class AdminsService {
  constructor(private readonly prisma: PrismaService) {}

  private formatUser(
    user: {
      passwordHash?: unknown;
      sprintScopes?: { sprintId: number; sprint?: { id: number; name: string } }[];
      [key: string]: unknown;
    },
    stats?: {
      pendingCount: number;
      pendingAmountXof: number;
      approvedAmountXof: number;
      totalCollectedXof: number;
    },
  ) {
    const base = sanitizeAdmin(user);
    return {
      ...base,
      sprints: (user.sprintScopes ?? [])
        .map((s) => s.sprint)
        .filter((s): s is { id: number; name: string } => Boolean(s)),
      ...(stats ? { collectionStats: stats } : {}),
    };
  }

  private async assertValidSprintIds(sprintIds: number[]): Promise<number[]> {
    const unique = Array.from(new Set(sprintIds));
    if (unique.length === 0) return [];
    const found = await this.prisma.sprint.findMany({
      where: { id: { in: unique } },
      select: { id: true },
    });
    if (found.length !== unique.length) {
      throw new BadRequestException({
        code: 'INVALID_SPRINT_SCOPES',
        message: 'Une ou plusieurs formations selectionnees sont introuvables.',
      });
    }
    return unique;
  }

  async list() {
    const [users, groupedPayments] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          sprintScopes: {
            select: {
              sprintId: true,
              sprint: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.payment.groupBy({
        by: ['collectedById', 'status', 'validationStatus'],
        where: { collectedById: { not: null } },
        _count: { _all: true },
        _sum: { amountXof: true },
      }),
    ]);

    const statsMap = new Map<
      number,
      {
        pendingCount: number;
        pendingAmountXof: number;
        approvedAmountXof: number;
        totalCollectedXof: number;
      }
    >();

    for (const row of groupedPayments) {
      if (!row.collectedById) continue;
      const current = statsMap.get(row.collectedById) ?? {
        pendingCount: 0,
        pendingAmountXof: 0,
        approvedAmountXof: 0,
        totalCollectedXof: 0,
      };
      const amount = row._sum.amountXof ?? 0;
      if (row.status === 'PENDING' && row.validationStatus === 'PENDING_ADMIN') {
        current.pendingCount += row._count._all;
        current.pendingAmountXof += amount;
      }
      if (row.status === 'SUCCESS') {
        current.totalCollectedXof += amount;
        if (row.validationStatus === 'APPROVED') {
          current.approvedAmountXof += amount;
        }
      }
      statsMap.set(row.collectedById, current);
    }

    return users.map((u) =>
      this.formatUser(
        u,
        statsMap.get(u.id) ?? {
          pendingCount: 0,
          pendingAmountXof: 0,
          approvedAmountXof: 0,
          totalCollectedXof: 0,
        },
      ),
    );
  }

  async detail(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        sprintScopes: {
          select: {
            sprintId: true,
            sprint: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'ADMIN_NOT_FOUND',
        message: 'Administrateur introuvable.',
      });
    }
    return this.formatUser(user);
  }

  async create(
    name: string,
    email: string,
    password: string,
    options: AgentPermissionsInput = {},
  ) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalized },
    });
    if (existing) {
      throw new ConflictException({
        code: 'ADMIN_EMAIL_EXISTS',
        message: 'Cet e-mail est deja utilise.',
      });
    }
    const role: UserRole = options.role === 'AGENT' ? 'AGENT' : 'ADMIN';
    const sprintIds = await this.assertValidSprintIds(options.sprintIds ?? []);
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: name.trim(),
          email: normalized,
          passwordHash,
          role,
          allSprintsAccess:
            role === 'ADMIN' ? true : (options.allSprintsAccess ?? false),
          canCreateEnrollments: options.canCreateEnrollments ?? true,
          canSearchEnrollments: options.canSearchEnrollments ?? false,
          canViewSprintEnrollments: options.canViewSprintEnrollments ?? false,
          canCollectCash: options.canCollectCash ?? true,
          canCollectMobileMoney: options.canCollectMobileMoney ?? true,
          canCollectPaystack: options.canCollectPaystack ?? true,
        },
      });
      if (role === 'AGENT' && !created.allSprintsAccess && sprintIds.length > 0) {
        await tx.userSprintScope.createMany({
          data: sprintIds.map((sprintId) => ({
            userId: created.id,
            sprintId,
          })),
        });
      }
      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          sprintScopes: {
            select: {
              sprintId: true,
              sprint: { select: { id: true, name: true } },
            },
          },
        },
      });
    });

    return this.formatUser(user);
  }

  async update(
    id: number,
    data: {
      name?: string;
      email?: string;
      isActive?: boolean;
    } & AgentPermissionsInput,
    requesterId: number,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException({
        code: 'ADMIN_NOT_FOUND',
        message: 'Administrateur introuvable.',
      });
    }
    let normalizedEmail: string | undefined;
    if (data.email) {
      normalizedEmail = data.email.trim().toLowerCase();
      const clash = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (clash && clash.id !== id) {
        throw new ConflictException({
          code: 'ADMIN_EMAIL_EXISTS',
          message: 'Cet e-mail est deja utilise.',
        });
      }
    }
    if (id === requesterId && data.isActive === false) {
      throw new ForbiddenException({
        code: 'CANNOT_DISABLE_SELF',
        message: 'Vous ne pouvez pas desactiver votre propre compte.',
      });
    }
    if (id === requesterId && data.role && data.role !== user.role) {
      throw new ForbiddenException({
        code: 'CANNOT_CHANGE_OWN_ROLE',
        message: 'Vous ne pouvez pas modifier votre propre role.',
      });
    }

    const sprintIds =
      data.sprintIds !== undefined
        ? await this.assertValidSprintIds(data.sprintIds)
        : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      const nextRole = (data.role ?? user.role) as UserRole;
      const shouldIncrementToken =
        data.isActive === false ||
        (data.role !== undefined && data.role !== user.role);

      await tx.user.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name.trim() } : {}),
          ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.role !== undefined ? { role: nextRole } : {}),
          ...(data.allSprintsAccess !== undefined
            ? { allSprintsAccess: data.allSprintsAccess }
            : {}),
          ...(data.canCreateEnrollments !== undefined
            ? { canCreateEnrollments: data.canCreateEnrollments }
            : {}),
          ...(data.canSearchEnrollments !== undefined
            ? { canSearchEnrollments: data.canSearchEnrollments }
            : {}),
          ...(data.canViewSprintEnrollments !== undefined
            ? { canViewSprintEnrollments: data.canViewSprintEnrollments }
            : {}),
          ...(data.canCollectCash !== undefined
            ? { canCollectCash: data.canCollectCash }
            : {}),
          ...(data.canCollectMobileMoney !== undefined
            ? { canCollectMobileMoney: data.canCollectMobileMoney }
            : {}),
          ...(data.canCollectPaystack !== undefined
            ? { canCollectPaystack: data.canCollectPaystack }
            : {}),
          ...(shouldIncrementToken
            ? { tokenVersion: { increment: 1 } }
            : {}),
        },
      });

      if (sprintIds !== undefined) {
        await tx.userSprintScope.deleteMany({ where: { userId: id } });
        if (nextRole === 'AGENT' && sprintIds.length > 0) {
          await tx.userSprintScope.createMany({
            data: sprintIds.map((sprintId) => ({ userId: id, sprintId })),
          });
        }
      }

      return tx.user.findUniqueOrThrow({
        where: { id },
        include: {
          sprintScopes: {
            select: {
              sprintId: true,
              sprint: { select: { id: true, name: true } },
            },
          },
        },
      });
    });

    return this.formatUser(updated);
  }

  async disable(id: number, requesterId: number) {
    if (id === requesterId) {
      throw new ForbiddenException({
        code: 'CANNOT_DISABLE_SELF',
        message: 'Vous ne pouvez pas desactiver votre propre compte.',
      });
    }
    return this.update(id, { isActive: false }, requesterId);
  }
}

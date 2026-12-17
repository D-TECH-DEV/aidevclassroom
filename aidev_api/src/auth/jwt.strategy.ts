import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: {
    sub: number;
    email: string;
    role: string;
    tv?: number;
  }) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { sprintScopes: { select: { sprintId: true } } },
    });
    if (
      !user ||
      !user.isActive ||
      typeof payload.tv !== 'number' ||
      payload.tv !== user.tokenVersion
    ) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Session invalide ou compte desactive.',
      });
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      allSprintsAccess: user.allSprintsAccess,
      canCreateEnrollments: user.canCreateEnrollments,
      canSearchEnrollments: user.canSearchEnrollments,
      canViewSprintEnrollments: user.canViewSprintEnrollments,
      canCollectCash: user.canCollectCash,
      canCollectMobileMoney: user.canCollectMobileMoney,
      canCollectPaystack: user.canCollectPaystack,
      allowedSprintIds: (user.sprintScopes ?? []).map((s) => s.sprintId),
    };
  }
}

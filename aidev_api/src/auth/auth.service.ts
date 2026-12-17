import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

export function sanitizeAdmin<
  T extends {
    passwordHash?: unknown;
    sprintScopes?: { sprintId: number }[];
  },
>(u: T) {
  const { passwordHash: _pw, sprintScopes, ...rest } = u;
  void _pw;
  return {
    ...rest,
    ...(sprintScopes !== undefined
      ? { allowedSprintIds: sprintScopes.map((s) => s.sprintId) }
      : {}),
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async validateAdmin(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: this.normalizeEmail(email) },
      include: { sprintScopes: { select: { sprintId: true } } },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Identifiants invalides.',
      });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Identifiants invalides.',
      });
    }
    return user;
  }

  async login(email: string, password: string) {
    const user = await this.validateAdmin(email, password);
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tv: user.tokenVersion,
    };
    const expiresIn =
      (this.config.get<string>('JWT_EXPIRES_IN') as string) ?? '1h';
    const accessToken = await this.jwt.signAsync(payload, {
      expiresIn,
    } as never);
    return { accessToken, expiresIn, admin: sanitizeAdmin(user) };
  }

  async logout(userId: number) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
    return { loggedOut: true };
  }

  async me(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { sprintScopes: { select: { sprintId: true } } },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Session invalide.',
      });
    }
    return sanitizeAdmin(user);
  }

  async changePassword(userId: number, current: string, next: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Session invalide.',
      });
    }
    const ok = await bcrypt.compare(current, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Mot de passe actuel incorrect.',
      });
    }
    const passwordHash = await bcrypt.hash(next, 12);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
    return sanitizeAdmin(updated);
  }
}

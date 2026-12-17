import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  allSprintsAccess?: boolean;
  canCreateEnrollments?: boolean;
  canSearchEnrollments?: boolean;
  canViewSprintEnrollments?: boolean;
  canCollectCash?: boolean;
  canCollectMobileMoney?: boolean;
  canCollectPaystack?: boolean;
  allowedSprintIds?: number[];
}

export interface RequestWithUser {
  user?: AuthenticatedUser | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<RequestWithUser>();
    return req.user ?? null;
  },
);

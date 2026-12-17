import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaymentStatus, PaymentValidationStatus } from '@prisma/client';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateEnrollmentDto } from '../enrollments/dto/enrollment.dto';
import { AgentDeskService } from './agent-desk.service';
import { AgentCollectPaymentDto } from './dto/agent-desk.dto';

@ApiTags('agent-desk')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'AGENT')
@Controller('agent')
export class AgentDeskController {
  constructor(private readonly agentDesk: AgentDeskService) {}

  @Get('sprints')
  listSprints(@CurrentUser() user: AuthenticatedUser) {
    return this.agentDesk.listAllowedSprints(user);
  }

  @Get('enrollments')
  listEnrollments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('sprintId') sprintId?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedSprintId = sprintId ? parseInt(sprintId, 10) : undefined;
    return this.agentDesk.listOrSearchEnrollments(user, {
      sprintId: Number.isFinite(parsedSprintId) ? parsedSprintId : undefined,
      q,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 30,
    });
  }

  @Post('enrollments')
  createEnrollment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.agentDesk.createEnrollment(user, dto);
  }

  @Post('payments')
  collectPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AgentCollectPaymentDto,
    @Headers('origin') origin?: string,
  ) {
    return this.agentDesk.collectPayment(user, dto, origin);
  }

  @Get('payments')
  listPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('sprintId') sprintId?: string,
    @Query('status') status?: PaymentStatus,
    @Query('validationStatus') validationStatus?: PaymentValidationStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedSprintId = sprintId ? parseInt(sprintId, 10) : undefined;
    return this.agentDesk.listMyCollections(user, {
      sprintId: Number.isFinite(parsedSprintId) ? parsedSprintId : undefined,
      status,
      validationStatus,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 30,
    });
  }
}

import { Module } from '@nestjs/common';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { PaymentsModule } from '../payments/payments.module';
import { AgentDeskController } from './agent-desk.controller';
import { AgentDeskService } from './agent-desk.service';

@Module({
  imports: [EnrollmentsModule, PaymentsModule],
  controllers: [AgentDeskController],
  providers: [AgentDeskService],
})
export class AgentDeskModule {}

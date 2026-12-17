import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class AgentCollectPaymentDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  enrollmentId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(100)
  amountXof!: number;

  @IsIn([
    'CASH',
    'MOBILE_MONEY_AGENT',
    'PAYSTACK_STUDENT',
    'PAYSTACK_AGENT_PERSONAL',
  ])
  channel!:
    | 'CASH'
    | 'MOBILE_MONEY_AGENT'
    | 'PAYSTACK_STUDENT'
    | 'PAYSTACK_AGENT_PERSONAL';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  collectionNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  provider?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsBoolean()
  partialTermsAccepted?: boolean;
}

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { SprintStatus } from '@prisma/client';

export class SprintOfferInputDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  code?: string;

  @IsString()
  @IsNotEmpty({ message: "Le nom de l'offre est requis." })
  @MaxLength(80)
  label!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @IsInt()
  @Min(1)
  @Max(20)
  seatsCount!: number;

  @IsInt()
  @IsPositive({ message: "Le prix de l'offre doit etre positif." })
  priceXof!: number;

  @IsInt()
  @Min(1)
  minimumPaymentXof!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateSprintDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(190)
  slug!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @IsPositive({ message: 'Le prix doit etre un entier positif.' })
  priceXof?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minimumPaymentXof?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  duoPriceXof?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  duoMinimumPaymentXof?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => SprintOfferInputDto)
  offers?: SprintOfferInputDto[];

  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  format?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  level?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  modules?: string[];

  @IsOptional()
  @IsEnum(SprintStatus)
  status?: SprintStatus;
}

export class UpdateSprintDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  priceXof?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minimumPaymentXof?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  duoPriceXof?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  duoMinimumPaymentXof?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => SprintOfferInputDto)
  offers?: SprintOfferInputDto[];

  @IsOptional()
  @IsDateString()
  startAt?: string;

  @IsOptional()
  @IsDateString()
  endAt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  format?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  level?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  modules?: string[] | null;

  @IsOptional()
  @IsBoolean()
  notifyParticipants?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notificationNote?: string;
}

export class ChangeSprintStatusDto {
  @IsEnum(SprintStatus)
  status!: SprintStatus;

  @IsOptional()
  @IsBoolean()
  notifyParticipants?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notificationNote?: string;
}

export class NotifySelectionDto {
  @IsOptional()
  @IsBoolean()
  notifyParticipants?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

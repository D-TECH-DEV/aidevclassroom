import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateAdminDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsEmail({}, { message: 'E-mail invalide.' })
  email!: string;

  @IsString()
  @MinLength(12, { message: '12 caracteres minimum.' })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsIn(['ADMIN', 'AGENT'])
  role?: 'ADMIN' | 'AGENT';

  @IsOptional()
  @IsBoolean()
  allSprintsAccess?: boolean;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  sprintIds?: number[];

  @IsOptional()
  @IsBoolean()
  canCreateEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canSearchEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewSprintEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectCash?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectMobileMoney?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectPaystack?: boolean;
}

export class UpdateAdminDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'E-mail invalide.' })
  email?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsIn(['ADMIN', 'AGENT'])
  role?: 'ADMIN' | 'AGENT';

  @IsOptional()
  @IsBoolean()
  allSprintsAccess?: boolean;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  sprintIds?: number[];

  @IsOptional()
  @IsBoolean()
  canCreateEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canSearchEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewSprintEnrollments?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectCash?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectMobileMoney?: boolean;

  @IsOptional()
  @IsBoolean()
  canCollectPaystack?: boolean;
}

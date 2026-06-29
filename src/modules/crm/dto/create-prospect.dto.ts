import { IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProspectDto {
  @IsString()
  first_name!: string;

  @IsString()
  last_name!: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  dob?: string;

  @IsOptional() @IsString()
  address?: string;

  @IsOptional() @IsString()
  employer?: string;

  @IsOptional() @IsString()
  job_title?: string;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  tenure_months?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  monthly_income?: number;

  @IsOptional() @IsString()
  desired_move_in?: string;

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  stay_duration_months?: number;

  @IsOptional() @IsString()
  move_reason?: string;

  @IsOptional() @IsString()
  vehicle?: string;

  @IsOptional() @IsString()
  plate?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  children?: boolean;

  @IsOptional() @IsIn(['SINGLE', 'COUPLE'])
  occupancy_type?: 'SINGLE' | 'COUPLE';

  @IsOptional() @IsString()
  partner_name?: string;

  @IsOptional() @IsString()
  partner_employer?: string;

  @IsOptional() @IsIn(['EMPLOYED', 'SELF_EMPLOYED', 'OTHER'])
  income_type?: string;

  @IsOptional() @IsIn(['EVENING_REGULAR', 'DAYTIME', 'VARIES'])
  visit_arrival_time?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  pets?: boolean;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  smoker?: boolean;

  @IsOptional() @IsString()
  source?: string;

  @IsOptional() @IsUUID('4')
  referred_by_resident_id?: string;
}

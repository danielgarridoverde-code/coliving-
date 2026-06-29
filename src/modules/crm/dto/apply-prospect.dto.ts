import { IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ApplyProspectDto {
  @IsUUID('4')
  company_id!: string;

  @IsString()
  first_name!: string;

  @IsString()
  last_name!: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsString()
  dob?: string;

  @IsOptional() @IsString()
  address?: string;

  // ── Occupancy ────────────────────────────────────────────────
  @IsOptional() @IsIn(['SINGLE', 'COUPLE'])
  occupancy_type?: 'SINGLE' | 'COUPLE';

  @IsOptional() @IsString()
  partner_name?: string;

  @IsOptional() @IsString()
  partner_employer?: string;

  // ── Employment ───────────────────────────────────────────────
  @IsOptional() @IsString()
  employer?: string;

  @IsOptional() @IsString()
  job_title?: string;

  @IsOptional() @IsIn(['EMPLOYED', 'SELF_EMPLOYED', 'OTHER'])
  income_type?: 'EMPLOYED' | 'SELF_EMPLOYED' | 'OTHER';

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  tenure_months?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  monthly_income?: number;

  // ── Lifestyle ────────────────────────────────────────────────
  @IsOptional() @IsBoolean() @Type(() => Boolean)
  children?: boolean;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  pets?: boolean;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  smoker?: boolean;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  has_vehicle?: boolean;

  @IsOptional() @IsString()
  vehicle?: string;

  @IsOptional() @IsString()
  plate?: string;

  // EVENING_REGULAR = gets home 6pm-11pm | DAYTIME = remote/home | VARIES
  @IsOptional() @IsIn(['EVENING_REGULAR', 'DAYTIME', 'VARIES'])
  visit_arrival_time?: 'EVENING_REGULAR' | 'DAYTIME' | 'VARIES';

  // ── Move-in details ──────────────────────────────────────────
  @IsOptional() @IsString()
  desired_move_in?: string;

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  stay_duration_months?: number;

  @IsOptional() @IsString()
  move_reason?: string;

  @IsOptional() @IsString()
  source?: string;

  @IsOptional() @IsUUID('4')
  referred_by_resident_id?: string;
}

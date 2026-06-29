import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

const ACCESS_TYPES = ['LIBRE', 'DIA', 'HORA'] as const;

export class CreateAmenityDto {
  @IsUUID('4')
  property_id!: string;

  @IsString()
  name!: string;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString()
  icon?: string;

  @IsIn(ACCESS_TYPES)
  access_type!: typeof ACCESS_TYPES[number];

  @IsOptional() @IsString()
  opening_time?: string;

  @IsOptional() @IsString()
  closing_time?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  deposit_required?: boolean;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  deposit_amount?: number;

  @IsOptional() @IsString()
  deposit_policy?: string;

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  max_daily_bookings?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  sort_order?: number;

  @IsOptional() @IsUUID('4')
  shared_resource_id?: string;
}

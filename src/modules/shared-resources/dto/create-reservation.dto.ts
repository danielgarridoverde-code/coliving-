import { IsBoolean, IsDateString, IsOptional, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateReservationDto {
  @IsUUID('4')
  resource_id!: string;

  @IsOptional() @IsUUID('4')
  resident_id?: string;

  @IsDateString()
  start_time!: string;

  @IsDateString()
  end_time!: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  is_premium?: boolean;
}

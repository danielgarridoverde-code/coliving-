import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDayBookingDto {
  @IsOptional() @IsUUID('4')
  resident_id?: string;

  @IsDateString()
  booking_date!: string;

  @IsOptional() @IsString()
  notes?: string;
}

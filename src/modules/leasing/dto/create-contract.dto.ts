import { IsDateString, IsNumber, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateContractDto {
  @IsUUID('4')
  resident_id!: string;

  @IsUUID('4')
  room_id!: string;

  @IsUUID('4')
  property_id!: string;

  @IsDateString()
  start_date!: string;

  @IsDateString()
  end_date!: string;

  @IsNumber() @Min(0) @Type(() => Number)
  monthly_rent!: number;

  @IsNumber() @Min(0) @Type(() => Number)
  deposit_amount!: number;
}

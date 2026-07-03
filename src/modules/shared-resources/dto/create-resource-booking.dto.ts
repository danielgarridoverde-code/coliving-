import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateResourceBookingDto {
  @IsIn(['KITCHEN', 'LAUNDRY'])
  resource_type!: 'KITCHEN' | 'LAUNDRY';

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsString()
  block_id!: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  extended?: boolean;

  /** ADMIN only — book on behalf of a resident. Ignored for RESIDENT callers (forced to own id). */
  @IsOptional() @IsUUID('4')
  resident_id?: string;
}

import { IsBoolean, IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class SetRestrictionDto {
  @IsUUID('4')
  resident_id!: string;

  @IsBoolean() @Type(() => Boolean)
  blocked!: boolean;

  @IsOptional() @IsString()
  reason?: string;

  @IsOptional() @IsDateString()
  expires_at?: string;
}

import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEmergencyContactDto {
  @IsString()
  name!: string;

  @IsString()
  phone!: string;

  @IsOptional() @IsString()
  relationship?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  is_primary?: boolean;
}

export class UpdateEmergencyContactDto {
  @IsOptional() @IsString()
  name?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsString()
  relationship?: string;

  @IsOptional() @IsBoolean() @Type(() => Boolean)
  is_primary?: boolean;
}

import { IsOptional, IsString } from 'class-validator';

export class CreateVehicleDto {
  @IsOptional() @IsString()
  make?: string;

  @IsOptional() @IsString()
  model?: string;

  @IsOptional() @IsString()
  color?: string;

  @IsString()
  license_plate!: string;
}

export class UpdateVehicleDto {
  @IsOptional() @IsString()
  make?: string;

  @IsOptional() @IsString()
  model?: string;

  @IsOptional() @IsString()
  color?: string;

  @IsOptional() @IsString()
  license_plate?: string;
}

import { IsEmail, IsOptional, IsString } from 'class-validator';

export class EditResidentDto {
  @IsOptional() @IsString()
  first_name?: string;

  @IsOptional() @IsString()
  last_name?: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsString()
  birthday?: string;

  @IsOptional() @IsString()
  photo_url?: string;
}

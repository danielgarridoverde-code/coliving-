import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateResidentDto {
  @IsOptional() @IsString()
  username?: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsString()
  first_name!: string;

  @IsString()
  last_name!: string;

  @IsString() @MinLength(4)
  pin!: string;

  @IsOptional() @IsString()
  birthday?: string;
}

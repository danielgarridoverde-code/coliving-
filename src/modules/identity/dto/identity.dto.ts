import { IsEmail, IsIn, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  username!: string;

  @IsString() @MinLength(4)
  pin!: string;
}

export class CreateUserDto {
  @IsOptional() @IsString()
  username?: string;

  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsString()
  first_name?: string;

  @IsOptional() @IsString()
  last_name?: string;

  @IsIn(['ADMIN', 'RESIDENT', 'PROSPECT'])
  role!: 'ADMIN' | 'RESIDENT' | 'PROSPECT';

  @IsString() @MinLength(4)
  pin!: string;
}

export class GrantModulePermissionDto {
  @IsUUID('4')
  admin_user_id!: string;

  @IsString()
  module!: string;
}

export class ClaimAccountDto {
  @IsString()
  token!: string;

  @IsEmail()
  email!: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsString() @MinLength(4)
  pin!: string;
}

export class RequestPinResetDto {
  @IsString()
  identifier!: string; // email or phone
}

export class ResetPinDto {
  @IsString()
  token!: string;

  @IsString() @MinLength(4)
  pin!: string;
}

export class UpdateProfileDto {
  @IsOptional() @IsEmail()
  email?: string;

  @IsOptional() @IsString()
  phone?: string;

  @IsOptional() @IsString()
  first_name?: string;

  @IsOptional() @IsString()
  last_name?: string;
}

export class ChangePinDto {
  @IsString() @MinLength(4)
  current_pin!: string;

  @IsString() @MinLength(4)
  new_pin!: string;
}

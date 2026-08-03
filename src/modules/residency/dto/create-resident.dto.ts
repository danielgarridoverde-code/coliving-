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

  /** Si se envía, el residente queda ACTIVO y colocado en esta habitación. */
  @IsOptional() @IsString()
  room_id?: string;

  @IsOptional() @IsString()
  move_in_date?: string;
}

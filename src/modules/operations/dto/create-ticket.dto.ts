import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

const TICKET_CATEGORIES = [
  'TRASH', 'BATHROOM', 'KITCHEN_DIRTY', 'KITCHEN_OCCUPIED',
  'HOT', 'COLD', 'DAMAGE_ROOM', 'DAMAGE_COMMON', 'OTHER',
] as const;

export class CreateTicketDto {
  @IsOptional() @IsUUID('4')
  property_id?: string;

  @IsOptional() @IsUUID('4')
  room_id?: string;

  @IsOptional() @IsUUID('4')
  place_id?: string;

  @IsOptional() @IsUUID('4')
  resident_id?: string;

  @IsIn(TICKET_CATEGORIES)
  category!: typeof TICKET_CATEGORIES[number];

  @IsOptional() @IsString()
  description?: string;
}

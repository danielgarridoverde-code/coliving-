import { IsDateString, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

const PAYMENT_METHODS = ['CASH', 'ZELLE', 'TRANSFER', 'CARD', 'OTHER'] as const;
const EXPENSE_CATEGORIES = ['WATER', 'ELECTRICITY', 'INTERNET', 'CLEANING', 'REPAIRS', 'MAINTENANCE', 'SUPPLIES', 'OTHER'] as const;

export class RecordPaymentDto {
  @IsOptional() @IsUUID('4')
  obligation_id?: string;

  @IsUUID('4')
  contract_id!: string;

  @IsUUID('4')
  resident_id!: string;

  @IsNumber() @Min(0.01) @Type(() => Number)
  amount!: number;

  @IsDateString()
  payment_date!: string;

  @IsIn(PAYMENT_METHODS)
  method!: typeof PAYMENT_METHODS[number];
}

export class CreateExpenseDto {
  @IsUUID('4')
  property_id!: string;

  @IsOptional() @IsUUID('4')
  room_id?: string;

  @IsIn(EXPENSE_CATEGORIES)
  category!: typeof EXPENSE_CATEGORIES[number];

  @IsNumber() @Min(0) @Type(() => Number)
  amount!: number;

  @IsDateString()
  expense_date!: string;

  @IsOptional() @IsString()
  vendor?: string;
}

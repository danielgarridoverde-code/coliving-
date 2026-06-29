import { IsDateString, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAcquisitionDto {
  @IsUUID('4')
  property_id!: string;

  @IsDateString()
  acquisition_date!: string;

  @IsNumber() @Min(0) @Type(() => Number)
  acquisition_price!: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  closing_costs?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  initial_renovation_cost?: number;
}

const CAPEX_CATEGORIES = ['STRUCTURAL', 'SYSTEMS', 'FURNITURE', 'APPLIANCES', 'OTHER'] as const;

export class CreateCapexDto {
  @IsUUID('4')
  property_id!: string;

  @IsOptional() @IsUUID('4')
  room_id?: string;

  @IsString()
  description!: string;

  @IsNumber() @Min(0) @Type(() => Number)
  amount!: number;

  @IsDateString()
  entry_date!: string;

  @IsIn(CAPEX_CATEGORIES)
  category!: typeof CAPEX_CATEGORIES[number];

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  depreciation_life_months?: number;

  @IsOptional() @IsString()
  financed_by?: string;
}

const FINANCING_TYPES = ['MORTGAGE', 'HELOC', 'PRIVATE', 'SELLER_FINANCING', 'REFI'] as const;

export class CreateFinancingDto {
  @IsUUID('4')
  property_id!: string;

  @IsIn(FINANCING_TYPES)
  type!: typeof FINANCING_TYPES[number];

  @IsNumber() @Min(0) @Type(() => Number)
  principal_amount!: number;

  @IsNumber() @Min(0) @Type(() => Number)
  interest_rate!: number;

  @IsNumber() @Min(1) @Type(() => Number)
  term_months!: number;

  @IsDateString()
  start_date!: string;
}

const VALUATION_SOURCES = ['APPRAISAL', 'MARKET_ESTIMATE', 'AVM', 'MANUAL', 'SALE_OFFER'] as const;

export class CreateValuationDto {
  @IsUUID('4')
  property_id!: string;

  @IsDateString()
  valuation_date!: string;

  @IsNumber() @Min(0) @Type(() => Number)
  value!: number;

  @IsIn(VALUATION_SOURCES)
  source!: typeof VALUATION_SOURCES[number];

  @IsOptional() @IsString()
  notes?: string;
}

export class CreateSaleScenarioDto {
  @IsUUID('4')
  property_id!: string;

  @IsOptional() @IsDateString()
  scenario_date?: string;

  @IsNumber() @Min(0) @Type(() => Number)
  hypothetical_sale_price!: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  selling_costs?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  mortgage_payoff?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  capital_gains_tax_estimate?: number;
}

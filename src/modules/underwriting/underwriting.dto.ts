import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateUnderwritingAssumptionsDto {
  @IsOptional() @IsNumber() @Min(0) @Max(1) @Type(() => Number)
  max_ltv?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  min_dscr?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(1) @Type(() => Number)
  interest_rate?: number;

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  loan_term_months?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  cash_flow_reserve_months?: number;
}

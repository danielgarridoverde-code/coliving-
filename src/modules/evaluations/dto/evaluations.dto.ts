import { IsString, IsNumber, IsOptional, IsEnum, IsArray, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEvaluationDto {
  @IsString() name!: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsNumber() asking_price?: number;
  @IsOptional() @IsNumber() negotiated_price?: number;
  @IsOptional() @IsNumber() closing_costs_pct?: number;
  @IsNumber() @Min(1) num_rooms!: number;
  @IsOptional() @IsNumber() sqm_total?: number;
  @IsOptional() @IsNumber() expected_monthly_rent_per_room?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) expected_occupancy_pct?: number;
  @IsOptional() @IsNumber() monthly_opex_estimate?: number;
  @IsOptional() @IsString() notes?: string;
}

export class UpdateEvaluationDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsNumber() asking_price?: number;
  @IsOptional() @IsNumber() negotiated_price?: number;
  @IsOptional() @IsNumber() closing_costs_pct?: number;
  @IsOptional() @IsNumber() @Min(1) num_rooms?: number;
  @IsOptional() @IsNumber() sqm_total?: number;
  @IsOptional() @IsNumber() expected_monthly_rent_per_room?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) expected_occupancy_pct?: number;
  @IsOptional() @IsNumber() monthly_opex_estimate?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsEnum(['DRAFT','VIABLE','NOT_VIABLE','ACQUIRED','DISCARDED']) status?: string;
}

export class LineItemDto {
  @IsOptional() @IsString() catalog_item_id?: string;
  @IsString() category!: string;
  @IsString() description!: string;
  @IsString() unit!: string;
  @IsNumber() @Min(0) unit_price!: number;
  @IsNumber() @Min(0) quantity!: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsNumber() sort_order?: number;
}

export class SaveLineItemsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  items!: LineItemDto[];
}

export class UpdateCatalogItemDto {
  @IsOptional() @IsNumber() @Min(0) unit_price?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() active?: boolean;
}

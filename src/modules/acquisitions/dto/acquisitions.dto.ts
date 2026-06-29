import {
  IsString, IsNumber, IsOptional, IsEnum, IsBoolean,
  IsArray, ValidateNested, Min, Max, IsInt, IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAcquisitionDto {
  @IsString() name!: string;
  @IsOptional() @IsEnum(['CASA','MOBILE_HOME','MULTIFAMILY','OTRO']) acquisition_type?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() state_region?: string;
  @IsOptional() @IsString() zip?: string;
  @IsOptional() @IsNumber() @Min(0) asking_price?: number;
  @IsOptional() @IsNumber() @Min(0) negotiated_price?: number;
  @IsOptional() @IsString() notes?: string;
}

export class UpdateAcquisitionDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsEnum(['CASA','MOBILE_HOME','MULTIFAMILY','OTRO']) acquisition_type?: string;
  @IsOptional() @IsEnum(['DRAFT','ANALYZING','OFFER_MADE','UNDER_CONTRACT','ACQUIRED','REJECTED','DISCARDED']) status?: string;
  @IsOptional() @IsEnum(['COMPRAR','NEGOCIAR','RECHAZAR']) decision?: string;
  @IsOptional() @IsString() decision_reason?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() state_region?: string;
  @IsOptional() @IsString() zip?: string;

  // Physical
  @IsOptional() @IsInt() year_built?: number;
  @IsOptional() @IsNumber() @Min(0) lot_size_sqft?: number;
  @IsOptional() @IsNumber() @Min(0) built_area_sqft?: number;
  @IsOptional() @IsInt() @Min(0) current_bedrooms?: number;
  @IsOptional() @IsNumber() @Min(0) current_bathrooms?: number;
  @IsOptional() @IsBoolean() has_garage?: boolean;
  @IsOptional() @IsBoolean() has_basement?: boolean;

  // HOA
  @IsOptional() @IsBoolean() has_hoa?: boolean;
  @IsOptional() @IsNumber() @Min(0) hoa_monthly?: number;

  // Taxes & Insurance
  @IsOptional() @IsNumber() @Min(0) annual_taxes?: number;
  @IsOptional() @IsNumber() @Min(0) annual_insurance_estimate?: number;

  // Pricing
  @IsOptional() @IsNumber() @Min(0) asking_price?: number;
  @IsOptional() @IsNumber() @Min(0) negotiated_price?: number;
  @IsOptional() @IsNumber() @Min(0) arv?: number;
  @IsOptional() @IsNumber() @Min(0) closing_costs_pct?: number;
  @IsOptional() @IsNumber() @Min(0) inspection_cost?: number;
  @IsOptional() @IsNumber() @Min(0) appraisal_cost?: number;
  @IsOptional() @IsNumber() @Min(0) permit_costs?: number;
  @IsOptional() @IsNumber() @Min(0) legal_costs?: number;

  // Coliving potential
  @IsOptional() @IsInt() @Min(0) potential_bedrooms?: number;
  @IsOptional() @IsNumber() @Min(0) potential_bathrooms?: number;
  @IsOptional() convertible_spaces?: Array<{ space: string; converts_to: string }>;
  @IsOptional() @IsNumber() @Min(0) expected_monthly_rent_per_room?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) expected_occupancy_pct?: number;

  @IsOptional() @IsString() notes?: string;
}

export class UpsertFinancingDto {
  @IsOptional() @IsEnum(['FHA','CONVENTIONAL','USDA','INVESTOR','CASH','SELLER_FINANCING']) loan_type?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(100) down_payment_pct?: number;
  @IsOptional() @IsNumber() @Min(0) interest_rate?: number;
  @IsOptional() @IsInt() @Min(0) term_months?: number;
  @IsOptional() @IsNumber() @Min(0) monthly_pmi?: number;
  @IsOptional() @IsNumber() @Min(0) origination_fee_pct?: number;
  @IsOptional() @IsNumber() @Min(0) seller_concessions?: number;
  @IsOptional() @IsString() notes?: string;
}

export class UpsertUtilitiesDto {
  @IsOptional() @IsNumber() @Min(0) water_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) electricity_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) gas_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) internet_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) trash_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) sewage_monthly?: number;
  @IsOptional() @IsString() notes?: string;
}

export class UpsertOpexDto {
  @IsOptional() @IsNumber() @Min(0) landscaping_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) pest_control_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) cleaning_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) maintenance_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) capex_reserve_pct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) vacancy_rate_pct?: number;
  @IsOptional() @IsNumber() @Min(0) appreciation_annual_pct?: number;
  @IsOptional() @IsInt() @Min(1) holding_years?: number;
  @IsOptional() @IsString() notes?: string;
}

export class UpsertMobileHomeParkDto {
  @IsOptional() @IsString() park_name?: string;
  @IsOptional() @IsString() park_address?: string;
  @IsOptional() @IsNumber() @Min(0) lot_rent_monthly?: number;
  @IsOptional() @IsNumber() @Min(0) deposit_required?: number;
  @IsOptional() @IsNumber() @Min(0) annual_lot_rent_increase_pct?: number;
  @IsOptional() @IsInt() @Min(0) age_restriction_min?: number;
  @IsOptional() @IsString() approval_requirements?: string;
  @IsOptional() @IsString() park_restrictions?: string;
  @IsOptional() @IsNumber() @Min(0) transport_cost?: number;
  @IsOptional() @IsNumber() @Min(0) installation_cost?: number;
  @IsOptional() @IsNumber() @Min(0) connection_costs?: number;
  @IsOptional() @IsString() notes?: string;
}

export class CreateInspectionZoneDto {
  @IsEnum(['EXTERIOR','ESTRUCTURA','INTERIOR','COCINA','BANO','ELECTRICIDAD','PLOMERIA','HVAC','GAS','SEGURIDAD','CONVERSION_COLIVING','OTRO'])
  zone_type!: string;
  @IsOptional() @IsString() zone_label?: string;
  @IsOptional() @IsInt() sort_order?: number;
}

export class CreateInspectionItemDto {
  @IsString() element!: string;
  @IsOptional() @IsEnum(['EXCELENTE','BUENO','REGULAR','MALO','CRITICO']) condition?: string;
  @IsOptional() @IsEnum(['MENOR','MAYOR']) severity?: string;
  @IsOptional() @IsBoolean() blocks_purchase?: boolean;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) photo_urls?: string[];
  @IsOptional() @IsNumber() @Min(0) estimated_cost?: number;
  @IsOptional() @IsString() catalog_item_id?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsInt() sort_order?: number;
}

export class UpdateInspectionItemDto {
  @IsOptional() @IsString() element?: string;
  @IsOptional() @IsEnum(['EXCELENTE','BUENO','REGULAR','MALO','CRITICO']) condition?: string;
  @IsOptional() @IsEnum(['MENOR','MAYOR']) severity?: string;
  @IsOptional() @IsBoolean() blocks_purchase?: boolean;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) photo_urls?: string[];
  @IsOptional() @IsNumber() @Min(0) estimated_cost?: number;
  @IsOptional() @IsString() catalog_item_id?: string;
  @IsOptional() @IsString() notes?: string;
}

export class CreateContractorDto {
  @IsString() name!: string;
  @IsOptional() @IsString() specialty?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() website?: string;
  @IsOptional() @IsString() notes?: string;
}

export class UpdateContractorDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() specialty?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() website?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class QuoteItemDto {
  @IsString() description!: string;
  @IsNumber() @Min(0) quantity!: number;
  @IsString() unit!: string;
  @IsNumber() @Min(0) unit_price!: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsInt() sort_order?: number;
}

export class CreateQuoteRequestDto {
  @IsString() contractor_id!: string;
  @IsOptional() @IsString() message?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) photo_urls?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) inspection_item_ids?: string[];
}

export class UpdateQuoteRequestDto {
  @IsOptional() @IsEnum(['DRAFT','SENT','QUOTED','ACCEPTED','REJECTED']) status?: string;
  @IsOptional() @IsString() message?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) photo_urls?: string[];
  @IsOptional() @IsNumber() @Min(0) total_quoted?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => QuoteItemDto) items?: QuoteItemDto[];
}

export class UpsertLearningDto {
  @IsOptional() @IsNumber() projected_roi?: number;
  @IsOptional() @IsNumber() projected_cap_rate?: number;
  @IsOptional() @IsNumber() projected_renovation_cost?: number;
  @IsOptional() @IsNumber() projected_monthly_cashflow?: number;
  @IsOptional() @IsNumber() projected_dscr?: number;
  @IsOptional() @IsNumber() actual_roi?: number;
  @IsOptional() @IsNumber() actual_cap_rate?: number;
  @IsOptional() @IsNumber() actual_renovation_cost?: number;
  @IsOptional() @IsNumber() actual_monthly_cashflow?: number;
  @IsOptional() @IsNumber() actual_dscr?: number;
  @IsOptional() @IsString() inspector_name?: string;
  @IsOptional() @IsDateString() inspection_date?: string;
  @IsOptional() @IsString() notes?: string;
}

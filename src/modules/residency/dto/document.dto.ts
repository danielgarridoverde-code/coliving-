import { IsIn, IsOptional, IsString } from 'class-validator';

export const RESIDENT_DOCUMENT_CATEGORIES = [
  'GOVERNMENT_ID',
  'PASSPORT',
  'VISA',
  'PROOF_OF_INCOME',
  'INSURANCE',
  'EMERGENCY_DOCUMENTATION',
  'INTERNAL',
  'UNCATEGORIZED',
] as const;

export type ResidentDocumentCategory = (typeof RESIDENT_DOCUMENT_CATEGORIES)[number];

export class UploadResidentDocumentDto {
  @IsOptional() @IsString()
  file_name?: string;

  @IsString()
  file_url!: string;

  @IsOptional() @IsString()
  file_type?: string;

  @IsOptional() @IsIn(RESIDENT_DOCUMENT_CATEGORIES)
  category?: ResidentDocumentCategory;
}

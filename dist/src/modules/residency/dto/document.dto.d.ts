export declare const RESIDENT_DOCUMENT_CATEGORIES: readonly ["GOVERNMENT_ID", "PASSPORT", "VISA", "PROOF_OF_INCOME", "INSURANCE", "EMERGENCY_DOCUMENTATION", "INTERNAL", "UNCATEGORIZED"];
export type ResidentDocumentCategory = (typeof RESIDENT_DOCUMENT_CATEGORIES)[number];
export declare class UploadResidentDocumentDto {
    file_name?: string;
    file_url: string;
    file_type?: string;
    category?: ResidentDocumentCategory;
}

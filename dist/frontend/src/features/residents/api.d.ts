export declare const RESIDENT_DOCUMENT_CATEGORIES: readonly ["GOVERNMENT_ID", "PASSPORT", "VISA", "PROOF_OF_INCOME", "INSURANCE", "EMERGENCY_DOCUMENTATION", "UNCATEGORIZED"];
export interface EmergencyContactInput {
    name: string;
    phone: string;
    relationship?: string;
    is_primary?: boolean;
}
export interface VehicleInput {
    make?: string;
    model?: string;
    color?: string;
    license_plate?: string;
}
export interface UploadDocumentInput {
    file_name?: string;
    file_url: string;
    file_type?: string;
    category?: string;
}
export declare const residentsApi: {
    list: (status?: string) => any;
    getProfile: (id: string) => any;
    getOwnProfile: () => any;
    listEmergencyContacts: (residentId: string) => any;
    createEmergencyContact: (residentId: string, dto: EmergencyContactInput) => any;
    updateEmergencyContact: (residentId: string, contactId: string, dto: Partial<EmergencyContactInput>) => any;
    deleteEmergencyContact: (residentId: string, contactId: string) => any;
    listVehicles: (residentId: string) => any;
    createVehicle: (residentId: string, dto: VehicleInput) => any;
    updateVehicle: (residentId: string, vehicleId: string, dto: Partial<VehicleInput>) => any;
    deleteVehicle: (residentId: string, vehicleId: string) => any;
    listDocuments: (residentId: string) => any;
    uploadDocument: (residentId: string, dto: UploadDocumentInput) => any;
};

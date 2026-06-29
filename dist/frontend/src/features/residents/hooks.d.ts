export declare const residentKeys: {
    all: (status?: string) => readonly ["residents", {
        readonly status: string | undefined;
    }];
    detail: (id: string) => readonly ["residents", string];
    own: () => readonly ["residents", "me"];
    emergencyContacts: (id: string) => readonly ["residents", string, "emergency-contacts"];
    vehicles: (id: string) => readonly ["residents", string, "vehicles"];
    documents: (id: string) => readonly ["residents", string, "documents"];
};
export declare function useResidents(status?: string): any;
export declare function useResidentProfile(id: string): any;
/** Resident-portal self-service "Expediente" — resolves the caller's own resident record. */
export declare function useOwnProfile(): any;
export declare function useEmergencyContacts(residentId: string): any;
export declare function useCreateEmergencyContact(residentId: string): any;
export declare function useUpdateEmergencyContact(residentId: string): any;
export declare function useDeleteEmergencyContact(residentId: string): any;
export declare function useVehicles(residentId: string): any;
export declare function useCreateVehicle(residentId: string): any;
export declare function useUpdateVehicle(residentId: string): any;
export declare function useDeleteVehicle(residentId: string): any;
export declare function useDocuments(residentId: string): any;
export declare function useUploadDocument(residentId: string): any;

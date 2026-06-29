export interface ContractListFilters {
    status?: string;
    property_id?: string;
    resident_id?: string;
}
export declare const contractsApi: {
    list: (filters?: ContractListFilters) => any;
    get: (id: string) => any;
    send: (id: string) => any;
    sign: (id: string, signer: string) => any;
    activate: (id: string) => any;
    getRenewalProcess: (id: string) => any;
    respondToRenewal: (id: string, response: "RENEW" | "NOT_RENEW") => any;
    checkIn: (id: string, body: {
        inventory?: unknown;
        notes?: string;
    }) => any;
    checkOut: (id: string, body: {
        inventory?: unknown;
        damages_found?: boolean;
        settlement?: unknown;
        notes?: string;
    }) => any;
};

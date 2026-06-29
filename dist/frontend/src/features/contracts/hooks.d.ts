import { type ContractListFilters } from './api';
export declare const contractKeys: {
    all: (filters?: ContractListFilters) => readonly ["contracts", ContractListFilters];
    detail: (id: string) => readonly ["contracts", string];
    renewal: (id: string) => readonly ["contracts", string, "renewal-process"];
};
export declare function useContracts(filters?: ContractListFilters): any;
export declare function useContract(id: string): any;
export declare function useRenewalProcess(id: string): any;
export declare function useSendContract(id: string): any;
export declare function useActivateContract(id: string): any;
export declare function useSignContract(id: string): any;
export declare function useRespondToRenewal(id: string): any;

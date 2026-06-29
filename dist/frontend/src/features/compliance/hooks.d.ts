export declare const complianceKeys: {
    penalties: (status?: string) => readonly ["compliance", "penalties", string];
    warnings: () => readonly ["compliance", "warnings"];
    rules: () => readonly ["compliance", "rules"];
};
export declare function usePenalties(status?: string): any;
export declare function useCreatePenalty(): any;
export declare function useSetPenaltyStatus(): any;
export declare function useWarnings(): any;
export declare function useCreateWarning(): any;
export declare function useRules(): any;
export declare function useCreateRule(): any;

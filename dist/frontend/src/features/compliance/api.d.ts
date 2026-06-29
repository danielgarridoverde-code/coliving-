import type { PenaltyType } from '@/types/compliance';
export interface CreatePenaltyInput {
    contract_id: string;
    resident_id: string;
    type: PenaltyType;
    amount: number;
    reason: string;
    evidence_file_id: string;
}
export interface CreateWarningInput {
    resident_id: string;
    rule_id?: string;
    description: string;
}
export interface CreateRuleInput {
    type: string;
    description: string;
}
export declare const complianceApi: {
    listPenalties: (status?: string) => any;
    createPenalty: (input: CreatePenaltyInput) => any;
    setPenaltyStatus: (id: string, status: string) => any;
    listWarnings: () => any;
    createWarning: (input: CreateWarningInput) => any;
    listRules: () => any;
    createRule: (input: CreateRuleInput) => any;
};

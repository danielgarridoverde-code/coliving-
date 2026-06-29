import { ComplianceService } from './compliance.service';
export declare class ComplianceController {
    private readonly compliance;
    constructor(compliance: ComplianceService);
    createPenalty(dto: {
        contract_id: string;
        resident_id: string;
        type: string;
        amount: number;
        reason: string;
        evidence_file_id: string;
    }): Promise<any>;
    setPenaltyStatus(id: string, status: string): Promise<any>;
    createWarning(dto: {
        resident_id: string;
        rule_id?: string;
        description: string;
    }): Promise<any>;
    listWarnings(id: string): Promise<any[]>;
    listAllWarnings(residentId?: string): Promise<any[]>;
    listRules(): Promise<any[]>;
    createRule(dto: {
        type: string;
        description: string;
    }): Promise<any>;
}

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
    listResidentWarnings(id: string): Promise<{
        data: any[];
        total: number;
    }>;
    listAllWarnings(residentId?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    createStrike(dto: {
        resident_id: string;
        contract_id?: string;
        reason: string;
        rule_id?: string;
    }): Promise<any>;
    listAllStrikes(residentId?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    listResidentStrikes(id: string): Promise<{
        data: any[];
        total: number;
    }>;
    strikeCount(id: string): Promise<{
        count: number;
    }>;
    listRules(): Promise<any[]>;
    createRule(dto: {
        type: string;
        description: string;
    }): Promise<any>;
}

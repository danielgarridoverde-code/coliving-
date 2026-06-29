import { AutomationService } from './automation.service';
export declare class AutomationController {
    private readonly automation;
    constructor(automation: AutomationService);
    createRule(dto: any): Promise<any>;
    listRules(active?: string): Promise<any[]>;
    setActive(id: string, active: boolean): Promise<any>;
    listInstances(status?: string, relatedEntityId?: string): Promise<any[]>;
}

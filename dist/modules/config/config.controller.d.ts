import { ConfigDomainService } from './config.service';
export declare class ConfigDomainController {
    private readonly config;
    constructor(config: ConfigDomainService);
    list(scopeType?: string, scopeId?: string): Promise<any[]>;
    upsert(body: {
        scope_type: string;
        scope_id?: string;
        key: string;
        value: unknown;
    }): Promise<any>;
}

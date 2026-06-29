import { IntelligenceService } from './intelligence.service';
export declare class IntelligenceController {
    private readonly intelligence;
    constructor(intelligence: IntelligenceService);
    listInsights(status?: string): Promise<any[]>;
    setInsightStatus(id: string, status: 'ACKNOWLEDGED' | 'ACTED' | 'DISMISSED'): Promise<any>;
    listRecommendations(status?: string): Promise<any[]>;
    applyRecommendation(id: string): Promise<{
        recommendation_id: string;
        task_id: any;
    }>;
    listForecasts(scopeId?: string, metric?: string): Promise<any[]>;
}

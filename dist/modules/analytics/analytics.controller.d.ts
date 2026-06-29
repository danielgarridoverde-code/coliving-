import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private readonly analytics;
    constructor(analytics: AnalyticsService);
    propertyReport(id: string, from?: string, to?: string): Promise<any[]>;
    roomReport(id: string, from?: string, to?: string): Promise<any[]>;
    portfolioSnapshots(from?: string, to?: string): Promise<any[]>;
    latestPortfolioSnapshot(): Promise<any>;
    financialOverview(year: number): Promise<any[]>;
    roomsBreakdown(propertyId: string, year: number): Promise<any[]>;
}

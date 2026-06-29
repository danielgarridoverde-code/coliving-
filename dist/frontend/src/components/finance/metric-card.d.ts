export type MetricFormat = 'money' | 'percent' | 'number';
export interface MetricCardProps {
    title: string;
    value: number | null;
    format?: MetricFormat;
    history?: number[];
    cause?: string | null;
    forecast?: string | null;
    recommendation?: string | null;
}
export declare function MetricCard({ title, value, format, history, cause, forecast, recommendation }: MetricCardProps): any;

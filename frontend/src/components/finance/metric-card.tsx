import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Sparkline } from './sparkline';

export type MetricFormat = 'money' | 'percent' | 'number';

function formatValue(value: number, format: MetricFormat) {
  switch (format) {
    case 'money':
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
    case 'percent':
      return `${(value * 100).toFixed(1)}%`;
    default:
      return new Intl.NumberFormat('en-US').format(value);
  }
}

export interface MetricCardProps {
  title: string;
  value: number | null;
  format?: MetricFormat;
  history?: number[];
  cause?: string | null;
  forecast?: string | null;
  recommendation?: string | null;
}

export function MetricCard({ title, value, format = 'money', history = [], cause, forecast, recommendation }: MetricCardProps) {
  const previous = history.length >= 2 ? history[history.length - 2] : null;
  const delta = value != null && previous != null && previous !== 0 ? (value - previous) / Math.abs(previous) : null;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{title}</p>
            <p className="mt-1 text-2xl font-semibold">{value != null ? formatValue(value, format) : '—'}</p>
          </div>
          {history.length >= 2 && <Sparkline values={history} className="h-7 w-20 shrink-0" />}
        </div>

        {delta != null && (
          <div
            className={cn(
              'mt-1 flex items-center gap-1 text-sm font-medium',
              delta > 0.001 ? 'text-success' : delta < -0.001 ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {delta > 0.001 ? <TrendingUp className="h-3.5 w-3.5" /> : delta < -0.001 ? <TrendingDown className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
            {Math.abs(delta * 100).toFixed(1)}% vs prior period
          </div>
        )}

        {(cause || forecast || recommendation) && (
          <div className="mt-3 space-y-1.5 border-t pt-3 text-sm">
            {cause && (
              <p>
                <span className="font-medium text-muted-foreground">Why: </span>
                {cause}
              </p>
            )}
            {forecast && (
              <p>
                <span className="font-medium text-muted-foreground">Forecast: </span>
                {forecast}
              </p>
            )}
            {recommendation && (
              <p>
                <span className="font-medium text-muted-foreground">Recommended action: </span>
                {recommendation}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

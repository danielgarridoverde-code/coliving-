import { Lightbulb, Check, X, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/data/status-badge';
import type { Insight } from '@/types/finance';

export function InsightCard({
  insight,
  onAcknowledge,
  onAct,
  onDismiss,
  isMutating,
}: {
  insight: Insight;
  onAcknowledge?: () => void;
  onAct?: () => void;
  onDismiss?: () => void;
  isMutating?: boolean;
}) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{insight.category}</span>
          </div>
          <StatusBadge status={insight.severity} />
        </div>
        <p className="font-medium">{insight.finding}</p>
        {insight.cause && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Why: </span>
            {insight.cause}
          </p>
        )}
        {insight.forecast && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Forecast: </span>
            {insight.forecast}
          </p>
        )}
        {insight.recommendation && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">Recommended action: </span>
            {insight.recommendation}
          </p>
        )}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-muted-foreground">Confidence: {Math.round(Number(insight.confidence) * 100)}%</span>
          {insight.status === 'OPEN' && (
            <div className="flex gap-2">
              {onAcknowledge && (
                <Button size="sm" variant="outline" disabled={isMutating} onClick={onAcknowledge}>
                  <Eye className="mr-1 h-3.5 w-3.5" />
                  Acknowledge
                </Button>
              )}
              {onAct && (
                <Button size="sm" disabled={isMutating} onClick={onAct}>
                  <Check className="mr-1 h-3.5 w-3.5" />
                  Mark Acted
                </Button>
              )}
              {onDismiss && (
                <Button size="sm" variant="ghost" disabled={isMutating} onClick={onDismiss}>
                  <X className="mr-1 h-3.5 w-3.5" />
                  Dismiss
                </Button>
              )}
            </div>
          )}
          {insight.status !== 'OPEN' && <StatusBadge status={insight.status} />}
        </div>
      </CardContent>
    </Card>
  );
}

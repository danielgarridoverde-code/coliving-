"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightCard = InsightCard;
const lucide_react_1 = require("lucide-react");
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const status_badge_1 = require("@/components/data/status-badge");
function InsightCard({ insight, onAcknowledge, onAct, onDismiss, isMutating, }) {
    return (<card_1.Card>
      <card_1.CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <lucide_react_1.Lightbulb className="h-4 w-4 shrink-0 text-muted-foreground"/>
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{insight.category}</span>
          </div>
          <status_badge_1.StatusBadge status={insight.severity}/>
        </div>
        <p className="font-medium">{insight.finding}</p>
        {insight.cause && (<p className="text-sm text-muted-foreground">
            <span className="font-medium">Why: </span>
            {insight.cause}
          </p>)}
        {insight.forecast && (<p className="text-sm text-muted-foreground">
            <span className="font-medium">Forecast: </span>
            {insight.forecast}
          </p>)}
        {insight.recommendation && (<p className="text-sm text-muted-foreground">
            <span className="font-medium">Recommended action: </span>
            {insight.recommendation}
          </p>)}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-muted-foreground">Confidence: {Math.round(Number(insight.confidence) * 100)}%</span>
          {insight.status === 'OPEN' && (<div className="flex gap-2">
              {onAcknowledge && (<button_1.Button size="sm" variant="outline" disabled={isMutating} onClick={onAcknowledge}>
                  <lucide_react_1.Eye className="mr-1 h-3.5 w-3.5"/>
                  Acknowledge
                </button_1.Button>)}
              {onAct && (<button_1.Button size="sm" disabled={isMutating} onClick={onAct}>
                  <lucide_react_1.Check className="mr-1 h-3.5 w-3.5"/>
                  Mark Acted
                </button_1.Button>)}
              {onDismiss && (<button_1.Button size="sm" variant="ghost" disabled={isMutating} onClick={onDismiss}>
                  <lucide_react_1.X className="mr-1 h-3.5 w-3.5"/>
                  Dismiss
                </button_1.Button>)}
            </div>)}
          {insight.status !== 'OPEN' && <status_badge_1.StatusBadge status={insight.status}/>}
        </div>
      </card_1.CardContent>
    </card_1.Card>);
}
//# sourceMappingURL=insight-card.js.map
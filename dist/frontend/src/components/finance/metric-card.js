"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricCard = MetricCard;
const lucide_react_1 = require("lucide-react");
const card_1 = require("@/components/ui/card");
const utils_1 = require("@/lib/utils");
const sparkline_1 = require("./sparkline");
function formatValue(value, format) {
    switch (format) {
        case 'money':
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
        case 'percent':
            return `${(value * 100).toFixed(1)}%`;
        default:
            return new Intl.NumberFormat('en-US').format(value);
    }
}
function MetricCard({ title, value, format = 'money', history = [], cause, forecast, recommendation }) {
    const previous = history.length >= 2 ? history[history.length - 2] : null;
    const delta = value != null && previous != null && previous !== 0 ? (value - previous) / Math.abs(previous) : null;
    return (<card_1.Card>
      <card_1.CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{title}</p>
            <p className="mt-1 text-2xl font-semibold">{value != null ? formatValue(value, format) : '—'}</p>
          </div>
          {history.length >= 2 && <sparkline_1.Sparkline values={history} className="h-7 w-20 shrink-0"/>}
        </div>

        {delta != null && (<div className={(0, utils_1.cn)('mt-1 flex items-center gap-1 text-sm font-medium', delta > 0.001 ? 'text-success' : delta < -0.001 ? 'text-destructive' : 'text-muted-foreground')}>
            {delta > 0.001 ? <lucide_react_1.TrendingUp className="h-3.5 w-3.5"/> : delta < -0.001 ? <lucide_react_1.TrendingDown className="h-3.5 w-3.5"/> : <lucide_react_1.Minus className="h-3.5 w-3.5"/>}
            {Math.abs(delta * 100).toFixed(1)}% vs prior period
          </div>)}

        {(cause || forecast || recommendation) && (<div className="mt-3 space-y-1.5 border-t pt-3 text-sm">
            {cause && (<p>
                <span className="font-medium text-muted-foreground">Why: </span>
                {cause}
              </p>)}
            {forecast && (<p>
                <span className="font-medium text-muted-foreground">Forecast: </span>
                {forecast}
              </p>)}
            {recommendation && (<p>
                <span className="font-medium text-muted-foreground">Recommended action: </span>
                {recommendation}
              </p>)}
          </div>)}
      </card_1.CardContent>
    </card_1.Card>);
}
//# sourceMappingURL=metric-card.js.map
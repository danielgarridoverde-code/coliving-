"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ListSkeleton = ListSkeleton;
exports.DetailSkeleton = DetailSkeleton;
exports.ErrorState = ErrorState;
exports.EmptyState = EmptyState;
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const skeleton_1 = require("@/components/ui/skeleton");
const api_client_1 = require("@/lib/api-client");
function ListSkeleton({ rows = 6 }) {
    return (<div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (<skeleton_1.Skeleton key={i} className="h-16 w-full"/>))}
    </div>);
}
function DetailSkeleton() {
    return (<div className="space-y-4">
      <skeleton_1.Skeleton className="h-8 w-1/3"/>
      <skeleton_1.Skeleton className="h-32 w-full"/>
      <skeleton_1.Skeleton className="h-32 w-full"/>
    </div>);
}
function ErrorState({ error, onRetry }) {
    const message = error instanceof api_client_1.ApiError ? error.message : 'Something went wrong while loading data.';
    return (<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
      <lucide_react_1.AlertTriangle className="h-8 w-8 text-destructive"/>
      <p className="text-sm font-medium">{message}</p>
      {onRetry && (<button_1.Button variant="outline" size="sm" onClick={onRetry}>
          <lucide_react_1.RefreshCw className="mr-2 h-4 w-4"/>
          Retry
        </button_1.Button>)}
    </div>);
}
function EmptyState({ title, description, action }) {
    return (<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
      <lucide_react_1.Inbox className="h-8 w-8 text-muted-foreground"/>
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>);
}
//# sourceMappingURL=query-states.js.map
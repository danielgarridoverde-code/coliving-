"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RoomDetailPage;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/properties/hooks");
const edit_room_dialog_1 = require("./edit-room-dialog");
function ExclusiveResourcesSection({ roomId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useExclusiveResources)(roomId);
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Exclusive Resources</h2>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No exclusive resources" description="Resources assigned exclusively to this room will appear here."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((resource) => (<card_1.Card key={resource.id}>
              <card_1.CardContent className="flex items-center gap-3 p-4">
                <lucide_react_1.Zap className="h-4 w-4 shrink-0 text-muted-foreground"/>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{resource.name}</p>
                  <p className="text-sm text-muted-foreground">{resource.type}</p>
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
function RoomDetailPage() {
    const params = (0, navigation_1.useParams)();
    const { data: room, isLoading, isError, error, refetch } = (0, hooks_1.useRoom)(params.roomId);
    if (isLoading) {
        return <query_states_1.DetailSkeleton />;
    }
    if (isError || !room) {
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    }
    return (<div>
      <link_1.default href={`/admin/properties/${params.id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <lucide_react_1.ArrowLeft className="h-3.5 w-3.5"/>
        Back to property
      </link_1.default>

      <page_header_1.PageHeader title={room.name} description={room.description ?? undefined} actions={<edit_room_dialog_1.EditRoomDialog room={room} propertyId={params.id}/>}/>

      <card_1.Card className="mb-6">
        <card_1.CardContent className="flex flex-wrap items-center gap-6 p-4">
          <status_badge_1.StatusBadge status={room.status}/>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Monthly Rent</p>
            <p className="text-lg font-semibold">{(0, utils_1.formatMoney)(room.monthly_rent)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Deposit</p>
            <p className="text-lg font-semibold">{(0, utils_1.formatMoney)(room.deposit_amount)}</p>
          </div>
          {room.sqm != null && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Ruler className="h-4 w-4"/>
              {room.sqm} m²
            </div>)}
          {room.capacity != null && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Users className="h-4 w-4"/>
              Capacity {room.capacity}
            </div>)}
        </card_1.CardContent>
      </card_1.Card>

      <ExclusiveResourcesSection roomId={room.id}/>
    </div>);
}
//# sourceMappingURL=page.js.map
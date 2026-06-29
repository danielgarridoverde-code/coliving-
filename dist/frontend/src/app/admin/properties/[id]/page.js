"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PropertyDetailPage;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/properties/hooks");
const edit_property_dialog_1 = require("./edit-property-dialog");
const create_room_dialog_1 = require("./create-room-dialog");
function RoomsTab({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useRooms)(propertyId);
    return (<div className="space-y-4">
      <div className="flex justify-end">
        <create_room_dialog_1.CreateRoomDialog propertyId={propertyId}/>
      </div>
      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No rooms yet" description="Add the first room to this property."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((room) => (<link_1.default key={room.id} href={`/admin/properties/${propertyId}/rooms/${room.id}`}>
              <card_1.Card className="transition-colors hover:bg-accent/50">
                <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">{room.name}</p>
                      <status_badge_1.StatusBadge status={room.status}/>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{(0, utils_1.formatMoney)(room.monthly_rent)}/mo</p>
                  </div>
                  <lucide_react_1.ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground"/>
                </card_1.CardContent>
              </card_1.Card>
            </link_1.default>))}
        </div>)}
    </div>);
}
function ResourcesTab({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useSharedResources)(propertyId);
    return (<div className="space-y-3">
      {isLoading && <query_states_1.ListSkeleton rows={3}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No shared resources" description="Shared resources (kitchens, laundry, lounges) will appear here."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((resource) => (<card_1.Card key={resource.id}>
              <card_1.CardContent className="flex items-center gap-3 p-4">
                <lucide_react_1.Users2 className="h-4 w-4 shrink-0 text-muted-foreground"/>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{resource.name}</p>
                  <p className="text-sm text-muted-foreground">{resource.type}</p>
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
function PropertyDetailPage() {
    const params = (0, navigation_1.useParams)();
    const { data: property, isLoading, isError, error, refetch } = (0, hooks_1.useProperty)(params.id);
    if (isLoading) {
        return <query_states_1.DetailSkeleton />;
    }
    if (isError || !property) {
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    }
    return (<div>
      <page_header_1.PageHeader title={property.name} description={[property.address, property.city, property.state, property.country].filter(Boolean).join(', ')} actions={<div className="flex gap-2">
            <button_1.Button variant="outline" size="sm" asChild>
              <link_1.default href={`/admin/properties/${property.id}/finance`}>
                <lucide_react_1.LineChart className="mr-2 h-4 w-4"/>
                Financials
              </link_1.default>
            </button_1.Button>
            <edit_property_dialog_1.EditPropertyDialog property={property}/>
          </div>}/>

      <card_1.Card className="mb-6">
        <card_1.CardContent className="flex flex-wrap items-center gap-4 p-4">
          <status_badge_1.StatusBadge status={property.status}/>
          {(property.address || property.city) && (<div className="flex items-center gap-1 text-sm text-muted-foreground">
              <lucide_react_1.MapPin className="h-3.5 w-3.5"/>
              {[property.address, property.city, property.state, property.zip_code, property.country].filter(Boolean).join(', ')}
            </div>)}
        </card_1.CardContent>
      </card_1.Card>

      <tabs_1.Tabs defaultValue="rooms">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="rooms">Rooms</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="resources">Shared Resources</tabs_1.TabsTrigger>
        </tabs_1.TabsList>
        <tabs_1.TabsContent value="rooms">
          <RoomsTab propertyId={property.id}/>
        </tabs_1.TabsContent>
        <tabs_1.TabsContent value="resources">
          <ResourcesTab propertyId={property.id}/>
        </tabs_1.TabsContent>
      </tabs_1.Tabs>
    </div>);
}
//# sourceMappingURL=page.js.map
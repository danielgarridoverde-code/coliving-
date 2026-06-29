import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
export declare class OperationsService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    private getSetting;
    /** Resolves the calling RESIDENT's own residents.id/room_id/property_id, for portal ticket scoping. */
    private residentContext;
    /**
     * "Ticket Triage & SLA" automation_rule, steps 1-2: assigns priority via
     * category_priority_map and auto-assigns from the maintenance_pool
     * setting (array of user ids), round-robin by least-open-tickets.
     */
    createTicket(dto: CreateTicketDto): Promise<any>;
    listTickets(status?: string, propertyId?: string, limit?: number, offset?: number, roomId?: string): Promise<{
        data: any[];
        total: number;
    }>;
    setTicketStatus(id: string, status: string): Promise<any>;
    listMaintenanceOrders(status?: string, roomId?: string): Promise<any[]>;
    createMaintenanceOrder(ticketId: string, dto: {
        responsible?: string;
        cost?: number;
        scheduled_date?: string;
    }): Promise<any>;
    /**
     * MaintenanceOrderCompleted -> writes an `expenses` row (category=MAINTENANCE)
     * and publishes ExpenseRecorded so coliving-finance's snapshots pick it up.
     */
    completeMaintenanceOrder(id: string): Promise<any>;
}

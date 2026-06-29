import { OperationsService } from './operations.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
export declare class OperationsController {
    private readonly operations;
    constructor(operations: OperationsService);
    createTicket(dto: CreateTicketDto): Promise<any>;
    listTickets(status?: string, propertyId?: string): Promise<any[]>;
    setTicketStatus(id: string, status: string): Promise<any>;
    listMaintenanceOrders(status?: string): Promise<any[]>;
    createMaintenanceOrder(id: string, dto: {
        responsible?: string;
        cost?: number;
        scheduled_date?: string;
    }): Promise<any>;
    completeMaintenanceOrder(id: string): Promise<any>;
}

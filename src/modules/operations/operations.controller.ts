import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OperationsService } from './operations.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class OperationsController {
  constructor(private readonly operations: OperationsService) {}

  @Post('tickets')
  createTicket(@Body() dto: CreateTicketDto) {
    return this.operations.createTicket(dto);
  }

  @Get('tickets')
  listTickets(
    @Query('status') status?: string,
    @Query('property_id') propertyId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('room_id') roomId?: string,
  ) {
    return this.operations.listTickets(status, propertyId, limit ? Number(limit) : 50, offset ? Number(offset) : 0, roomId);
  }

  @Roles('ADMIN')
  @Patch('tickets/:id/status')
  setTicketStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.operations.setTicketStatus(id, status);
  }

  @Get('maintenance-orders')
  listMaintenanceOrders(@Query('status') status?: string, @Query('room_id') roomId?: string) {
    return this.operations.listMaintenanceOrders(status, roomId);
  }

  @Roles('ADMIN')
  @Post('tickets/:id/maintenance-orders')
  createMaintenanceOrder(@Param('id') id: string, @Body() dto: { responsible?: string; cost?: number; scheduled_date?: string }) {
    return this.operations.createMaintenanceOrder(id, dto);
  }

  @Roles('ADMIN')
  @Patch('maintenance-orders/:id/complete')
  completeMaintenanceOrder(@Param('id') id: string) {
    return this.operations.completeMaintenanceOrder(id);
  }
}

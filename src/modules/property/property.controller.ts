import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PropertyService } from './property.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class PropertyController {
  constructor(private readonly property: PropertyService) {}

  @Get('company')
  getCompany() {
    return this.property.getCompany();
  }

  @Roles('ADMIN')
  @Post('properties')
  createProperty(@Body() dto: any) {
    return this.property.createProperty(dto);
  }

  @Roles('ADMIN')
  @Get('properties')
  listProperties() {
    return this.property.listProperties();
  }

  @Roles('ADMIN')
  @Get('properties/:id')
  getProperty(@Param('id') id: string) {
    return this.property.getProperty(id);
  }

  @Roles('ADMIN')
  @Patch('properties/:id')
  updateProperty(@Param('id') id: string, @Body() dto: any) {
    return this.property.updateProperty(id, dto);
  }

  @Roles('ADMIN')
  @Post('rooms')
  createRoom(@Body() dto: any) {
    return this.property.createRoom(dto);
  }

  @Roles('ADMIN')
  @Get('rooms')
  listRooms(@Query('property_id') propertyId?: string, @Query('status') status?: string) {
    return this.property.listRooms(propertyId, status);
  }

  @Roles('ADMIN')
  @Get('rooms/:id')
  getRoom(@Param('id') id: string) {
    return this.property.getRoom(id);
  }

  @Roles('ADMIN')
  @Patch('rooms/:id')
  updateRoom(@Param('id') id: string, @Body() dto: any) {
    return this.property.updateRoom(id, dto);
  }

  @Roles('ADMIN')
  @Post('shared-resources')
  createSharedResource(@Body() dto: any) {
    return this.property.createSharedResource(dto);
  }

  @Get('shared-resources')
  listSharedResources(@Query('property_id') propertyId?: string) {
    return this.property.listSharedResources(propertyId);
  }

  @Roles('ADMIN')
  @Post('rooms/:id/exclusive-resources')
  createExclusiveResource(@Param('id') id: string, @Body('type') type: string) {
    return this.property.createExclusiveResource(id, type);
  }

  @Get('rooms/:id/exclusive-resources')
  listExclusiveResources(@Param('id') id: string) {
    return this.property.listExclusiveResources(id);
  }

  @Roles('ADMIN')
  @Post('places')
  createPlace(@Body() dto: any) {
    return this.property.createPlace(dto);
  }

  @Get('places')
  listPlaces(@Query('property_id') propertyId?: string, @Query('place_type') placeType?: string) {
    return this.property.listPlaces(propertyId, placeType);
  }

  @Roles('ADMIN')
  @Get('properties/:id/analytics')
  getPropertyAnalytics(@Param('id') id: string) {
    return this.property.getPropertyAnalytics(id);
  }

  @Roles('ADMIN')
  @Get('properties/:id/months/:yr/:mo/detail')
  getMonthDetail(
    @Param('id') id: string,
    @Param('yr') yr: string,
    @Param('mo') mo: string,
  ) {
    return this.property.getMonthDetail(id, Number(yr), Number(mo));
  }

  // ─── Room history ──────────────────────────────────────────────────────────────

  @Roles('ADMIN')
  @Get('rooms/:id/history')
  getRoomHistory(@Param('id') id: string) {
    return this.property.getRoomHistory(id);
  }

  // ─── Room inventory ────────────────────────────────────────────────────────────

  @Roles('ADMIN')
  @Get('rooms/:id/inventory')
  listInventory(@Param('id') id: string) {
    return this.property.listInventory(id);
  }

  @Roles('ADMIN')
  @Post('rooms/:id/inventory')
  addInventoryItem(@Param('id') id: string, @Body() dto: any) {
    return this.property.addInventoryItem(id, dto);
  }

  @Roles('ADMIN')
  @Patch('rooms/:id/inventory/:itemId')
  updateInventoryItem(@Param('id') id: string, @Param('itemId') itemId: string, @Body() dto: any) {
    return this.property.updateInventoryItem(id, itemId, dto);
  }

  @Roles('ADMIN')
  @Delete('rooms/:id/inventory/:itemId')
  deleteInventoryItem(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.property.deleteInventoryItem(id, itemId);
  }

  // ─── Room events ───────────────────────────────────────────────────────────────

  @Roles('ADMIN')
  @Get('rooms/:id/events')
  listRoomEvents(@Param('id') id: string) {
    return this.property.listRoomEvents(id);
  }

  @Roles('ADMIN')
  @Post('rooms/:id/events')
  addRoomEvent(@Param('id') id: string, @Body() dto: any) {
    return this.property.addRoomEvent(id, dto);
  }

  @Roles('ADMIN')
  @Delete('rooms/:id/events/:eventId')
  deleteRoomEvent(@Param('id') id: string, @Param('eventId') eventId: string) {
    return this.property.deleteRoomEvent(id, eventId);
  }

  @Roles('ADMIN')
  @Post('rooms/:id/historical-contract')
  createHistoricalContract(@Param('id') id: string, @Body() dto: {
    first_name: string; last_name: string; start_date: string; end_date: string; monthly_rent: number;
  }) {
    return this.property.createHistoricalContract(id, dto);
  }

  @Roles('ADMIN')
  @Delete('rooms/:roomId/contracts/:contractId')
  deleteRoomContract(@Param('roomId') roomId: string, @Param('contractId') contractId: string) {
    return this.property.deleteRoomContract(roomId, contractId);
  }
}

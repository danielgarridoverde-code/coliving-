import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ResidencyService } from './residency.service';
import { Roles } from '../../common/auth/roles.decorator';
import { CreateResidentDto } from './dto/create-resident.dto';
import { EditResidentDto } from './dto/edit-resident.dto';
import { CreateEmergencyContactDto, UpdateEmergencyContactDto } from './dto/emergency-contact.dto';
import { UploadResidentDocumentDto } from './dto/document.dto';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';

@Controller('api/v1/residents')
export class ResidencyController {
  constructor(private readonly residency: ResidencyService) {}

  /** Onboards a new resident (creates the user account + residents record). */
  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreateResidentDto) {
    return this.residency.createResident(dto);
  }

  /** Full roster with contact info — admin-facing only. */
  @Get()
  @Roles('ADMIN')
  list(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('property_id') propertyId?: string,
    @Query('archived') archived?: string,
  ) {
    return this.residency.listResidents(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0, propertyId, archived === 'true');
  }

  /** Self-service "Expediente" for the resident portal — resolves the caller's own resident record. */
  @Get('me')
  @Roles('RESIDENT')
  getOwnProfile() {
    return this.residency.getOwnProfile();
  }

  @Get('search')
  @Roles('ADMIN')
  searchResidents(@Query('q') q: string) {
    return this.residency.searchResidents(q ?? '');
  }

  /** Event timeline — OPERATIONAL events visible to ADMIN/RESIDENT; all events to OWNER. */
  @Get(':id/timeline')
  @Roles('ADMIN', 'RESIDENT')
  getTimeline(@Param('id') id: string) {
    return this.residency.getTimeline(id);
  }

  /** "Expediente" aggregate — ADMIN can view any resident; RESIDENT only their own (enforced in service). */
  @Get(':id')
  @Roles('ADMIN', 'RESIDENT')
  getProfile(@Param('id') id: string) {
    return this.residency.getProfile(id);
  }

  /** Edits contact-info/profile fields only (first/last name, email, phone, birthday). */
  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: EditResidentDto) {
    return this.residency.updateResident(id, dto);
  }

  /** Ad-hoc room (re)assignment, outside the lease/contract-activation flow. */
  @Patch(':id/room')
  @Roles('ADMIN')
  assignRoom(@Param('id') id: string, @Body('room_id') roomId: string) {
    return this.residency.assignRoom(id, roomId);
  }

  /** Administrative suspension (ACTIVE -> SUSPENDED). Does not affect lease/move-out. */
  @Patch(':id/deactivate')
  @Roles('ADMIN')
  deactivate(@Param('id') id: string) {
    return this.residency.deactivateResident(id);
  }

  /** Reverses an administrative suspension (SUSPENDED -> ACTIVE). */
  @Patch(':id/reactivate')
  @Roles('ADMIN')
  reactivate(@Param('id') id: string) {
    return this.residency.reactivateResident(id);
  }

  /** Archive (soft-delete): removes from the roster + frees the room, keeps history. */
  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.residency.deleteResident(id);
  }

  /** Restore an archived resident back to the roster. */
  @Patch(':id/restore')
  @Roles('ADMIN')
  restore(@Param('id') id: string) {
    return this.residency.restoreResident(id);
  }

  /** Emergency contacts — ADMIN any resident; RESIDENT own only (enforced in service). */
  @Get(':id/emergency-contacts')
  @Roles('ADMIN', 'RESIDENT')
  listEmergencyContacts(@Param('id') id: string) {
    return this.residency.listEmergencyContacts(id);
  }

  @Post(':id/emergency-contacts')
  @Roles('ADMIN', 'RESIDENT')
  createEmergencyContact(@Param('id') id: string, @Body() dto: CreateEmergencyContactDto) {
    return this.residency.createEmergencyContact(id, dto);
  }

  @Patch(':id/emergency-contacts/:contactId')
  @Roles('ADMIN', 'RESIDENT')
  updateEmergencyContact(@Param('id') id: string, @Param('contactId') contactId: string, @Body() dto: UpdateEmergencyContactDto) {
    return this.residency.updateEmergencyContact(id, contactId, dto);
  }

  @Delete(':id/emergency-contacts/:contactId')
  @Roles('ADMIN', 'RESIDENT')
  deleteEmergencyContact(@Param('id') id: string, @Param('contactId') contactId: string) {
    return this.residency.deleteEmergencyContact(id, contactId);
  }

  /** Documents — ADMIN any resident; RESIDENT own only, INTERNAL-category hidden from RESIDENT (enforced in service). */
  @Get(':id/documents')
  @Roles('ADMIN', 'RESIDENT')
  listDocuments(@Param('id') id: string) {
    return this.residency.listDocuments(id);
  }

  @Post(':id/documents')
  @Roles('ADMIN', 'RESIDENT')
  uploadDocument(@Param('id') id: string, @Body() dto: UploadResidentDocumentDto) {
    return this.residency.uploadDocument(id, dto);
  }

  /** Vehicles — ADMIN any resident; RESIDENT own only (enforced in service). */
  @Get(':id/vehicles')
  @Roles('ADMIN', 'RESIDENT')
  listVehicles(@Param('id') id: string) {
    return this.residency.listVehicles(id);
  }

  @Post(':id/vehicles')
  @Roles('ADMIN', 'RESIDENT')
  createVehicle(@Param('id') id: string, @Body() dto: CreateVehicleDto) {
    return this.residency.createVehicle(id, dto);
  }

  @Patch(':id/vehicles/:vehicleId')
  @Roles('ADMIN', 'RESIDENT')
  updateVehicle(@Param('id') id: string, @Param('vehicleId') vehicleId: string, @Body() dto: UpdateVehicleDto) {
    return this.residency.updateVehicle(id, vehicleId, dto);
  }

  @Delete(':id/vehicles/:vehicleId')
  @Roles('ADMIN', 'RESIDENT')
  deleteVehicle(@Param('id') id: string, @Param('vehicleId') vehicleId: string) {
    return this.residency.deleteVehicle(id, vehicleId);
  }
}

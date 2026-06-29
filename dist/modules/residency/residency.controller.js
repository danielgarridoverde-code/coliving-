"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResidencyController = void 0;
const common_1 = require("@nestjs/common");
const residency_service_1 = require("./residency.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const create_resident_dto_1 = require("./dto/create-resident.dto");
const edit_resident_dto_1 = require("./dto/edit-resident.dto");
const emergency_contact_dto_1 = require("./dto/emergency-contact.dto");
const document_dto_1 = require("./dto/document.dto");
const vehicle_dto_1 = require("./dto/vehicle.dto");
let ResidencyController = class ResidencyController {
    constructor(residency) {
        this.residency = residency;
    }
    /** Onboards a new resident (creates the user account + residents record). */
    create(dto) {
        return this.residency.createResident(dto);
    }
    /** Full roster with contact info — admin-facing only. */
    list(status, limit, offset, propertyId) {
        return this.residency.listResidents(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0, propertyId);
    }
    /** Self-service "Expediente" for the resident portal — resolves the caller's own resident record. */
    getOwnProfile() {
        return this.residency.getOwnProfile();
    }
    searchResidents(q) {
        return this.residency.searchResidents(q ?? '');
    }
    /** Event timeline — OPERATIONAL events visible to ADMIN/RESIDENT; all events to OWNER. */
    getTimeline(id) {
        return this.residency.getTimeline(id);
    }
    /** "Expediente" aggregate — ADMIN can view any resident; RESIDENT only their own (enforced in service). */
    getProfile(id) {
        return this.residency.getProfile(id);
    }
    /** Edits contact-info/profile fields only (first/last name, email, phone, birthday). */
    update(id, dto) {
        return this.residency.updateResident(id, dto);
    }
    /** Ad-hoc room (re)assignment, outside the lease/contract-activation flow. */
    assignRoom(id, roomId) {
        return this.residency.assignRoom(id, roomId);
    }
    /** Administrative suspension (ACTIVE -> SUSPENDED). Does not affect lease/move-out. */
    deactivate(id) {
        return this.residency.deactivateResident(id);
    }
    /** Reverses an administrative suspension (SUSPENDED -> ACTIVE). */
    reactivate(id) {
        return this.residency.reactivateResident(id);
    }
    /** Emergency contacts — ADMIN any resident; RESIDENT own only (enforced in service). */
    listEmergencyContacts(id) {
        return this.residency.listEmergencyContacts(id);
    }
    createEmergencyContact(id, dto) {
        return this.residency.createEmergencyContact(id, dto);
    }
    updateEmergencyContact(id, contactId, dto) {
        return this.residency.updateEmergencyContact(id, contactId, dto);
    }
    deleteEmergencyContact(id, contactId) {
        return this.residency.deleteEmergencyContact(id, contactId);
    }
    /** Documents — ADMIN any resident; RESIDENT own only, INTERNAL-category hidden from RESIDENT (enforced in service). */
    listDocuments(id) {
        return this.residency.listDocuments(id);
    }
    uploadDocument(id, dto) {
        return this.residency.uploadDocument(id, dto);
    }
    /** Vehicles — ADMIN any resident; RESIDENT own only (enforced in service). */
    listVehicles(id) {
        return this.residency.listVehicles(id);
    }
    createVehicle(id, dto) {
        return this.residency.createVehicle(id, dto);
    }
    updateVehicle(id, vehicleId, dto) {
        return this.residency.updateVehicle(id, vehicleId, dto);
    }
    deleteVehicle(id, vehicleId) {
        return this.residency.deleteVehicle(id, vehicleId);
    }
};
exports.ResidencyController = ResidencyController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_resident_dto_1.CreateResidentDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __param(3, (0, common_1.Query)('property_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, roles_decorator_1.Roles)('RESIDENT'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "getOwnProfile", null);
__decorate([
    (0, common_1.Get)('search'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('q')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "searchResidents", null);
__decorate([
    (0, common_1.Get)(':id/timeline'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "getTimeline", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "getProfile", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, edit_resident_dto_1.EditResidentDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "update", null);
__decorate([
    (0, common_1.Patch)(':id/room'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('room_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "assignRoom", null);
__decorate([
    (0, common_1.Patch)(':id/deactivate'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "deactivate", null);
__decorate([
    (0, common_1.Patch)(':id/reactivate'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "reactivate", null);
__decorate([
    (0, common_1.Get)(':id/emergency-contacts'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "listEmergencyContacts", null);
__decorate([
    (0, common_1.Post)(':id/emergency-contacts'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, emergency_contact_dto_1.CreateEmergencyContactDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "createEmergencyContact", null);
__decorate([
    (0, common_1.Patch)(':id/emergency-contacts/:contactId'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('contactId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, emergency_contact_dto_1.UpdateEmergencyContactDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "updateEmergencyContact", null);
__decorate([
    (0, common_1.Delete)(':id/emergency-contacts/:contactId'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('contactId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "deleteEmergencyContact", null);
__decorate([
    (0, common_1.Get)(':id/documents'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "listDocuments", null);
__decorate([
    (0, common_1.Post)(':id/documents'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, document_dto_1.UploadResidentDocumentDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "uploadDocument", null);
__decorate([
    (0, common_1.Get)(':id/vehicles'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "listVehicles", null);
__decorate([
    (0, common_1.Post)(':id/vehicles'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, vehicle_dto_1.CreateVehicleDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "createVehicle", null);
__decorate([
    (0, common_1.Patch)(':id/vehicles/:vehicleId'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('vehicleId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, vehicle_dto_1.UpdateVehicleDto]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "updateVehicle", null);
__decorate([
    (0, common_1.Delete)(':id/vehicles/:vehicleId'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('vehicleId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ResidencyController.prototype, "deleteVehicle", null);
exports.ResidencyController = ResidencyController = __decorate([
    (0, common_1.Controller)('api/v1/residents'),
    __metadata("design:paramtypes", [residency_service_1.ResidencyService])
], ResidencyController);
//# sourceMappingURL=residency.controller.js.map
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
exports.AmenitiesController = void 0;
const common_1 = require("@nestjs/common");
const amenities_service_1 = require("./amenities.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const create_amenity_dto_1 = require("./dto/create-amenity.dto");
const update_amenity_dto_1 = require("./dto/update-amenity.dto");
const create_day_booking_dto_1 = require("./dto/create-day-booking.dto");
const set_restriction_dto_1 = require("./dto/set-restriction.dto");
let AmenitiesController = class AmenitiesController {
    constructor(amenities) {
        this.amenities = amenities;
    }
    list(propertyId) {
        return this.amenities.listAmenities(propertyId);
    }
    create(dto) {
        return this.amenities.createAmenity(dto);
    }
    update(id, dto) {
        return this.amenities.updateAmenity(id, dto);
    }
    remove(id) {
        return this.amenities.deleteAmenity(id);
    }
    listBookings(id, date, month) {
        return this.amenities.listBookings(id, date, month);
    }
    createBooking(id, dto) {
        return this.amenities.createDayBooking(id, dto);
    }
    updateBooking(id, bookingId, status) {
        return this.amenities.updateBookingStatus(id, bookingId, status);
    }
    cancelBooking(id, bookingId) {
        return this.amenities.cancelBooking(id, bookingId);
    }
    listRestrictions(id) {
        return this.amenities.listRestrictions(id);
    }
    setRestriction(id, dto) {
        return this.amenities.setRestriction(id, dto);
    }
    removeRestriction(id, restrictionId) {
        return this.amenities.removeRestriction(id, restrictionId);
    }
};
exports.AmenitiesController = AmenitiesController;
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Query)('property_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_amenity_dto_1.CreateAmenityDto]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_amenity_dto_1.UpdateAmenityDto]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "remove", null);
__decorate([
    (0, common_1.Get)(':id/bookings'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('date')),
    __param(2, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "listBookings", null);
__decorate([
    (0, common_1.Post)(':id/bookings'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_day_booking_dto_1.CreateDayBookingDto]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "createBooking", null);
__decorate([
    (0, common_1.Patch)(':id/bookings/:bookingId'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('bookingId')),
    __param(2, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "updateBooking", null);
__decorate([
    (0, common_1.Delete)(':id/bookings/:bookingId'),
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('bookingId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "cancelBooking", null);
__decorate([
    (0, common_1.Get)(':id/restrictions'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "listRestrictions", null);
__decorate([
    (0, common_1.Post)(':id/restrictions'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, set_restriction_dto_1.SetRestrictionDto]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "setRestriction", null);
__decorate([
    (0, common_1.Delete)(':id/restrictions/:restrictionId'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('restrictionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], AmenitiesController.prototype, "removeRestriction", null);
exports.AmenitiesController = AmenitiesController = __decorate([
    (0, common_1.Controller)('api/v1/amenities'),
    __metadata("design:paramtypes", [amenities_service_1.AmenitiesService])
], AmenitiesController);
//# sourceMappingURL=amenities.controller.js.map
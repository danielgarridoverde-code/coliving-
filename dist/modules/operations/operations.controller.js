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
exports.OperationsController = void 0;
const common_1 = require("@nestjs/common");
const operations_service_1 = require("./operations.service");
const create_ticket_dto_1 = require("./dto/create-ticket.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let OperationsController = class OperationsController {
    constructor(operations) {
        this.operations = operations;
    }
    createTicket(dto) {
        return this.operations.createTicket(dto);
    }
    listTickets(status, propertyId, limit, offset, roomId) {
        return this.operations.listTickets(status, propertyId, limit ? Number(limit) : 50, offset ? Number(offset) : 0, roomId);
    }
    setTicketStatus(id, status) {
        return this.operations.setTicketStatus(id, status);
    }
    listMaintenanceOrders(status, roomId) {
        return this.operations.listMaintenanceOrders(status, roomId);
    }
    createMaintenanceOrder(id, dto) {
        return this.operations.createMaintenanceOrder(id, dto);
    }
    completeMaintenanceOrder(id) {
        return this.operations.completeMaintenanceOrder(id);
    }
};
exports.OperationsController = OperationsController;
__decorate([
    (0, common_1.Post)('tickets'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_ticket_dto_1.CreateTicketDto]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "createTicket", null);
__decorate([
    (0, common_1.Get)('tickets'),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('property_id')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('offset')),
    __param(4, (0, common_1.Query)('room_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "listTickets", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('tickets/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "setTicketStatus", null);
__decorate([
    (0, common_1.Get)('maintenance-orders'),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('room_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "listMaintenanceOrders", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('tickets/:id/maintenance-orders'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "createMaintenanceOrder", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('maintenance-orders/:id/complete'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], OperationsController.prototype, "completeMaintenanceOrder", null);
exports.OperationsController = OperationsController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [operations_service_1.OperationsService])
], OperationsController);
//# sourceMappingURL=operations.controller.js.map
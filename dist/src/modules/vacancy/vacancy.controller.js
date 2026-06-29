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
exports.VacancyController = void 0;
const common_1 = require("@nestjs/common");
const vacancy_service_1 = require("./vacancy.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let VacancyController = class VacancyController {
    constructor(vacancy) {
        this.vacancy = vacancy;
    }
    list(status, type) {
        return this.vacancy.list(status, type);
    }
    inviteCandidates(id, topN) {
        return this.vacancy.inviteCandidates(id, topN);
    }
    reserveRoom(id, prospectId) {
        return this.vacancy.reserveRoom(id, prospectId);
    }
};
exports.VacancyController = VacancyController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], VacancyController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(':id/invite-candidates'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('top_n')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], VacancyController.prototype, "inviteCandidates", null);
__decorate([
    (0, common_1.Post)(':id/reserve'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('prospect_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], VacancyController.prototype, "reserveRoom", null);
exports.VacancyController = VacancyController = __decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('api/v1/vacancies'),
    __metadata("design:paramtypes", [vacancy_service_1.VacancyService])
], VacancyController);
//# sourceMappingURL=vacancy.controller.js.map
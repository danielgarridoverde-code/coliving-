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
exports.AcquisitionsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const fs_1 = require("fs");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const acquisitions_service_1 = require("./acquisitions.service");
const acquisitions_dto_1 = require("./dto/acquisitions.dto");
let AcquisitionsController = class AcquisitionsController {
    constructor(svc) {
        this.svc = svc;
    }
    // ─── Acquisitions ──────────────────────────────────────────────────────────
    list() { return this.svc.listAcquisitions(); }
    get(id) { return this.svc.getAcquisition(id); }
    create(dto) { return this.svc.createAcquisition(dto); }
    update(id, dto) {
        return this.svc.updateAcquisition(id, dto);
    }
    remove(id) { return this.svc.deleteAcquisition(id); }
    // ─── Sub-sections ─────────────────────────────────────────────────────────
    upsertFinancing(id, dto) {
        return this.svc.upsertFinancing(id, dto);
    }
    upsertUtilities(id, dto) {
        return this.svc.upsertUtilities(id, dto);
    }
    upsertOpex(id, dto) {
        return this.svc.upsertOpex(id, dto);
    }
    upsertMobileHomePark(id, dto) {
        return this.svc.upsertMobileHomePark(id, dto);
    }
    upsertLearning(id, dto) {
        return this.svc.upsertLearning(id, dto);
    }
    // ─── Inspection Zones ─────────────────────────────────────────────────────
    createZone(id, dto) {
        return this.svc.createZone(id, dto);
    }
    deleteZone(zoneId) { return this.svc.deleteZone(zoneId); }
    // ─── Inspection Items ─────────────────────────────────────────────────────
    createItem(zoneId, dto) {
        return this.svc.createItem(zoneId, dto);
    }
    updateItem(itemId, dto) {
        return this.svc.updateItem(itemId, dto);
    }
    deleteItem(itemId) { return this.svc.deleteItem(itemId); }
    // ─── Photo upload ─────────────────────────────────────────────────────────
    uploadPhotos(id, files) {
        const urls = (files || []).map(f => `/uploads/acquisitions/${id}/${f.filename}`);
        return { urls };
    }
    // ─── Contractors ──────────────────────────────────────────────────────────
    listContractors() { return this.svc.listContractors(); }
    createContractor(dto) { return this.svc.createContractor(dto); }
    updateContractor(id, dto) {
        return this.svc.updateContractor(id, dto);
    }
    deleteContractor(id) { return this.svc.deleteContractor(id); }
    // ─── Quote Requests ────────────────────────────────────────────────────────
    createQuote(id, dto) {
        return this.svc.createQuoteRequest(id, dto);
    }
    updateQuote(requestId, dto) {
        return this.svc.updateQuoteRequest(requestId, dto);
    }
};
exports.AcquisitionsController = AcquisitionsController;
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "list", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "get", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [acquisitions_dto_1.CreateAcquisitionDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpdateAcquisitionDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "remove", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/financing'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpsertFinancingDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "upsertFinancing", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/utilities'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpsertUtilitiesDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "upsertUtilities", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/opex'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpsertOpexDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "upsertOpex", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/mobile-home-park'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpsertMobileHomeParkDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "upsertMobileHomePark", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/learning'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpsertLearningDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "upsertLearning", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(':id/zones'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.CreateInspectionZoneDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "createZone", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Delete)(':id/zones/:zoneId'),
    __param(0, (0, common_1.Param)('zoneId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "deleteZone", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(':id/zones/:zoneId/items'),
    __param(0, (0, common_1.Param)('zoneId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.CreateInspectionItemDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "createItem", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/zones/:zoneId/items/:itemId'),
    __param(0, (0, common_1.Param)('itemId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpdateInspectionItemDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "updateItem", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Delete)(':id/zones/:zoneId/items/:itemId'),
    __param(0, (0, common_1.Param)('itemId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "deleteItem", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(':id/photos'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 10, {
        storage: (0, multer_1.diskStorage)({
            destination: (req, _file, cb) => {
                const dir = `uploads/acquisitions/${req.params.id}`;
                (0, fs_1.mkdirSync)(dir, { recursive: true });
                cb(null, dir);
            },
            filename: (_req, file, cb) => {
                cb(null, `${Date.now()}${(0, path_1.extname)(file.originalname)}`);
            },
        }),
        fileFilter: (_req, file, cb) => {
            cb(null, /\.(jpg|jpeg|png|webp|heic)$/i.test(file.originalname));
        },
        limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    })),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "uploadPhotos", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)('contractors/list'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "listContractors", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)('contractors'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [acquisitions_dto_1.CreateContractorDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "createContractor", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)('contractors/:contractorId'),
    __param(0, (0, common_1.Param)('contractorId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpdateContractorDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "updateContractor", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Delete)('contractors/:contractorId'),
    __param(0, (0, common_1.Param)('contractorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "deleteContractor", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(':id/quotes'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.CreateQuoteRequestDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "createQuote", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Patch)(':id/quotes/:requestId'),
    __param(0, (0, common_1.Param)('requestId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, acquisitions_dto_1.UpdateQuoteRequestDto]),
    __metadata("design:returntype", void 0)
], AcquisitionsController.prototype, "updateQuote", null);
exports.AcquisitionsController = AcquisitionsController = __decorate([
    (0, common_1.Controller)('api/v1/acquisitions'),
    __metadata("design:paramtypes", [acquisitions_service_1.AcquisitionsService])
], AcquisitionsController);
//# sourceMappingURL=acquisitions.controller.js.map
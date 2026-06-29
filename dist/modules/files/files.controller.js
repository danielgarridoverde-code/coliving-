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
exports.FilesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const fs_1 = require("fs");
const files_service_1 = require("./files.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let FilesController = class FilesController {
    constructor(files) {
        this.files = files;
    }
    // ─── Register a file by URL (manual) ───────────────────────────────────────
    upload(dto) {
        return this.files.upload(dto);
    }
    // ─── Multipart file upload ──────────────────────────────────────────────────
    async uploadFile(entityType, entityId, file) {
        if (!file)
            throw new Error('No file received or file type not allowed (pdf, jpg, png, doc, docx)');
        const fileUrl = `/uploads/${entityType.toLowerCase()}/${entityId}/${file.filename}`;
        return this.files.upload({
            entity_type: entityType.toUpperCase(),
            entity_id: entityId,
            file_name: file.originalname,
            file_url: fileUrl,
            file_type: (0, path_1.extname)(file.originalname).replace('.', '').toLowerCase(),
        });
    }
    // ─── List files by entity ───────────────────────────────────────────────────
    list(entityType, entityId) {
        return this.files.list(entityType, entityId);
    }
};
exports.FilesController = FilesController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FilesController.prototype, "upload", null);
__decorate([
    (0, common_1.Post)('upload/:entity_type/:entity_id'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: (req, _file, cb) => {
                const etype = String(req.params.entity_type).toLowerCase();
                const eid = String(req.params.entity_id);
                const dir = (0, path_1.join)(process.cwd(), 'uploads', etype, eid);
                (0, fs_1.mkdirSync)(dir, { recursive: true });
                cb(null, dir);
            },
            filename: (_req, file, cb) => {
                const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
                cb(null, `${Date.now()}_${safe}`);
            },
        }),
        fileFilter: (_req, file, cb) => {
            const allowed = /\.(pdf|jpg|jpeg|png|webp|doc|docx)$/i;
            cb(null, allowed.test(file.originalname));
        },
        limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
    })),
    __param(0, (0, common_1.Param)('entity_type')),
    __param(1, (0, common_1.Param)('entity_id')),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], FilesController.prototype, "uploadFile", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('entity_type')),
    __param(1, (0, common_1.Query)('entity_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FilesController.prototype, "list", null);
exports.FilesController = FilesController = __decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('api/v1/files'),
    __metadata("design:paramtypes", [files_service_1.FilesService])
], FilesController);
//# sourceMappingURL=files.controller.js.map
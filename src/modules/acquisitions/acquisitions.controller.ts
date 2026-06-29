import {
  Controller, Get, Post, Put, Patch, Delete,
  Body, Param, UploadedFiles, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { mkdirSync } from 'fs';
import { Roles } from '../../common/auth/roles.decorator';
import { AcquisitionsService } from './acquisitions.service';
import {
  CreateAcquisitionDto, UpdateAcquisitionDto,
  UpsertFinancingDto, UpsertUtilitiesDto, UpsertOpexDto,
  UpsertMobileHomeParkDto,
  CreateInspectionZoneDto, CreateInspectionItemDto, UpdateInspectionItemDto,
  CreateContractorDto, UpdateContractorDto,
  CreateQuoteRequestDto, UpdateQuoteRequestDto,
  UpsertLearningDto,
} from './dto/acquisitions.dto';

@Controller('api/v1/acquisitions')
export class AcquisitionsController {
  constructor(private readonly svc: AcquisitionsService) {}

  // ─── Acquisitions ──────────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Get()
  list() { return this.svc.listAcquisitions(); }

  @Roles('OWNER','ADMIN')
  @Get(':id')
  get(@Param('id') id: string) { return this.svc.getAcquisition(id); }

  @Roles('OWNER','ADMIN')
  @Post()
  create(@Body() dto: CreateAcquisitionDto) { return this.svc.createAcquisition(dto); }

  @Roles('OWNER','ADMIN')
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAcquisitionDto) {
    return this.svc.updateAcquisition(id, dto);
  }

  @Roles('OWNER')
  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.deleteAcquisition(id); }

  // ─── Sub-sections ─────────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Patch(':id/financing')
  upsertFinancing(@Param('id') id: string, @Body() dto: UpsertFinancingDto) {
    return this.svc.upsertFinancing(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/utilities')
  upsertUtilities(@Param('id') id: string, @Body() dto: UpsertUtilitiesDto) {
    return this.svc.upsertUtilities(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/opex')
  upsertOpex(@Param('id') id: string, @Body() dto: UpsertOpexDto) {
    return this.svc.upsertOpex(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/mobile-home-park')
  upsertMobileHomePark(@Param('id') id: string, @Body() dto: UpsertMobileHomeParkDto) {
    return this.svc.upsertMobileHomePark(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/learning')
  upsertLearning(@Param('id') id: string, @Body() dto: UpsertLearningDto) {
    return this.svc.upsertLearning(id, dto);
  }

  // ─── Inspection Zones ─────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Post(':id/zones')
  createZone(@Param('id') id: string, @Body() dto: CreateInspectionZoneDto) {
    return this.svc.createZone(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Delete(':id/zones/:zoneId')
  deleteZone(@Param('zoneId') zoneId: string) { return this.svc.deleteZone(zoneId); }

  // ─── Inspection Items ─────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Post(':id/zones/:zoneId/items')
  createItem(@Param('zoneId') zoneId: string, @Body() dto: CreateInspectionItemDto) {
    return this.svc.createItem(zoneId, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/zones/:zoneId/items/:itemId')
  updateItem(@Param('itemId') itemId: string, @Body() dto: UpdateInspectionItemDto) {
    return this.svc.updateItem(itemId, dto);
  }

  @Roles('OWNER','ADMIN')
  @Delete(':id/zones/:zoneId/items/:itemId')
  deleteItem(@Param('itemId') itemId: string) { return this.svc.deleteItem(itemId); }

  // ─── Photo upload ─────────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Post(':id/photos')
  @UseInterceptors(FilesInterceptor('files', 10, {
    storage: diskStorage({
      destination: (req, _file, cb) => {
        const dir = `uploads/acquisitions/${req.params.id}`;
        mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (_req, file, cb) => {
        cb(null, `${Date.now()}${extname(file.originalname)}`);
      },
    }),
    fileFilter: (_req, file, cb) => {
      cb(null, /\.(jpg|jpeg|png|webp|heic)$/i.test(file.originalname));
    },
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  }))
  uploadPhotos(@Param('id') id: string, @UploadedFiles() files: Express.Multer.File[]) {
    const urls = (files || []).map(f => `/uploads/acquisitions/${id}/${f.filename}`);
    return { urls };
  }

  // ─── Contractors ──────────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Get('contractors/list')
  listContractors() { return this.svc.listContractors(); }

  @Roles('OWNER','ADMIN')
  @Post('contractors')
  createContractor(@Body() dto: CreateContractorDto) { return this.svc.createContractor(dto); }

  @Roles('OWNER','ADMIN')
  @Patch('contractors/:contractorId')
  updateContractor(@Param('contractorId') id: string, @Body() dto: UpdateContractorDto) {
    return this.svc.updateContractor(id, dto);
  }

  @Roles('OWNER')
  @Delete('contractors/:contractorId')
  deleteContractor(@Param('contractorId') id: string) { return this.svc.deleteContractor(id); }

  // ─── Quote Requests ────────────────────────────────────────────────────────
  @Roles('OWNER','ADMIN')
  @Post(':id/quotes')
  createQuote(@Param('id') id: string, @Body() dto: CreateQuoteRequestDto) {
    return this.svc.createQuoteRequest(id, dto);
  }

  @Roles('OWNER','ADMIN')
  @Patch(':id/quotes/:requestId')
  updateQuote(@Param('requestId') requestId: string, @Body() dto: UpdateQuoteRequestDto) {
    return this.svc.updateQuoteRequest(requestId, dto);
  }
}

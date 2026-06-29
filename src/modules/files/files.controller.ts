import { Body, Controller, Get, Param, Post, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { FilesService } from './files.service';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN')
@Controller('api/v1/files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  // ─── Register a file by URL (manual) ───────────────────────────────────────
  @Post()
  upload(@Body() dto: { entity_type: string; entity_id: string; file_name?: string; file_url: string; file_type?: string }) {
    return this.files.upload(dto);
  }

  // ─── Multipart file upload ──────────────────────────────────────────────────
  @Post('upload/:entity_type/:entity_id')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: (req, _file, cb) => {
        const etype = String(req.params.entity_type).toLowerCase();
        const eid = String(req.params.entity_id);
        const dir = join(process.cwd(), 'uploads', etype, eid);
        mkdirSync(dir, { recursive: true });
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
  }))
  async uploadFile(
    @Param('entity_type') entityType: string,
    @Param('entity_id') entityId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new Error('No file received or file type not allowed (pdf, jpg, png, doc, docx)');
    const fileUrl = `/uploads/${entityType.toLowerCase()}/${entityId}/${file.filename}`;
    return this.files.upload({
      entity_type: entityType.toUpperCase(),
      entity_id: entityId,
      file_name: file.originalname,
      file_url: fileUrl,
      file_type: extname(file.originalname).replace('.', '').toLowerCase(),
    });
  }

  // ─── List files by entity ───────────────────────────────────────────────────
  @Get()
  list(@Query('entity_type') entityType: string, @Query('entity_id') entityId: string) {
    return this.files.list(entityType, entityId);
  }
}

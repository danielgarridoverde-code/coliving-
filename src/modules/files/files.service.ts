import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

interface UploadFileDto {
  entity_type: string;
  entity_id: string;
  file_name?: string;
  file_url: string;
  file_type?: string;
  category?: string;
}

@Injectable()
export class FilesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
  ) {}

  upload(dto: UploadFileDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO files (company_id, entity_type, entity_id, file_name, file_url, file_type, category, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [this.tenant.companyId, dto.entity_type, dto.entity_id, dto.file_name ?? null, dto.file_url, dto.file_type ?? null, dto.category ?? null, this.tenant.userId],
      );
      return rows[0];
    });
  }

  list(entityType: string, entityId: string, excludeCategories: string[] = []) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM files WHERE entity_type=$1 AND entity_id=$2
           AND ($3::text[] IS NULL OR category IS NULL OR NOT (category = ANY($3::text[])))
         ORDER BY uploaded_at DESC`,
        [entityType, entityId, excludeCategories.length ? excludeCategories : null],
      );
      return rows;
    });
  }
}

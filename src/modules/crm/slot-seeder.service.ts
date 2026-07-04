import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SystemDatabaseService } from '../../common/database/system-database.service';

@Injectable()
export class SlotSeederService implements OnModuleInit {
  private readonly logger = new Logger(SlotSeederService.name);

  constructor(private readonly sys: SystemDatabaseService) {}

  async onModuleInit() {
    try {
      await this.sys.withSystemClient(async (client) => {
        const { rows: cos } = await client.query(
          'SELECT id FROM companies ORDER BY created_at ASC LIMIT 1',
        );
        if (!cos.length) return;
        const companyId = cos[0].id;

        // Clean stale/cancelled slots
        await client.query(
          `DELETE FROM visit_slots WHERE company_id=$1 AND (slot_datetime < now() OR status='CANCELLED')`,
          [companyId],
        );

        // Only seed if fewer than 5 future available slots exist
        const { rows: count } = await client.query(
          `SELECT COUNT(*) AS n FROM visit_slots WHERE company_id=$1 AND status='AVAILABLE' AND slot_datetime >= now()`,
          [companyId],
        );
        if (parseInt(count[0].n, 10) >= 5) return;

        // Seed 15 slots: next 3 weeks, 2 days/week, 3 times/day (10am, 2pm, 6pm CT)
        const offsets = [
          { days: 2, hours: 15 }, { days: 2, hours: 19 },
          { days: 3, hours: 15 }, { days: 3, hours: 19 }, { days: 3, hours: 23 },
          { days: 9, hours: 15 }, { days: 9, hours: 19 },
          { days: 10, hours: 15 }, { days: 10, hours: 19 }, { days: 10, hours: 23 },
          { days: 16, hours: 15 }, { days: 16, hours: 19 },
          { days: 17, hours: 15 }, { days: 17, hours: 19 }, { days: 17, hours: 23 },
        ];

        let inserted = 0;
        for (const { days, hours } of offsets) {
          try {
            await client.query(
              `INSERT INTO visit_slots (company_id, slot_datetime, duration_min, notes, status)
               VALUES ($1, now() + ($2 || ' days')::interval + ($3 || ' hours')::interval, 40, 'Visita guiada por la propiedad', 'AVAILABLE')
               ON CONFLICT DO NOTHING`,
              [companyId, days, hours],
            );
            inserted++;
          } catch (_) { /* skip duplicates */ }
        }

        if (inserted > 0) {
          this.logger.log(`Seeded ${inserted} visit slots for company ${companyId}`);
        }
      });
    } catch (e) {
      this.logger.warn(`Slot seeder skipped: ${(e as Error).message}`);
    }
  }
}

import { Injectable } from '@nestjs/common';
import { SystemDatabaseService } from '../../common/database/system-database.service';

@Injectable()
export class SlotSeederService {
  constructor(private readonly sys: SystemDatabaseService) {}
}

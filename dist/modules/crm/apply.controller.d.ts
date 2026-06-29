import { SystemDatabaseService } from '../../common/database/system-database.service';
import { ApplyProspectDto } from './dto/apply-prospect.dto';
export declare class ApplyController {
    private readonly sys;
    constructor(sys: SystemDatabaseService);
    apply(dto: ApplyProspectDto): Promise<any>;
}

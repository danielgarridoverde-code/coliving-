import { SharedResourcesService } from './shared-resources.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
export declare class SharedResourcesController {
    private readonly sharedResources;
    constructor(sharedResources: SharedResourcesService);
    create(dto: CreateReservationDto): Promise<any>;
    list(resourceId?: string): Promise<any[]>;
    cancel(id: string, reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW'): Promise<any>;
    equityScore(id: string): Promise<any[]>;
}

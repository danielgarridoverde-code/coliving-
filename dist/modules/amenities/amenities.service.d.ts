import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { CreateAmenityDto } from './dto/create-amenity.dto';
import { UpdateAmenityDto } from './dto/update-amenity.dto';
import { CreateDayBookingDto } from './dto/create-day-booking.dto';
import { SetRestrictionDto } from './dto/set-restriction.dto';
export declare class AmenitiesService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    private ownResidentId;
    private ownPropertyId;
    listAmenities(propertyId?: string): Promise<any[]>;
    createAmenity(dto: CreateAmenityDto): Promise<any>;
    updateAmenity(id: string, dto: UpdateAmenityDto): Promise<any>;
    deleteAmenity(id: string): Promise<any>;
    listBookings(amenityId: string, date?: string, month?: string): Promise<any[]>;
    createDayBooking(amenityId: string, dto: CreateDayBookingDto): Promise<any>;
    updateBookingStatus(amenityId: string, bookingId: string, status: string): Promise<any>;
    cancelBooking(amenityId: string, bookingId: string): Promise<any>;
    listRestrictions(amenityId: string): Promise<any[]>;
    setRestriction(amenityId: string, dto: SetRestrictionDto): Promise<any>;
    removeRestriction(amenityId: string, restrictionId: string): Promise<any>;
}

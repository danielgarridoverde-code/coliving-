import { AmenitiesService } from './amenities.service';
import { CreateAmenityDto } from './dto/create-amenity.dto';
import { UpdateAmenityDto } from './dto/update-amenity.dto';
import { CreateDayBookingDto } from './dto/create-day-booking.dto';
import { SetRestrictionDto } from './dto/set-restriction.dto';
export declare class AmenitiesController {
    private readonly amenities;
    constructor(amenities: AmenitiesService);
    list(propertyId?: string): Promise<any[]>;
    create(dto: CreateAmenityDto): Promise<any>;
    update(id: string, dto: UpdateAmenityDto): Promise<any>;
    remove(id: string): Promise<any>;
    listBookings(id: string, date?: string, month?: string): Promise<any[]>;
    createBooking(id: string, dto: CreateDayBookingDto): Promise<any>;
    updateBooking(id: string, bookingId: string, status: string): Promise<any>;
    cancelBooking(id: string, bookingId: string): Promise<any>;
    listRestrictions(id: string): Promise<any[]>;
    setRestriction(id: string, dto: SetRestrictionDto): Promise<any>;
    removeRestriction(id: string, restrictionId: string): Promise<any>;
}

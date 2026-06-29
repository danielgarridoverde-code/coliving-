import { ResidencyService } from './residency.service';
import { CreateResidentDto } from './dto/create-resident.dto';
import { EditResidentDto } from './dto/edit-resident.dto';
import { CreateEmergencyContactDto, UpdateEmergencyContactDto } from './dto/emergency-contact.dto';
import { UploadResidentDocumentDto } from './dto/document.dto';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';
export declare class ResidencyController {
    private readonly residency;
    constructor(residency: ResidencyService);
    /** Onboards a new resident (creates the user account + residents record). */
    create(dto: CreateResidentDto): Promise<{
        user: any;
        resident: any;
    }>;
    /** Full roster with contact info — admin-facing only. */
    list(status?: string, limit?: string, offset?: string, propertyId?: string): Promise<{
        data: any[];
        total: number;
    }>;
    /** Self-service "Expediente" for the resident portal — resolves the caller's own resident record. */
    getOwnProfile(): Promise<{
        resident: any;
        contracts: any[];
        payment_obligations: any[];
        payments: any[];
        penalties: any[];
        tickets: any[];
        referral_visits: any[];
        renewal_processes: any[];
    }>;
    searchResidents(q: string): Promise<any[]>;
    /** Event timeline — OPERATIONAL events visible to ADMIN/RESIDENT; all events to OWNER. */
    getTimeline(id: string): Promise<any[]>;
    /** "Expediente" aggregate — ADMIN can view any resident; RESIDENT only their own (enforced in service). */
    getProfile(id: string): Promise<{
        resident: any;
        contracts: any[];
        payment_obligations: any[];
        payments: any[];
        penalties: any[];
        tickets: any[];
        referral_visits: any[];
        renewal_processes: any[];
    }>;
    /** Edits contact-info/profile fields only (first/last name, email, phone, birthday). */
    update(id: string, dto: EditResidentDto): Promise<any>;
    /** Ad-hoc room (re)assignment, outside the lease/contract-activation flow. */
    assignRoom(id: string, roomId: string): Promise<{
        resident_id: string;
        room_id: string;
        previous_room_id: any;
    }>;
    /** Administrative suspension (ACTIVE -> SUSPENDED). Does not affect lease/move-out. */
    deactivate(id: string): Promise<any>;
    /** Reverses an administrative suspension (SUSPENDED -> ACTIVE). */
    reactivate(id: string): Promise<any>;
    /** Emergency contacts — ADMIN any resident; RESIDENT own only (enforced in service). */
    listEmergencyContacts(id: string): Promise<any[]>;
    createEmergencyContact(id: string, dto: CreateEmergencyContactDto): Promise<any>;
    updateEmergencyContact(id: string, contactId: string, dto: UpdateEmergencyContactDto): Promise<any>;
    deleteEmergencyContact(id: string, contactId: string): Promise<{
        id: string;
    }>;
    /** Documents — ADMIN any resident; RESIDENT own only, INTERNAL-category hidden from RESIDENT (enforced in service). */
    listDocuments(id: string): Promise<any[]>;
    uploadDocument(id: string, dto: UploadResidentDocumentDto): Promise<any>;
    /** Vehicles — ADMIN any resident; RESIDENT own only (enforced in service). */
    listVehicles(id: string): Promise<any[]>;
    createVehicle(id: string, dto: CreateVehicleDto): Promise<any>;
    updateVehicle(id: string, vehicleId: string, dto: UpdateVehicleDto): Promise<any>;
    deleteVehicle(id: string, vehicleId: string): Promise<{
        id: string;
    }>;
}

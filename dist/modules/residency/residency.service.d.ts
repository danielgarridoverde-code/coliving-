import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateResidentDto } from './dto/create-resident.dto';
import { EditResidentDto } from './dto/edit-resident.dto';
import { CreateEmergencyContactDto, UpdateEmergencyContactDto } from './dto/emergency-contact.dto';
import { UploadResidentDocumentDto } from './dto/document.dto';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';
import { FilesService } from '../files/files.service';
import { AuditService } from '../audit/audit.service';
export declare class ResidencyService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    private readonly files;
    private readonly audit;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus, files: FilesService, audit: AuditService);
    /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
    private ownResidentId;
    /** ADMIN may access any resident's records; RESIDENT only their own. */
    private assertResidentAccess;
    /**
     * Onboards a new resident: creates the `users` row (role RESIDENT) and the
     * matching `residents` row in one transaction. Status starts at PROSPECT —
     * CONTRACT_ACTIVATED moves it to ACTIVE and assigns the room (see
     * ResidencyListeners.onContractActivated). Use assignRoom() for ad-hoc
     * room moves outside the lease flow.
     */
    createResident(dto: CreateResidentDto): Promise<{
        user: any;
        resident: any;
    }>;
    /**
     * Edits resident-owned profile fields only. Does NOT touch `status`,
     * `room_id`, `move_in_date`/`move_out_date` (owned by the lease/checkout
     * lifecycle and #3/#4/#5), nor `username`/`role`/account `status`
     * (Identity's domain).
     */
    updateResident(residentId: string, dto: EditResidentDto): Promise<any>;
    /**
     * Administrative suspension (ACTIVE -> SUSPENDED). Distinct from EGRESSED,
     * which is owned exclusively by the lease checkout flow
     * (see ResidencyListeners.onCheckOutCompleted) — suspension does not
     * affect move-out dates or room occupancy.
     */
    deactivateResident(residentId: string): Promise<any>;
    /** Reverses an administrative suspension (SUSPENDED -> ACTIVE). */
    reactivateResident(residentId: string): Promise<any>;
    /** Ad-hoc room (re)assignment — frees the previous room and marks the new one OCCUPIED. */
    assignRoom(residentId: string, roomId: string): Promise<{
        resident_id: string;
        room_id: string;
        previous_room_id: any;
    }>;
    /** Resident roster for the Residents List screen. */
    listResidents(status?: string, limit?: number, offset?: number, propertyId?: string): Promise<{
        data: any[];
        total: number;
    }>;
    /**
     * "Expediente" — full read-only aggregate for a resident, used by the
     * UI's resident detail page. No writes happen here.
     */
    getProfile(residentId: string): Promise<{
        resident: any;
        contracts: any[];
        payment_obligations: any[];
        payments: any[];
        penalties: any[];
        tickets: any[];
        referral_visits: any[];
        renewal_processes: any[];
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
    /** Emergency contacts — ADMIN any resident, RESIDENT own only (capability #7). */
    listEmergencyContacts(residentId: string): Promise<any[]>;
    createEmergencyContact(residentId: string, dto: CreateEmergencyContactDto): Promise<any>;
    updateEmergencyContact(residentId: string, contactId: string, dto: UpdateEmergencyContactDto): Promise<any>;
    deleteEmergencyContact(residentId: string, contactId: string): Promise<{
        id: string;
    }>;
    /**
     * Documents — ADMIN any resident, RESIDENT own only (capability #8). Thin
     * wrapper over FilesService with entity_type/entity_id hardcoded server-side
     * (never client-supplied) to keep this a narrow, resident-scoped surface
     * over the otherwise-polymorphic `files` table.
     * INTERNAL-category documents are ADMIN-only and excluded from RESIDENT's view.
     */
    listDocuments(residentId: string): Promise<any[]>;
    uploadDocument(residentId: string, dto: UploadResidentDocumentDto): Promise<any>;
    /** Vehicles — ADMIN any resident, RESIDENT own only (capability #6). */
    listVehicles(residentId: string): Promise<any[]>;
    createVehicle(residentId: string, dto: CreateVehicleDto): Promise<any>;
    updateVehicle(residentId: string, vehicleId: string, dto: UpdateVehicleDto): Promise<any>;
    deleteVehicle(residentId: string, vehicleId: string): Promise<{
        id: string;
    }>;
    /** Resident event timeline — OPERATIONAL events for ADMIN/RESIDENT; all events for OWNER. */
    getTimeline(residentId: string): Promise<any[]>;
    searchResidents(q: string): Promise<any[]>;
}

import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { EmailService } from '../../common/email/email.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { CreateResourceBookingDto } from './dto/create-resource-booking.dto';

interface KitchenBlock { id: string; startH: number; startM: number; endH: number; endM: number }
interface LaundryBlock { id: string; startH: number; startM: number; endH: number; endM: number }

/**
 * Horario canónico de bloques.
 * COCINA: 6:00–10:00 AM es LIBRE para desayunar (no se reserva).
 *         Desde las 10:00 AM hay bloques de 1h30m — TODOS iguales (sin PRIME).
 *         La franja PICO (todos trabajan y llegan ~3:00 PM) va de 15:00 a 23:30:
 *         5 bloques de noche para 5 personas.
 * LAVANDERÍA: 5 bloques de 2h30m (8:00 AM – 8:30 PM). Máx 2 cargas/semana.
 *
 * Arbitraje JUSTO y auto-ajustable (5 personas, 1 cocina, todas cocinan de noche):
 *  - 1 CENA por persona por día (cualquier turno con start ≥ 18:00) → todos cenan.
 *  - MEJOR hora 18:00–20:00 repartida por gate FAIR: le toca a quien menos la ha
 *    tenido (semana móvil 7d; desempate por histórico, nunca por rapidez). El tally
 *    incluye NO_SHOW → no-showear la prime NO resetea tu posición (anti-gaming).
 *  - Anti-acaparamiento general: máximo KITCHEN_MAX_UPCOMING turnos FUTUROS a la vez.
 *  - El turno "extendido" (2 bloques) también respeta el gate FAIR de la prime.
 *  - Turno liberado → se re-ofrece a todos (notificación). No se desperdicia.
 */
const KITCHEN_BLOCKS: KitchenBlock[] = [
  { id: 'k0', startH: 10, startM: 0,  endH: 11, endM: 30 },
  { id: 'k1', startH: 11, startM: 30, endH: 13, endM: 0  },
  { id: 'k2', startH: 13, startM: 0,  endH: 14, endM: 30 },
  { id: 'k3', startH: 14, startM: 30, endH: 16, endM: 0  },
  { id: 'k4', startH: 16, startM: 0,  endH: 17, endM: 30 },
  { id: 'k5', startH: 17, startM: 30, endH: 19, endM: 0  },
  { id: 'k6', startH: 19, startM: 0,  endH: 20, endM: 30 },
  { id: 'k7', startH: 20, startM: 30, endH: 22, endM: 0  },
  // La cocina cierra 10:30 PM. Último turno reservable 8:30–10:00 PM (deja 30 min
  // para limpiar antes del cierre). Desayuno libre 6–10 AM sin reservar.
];

const LAUNDRY_BLOCKS: LaundryBlock[] = [
  { id: 'l0', startH: 8,  startM: 0,  endH: 10, endM: 30 },
  { id: 'l1', startH: 10, startM: 30, endH: 13, endM: 0  },
  { id: 'l2', startH: 13, startM: 0,  endH: 15, endM: 30 },
  { id: 'l3', startH: 15, startM: 30, endH: 18, endM: 0  },
  { id: 'l4', startH: 18, startM: 0,  endH: 20, endM: 30 },
];

/** Lavandería: máx cargas por semana (calendario) por persona. */
const LAUNDRY_WEEKLY_CAP = 2;
/**
 * Anti-acaparamiento cocina: turnos FUTUROS reservados a la vez por persona.
 * Validado (sim-abuso.js): sin tope un acaparador bloquea las 3 semanas del
 * horizonte; con tope su bloqueo queda acotado al valor exacto y los legítimos
 * cenan igual (~75%, sin afectación) para cualquier tope 2..6. Se fija en 3:
 * permite planear (incluso un turno "extendido" = 2 bloques + 1 más) sin acaparar.
 */
const KITCHEN_MAX_UPCOMING = 3;
/**
 * Reparto justo de la MEJOR hora (auto-ajustable, mismo criterio en cocina y
 * lavandería): solo tomas la mejor hora si tu conteo de los últimos 7 días es el
 * MÍNIMO del grupo activo; entre empatados desempata el histórico (life), NUNCA la
 * rapidez. El tally cuenta RESERVED/ACTIVE **y NO_SHOW** — así no-showear la mejor
 * hora NO resetea tu posición (cierra el gaming del no-show). CANCELLED/RELEASED no
 * cuentan: liberar a tiempo es buen comportamiento y no debe penalizar.
 */
const FAIR_COUNT_STATUSES = ['RESERVED', 'ACTIVE', 'NO_SHOW'];
/** Cocina: la mejor hora es 18:00–20:00 (bloque k6 = 19:00). */
const KITCHEN_PRIME_LO = 18;
const KITCHEN_PRIME_HI = 20;
/** Cocina: a partir de esta hora un turno cuenta como CENA (1 cena/persona/día). */
const KITCHEN_DINNER_START_H = 18;
/** Lavandería: la mejor hora es la única franja tras el trabajo (l4 = 18:00–20:30). */
const LAUNDRY_PRIME_H = 18;

function pad(n: number) { return String(n).padStart(2, '0'); }
function blockTimes(date: string, b: { startH: number; startM: number; endH: number; endM: number }) {
  return {
    start: `${date}T${pad(b.startH)}:${pad(b.startM)}:00`,
    end:   `${date}T${pad(b.endH)}:${pad(b.endM)}:00`,
  };
}
function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as { code: string }).code === '23505';
}

@Injectable()
export class SharedResourcesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
  ) {}

  private async sendBookingEmail(
    client: import('pg').PoolClient,
    residentId: string,
    resource: string,
    date: string,
    blockLabel: string,
  ) {
    try {
      const { rows } = await client.query(
        `SELECT u.email, u.first_name FROM residents r JOIN users u ON u.id=r.user_id WHERE r.id=$1`,
        [residentId],
      );
      if (rows[0]?.email) {
        const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('es-US', { weekday: 'long', month: 'long', day: 'numeric' });
        await this.email.send({
          to: rows[0].email,
          subject: `LoLô — Reserva confirmada: ${resource}`,
          html: this.email.bookingConfirmHtml({
            firstName: rows[0].first_name ?? 'Residente',
            resource,
            date: dateLabel,
            block: blockLabel,
          }),
        });
      }
    } catch { /* non-blocking */ }
  }

  private actor() { return { user_id: this.tenant.userId, role: this.tenant.role }; }

  private async ownResidentId(client: import('pg').PoolClient): Promise<string | null> {
    const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
    return rows[0]?.id ?? null;
  }

  private async partnerResidentId(client: import('pg').PoolClient, residentId: string): Promise<string | null> {
    const { rows } = await client.query(`SELECT partner_resident_id FROM residents WHERE id=$1`, [residentId]);
    return rows[0]?.partner_resident_id ?? null;
  }

  private async bumpEquity(client: import('pg').PoolClient, residentId: string, resourceType: string, isPremium: boolean) {
    const col = isPremium ? 'premium_count' : 'normal_count';
    await client.query(
      `INSERT INTO equity_scores (resident_id, resource_type, ${col}) VALUES ($1,$2,1)
       ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${col} = equity_scores.${col} + 1, updated_at=now()`,
      [residentId, resourceType],
    );
  }

  // ── Generic reservation (admin tooling / PARKING / GYM etc.) ─────────────

  async createReservation(dto: CreateReservationDto) {
    return this.db.withTenantClient(async (client) => {
      let residentId = dto.resident_id;
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (!ownId) throw new NotFoundException('No resident record for this user');
        residentId = ownId;
      }
      const { rows: resourceRows } = await client.query(`SELECT * FROM shared_resources WHERE id=$1`, [dto.resource_id]);
      const resource = resourceRows[0];
      if (!resource) throw new NotFoundException('Shared resource not found');

      let reservation;
      try {
        const { rows } = await client.query(
          `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status)
           VALUES ($1,$2,$3,$4,$5,$6,'RESERVED') RETURNING *`,
          [this.tenant.companyId, dto.resource_id, residentId, dto.start_time, dto.end_time, dto.is_premium ?? false],
        );
        reservation = rows[0];
      } catch (err: unknown) {
        if (isUniqueViolation(err)) throw new ConflictException('This slot is already reserved');
        throw err;
      }

      await this.bumpEquity(client, residentId!, resource.type, reservation.is_premium);
      await this.bus.publish(
        DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
        { resident_id: residentId },
        { reservation_id: reservation.id, resource_id: dto.resource_id, start_time: dto.start_time, end_time: dto.end_time, is_premium: reservation.is_premium },
      );
      return reservation;
    });
  }

  // ── Kitchen / Laundry fairness engine ────────────────────────────────────

  async createBooking(dto: CreateResourceBookingDto) {
    return this.db.withTenantClient(async (client) => {
      let residentId = dto.resident_id;
      if (this.tenant.role === 'RESIDENT' || !residentId) {
        const ownId = await this.ownResidentId(client);
        if (!ownId) throw new NotFoundException('No resident record for this user');
        residentId = this.tenant.role === 'RESIDENT' ? ownId : (residentId ?? ownId);
      }

      const { rows: resourceRows } = await client.query(
        `SELECT * FROM shared_resources WHERE company_id=$1 AND type=$2`,
        [this.tenant.companyId, dto.resource_type],
      );
      const resource = resourceRows[0];
      if (!resource) throw new NotFoundException('Shared resource not configured for this property');

      if (dto.resource_type === 'KITCHEN') {
        return this.bookKitchen(client, resource, residentId!, dto.date, dto.block_id, !!dto.extended);
      }
      return this.bookLaundry(client, resource, residentId!, dto.date, dto.block_id, !!dto.extended);
    });
  }

  // ── Resource access management ────────────────────────────────────────────

  async getResidentResourceAccess(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, allowed_resources FROM residents WHERE id=$1 AND company_id=$2`,
        [residentId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Resident not found');
      return { resident_id: residentId, allowed_resources: rows[0].allowed_resources ?? [] };
    });
  }

  async updateResidentResourceAccess(residentId: string, allowedResources: string[]) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE residents SET allowed_resources=$1 WHERE id=$2 AND company_id=$3 RETURNING id, allowed_resources`,
        [allowedResources, residentId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Resident not found');
      return { resident_id: residentId, allowed_resources: rows[0].allowed_resources };
    });
  }

  private async checkResourceAccess(client: import('pg').PoolClient, residentId: string, resourceType: string) {
    const { rows } = await client.query(
      `SELECT allowed_resources FROM residents WHERE id=$1`,
      [residentId],
    );
    const allowed: string[] = rows[0]?.allowed_resources ?? ['KITCHEN', 'LAUNDRY', 'PARKING', 'GYM'];
    if (!allowed.includes(resourceType)) {
      throw new ForbiddenException(`No tienes acceso a ${resourceType === 'KITCHEN' ? 'la cocina' : 'la lavandería'}. Contacta al administrador.`);
    }
  }

  /**
   * Gate FAIR de la MEJOR hora (compartido cocina/lavandería). Devuelve `true` si
   * este residente PUEDE tomar la mejor hora [primeLo, primeHi) del recurso ahora
   * mismo: su conteo de los últimos 7 días es el mínimo del grupo ACTIVE con acceso,
   * y entre empatados en ese mínimo su histórico también es el mínimo. Nunca decide
   * por rapidez. El tally incluye NO_SHOW (FAIR_COUNT_STATUSES) para que no-showear
   * la mejor hora no resetee la posición. Si el residente no está en el grupo activo
   * o es el único, no aplica (devuelve true).
   */
  private async isBestHourAllowed(
    client: import('pg').PoolClient,
    resourceId: string,
    resourceType: 'KITCHEN' | 'LAUNDRY',
    residentId: string,
    primeLo: number,
    primeHi: number,
  ): Promise<boolean> {
    const { rows: counts } = await client.query(
      `SELECT r.id AS resident_id,
              count(res.id) FILTER (
                WHERE res.start_time >= now() - interval '7 days'
              )::int AS week,
              count(res.id)::int AS life
         FROM residents r
         LEFT JOIN reservations res
           ON res.resident_id = r.id
          AND res.resource_id = $4
          AND res.status = ANY ($5)
          AND EXTRACT(HOUR FROM res.start_time) >= $2
          AND EXTRACT(HOUR FROM res.start_time) <  $3
        WHERE r.company_id = $1
          AND r.status = 'ACTIVE'
          AND (r.allowed_resources IS NULL OR $6 = ANY (r.allowed_resources))
        GROUP BY r.id`,
      [this.tenant.companyId, primeLo, primeHi, resourceId, FAIR_COUNT_STATUSES, resourceType],
    );
    const me = counts.find((c) => c.resident_id === residentId);
    if (!me || counts.length <= 1) return true; // solo/edge: no bloquear aquí
    const minWeek = Math.min(...counts.map((c) => c.week));
    const tierLifeMin = Math.min(
      ...counts.filter((c) => c.week === minWeek).map((c) => c.life),
    );
    return !(me.week > minWeek || me.life > tierLifeMin);
  }

  private async bookKitchen(
    client: import('pg').PoolClient,
    resource: { id: string; type: string },
    residentId: string,
    date: string,
    blockId: string,
    extended: boolean,
  ) {
    await this.checkResourceAccess(client, residentId, 'KITCHEN');
    const block = KITCHEN_BLOCKS.find((b) => b.id === blockId);
    if (!block) throw new NotFoundException('Invalid kitchen block');
    if (date < new Date().toISOString().slice(0, 10)) throw new ConflictException('No puedes reservar en fechas pasadas.');

    // ── ANTI-ACAPARAMIENTO: máx KITCHEN_MAX_UPCOMING reservas FUTURAS a la vez ──
    // Antes la constante existía pero NO se aplicaba → alguien podía reservar la
    // cena de decenas de días y bloquear el calendario. Simulación (sim-abuso.js):
    // sin tope un acaparador bloquea las 3 semanas del horizonte; con tope queda
    // acotado y los residentes legítimos cenan igual (~75%, sin afectación).
    {
      const { rows: up } = await client.query(
        `SELECT count(*)::int AS n FROM reservations
           WHERE resource_id=$1 AND resident_id=$2 AND status IN ('RESERVED','ACTIVE') AND end_time > now()`,
        [resource.id, residentId],
      );
      if (up[0].n >= KITCHEN_MAX_UPCOMING) {
        throw new ConflictException(`Ya tienes ${up[0].n} turnos de cocina reservados a futuro (máx ${KITCHEN_MAX_UPCOMING}). Usa o libera alguno antes de reservar otro — así nadie acapara el calendario.`);
      }
    }

    // ── 1 CENA por persona por día (cualquier turno con start ≥ 18:00) ────────
    // Garantiza que todos alcanzan a cenar; el resto del día es libre (desayuno
    // libre 6–10 AM; turnos de día sin tope). El tope cuenta reservas vivas del día.
    if (block.startH >= KITCHEN_DINNER_START_H) {
      const { rows: dinnerRows } = await client.query(
        `SELECT 1 FROM reservations
           WHERE resource_id=$1 AND resident_id=$2 AND status IN ('RESERVED','ACTIVE')
             AND start_time::date=$3::date AND EXTRACT(HOUR FROM start_time) >= $4`,
        [resource.id, residentId, date, KITCHEN_DINNER_START_H],
      );
      if (dinnerRows[0]) {
        throw new ConflictException('Ya tienes un turno de cena ese día. Es 1 cena por persona al día para que todos alcancen. Elige otro día o libera el tuyo.');
      }
    }

    // ── Reparto justo de la MEJOR hora (6–8 PM) — modelo FAIR, auto-ajustable ──
    // Validado por simulación (sim-perbooking.js / sim-noshow-gaming.js, 5 personas ·
    // 4 personalidades): reparte las buenas horas casi perfectamente (Gini ~0.001,
    // max/min ~1.0, 100% cenan) SIN premiar ni la viveza (reservar rapidísimo) ni la
    // pereza. La mejor hora le toca primero a quien MENOS la ha tenido y se AJUSTA
    // solo (semana móvil 7d; desempate por histórico, NUNCA por rapidez). Aplica IGUAL
    // el mismo día (una "excepción mismo día" premiaba la viveza: Gini 0.6). El tally
    // incluye NO_SHOW → no-showear la prime NO resetea la posición (anti-gaming: sim
    // muestra que sin ello un gamer captura las 140 primes y los demás cenan 0; con
    // ello queda acotado a su parte justa y los 5 reparten ~parejo). Nunca deja sin
    // cenar: si te frena la mejor hora, tomas otro bloque de noche (regla "1 cena/día").
    const isPrime = block.startH >= KITCHEN_PRIME_LO && block.startH < KITCHEN_PRIME_HI;
    if (isPrime) {
      const allowed = await this.isBestHourAllowed(
        client, resource.id, 'KITCHEN', residentId, KITCHEN_PRIME_LO, KITCHEN_PRIME_HI,
      );
      if (!allowed) {
        throw new ConflictException(
          'La mejor hora (6–8 PM) se reparte para que sea justa: le toca primero a quien menos la ha tenido. Como ya la tuviste más veces, ahora es el turno del resto — elige otro horario de noche (tu cena está garantizada igual).',
        );
      }
    }

    const { start, end } = blockTimes(date, block);
    let reservation;
    try {
      const { rows } = await client.query(
        `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id)
         VALUES ($1,$2,$3,$4,$5,false,'RESERVED',$6) RETURNING *`,
        [this.tenant.companyId, resource.id, residentId, start, end, blockId],
      );
      reservation = rows[0];
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Este turno ya fue reservado por otro residente.');
      throw err;
    }

    await this.bumpEquity(client, residentId, 'KITCHEN', false);
    await this.bus.publish(
      DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
      { resident_id: residentId },
      { reservation_id: reservation.id, resource_id: resource.id, start_time: start, end_time: end, is_premium: false },
    );

    const blockLabel = `${pad(block.startH)}:${pad(block.startM)} – ${pad(block.endH)}:${pad(block.endM)}`;
    this.sendBookingEmail(client, residentId, 'Cocina', date, blockLabel);
    await this.notifyTurnTaken(client, 'KITCHEN', residentId, start).catch(() => undefined);

    // Optional extension — book the next consecutive block (3h total). Silently skips if next is taken.
    let extension = null;
    if (extended) {
      const idx = KITCHEN_BLOCKS.findIndex((b) => b.id === blockId);
      const nextBlock = KITCHEN_BLOCKS[idx + 1];
      // Anti-bypass: extender NO debe colarse a la mejor hora saltándose el gate
      // FAIR. Sin esto, reservar k5 (17:30) "extendido" agarra k6 (19:00, la prime)
      // sin pasar el reparto justo. Si el bloque siguiente es prime y este residente
      // no está habilitado, se omite la extensión (queda el turno simple; no es error).
      const nextIsPrime = !!nextBlock && nextBlock.startH >= KITCHEN_PRIME_LO && nextBlock.startH < KITCHEN_PRIME_HI;
      const nextPrimeOk = !nextIsPrime || await this.isBestHourAllowed(
        client, resource.id, 'KITCHEN', residentId, KITCHEN_PRIME_LO, KITCHEN_PRIME_HI,
      );
      if (nextBlock && nextPrimeOk) {
        const { start: ns, end: ne } = blockTimes(date, nextBlock);
        try {
          const { rows } = await client.query(
            `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count, paired_reservation_id)
             VALUES ($1,$2,$3,$4,$5,$6,'RESERVED',$7,0,$8) RETURNING *`,
            [this.tenant.companyId, resource.id, residentId, ns, ne, false, nextBlock.id, reservation.id],
          );
          extension = rows[0];
          await client.query(`UPDATE reservations SET paired_reservation_id=$1 WHERE id=$2`, [extension.id, reservation.id]);
        } catch (err) {
          if (!isUniqueViolation(err)) throw err;
          // Next block taken by another resident — keep single block, matching front-end fallback.
        }
      }
    }

    return { ...reservation, extension };
  }

  private async bookLaundry(
    client: import('pg').PoolClient,
    resource: { id: string; type: string },
    residentId: string,
    date: string,
    blockId: string,
    extended: boolean,
  ) {
    await this.checkResourceAccess(client, residentId, 'LAUNDRY');
    const idx = LAUNDRY_BLOCKS.findIndex((b) => b.id === blockId);
    const block = LAUNDRY_BLOCKS[idx];
    if (!block) throw new NotFoundException('Invalid laundry block');
    if (date < new Date().toISOString().slice(0, 10)) throw new ConflictException('No puedes reservar en fechas pasadas.');

    const requestedLoads = extended ? 2 : 1;

    // Rule — max 4 loads per week
    const { rows: weekRows } = await client.query(
      `SELECT COALESCE(sum(load_count),0)::int AS n FROM reservations
         WHERE resource_id=$1 AND resident_id=$2 AND status IN ('RESERVED','ACTIVE')
           AND start_time >= date_trunc('week', $3::date) AND start_time < date_trunc('week', $3::date) + interval '7 days'`,
      [resource.id, residentId, date],
    );
    const used = weekRows[0].n;
    if (used + requestedLoads > LAUNDRY_WEEKLY_CAP) {
      throw new ConflictException(`Solo te quedan ${Math.max(0, LAUNDRY_WEEKLY_CAP - used)} carga(s) esta semana.`);
    }

    // ── Reparto justo de la MEJOR hora de lavar (l4, 18:00–20:30) ─────────────
    // l4 es la ÚNICA franja tras el trabajo → la "mejor hora". El cap 2/semana NO
    // la protege: la simulación (sim-laundry.js) muestra que un "vivo" que reserva
    // primero acapara l4 (max/min 2.3x). Con el mismo gate FAIR de la cocina
    // (sim-laundry-fair.js) el reparto de l4 baja a max/min ~1.01 SIN reducir las
    // cargas totales (todos siguen lavando sus 2). Aplica también al mismo día y el
    // tally incluye NO_SHOW (anti-gaming). Nunca impide lavar: si te frena l4, tomas
    // otro bloque libre del día.
    const isLaundryPrime = block.startH >= LAUNDRY_PRIME_H;
    if (isLaundryPrime) {
      const allowed = await this.isBestHourAllowed(
        client, resource.id, 'LAUNDRY', residentId, LAUNDRY_PRIME_H, 24,
      );
      if (!allowed) {
        throw new ConflictException(
          'La mejor hora para lavar (tarde/noche) se reparte parejo: le toca primero a quien menos la ha tenido. Elige otro bloque del día — tu cupo de lavado sigue disponible.',
        );
      }
    }

    // For 2-load booking, verify consecutive slot is free
    let nextBlock: LaundryBlock | undefined;
    if (extended) {
      nextBlock = LAUNDRY_BLOCKS[idx + 1];
      if (!nextBlock) throw new ConflictException('No hay bloque siguiente disponible para 2 cargas.');
      // Anti-bypass: si el bloque siguiente es la mejor hora (l4) y no estás
      // habilitado por el gate FAIR, no puedes agarrarla vía "extendido".
      const nextIsPrime = nextBlock.startH >= LAUNDRY_PRIME_H;
      if (nextIsPrime) {
        const okNext = await this.isBestHourAllowed(
          client, resource.id, 'LAUNDRY', residentId, LAUNDRY_PRIME_H, 24,
        );
        if (!okNext) {
          throw new ConflictException(
            'La mejor hora para lavar (tarde/noche) se reparte parejo: no puedes tomarla como bloque extendido ahora. Elige otro horario.',
          );
        }
      }
      const { rows: nb } = await client.query(
        `SELECT 1 FROM reservations WHERE resource_id=$1 AND status IN ('RESERVED','ACTIVE') AND block_id=$2 AND start_time::date=$3::date`,
        [resource.id, nextBlock.id, date],
      );
      if (nb[0]) throw new ConflictException('El siguiente bloque ya está reservado. Elige otro horario.');
    }

    const { start, end } = blockTimes(date, block);
    let reservation;
    try {
      const { rows } = await client.query(
        `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count)
         VALUES ($1,$2,$3,$4,$5,false,'RESERVED',$6,$7) RETURNING *`,
        [this.tenant.companyId, resource.id, residentId, start, end, blockId, requestedLoads],
      );
      reservation = rows[0];
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Este turno ya fue reservado por otro residente.');
      throw err;
    }

    await this.bumpEquity(client, residentId, 'LAUNDRY', false);
    await this.bus.publish(
      DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
      { resident_id: residentId },
      { reservation_id: reservation.id, resource_id: resource.id, start_time: start, end_time: end, is_premium: false },
    );

    const lndLabel = `${pad(block.startH)}:${pad(block.startM)} – ${pad(block.endH)}:${pad(block.endM)} · ${requestedLoads} carga(s)`;
    this.sendBookingEmail(client, residentId, 'Lavandería', date, lndLabel);
    await this.notifyTurnTaken(client, 'LAUNDRY', residentId, start).catch(() => undefined);

    let extension = null;
    if (extended && nextBlock) {
      const { start: ns, end: ne } = blockTimes(date, nextBlock);
      try {
        const { rows } = await client.query(
          `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count, paired_reservation_id)
           VALUES ($1,$2,$3,$4,$5,false,'RESERVED',$6,0,$7) RETURNING *`,
          [this.tenant.companyId, resource.id, residentId, ns, ne, nextBlock.id, reservation.id],
        );
        extension = rows[0];
        await client.query(`UPDATE reservations SET paired_reservation_id=$1 WHERE id=$2`, [extension.id, reservation.id]);
      } catch (err) {
        if (isUniqueViolation(err)) throw new ConflictException('El siguiente bloque ya fue reservado. Intenta de nuevo.');
        throw err;
      }
    }

    return { ...reservation, extension };
  }

  /** All active bookings for a resource type — all residents see the full shared calendar. */
  async listResourceBookings(resourceType: 'KITCHEN' | 'LAUNDRY', weekStart?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows: resourceRows } = await client.query(
        `SELECT id FROM shared_resources WHERE company_id=$1 AND type=$2`,
        [this.tenant.companyId, resourceType],
      );
      const resource = resourceRows[0];
      if (!resource) return [];

      const params: unknown[] = [resource.id];
      let where = `r.resource_id=$1 AND r.status IN ('RESERVED','ACTIVE')`;
      if (weekStart) {
        // El frontend envía el INICIO de semana (domingo). Usarlo como inicio
        // literal de la ventana de 7 días. NO usar date_trunc('week') porque en
        // Postgres la semana empieza en LUNES → desalinea la ventana y los turnos
        // del residente caen fuera del rango (no aparecían en "Mis turnos").
        params.push(weekStart);
        where += ` AND r.start_time >= $${params.length}::date AND r.start_time < $${params.length}::date + interval '7 days'`;
      }
      const { rows } = await client.query(
        `SELECT r.id, r.block_id, r.start_time, r.end_time, r.is_premium, r.load_count, r.resident_id, r.paired_reservation_id,
                u.first_name AS resident_first_name, rm.name AS room_name
           FROM reservations r
           JOIN residents res ON res.id = r.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rooms rm ON rm.id = res.room_id
          WHERE ${where}
          ORDER BY r.start_time ASC`,
        params,
      );
      return rows;
    });
  }

  // ── Cancel — cascades to paired extension block ───────────────────────────

  async cancelReservation(id: string, reason: 'CANCELLED' | 'RELEASED' | 'NO_SHOW' = 'CANCELLED') {
    return this.db.withTenantClient(async (client) => {
      const cancelled = await this.cancelOne(client, id, reason, true);

      // Cascade: cancel the linked block of a 2-block booking, in either direction.
      if (cancelled.paired_reservation_id) {
        await this.cancelOne(client, cancelled.paired_reservation_id, reason, false).catch(() => null);
      } else {
        const { rows } = await client.query(
          `SELECT id FROM reservations WHERE paired_reservation_id=$1 AND status IN ('RESERVED','ACTIVE')`,
          [id],
        );
        if (rows[0]) await this.cancelOne(client, rows[0].id, reason, false).catch(() => null);
      }

      return cancelled;
    });
  }

  private async cancelOne(
    client: import('pg').PoolClient,
    id: string,
    reason: 'CANCELLED' | 'RELEASED' | 'NO_SHOW',
    enforceOwnership: boolean,
  ) {
    if (enforceOwnership && this.tenant.role === 'RESIDENT') {
      if (reason !== 'CANCELLED') throw new ForbiddenException('Only an administrator can release or mark a reservation as no-show');
      const { rows: existing } = await client.query(`SELECT resident_id FROM reservations WHERE id=$1`, [id]);
      if (!existing[0]) throw new NotFoundException('Reservation not found');
      const ownId = await this.ownResidentId(client);
      if (existing[0].resident_id !== ownId) throw new ForbiddenException('Cannot cancel another resident\'s reservation');
    }

    const { rows } = await client.query(
      `UPDATE reservations SET status=$2 WHERE id=$1 RETURNING *`,
      [id, reason === 'NO_SHOW' ? 'NO_SHOW' : 'CANCELLED'],
    );
    const reservation = rows[0];
    if (!reservation) throw new NotFoundException('Reservation not found');

    const { rows: resourceRows } = await client.query(`SELECT type FROM shared_resources WHERE id=$1`, [reservation.resource_id]);
    const resourceType = resourceRows[0].type;

    const column = reason === 'NO_SHOW' ? 'no_shows' : reason === 'RELEASED' ? 'releases' : 'cancellations';
    await client.query(
      `INSERT INTO equity_scores (resident_id, resource_type, ${column}) VALUES ($1,$2,1)
       ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${column} = equity_scores.${column} + 1, updated_at=now()`,
      [reservation.resident_id, resourceType],
    );

    const event = reason === 'NO_SHOW' ? DomainEvent.NO_SHOW_RECORDED
      : reason === 'RELEASED'           ? DomainEvent.RESERVATION_RELEASED
                                        : DomainEvent.RESERVATION_CANCELLED;

    await this.bus.publish(event, this.tenant.companyId, this.actor(),
      { resident_id: reservation.resident_id },
      { reservation_id: reservation.id, resource_id: reservation.resource_id },
    );

    if (reason !== 'CANCELLED') {
      await this.bus.publish(DomainEvent.PREMIUM_SLOT_AVAILABLE, this.tenant.companyId,
        { user_id: null, role: 'SYSTEM' }, {},
        { resource_id: reservation.resource_id, slot_start: reservation.start_time, slot_end: reservation.end_time },
      );
    }

    // Turno liberado → avisar a todos que quedó disponible (cocina/lavandería).
    if ((resourceType === 'KITCHEN' || resourceType === 'LAUNDRY') && enforceOwnership) {
      await this.notifyTurnReleased(client, resourceType, reservation.start_time).catch(() => undefined);
    }

    return reservation;
  }

  // ── Notificaciones de turnos (cocina / lavandería) ────────────────────────

  /** Config de notificaciones de un tipo de recurso (con defaults si no existe). */
  private async settingsRow(client: import('pg').PoolClient, resourceType: string) {
    const { rows } = await client.query(
      `SELECT notify_enabled, minutes_before_start, minutes_before_end, notify_on_book, notify_on_release
         FROM resource_notification_settings WHERE company_id=$1 AND resource_type=$2`,
      [this.tenant.companyId, resourceType]);
    return rows[0] ?? { notify_enabled: true, minutes_before_start: 5, minutes_before_end: 5, notify_on_book: true, notify_on_release: true };
  }

  /** Notifica in-app a TODOS los residentes activos (menos el excluido). */
  private async notifyAllResidents(
    client: import('pg').PoolClient, title: string, message: string, type: string, excludeResidentId?: string | null,
  ) {
    const { rows: users } = await client.query(
      `SELECT u.id AS user_id, r.id AS resident_id
         FROM residents r JOIN users u ON u.id = r.user_id
        WHERE r.company_id=$1 AND r.status='ACTIVE' AND r.deleted_at IS NULL AND u.status='ACTIVE'`,
      [this.tenant.companyId]);
    for (const u of users) {
      if (excludeResidentId && u.resident_id === excludeResidentId) continue;
      await client.query(
        `INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
         VALUES ($1,$2,$3,$4,$5,'IN_APP','PENDING',now())`,
        [this.tenant.companyId, u.user_id, title, message, type]).catch(() => undefined);
    }
  }

  private esLabel(resourceType: string) { return resourceType === 'KITCHEN' ? 'Cocina' : resourceType === 'LAUNDRY' ? 'Lavandería' : resourceType; }

  private fmtTurn(startTime: string) {
    const d = new Date(startTime);
    return d.toLocaleString('es-US', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Chicago' });
  }

  /** Avisa a todos cuando alguien TOMA un turno (si la config lo permite). */
  private async notifyTurnTaken(client: import('pg').PoolClient, resourceType: string, residentId: string, startTime: string) {
    const s = await this.settingsRow(client, resourceType);
    if (!s.notify_enabled || !s.notify_on_book) return;
    const { rows: n } = await client.query(`SELECT u.first_name FROM residents r JOIN users u ON u.id=r.user_id WHERE r.id=$1`, [residentId]);
    const name = n[0]?.first_name ?? 'Un residente';
    await this.notifyAllResidents(client,
      `${this.esLabel(resourceType)} — turno tomado`,
      `${name} tomó el turno de ${this.esLabel(resourceType)} el ${this.fmtTurn(startTime)}.`,
      'RESOURCE_TURN_TAKEN', residentId);
  }

  /** Avisa a todos cuando alguien LIBERA un turno (si la config lo permite). */
  private async notifyTurnReleased(client: import('pg').PoolClient, resourceType: string, startTime: string) {
    const s = await this.settingsRow(client, resourceType);
    if (!s.notify_enabled || !s.notify_on_release) return;
    await this.notifyAllResidents(client,
      `${this.esLabel(resourceType)} — turno libre`,
      `Se liberó un turno de ${this.esLabel(resourceType)} el ${this.fmtTurn(startTime)}. ¡Está disponible para tomar!`,
      'RESOURCE_TURN_RELEASED', null);
  }

  /** Admin: leer la config de notificaciones de cocina y lavandería. */
  async getNotificationSettings() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT resource_type, notify_enabled, minutes_before_start, minutes_before_end, notify_on_book, notify_on_release
           FROM resource_notification_settings WHERE company_id=$1 ORDER BY resource_type`,
        [this.tenant.companyId]);
      return rows;
    });
  }

  /** Admin: editar la config (qué área notifica, cuánto antes de iniciar/terminar). */
  async updateNotificationSettings(resourceType: string, dto: {
    notify_enabled?: boolean; minutes_before_start?: number; minutes_before_end?: number;
    notify_on_book?: boolean; notify_on_release?: boolean;
  }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO resource_notification_settings
           (company_id, resource_type, notify_enabled, minutes_before_start, minutes_before_end, notify_on_book, notify_on_release)
         VALUES ($1,$2,COALESCE($3,true),COALESCE($4,5),COALESCE($5,5),COALESCE($6,true),COALESCE($7,true))
         ON CONFLICT (company_id, resource_type) DO UPDATE SET
           notify_enabled       = COALESCE($3, resource_notification_settings.notify_enabled),
           minutes_before_start = COALESCE($4, resource_notification_settings.minutes_before_start),
           minutes_before_end   = COALESCE($5, resource_notification_settings.minutes_before_end),
           notify_on_book       = COALESCE($6, resource_notification_settings.notify_on_book),
           notify_on_release    = COALESCE($7, resource_notification_settings.notify_on_release),
           updated_at = now()
         RETURNING *`,
        [this.tenant.companyId, resourceType, dto.notify_enabled ?? null, dto.minutes_before_start ?? null,
         dto.minutes_before_end ?? null, dto.notify_on_book ?? null, dto.notify_on_release ?? null]);
      return rows[0];
    });
  }

  /** Admin: marcar que la limpieza de un área ya fue hecha → notifica a todos. */
  async markCleaningDone(resourceType: string, notes?: string) {
    return this.db.withTenantClient(async (client) => {
      await client.query(
        `INSERT INTO resource_cleaning_log (company_id, resource_type, done_by, notes) VALUES ($1,$2,$3,$4)`,
        [this.tenant.companyId, resourceType, this.tenant.userId ?? null, notes ?? null]);
      await this.notifyAllResidents(client,
        `${this.esLabel(resourceType)} — limpieza realizada`,
        `La limpieza de ${this.esLabel(resourceType)} ya fue realizada${notes ? `: ${notes}` : ''}. ¡Lista para usar!`,
        'RESOURCE_CLEANED', null);
      return { ok: true };
    });
  }

  /** Sugerir turnos: devuelve los bloques LIBRES del día para ese recurso. */
  async suggestTurns(resourceType: 'KITCHEN' | 'LAUNDRY', date: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows: res } = await client.query(
        `SELECT id FROM shared_resources WHERE company_id=$1 AND type=$2 LIMIT 1`,
        [this.tenant.companyId, resourceType]);
      if (!res[0]) return { blocks: [] };
      const resourceId = res[0].id;
      const { rows: taken } = await client.query(
        `SELECT block_id FROM reservations WHERE resource_id=$1 AND status IN ('RESERVED','ACTIVE') AND start_time::date=$2::date`,
        [resourceId, date]);
      const takenSet = new Set(taken.map((t: { block_id: string }) => t.block_id));
      const blocks = resourceType === 'KITCHEN' ? KITCHEN_BLOCKS : LAUNDRY_BLOCKS;
      const free = blocks
        .filter(b => !takenSet.has(b.id))
        .map(b => ({
          block_id: b.id,
          label: `${pad(b.startH)}:${pad(b.startM)} – ${pad(b.endH)}:${pad(b.endM)}`,
          prime: false,
          ...blockTimes(date, b),
        }));
      return { blocks: free };
    });
  }

  // ── Equity + generic list ─────────────────────────────────────────────────

  getEquityScore(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) throw new ForbiddenException('Cannot view another resident\'s equity score');
      }
      const { rows } = await client.query(`SELECT * FROM equity_scores WHERE resident_id=$1`, [residentId]);
      return rows;
    });
  }

  listReservations(resourceId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`res.company_id=$${params.length}`);
      if (resourceId) { params.push(resourceId); clauses.push(`res.resource_id=$${params.length}`); }
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        params.push(ownId); clauses.push(`res.resident_id=$${params.length}`);
      }
      const { rows } = await client.query(
        `SELECT res.*, sr.name AS resource_name, sr.type AS resource_type, sr.property_id,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM reservations res
           JOIN shared_resources sr ON sr.id = res.resource_id
           JOIN residents r ON r.id = res.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE ${clauses.join(' AND ')}
          ORDER BY res.start_time DESC`,
        params,
      );
      return rows;
    });
  }
}

/**
 * Rich demo seed — populates a realistic coliving operation.
 * Safe to run multiple times (uses ON CONFLICT DO NOTHING / DO UPDATE).
 *
 * Creates:
 *   - 1 company + 1 OWNER + 1 ADMIN staff user
 *   - 1 property with 6 rooms (4 OCCUPIED, 2 AVAILABLE)
 *   - 4 resident portal users + 4 resident records
 *   - 4 contracts (3 ACTIVE, 1 SIGNED)
 *   - Deposits for each active contract
 *   - Payment obligations (PAID, PENDING, OVERDUE)
 *   - 1 recorded payment
 *   - 3 compliance rules + 2 warnings + 1 strike
 *   - 3 tickets (NEW, IN_PROGRESS, RESOLVED) + 1 maintenance order
 *   - 2 amenities (gym + rooftop)
 *   - 1 amenity booking
 *   - 2 prospects in CRM pipeline
 *   - 1 resident visit scheduled for tomorrow
 *
 * Login credentials (after seed):
 *   Admin/Owner:  username=admin        pin=1234
 *   Portal (María): username=maria.g    pin=2024
 */

const { Client } = require('pg');

const SYS = {
  host: '127.0.0.1',
  port: 5544,
  user: process.env.USER || 'danielgarridoverde',
  database: 'coliving',
};

// helpers
const iso = (d) => d.toISOString().slice(0, 10);
const addMonths = (base, n) => {
  const d = new Date(base);
  d.setMonth(d.getMonth() + n);
  return iso(d);
};
const subMonths = (base, n) => addMonths(base, -n);

async function main() {
  const c = new Client(SYS);
  await c.connect();
  await c.query('SET ROLE system_worker');

  const today = iso(new Date());

  // ── 1. Company — fixed UUID so idempotent across runs ──────────────────────
  const DEMO_COMPANY_ID = 'a1b2c3d4-0000-0000-0000-000000000001';

  // Deactivate ALL stale demo users (old seed runs without fixed UUID).
  // We can't delete users because audit_logs.user_id FK is immutable.
  // Instead: mark stale users as DELETED so login skips them.
  const { rows: stale } = await c.query(
    `SELECT id FROM companies WHERE name='Coliving Demo' AND id != $1`, [DEMO_COMPANY_ID]
  );
  for (const { id } of stale) {
    // Deactivate users so login won't pick them (ORDER BY last_login, created_at DESC
    // will still prefer fresh accounts, but DELETED status is a hard block)
    await c.query(`UPDATE users SET status='DELETED', deleted_at=now() WHERE company_id=$1 AND deleted_at IS NULL`, [id]);
    // Clean up transactional data (no FK issues after users are deactivated)
    const cleanups = [
      `DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=$1)`,
      `DELETE FROM notifications WHERE company_id=$1`,
      `DELETE FROM activities WHERE company_id=$1`,
      `DELETE FROM incomes WHERE company_id=$1`,
      `DELETE FROM payments WHERE company_id=$1`,
      `DELETE FROM payment_obligations WHERE company_id=$1`,
      `DELETE FROM deposits WHERE company_id=$1`,
      `DELETE FROM expenses WHERE company_id=$1`,
      `DELETE FROM penalties WHERE company_id=$1`,
      `DELETE FROM warnings WHERE company_id=$1`,
      `DELETE FROM rules WHERE company_id=$1`,
      `DELETE FROM resident_visits WHERE resident_id IN (SELECT id FROM residents WHERE company_id=$1)`,
      `DELETE FROM amenity_day_bookings WHERE company_id=$1`,
      `DELETE FROM maintenance_orders WHERE ticket_id IN (SELECT id FROM tickets WHERE company_id=$1)`,
      `DELETE FROM tickets WHERE company_id=$1`,
      `DELETE FROM reservations WHERE company_id=$1`,
      `DELETE FROM property_amenities WHERE company_id=$1`,
      `DELETE FROM shared_resources WHERE company_id=$1`,
      `DELETE FROM renewal_processes WHERE contract_id IN (SELECT id FROM contracts WHERE company_id=$1)`,
      `DELETE FROM contracts WHERE company_id=$1`,
      `DELETE FROM residents WHERE company_id=$1`,
      `DELETE FROM prospects WHERE company_id=$1`,
      `DELETE FROM rooms WHERE company_id=$1`,
      `DELETE FROM properties WHERE company_id=$1`,
    ];
    for (const sql of cleanups) {
      try { await c.query(sql, [id]); } catch (_) { /* skip FK conflicts */ }
    }
    console.log('Deactivated stale company:', id);
  }

  await c.query(`
    INSERT INTO companies (id, name, status)
    VALUES ($1, 'Coliving Demo', 'ACTIVE')
    ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, status=EXCLUDED.status
  `, [DEMO_COMPANY_ID]);
  const companyId = DEMO_COMPANY_ID;
  console.log('company_id:', companyId);

  // ── 2. Admin users ──────────────────────────────────────────────────────────
  const { rows: [owner] } = await c.query(`
    INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
    VALUES ($1,'admin','Daniel','Garrido','OWNER',crypt('1234',gen_salt('bf')),'ACTIVE')
    ON CONFLICT (company_id, username) DO UPDATE SET status='ACTIVE'
    RETURNING id
  `, [companyId]);
  const ownerId = owner.id;
  console.log('owner_id:', ownerId);

  const { rows: [staff] } = await c.query(`
    INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
    VALUES ($1,'staff.laura','Laura','Méndez','ADMIN',crypt('1234',gen_salt('bf')),'ACTIVE')
    ON CONFLICT (company_id, username) DO UPDATE SET status='ACTIVE'
    RETURNING id
  `, [companyId]);
  const staffId = staff.id;
  console.log('staff_id:', staffId);

  // ── 3. Property ─────────────────────────────────────────────────────────────
  const { rows: [prop] } = await c.query(`
    INSERT INTO properties (company_id, name, address, city, country)
    VALUES ($1,'Casa Laureles','Carrera 76 #39A-25','Medellín','Colombia')
    ON CONFLICT DO NOTHING
    RETURNING id
  `, [companyId]);
  let propId = prop?.id;
  if (!propId) {
    const r = await c.query(`SELECT id FROM properties WHERE company_id=$1 LIMIT 1`, [companyId]);
    propId = r.rows[0]?.id;
  }
  console.log('property_id:', propId);

  // ── 4. Rooms (6 total, 4 will be OCCUPIED after contracts) ─────────────────
  const roomDefs = [
    { name: 'Habitación 101', rent: 1200000, deposit: 1200000 },
    { name: 'Habitación 102', rent: 1350000, deposit: 1350000 },
    { name: 'Habitación 201', rent: 1100000, deposit: 1100000 },
    { name: 'Habitación 202', rent: 1450000, deposit: 1450000 },
    { name: 'Estudio A',      rent: 1600000, deposit: 1600000 },
    { name: 'Estudio B',      rent: 1600000, deposit: 1600000 },
  ];

  const rooms = [];
  for (const def of roomDefs) {
    const { rows: [r] } = await c.query(`
      INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, status)
      VALUES ($1,$2,$3,$4,$5,'AVAILABLE')
      ON CONFLICT DO NOTHING
      RETURNING id, name
    `, [companyId, propId, def.name, def.rent, def.deposit]);
    if (r) {
      rooms.push({ ...def, id: r.id });
    } else {
      const { rows: [ex] } = await c.query(`SELECT id FROM rooms WHERE property_id=$1 AND name=$2 LIMIT 1`, [propId, def.name]);
      rooms.push({ ...def, id: ex.id });
    }
  }
  console.log('rooms:', rooms.map(r => r.name).join(', '));

  // ── 5. Resident users + resident records ────────────────────────────────────
  const residentDefs = [
    { username: 'maria.g',   first: 'María',   last: 'García',    pin: '2024', room: rooms[0], moveIn: subMonths(today, 8) },
    { username: 'carlos.l',  first: 'Carlos',  last: 'López',     pin: '2024', room: rooms[1], moveIn: subMonths(today, 6) },
    { username: 'ana.r',     first: 'Ana',     last: 'Rodríguez', pin: '2024', room: rooms[2], moveIn: subMonths(today, 3) },
    { username: 'pedro.m',   first: 'Pedro',   last: 'Martínez',  pin: '2024', room: rooms[3], moveIn: addMonths(today, 0) },
  ];

  const residents = [];
  for (const def of residentDefs) {
    const { rows: [u] } = await c.query(`
      INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
      VALUES ($1,$2,$3,$4,'RESIDENT',crypt($5,gen_salt('bf')),'ACTIVE')
      ON CONFLICT (company_id, username) DO UPDATE SET status='ACTIVE'
      RETURNING id
    `, [companyId, def.username, def.first, def.last, def.pin]);

    const { rows: [res] } = await c.query(`
      INSERT INTO residents (company_id, user_id, room_id, status, move_in_date)
      VALUES ($1,$2,$3,'ACTIVE',$4)
      ON CONFLICT (user_id) DO UPDATE SET room_id=EXCLUDED.room_id, status='ACTIVE'
      RETURNING id
    `, [companyId, u.id, def.room.id, def.moveIn]);

    residents.push({ ...def, userId: u.id, residentId: res.id });
  }
  console.log('residents:', residents.map(r => `${r.first} ${r.last}`).join(', '));

  // ── 6. Mark occupied rooms ───────────────────────────────────────────────────
  for (const res of residents) {
    await c.query(`UPDATE rooms SET status='OCCUPIED' WHERE id=$1`, [res.room.id]);
  }

  // ── 7. Contracts ─────────────────────────────────────────────────────────────
  const contracts = [];
  const contractDefs = [
    { resident: residents[0], status: 'ACTIVE',  numMonths: 12, startOffset: -8 },
    { resident: residents[1], status: 'ACTIVE',  numMonths: 12, startOffset: -6 },
    { resident: residents[2], status: 'ACTIVE',  numMonths: 6,  startOffset: -3 },
    { resident: residents[3], status: 'SIGNED',  numMonths: 12, startOffset: 0  },
  ];

  for (let i = 0; i < contractDefs.length; i++) {
    const def = contractDefs[i];
    const startDate = addMonths(today, def.startOffset);
    const endDate = addMonths(startDate, def.numMonths);
    const num = `CON-2025-00${i + 1}`;

    const signedAt = ['ACTIVE', 'SIGNED'].includes(def.status) ? new Date(startDate).toISOString() : null;
    const { rows: [con] } = await c.query(`
      INSERT INTO contracts
        (company_id, contract_number, resident_id, room_id, property_id,
         start_date, end_date, monthly_rent, deposit_amount, status, signed_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (company_id, contract_number) DO UPDATE SET status=EXCLUDED.status
      RETURNING id, monthly_rent, deposit_amount
    `, [
      companyId, num,
      def.resident.residentId, def.resident.room.id, propId,
      startDate, endDate,
      def.resident.room.rent, def.resident.room.deposit,
      def.status, signedAt,
    ]);
    contracts.push({ ...def, contractId: con.id, monthlyRent: Number(con.monthly_rent), depositAmount: Number(con.deposit_amount) });
    console.log(`contract ${num}: ${def.status}`);
  }

  // ── 8. Deposits (active contracts only) ──────────────────────────────────────
  for (const con of contracts.filter(c => c.status === 'ACTIVE')) {
    await c.query(`
      INSERT INTO deposits (company_id, contract_id, resident_id, amount, status)
      VALUES ($1,$2,$3,$4,'PARTIAL')
      ON CONFLICT (contract_id) DO NOTHING
    `, [companyId, con.contractId, con.resident.residentId, con.depositAmount]);
  }
  console.log('deposits created');

  // ── 9. Payment obligations ────────────────────────────────────────────────────
  // For each active contract: 2 PAID months back + 1 PENDING current + 1 for Carlos OVERDUE
  for (const con of contracts.filter(c => c.status === 'ACTIVE')) {
    // 2 months ago: PAID
    const twoAgo = subMonths(today, 2);
    const { rows: [o1] } = await c.query(`
      INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, amount_paid, status, description)
      VALUES ($1,$2,$3,$4,$4,'PAID',$5)
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [companyId, con.contractId, twoAgo, con.monthlyRent, `Renta ${twoAgo.slice(0, 7)}`]);

    // 1 month ago: PAID (or OVERDUE for Carlos)
    const oneAgo = subMonths(today, 1);
    const status1 = con.resident.username === 'carlos.l' ? 'OVERDUE' : 'PAID';
    const amtPaid = status1 === 'PAID' ? con.monthlyRent : 0;
    await c.query(`
      INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, amount_paid, status, description)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT DO NOTHING
    `, [companyId, con.contractId, oneAgo, con.monthlyRent, amtPaid, status1, `Renta ${oneAgo.slice(0, 7)}`]);

    // Current month: PENDING
    await c.query(`
      INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, amount_paid, status, description)
      VALUES ($1,$2,$3,$4,0,'PENDING',$5)
      ON CONFLICT DO NOTHING
    `, [companyId, con.contractId, addMonths(today, 0).slice(0, 7) + '-05', con.monthlyRent, `Renta ${today.slice(0, 7)}`]);

    // Record payment for o1 (2 months ago)
    if (o1) {
      await c.query(`
        INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, status)
        VALUES ($1,$2,$3,$4,$5,$6,'TRANSFER','CONFIRMED')
        ON CONFLICT DO NOTHING
      `, [companyId, o1.id, con.contractId, con.resident.residentId, con.monthlyRent, twoAgo]);
    }
  }
  console.log('payment obligations created');

  // ── 10. Compliance rules ──────────────────────────────────────────────────────
  const ruleDefs = [
    { type: 'NOISE', description: 'No se permite ruido excesivo después de las 10pm.' },
    { type: 'CLEANLINESS', description: 'Mantener las áreas comunes limpias y ordenadas.' },
    { type: 'GUEST_POLICY', description: 'Los visitantes deben registrarse en recepción.' },
    { type: 'PAYMENT', description: 'El pago de renta debe realizarse antes del día 5 de cada mes.' },
    { type: 'SMOKING', description: 'Prohibido fumar en todas las áreas del inmueble.' },
  ];

  const rules = [];
  for (const def of ruleDefs) {
    const { rows: [r] } = await c.query(`
      INSERT INTO rules (company_id, type, description)
      VALUES ($1,$2,$3)
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [companyId, def.type, def.description]);
    if (r) rules.push({ ...def, ruleId: r.id });
    else {
      const { rows: [ex] } = await c.query(`SELECT id FROM rules WHERE company_id=$1 AND type=$2 LIMIT 1`, [companyId, def.type]);
      if (ex) rules.push({ ...def, ruleId: ex.id });
    }
  }
  console.log('rules:', rules.map(r => r.type).join(', '));

  // ── 11. Warnings ─────────────────────────────────────────────────────────────
  // María: level 1 warning (noise)
  if (rules.length > 0) {
    const noiseRule = rules.find(r => r.type === 'NOISE');
    const maria = residents[0];
    await c.query(`
      INSERT INTO warnings (company_id, resident_id, rule_id, level, description, issued_by, expires_at)
      VALUES ($1,$2,$3,1,'Queja de ruido en la noche del viernes',$4, NOW() + INTERVAL '30 days')
      ON CONFLICT DO NOTHING
    `, [companyId, maria.residentId, noiseRule?.ruleId ?? null, ownerId]);

    // Carlos: level 2 warning (payment late)
    const payRule = rules.find(r => r.type === 'PAYMENT');
    const carlos = residents[1];
    await c.query(`
      INSERT INTO warnings (company_id, resident_id, rule_id, level, description, issued_by, expires_at)
      VALUES ($1,$2,$3,2,'Pago de renta con 8 días de retraso',$4, NOW() + INTERVAL '60 days')
      ON CONFLICT DO NOTHING
    `, [companyId, carlos.residentId, payRule?.ruleId ?? null, ownerId]);
  }
  console.log('warnings created');

  // ── 12. Strike (Carlos) ───────────────────────────────────────────────────────
  const carlos = residents[1];
  const carlosContract = contracts.find(c => c.resident.username === 'carlos.l');
  await c.query(`
    INSERT INTO strikes (company_id, resident_id, contract_id, reason, issued_by)
    VALUES ($1,$2,$3,'Pago recurrente fuera de fecha sin aviso previo',$4)
    ON CONFLICT DO NOTHING
  `, [companyId, carlos.residentId, carlosContract?.contractId ?? null, ownerId]);
  console.log('strike created for Carlos');

  // ── 13. Tickets ───────────────────────────────────────────────────────────────
  const ticketDefs = [
    { resident: residents[0], category: 'DAMAGE_ROOM', status: 'NEW',         priority: 'HIGH',   desc: 'La llave de la habitación no abre correctamente, necesita cambio urgente.' },
    { resident: residents[1], category: 'HOT',         status: 'IN_PROGRESS', priority: 'MEDIUM', desc: 'El ventilador del cuarto no funciona desde hace 3 días.' },
    { resident: residents[2], category: 'BATHROOM',    status: 'RESOLVED',    priority: 'LOW',    desc: 'La ducha tardaba en calentar. Ya fue revisada por el técnico.' },
  ];

  const ticketIds = [];
  for (const def of ticketDefs) {
    const { rows: [t] } = await c.query(`
      INSERT INTO tickets (company_id, property_id, room_id, resident_id, category, priority, status, description)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [companyId, propId, def.resident.room.id, def.resident.residentId, def.category, def.priority, def.status, def.desc]);
    if (t) ticketIds.push(t.id);
  }
  console.log('tickets created:', ticketIds.length);

  // Maintenance order for the IN_PROGRESS ticket
  if (ticketIds.length >= 2) {
    await c.query(`
      INSERT INTO maintenance_orders (ticket_id, responsible, scheduled_date, status)
      VALUES ($1,'Técnico Eléctrico Interno',$2,'IN_PROGRESS')
      ON CONFLICT DO NOTHING
    `, [ticketIds[1], addMonths(today, 0)]);
    console.log('maintenance order created');
  }

  // ── 14. Amenities ─────────────────────────────────────────────────────────────

  // Shared resources for HORA-type amenities (LAUNDRY + KITCHEN)
  const sharedResourceDefs = [
    {
      name: 'Lavandería',
      type: 'LAUNDRY',
      premium_windows: {
        schedule: [
          { days: [1,2,3,4,5], open: '07:00', close: '22:00' },
          { days: [6,0],        open: '08:00', close: '20:00' },
        ],
        slot_minutes: 60,
        max_slots_per_resident_per_day: 2,
        max_concurrent: 2,
        rules: [
          'Máximo 2 horas por residente al día',
          'Retirar la ropa puntualmente al terminar el ciclo',
          'Cancelar con al menos 30 min de anticipación',
          'Limpiar el filtro del tambor después de cada uso',
        ],
      },
    },
    {
      name: 'Cocina Compartida',
      type: 'KITCHEN',
      premium_windows: {
        schedule: [
          { days: [0,1,2,3,4,5,6], open: '06:00', close: '23:00' },
        ],
        access_type: 'LIBRE',
        rules: [
          'Lavar y guardar utensilios inmediatamente después de su uso',
          'No dejar alimentos sin refrigerar en mesones',
          'Etiquetar tus alimentos en el refrigerador con nombre y fecha',
          'No consumir alimentos ajenos sin autorización',
          'Reportar cualquier falla de equipos a la administración',
        ],
      },
    },
  ];

  const sharedResources = {};
  for (const sr of sharedResourceDefs) {
    const { rows: [existing] } = await c.query(
      `SELECT id FROM shared_resources WHERE property_id=$1 AND name=$2`, [propId, sr.name]
    );
    if (existing) {
      sharedResources[sr.name] = existing.id;
    } else {
      const { rows: [inserted] } = await c.query(
        `INSERT INTO shared_resources (company_id, property_id, name, type, premium_windows, status)
         VALUES ($1,$2,$3,$4,$5,'ACTIVE') RETURNING id`,
        [companyId, propId, sr.name, sr.type, JSON.stringify(sr.premium_windows)]
      );
      if (inserted) sharedResources[sr.name] = inserted.id;
    }
  }
  console.log('shared_resources:', Object.keys(sharedResources).join(', '));

  const amenityDefs = [
    { name: 'Gimnasio', description: 'Equipado con cardio y pesas libres', icon: 'dumbbell', access_type: 'LIBRE', opening: '06:00', closing: '22:00' },
    { name: 'Terraza Rooftop', description: 'Parrilla y vista panorámica de la ciudad', icon: 'sunset', access_type: 'DIA', opening: '08:00', closing: '23:00', max_bookings: 3 },
    { name: 'Sala de coworking', description: 'Internet de alta velocidad y escritorios privados', icon: 'monitor', access_type: 'LIBRE', opening: '07:00', closing: '23:00' },
    {
      name: 'Lavandería',
      description: 'Lavadoras y secadoras — máx 2 horas/residente/día · Retirar la ropa puntualmente',
      icon: 'washing-machine',
      access_type: 'HORA',
      opening: '07:00',
      closing: '22:00',
      shared_resource_id: sharedResources['Lavandería'] ?? null,
    },
    {
      name: 'Cocina Compartida',
      description: 'Acceso libre 6am–11pm · Dejar utensilios limpios · Etiquetar alimentos en el refri',
      icon: 'chef-hat',
      access_type: 'LIBRE',
      opening: '06:00',
      closing: '23:00',
      shared_resource_id: sharedResources['Cocina Compartida'] ?? null,
    },
  ];

  const amenities = [];
  for (let i = 0; i < amenityDefs.length; i++) {
    const def = amenityDefs[i];
    const { rows: [a] } = await c.query(`
      INSERT INTO property_amenities (company_id, property_id, name, description, icon, access_type,
        opening_time, closing_time, max_daily_bookings, sort_order, active)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)
      ON CONFLICT (property_id, name) DO NOTHING
      RETURNING id
    `, [companyId, propId, def.name, def.description, def.icon, def.access_type,
        def.opening, def.closing, def.max_bookings ?? 1, i]);
    if (a) amenities.push({ ...def, amenityId: a.id });
    else {
      const { rows: [ex] } = await c.query(`SELECT id FROM property_amenities WHERE property_id=$1 AND name=$2`, [propId, def.name]);
      if (ex) amenities.push({ ...def, amenityId: ex.id });
    }
  }
  console.log('amenities:', amenities.map(a => a.name).join(', '));

  // Amenity booking: Ana books the rooftop for tomorrow
  const rooftop = amenities.find(a => a.name === 'Terraza Rooftop');
  const ana = residents[2];
  if (rooftop) {
    const tomorrow = addMonths(today, 0);
    const tmDate = new Date(tomorrow);
    tmDate.setDate(tmDate.getDate() + 1);
    await c.query(`
      INSERT INTO amenity_day_bookings (company_id, amenity_id, resident_id, booking_date, status, notes)
      VALUES ($1,$2,$3,$4,'RESERVED','Reunión de trabajo')
      ON CONFLICT DO NOTHING
    `, [companyId, rooftop.amenityId, ana.residentId, iso(tmDate)]);
    console.log('amenity booking created for Ana');
  }

  // ── 15. Prospects ─────────────────────────────────────────────────────────────
  const prospectDefs = [
    {
      first: 'Valentina', last: 'Torres', phone: '+57 300 555 0001', email: 'v.torres@gmail.com',
      income: 4500000, status: 'APPROVED_FOR_VISIT', score: 85, desired_move_in: addMonths(today, 1),
    },
    {
      first: 'Sebastián', last: 'Ruiz', phone: '+57 311 444 0002', email: 'seb.ruiz@outlook.com',
      income: 3800000, status: 'NEW', score: 72, desired_move_in: addMonths(today, 2),
    },
  ];

  for (const def of prospectDefs) {
    await c.query(`
      INSERT INTO prospects (company_id, first_name, last_name, phone, email, monthly_income,
        status, score, desired_move_in)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT DO NOTHING
    `, [companyId, def.first, def.last, def.phone, def.email, def.income,
        def.status, def.score, def.desired_move_in]);
  }
  console.log('prospects created');

  // ── 16. Resident visit ────────────────────────────────────────────────────────
  const maria = residents[0];
  const visitDate = new Date();
  visitDate.setDate(visitDate.getDate() + 1);
  visitDate.setHours(15, 0, 0, 0);
  await c.query(`
    INSERT INTO resident_visits (resident_id, visitor_name, phone, scheduled_at, status)
    VALUES ($1,'Jorge García Hermano','+57 312 100 2233',$2,'REGISTERED')
    ON CONFLICT DO NOTHING
  `, [maria.residentId, visitDate.toISOString()]);
  console.log('visit scheduled for María');

  await c.end();
  console.log('\n=== Rich demo seed complete ===');
  console.log('Admin login:   username=admin       pin=1234');
  console.log('Portal login:  username=maria.g     pin=2024 (or carlos.l, ana.r, pedro.m)');
}

main().catch(e => { console.error(e.message); process.exit(1); });

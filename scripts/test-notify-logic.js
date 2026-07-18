#!/usr/bin/env node
'use strict';
const { Client } = require('pg');
const CID = '928e76f4-932e-40db-9648-bdf8b57a0a4e';

(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await c.connect();

  // ── Setup: clean slots/bookings, one qualified prospect, one future slot ──
  await c.query('BEGIN');
  await c.query(`DELETE FROM slot_bookings WHERE slot_id IN (SELECT id FROM visit_slots WHERE company_id=$1)`, [CID]);
  await c.query(`DELETE FROM visit_slots WHERE company_id=$1`, [CID]);
  await c.query(`UPDATE rooms SET status='AVAILABLE' WHERE company_id=$1 AND name='C'`, [CID]);
  const room = (await c.query(`SELECT id FROM rooms WHERE company_id=$1 AND name='C'`, [CID])).rows[0];

  // Create a fresh qualified test prospect in WAITLIST
  await c.query(`DELETE FROM prospects WHERE company_id=$1 AND email='test.notify@lololiving.local'`, [CID]);
  const p = (await c.query(
    `INSERT INTO prospects (company_id, first_name, last_name, email, score, status)
     VALUES ($1,'Test','Notify','test.notify@lololiving.local',90,'WAITLIST') RETURNING id, email`, [CID])).rows[0];

  // Create two future slots on Room C
  const s1 = (await c.query(`INSERT INTO visit_slots (company_id, room_id, slot_datetime, duration_min, max_bookings, status) VALUES ($1,$2, now()+interval '2 days', 40, 1, 'AVAILABLE') RETURNING id`, [CID, room.id])).rows[0];
  await c.query(`INSERT INTO visit_slots (company_id, room_id, slot_datetime, duration_min, max_bookings, status) VALUES ($1,$2, now()+interval '3 days', 40, 1, 'AVAILABLE')`, [CID, room.id]);
  await c.query('COMMIT');

  const candidateSQL = (status) => `
    SELECT p.id FROM prospects p
     WHERE p.company_id=$1 AND p.status='${status}' AND p.deleted_at IS NULL
       AND p.email='test.notify@lololiving.local'
       AND p.score >= 65 AND p.email IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM slot_bookings sb
           JOIN prospects p2 ON p2.id = sb.prospect_id
           JOIN visit_slots vs ON vs.id = sb.slot_id
          WHERE sb.status='CONFIRMED' AND vs.slot_datetime >= now()
            AND lower(p2.email) = lower(p.email))`;

  // ── BEFORE booking: prospect is WAITLIST, should be a candidate ──
  const before = await c.query(candidateSQL('WAITLIST'), [CID]);
  console.log('ANTES de agendar → candidato a notificar (WAITLIST):', before.rows.length, before.rows.length === 1 ? '✓ (correcto, se le notifica)' : '');

  // ── Prospect books slot1 (simulate the confirm) ──
  await c.query(`INSERT INTO slot_bookings (slot_id, prospect_id, status, confirmed_at) VALUES ($1,$2,'CONFIRMED',now())`, [s1.id, p.id]);
  await c.query(`UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1`, [p.id]);
  // Worst case: a duplicate NEW record for the SAME email (as in whitelisted test data)
  await c.query(`INSERT INTO prospects (company_id, first_name, last_name, email, score, status) VALUES ($1,'Test','Notify','test.notify@lololiving.local',90,'NEW')`, [CID]);

  // ── AFTER booking: admin adds a slot; is the prospect still a candidate? ──
  const afterWaitlist = await c.query(candidateSQL('WAITLIST'), [CID]);
  const afterNew = await c.query(candidateSQL('NEW'), [CID]);
  // Also test by forcing a DUPLICATE record of same email in NEW (worst case)
  console.log('DESPUES de agendar → candidato WAITLIST:', afterWaitlist.rows.length, afterWaitlist.rows.length === 0 ? '✓ (correcto, NO se le notifica)' : '✗ BUG');
  console.log('DESPUES de agendar → candidato NEW (mismo email):', afterNew.rows.length, afterNew.rows.length === 0 ? '✓ (correcto, NO se le notifica)' : '✗ BUG');

  await c.end();
})().catch(e => { console.error('ERROR:', e.message); process.exit(1); });

const { Client } = require('pg');

async function run() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const { rows: cos } = await client.query('SELECT id FROM companies ORDER BY created_at LIMIT 1');
  if (!cos.length) { console.log('No company found'); process.exit(0); }
  const companyId = cos[0].id;
  console.log('Company:', companyId);

  // Get admin user info while we're here
  const { rows: users } = await client.query("SELECT username, role, pin_hash FROM users WHERE role IN ('SUPER_ADMIN','ADMIN') LIMIT 5");
  console.log('Admin users:', JSON.stringify(users.map(u => ({ username: u.username, role: u.role, has_pin: !!u.pin_hash }))));

  // Clean old/cancelled slots
  await client.query("DELETE FROM visit_slots WHERE company_id=$1 AND (slot_datetime < now() OR status='CANCELLED')", [companyId]);

  // Check existing
  const { rows: existing } = await client.query("SELECT COUNT(*) FROM visit_slots WHERE company_id=$1 AND status='AVAILABLE' AND slot_datetime >= now()", [companyId]);
  console.log('Existing available slots:', existing[0].count);

  // Insert 15 slots over next 3 weeks
  const now = new Date();
  const slots = [];
  const hours = [10, 14, 18];
  for (let week = 0; week < 3; week++) {
    for (let dayOffset = 2; dayOffset <= 3; dayOffset++) {
      for (const hour of hours) {
        const dt = new Date(now);
        dt.setDate(dt.getDate() + week * 7 + dayOffset);
        dt.setHours(hour, 0, 0, 0);
        slots.push(dt.toISOString());
      }
    }
  }

  let inserted = 0;
  for (const slot of slots) {
    try {
      await client.query(
        "INSERT INTO visit_slots (company_id, slot_datetime, duration_min, notes, status) VALUES ($1,$2,40,'Visita guiada por la propiedad','AVAILABLE')",
        [companyId, slot]
      );
      inserted++;
    } catch(e) {
      console.log('Skip slot', slot, e.message);
    }
  }

  console.log(`Inserted ${inserted} slots`);
  await client.end();
}

run().catch(e => { console.error(e); process.exit(1); });

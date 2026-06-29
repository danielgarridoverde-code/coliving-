/**
 * Demo seed: creates a company + OWNER user so the app can be logged into.
 * Safe to run multiple times (uses ON CONFLICT DO NOTHING).
 */
const { Client } = require('pg');

const SYS = { host: '127.0.0.1', port: 5544, user: process.env.USER || 'danielgarridoverde', database: 'coliving' };

async function main() {
  const c = new Client(SYS);
  await c.connect();

  // Use system_worker role to bypass RLS
  await c.query('SET ROLE system_worker');

  // 1. Company
  const { rows: [company] } = await c.query(`
    INSERT INTO companies (name, status)
    VALUES ('Coliving Demo', 'ACTIVE')
    ON CONFLICT DO NOTHING
    RETURNING id
  `);

  let companyId = company?.id;
  if (!companyId) {
    const r = await c.query(`SELECT id FROM companies WHERE name = 'Coliving Demo' LIMIT 1`);
    companyId = r.rows[0].id;
  }
  console.log('company_id:', companyId);

  // 2. OWNER user (PIN: 1234)
  const { rows: [owner] } = await c.query(`
    INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
    VALUES (
      $1, 'admin', 'Daniel', 'Garrido', 'OWNER',
      crypt('1234', gen_salt('bf')),
      'ACTIVE'
    )
    ON CONFLICT (company_id, username) DO UPDATE SET status = 'ACTIVE'
    RETURNING id, username, role
  `, [companyId]);
  console.log('owner:', owner);

  // 3. Seed one property
  const { rows: [prop] } = await c.query(`
    INSERT INTO properties (company_id, name, address, city, country)
    VALUES ($1, 'Casa Principal', 'Calle 10 #5-23', 'Bogotá', 'Colombia')
    ON CONFLICT DO NOTHING
    RETURNING id
  `, [companyId]);
  let propId = prop?.id;
  if (!propId) {
    const r = await c.query(`SELECT id FROM properties WHERE company_id=$1 LIMIT 1`, [companyId]);
    propId = r.rows[0]?.id;
  }
  console.log('property_id:', propId);

  // 4. Seed 4 rooms
  if (propId) {
    for (let i = 1; i <= 4; i++) {
      await c.query(`
        INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, status)
        VALUES ($1, $2, $3, $4, $5, 'AVAILABLE')
        ON CONFLICT DO NOTHING
      `, [companyId, propId, `Habitación ${i}`, 800000 + (i * 50000), 800000 + (i * 50000)]);
    }
    console.log('4 rooms seeded');
  }

  await c.end();
  console.log('\nSeed complete. Login with: username=admin  pin=1234');
}

main().catch(e => { console.error(e.message); process.exit(1); });

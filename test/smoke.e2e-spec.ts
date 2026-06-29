import request from 'supertest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { Client } from 'pg';
import { AppModule } from '../src/app.module';

const SYS_PG = {
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5544),
  user: process.env.PGUSER ?? process.env.USER,
  database: 'coliving',
};
const APP_PG = { ...SYS_PG, user: 'coliving', password: 'coliving' };

describe('coliving smoke (e2e)', () => {
  let app: INestApplication;
  let sys: Client;
  let companyAId: string;
  let companyBId: string;
  let userBId: string;
  let settingAId: string;  // F-tier SELECT isolation fixture
  let ownerToken: string;  // G-tier — JWT for smoke-owner-a

  beforeAll(async () => {
    // Boot the full NestJS application module in-process.
    // Reads DATABASE_URL, JWT_SECRET from .env via ConfigModule.forRoot.
    const mod: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = mod.createNestApplication();
    await app.init();

    // Provision two test companies (idempotent — no UNIQUE(name) on companies table).
    sys = new Client(SYS_PG);
    await sys.connect();

    for (const name of ['smoke-test-A', 'smoke-test-B']) {
      const { rows } = await sys.query(`SELECT id FROM companies WHERE name=$1`, [name]);
      if (rows.length === 0) {
        await sys.query(`INSERT INTO companies (name) VALUES ($1)`, [name]);
      }
    }
    const { rows: cos } = await sys.query(
      `SELECT id FROM companies WHERE name IN ('smoke-test-A','smoke-test-B') ORDER BY name`,
    );
    companyAId = cos[0].id;
    companyBId = cos[1].id;

    // Provision a user in company B for FK deps in admin_module_permissions tests.
    const { rows: us } = await sys.query(
      `SELECT id FROM users WHERE company_id=$1 LIMIT 1`,
      [companyBId],
    );
    if (us.length > 0) {
      userBId = us[0].id;
    } else {
      const { rows: nu } = await sys.query(
        `INSERT INTO users (company_id, role) VALUES ($1,'ADMIN') RETURNING id`,
        [companyBId],
      );
      userBId = nu[0].id;
    }

    // Provision company A settings row for SELECT isolation tests.
    // unique index is (scope_type, COALESCE(scope_id, zero_uuid), key) — no company_id.
    // Use distinct keys per company so the two rows don't conflict.
    const { rows: sr } = await sys.query(
      `SELECT id FROM settings WHERE company_id=$1 AND scope_type='SMOKE' AND key='smoke-select-a' AND scope_id IS NULL`,
      [companyAId],
    );
    if (sr.length > 0) {
      settingAId = sr[0].id;
    } else {
      const { rows: ns } = await sys.query(
        `INSERT INTO settings (company_id, scope_type, key, value) VALUES ($1,'SMOKE','smoke-select-a','{}') RETURNING id`,
        [companyAId],
      );
      settingAId = ns[0].id;
    }

    // Provision company B settings row so the cross-tenant SELECT test is not vacuously true.
    const { rows: sbr } = await sys.query(
      `SELECT id FROM settings WHERE company_id=$1 AND scope_type='SMOKE' AND key='smoke-select-b' AND scope_id IS NULL`,
      [companyBId],
    );
    if (sbr.length === 0) {
      await sys.query(
        `INSERT INTO settings (company_id, scope_type, key, value) VALUES ($1,'SMOKE','smoke-select-b','{}')`,
        [companyBId],
      );
    }

    // Provision OWNER user in company A for G-tier authenticated tests.
    // Uses pgcrypto crypt() same as identity.service createUser.
    const { rows: ou } = await sys.query(
      `SELECT id FROM users WHERE company_id=$1 AND username='smoke-owner-a' AND deleted_at IS NULL LIMIT 1`,
      [companyAId],
    );
    if (ou.length === 0) {
      await sys.query(
        `INSERT INTO users (company_id, username, role, pin_hash, status)
         VALUES ($1,'smoke-owner-a','OWNER',crypt('1234',gen_salt('bf')),'ACTIVE')`,
        [companyAId],
      );
    }
  }, 30000);

  afterAll(async () => {
    await sys?.end();
    await app?.close();
  });

  // ── E-tier: HTTP ────────────────────────────────────────────────────────────
  //
  // These checks catch the class of bugs found in the first live smoke test:
  //   • 500 on login  → RolesGuard/AdminModulePermissionGuard Reflector DI broken
  //   • 500 on bad JWT → jwt.verify() synchronous throw not caught in TenantMiddleware

  describe('E-tier — HTTP', () => {
    it('POST /api/v1/auth/login with bad credentials returns 401 not 500', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username: 'nobody@smoke.test', pin: '0000' })
        .expect(401);
    });

    it('protected route with malformed Bearer token returns 401 not 500', () => {
      return request(app.getHttpServer())
        .get('/api/v1/contracts')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);
    });
  });

  // ── F-tier: DB / RLS ────────────────────────────────────────────────────────
  //
  // These checks verify tenant isolation at the database layer.
  // app role = coliving (subject to RLS). superuser = $USER (BYPASSRLS for setup only).

  describe('F-tier — DB / RLS', () => {
    it('v_places carries security_invoker=true', async () => {
      // Without security_invoker, a superuser-owned view silently bypasses RLS
      // on its underlying tables and leaks cross-tenant data to any authenticated user.
      const { rows } = await sys.query(
        `SELECT reloptions FROM pg_class WHERE relname='v_places'`,
      );
      expect(rows[0]?.reloptions).toContain('security_invoker=true');
    });

    it('settings: cross-tenant INSERT is rejected by RLS WITH CHECK', async () => {
      const client = new Client(APP_PG);
      await client.connect();
      try {
        await client.query('BEGIN');
        await client.query(`SELECT set_config('app.company_id', $1, true)`, [companyAId]);
        await expect(
          client.query(
            `INSERT INTO settings (company_id, scope_type, key, value) VALUES ($1,'SMOKE','smoke-key','{}')`,
            [companyBId],
          ),
        ).rejects.toThrow(/row-level security|permission denied/);
      } finally {
        await client.query('ROLLBACK');
        await client.end();
      }
    });

    it('admin_module_permissions: cross-tenant INSERT is rejected by RLS WITH CHECK', async () => {
      const client = new Client(APP_PG);
      await client.connect();
      try {
        await client.query('BEGIN');
        await client.query(`SELECT set_config('app.company_id', $1, true)`, [companyAId]);
        await expect(
          client.query(
            `INSERT INTO admin_module_permissions (company_id, admin_user_id, module, granted_by) VALUES ($1,$2,'finance',$2)`,
            [companyBId, userBId],
          ),
        ).rejects.toThrow(/row-level security|permission denied/);
      } finally {
        await client.query('ROLLBACK');
        await client.end();
      }
    });

    it('settings: same-tenant SELECT returns the row (RLS does not over-block)', async () => {
      const client = new Client(APP_PG);
      await client.connect();
      try {
        await client.query('BEGIN');
        await client.query(`SELECT set_config('app.company_id', $1, true)`, [companyAId]);
        const { rows } = await client.query(`SELECT id FROM settings WHERE id=$1`, [settingAId]);
        expect(rows).toHaveLength(1);
      } finally {
        await client.query('ROLLBACK');
        await client.end();
      }
    });

    it('settings: cross-tenant SELECT returns 0 rows (RLS silently filters, no error)', async () => {
      const client = new Client(APP_PG);
      await client.connect();
      try {
        await client.query('BEGIN');
        // Company B has a seeded settings row; company A context must not see it.
        await client.query(`SELECT set_config('app.company_id', $1, true)`, [companyAId]);
        const { rows } = await client.query(
          `SELECT id FROM settings WHERE company_id=$1`,
          [companyBId],
        );
        expect(rows).toHaveLength(0);
      } finally {
        await client.query('ROLLBACK');
        await client.end();
      }
    });
  });

  // ── G-tier: authenticated HTTP ───────────────────────────────────────────────
  //
  // Verifies the full login→JWT→protected-route flow end-to-end.
  // smoke-owner-a is seeded with pgcrypto crypt() via sys client — same hash
  // function used by identity.service createUser, so the verification path is real.

  describe('G-tier — authenticated HTTP', () => {
    it('login with valid credentials returns access_token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username: 'smoke-owner-a', pin: '1234' })
        .expect(201);
      ownerToken = (res.body as { access_token: string }).access_token;
      expect(ownerToken).toBeTruthy();
    });

    it('OWNER token passes @Roles guard on GET /api/v1/users', async () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
    });
  });
});

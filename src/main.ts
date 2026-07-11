import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { readdirSync, readFileSync } from 'fs';
import { Pool } from 'pg';
import { AppModule } from './app.module';
import { SlowQueryInterceptor } from './common/interceptors/slow-query.interceptor';
import { PostgresExceptionFilter } from './common/filters/postgres-exception.filter';

async function runMigrations() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes('railway') ? { rejectUnauthorized: false } : false });
  // PG error codes that mean "object already exists" — safe to skip
  const ALREADY_EXISTS = new Set(['42710', '42P07', '42701', '42P16']);
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS _migrations_applied (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT NOW())`);
    const migDir = join(process.cwd(), 'db', 'migrations');
    const files = readdirSync(migDir).filter(f => f.endsWith('.sql')).sort();
    for (const file of files) {
      const { rows } = await pool.query('SELECT 1 FROM _migrations_applied WHERE name=$1', [file]);
      if (rows.length > 0) continue;
      const sql = readFileSync(join(migDir, file), 'utf-8');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
        await pool.query('INSERT INTO _migrations_applied(name) VALUES($1) ON CONFLICT DO NOTHING', [file]);
        console.log(`[migration] applied ${file}`);
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        if (ALREADY_EXISTS.has(err.code)) {
          await pool.query('INSERT INTO _migrations_applied(name) VALUES($1) ON CONFLICT DO NOTHING', [file]);
          console.log(`[migration] skipped ${file} (already exists: ${err.message.split('\n')[0]})`);
        } else {
          throw err;
        }
      } finally {
        client.release();
      }
    }
  } finally {
    await pool.end();
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: true,
  });
  app.use(require('express').json({ limit: '5mb' }));
  app.use(require('express').urlencoded({ limit: '5mb', extended: true }));
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads' });
  app.useStaticAssets(join(process.cwd(), 'frontend', 'public'), {
    index: 'login-V1F.html',
    setHeaders: (res, path) => {
      if (path.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    },
  });
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }));
  app.useGlobalInterceptors(new SlowQueryInterceptor());
  app.useGlobalFilters(new PostgresExceptionFilter());
  await runMigrations();
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();

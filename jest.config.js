'use strict';
/**
 * Jest configuration — e2e tests only (*.e2e-spec.ts).
 *
 * Prerequisites before running npm test:
 *   1. Postgres running:  ~/.local/postgres-16.6.0/bin/pg_ctl -D ~/.local/pgdata start
 *   2. DB initialized:    npm run db:setup
 *   3. No separate app process needed — @nestjs/testing boots AppModule in-process.
 *
 * All env vars are read from .env (DATABASE_URL, JWT_SECRET, PORT).
 */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '\\.e2e-spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
  },
  testTimeout: 30000,
  // pg-boss and @nestjs/schedule maintain background handles that outlive app.close().
  // forceExit is the standard NestJS e2e pattern — all assertions complete before exit.
  forceExit: true,
};

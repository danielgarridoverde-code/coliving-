#!/usr/bin/env node
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

(async () => {
  const client = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🔌 Conectando a base de datos...');
    await client.connect();
    console.log('✅ Conectado\n');

    const sqlFile = path.join(__dirname, 'load-raspberry-ln-data.sql');
    const sql = fs.readFileSync(sqlFile, 'utf-8');

    console.log('⏳ Ejecutando script SQL (transacción segura)...\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const result = await client.query(sql);

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ ÉXITO: Datos de Raspberry Ln cargados completamente');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ ERROR: No se pudo cargar los datos:');
    console.error(err.message);
    console.error('\n⚠️  Transacción CANCELADA (rollback automático)');
    process.exit(1);
  } finally {
    await client.end();
  }
})();

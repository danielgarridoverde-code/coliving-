'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });
const COMPANY = 'a1b2c3d4-0000-0000-0000-000000000001';
const PROP = '9b0192fb-4e5a-46a7-a617-c229c21daa16';
pool.query(`
  SELECT r.name as room, c.contract_number, c.start_date::date, c.end_date::date,
         p.id as payment_id, p.payment_date::date, p.amount
  FROM rooms r JOIN contracts c ON c.room_id=r.id
  JOIN payments p ON p.contract_id=c.id
  WHERE r.company_id='${COMPANY}' AND r.property_id='${PROP}'
  ORDER BY r.name, p.payment_date
`).then(({rows})=>{
  const map = {};
  rows.forEach(r=>{
    const d = new Date(r.payment_date);
    const key = r.room + '-' + d.getFullYear() + '-' + (d.getMonth()+1);
    if(!map[key]) map[key]=[];
    map[key].push(r);
  });
  console.log('=== DUPLICATES ===');
  Object.entries(map).filter(([k,v])=>v.length>1).forEach(([k,v])=>{
    console.log('DUP '+k+':');
    v.forEach(r=>console.log('  '+r.room+' '+r.contract_number+' date='+r.payment_date+' amt='+r.amount+' id='+r.payment_id));
  });
  pool.end();
}).catch(e=>{console.error(e.message);pool.end();});

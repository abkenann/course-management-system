const fs = require('fs');
const path = require('path');
const db = require('./db');

(async () => {
  const file = process.argv[2];
  if (!file) { console.error('İstifadə: node server/run-sql.js sql/fayl.sql'); process.exit(1); }
  try {
    const sql = fs.readFileSync(path.resolve(file), 'utf8');
    await db.pool.query(sql);
    console.log('Uğurla icra olundu:', file);
  } catch (err) {
    console.error('XƏTA:', err.message);
  } finally {
    await db.pool.end();
  }
})();
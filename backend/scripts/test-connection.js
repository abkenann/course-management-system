const db = require('../src/config/db');

(async () => {
  try {
    const res = await db.query('SELECT current_database() AS db, now() AS time');
    console.log('Bağlantı uğurludur:', res.rows[0]);
  } catch (err) {
    console.error('Bağlantı xətası:', err.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
})();

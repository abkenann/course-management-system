require('./env');
const { Pool, types } = require('pg');

types.setTypeParser(1082, v => v);   // DATE -> 'YYYY-MM-DD' (saat qurşağı sürüşməsi olmasın)
const pool = new Pool();             // PGHOST, PGUSER, PGPASSWORD, PGDATABASE, PGPORT mühitdən oxunur

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};

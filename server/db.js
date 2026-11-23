require('dotenv').config();
const { Pool } = require('pg');

require('pg').types.setTypeParser(1082, v => v); // DATE as 'YYYY-MM-DD'
const pool = new Pool();

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
// Reports: the 18 fixed queries are parsed once from sql/03_queries.sql (never from user input).
const fs = require('fs'), path = require('path');
const router = require('express').Router();
const { query } = require('../db');
const { wrap, HttpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');

const QUERIES = {};
let cur = null;
for (const line of fs.readFileSync(path.join(__dirname, '..', '..', 'sql', '03_queries.sql'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^-- Q(\d+)\.\s*(.*)/);
  if (m) { cur = QUERIES[m[1]] = { n: +m[1], title: m[2], sql: '', done: false }; continue; }
  if (!cur || cur.done || /^--/.test(line) || (!cur.sql && !line.trim())) continue;
  cur.sql += line + '\n';
  if (line.includes(';')) cur.done = true;
}
const list = Object.values(QUERIES).sort((a, b) => a.n - b.n);

router.get('/reports', requireRole('registrar'), (req, res) => res.json(list.map(({ n, title, sql }) => ({ n, title, sql }))));
router.get('/reports/:n', requireRole('registrar'), wrap(async (req, res) => {
  const q = QUERIES[req.params.n];
  if (!q) throw new HttpError(404, 'Report not found');
  const r = await query(q.sql);
  res.json({ n: q.n, title: q.title, sql: q.sql, columns: r.fields.map(f => f.name), rows: r.rows });
}));
module.exports = router;

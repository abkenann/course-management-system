const router = require('express').Router();
const db = require('../config/db');
const { reports } = require('../services/reports');
const { wrap, fail, int } = require('../utils/http');
const { auth } = require('../middleware/auth');

router.use(auth('registrar'));

router.get('/', (req, res) =>
  res.json(Object.values(reports).sort((a, b) => a.n - b.n).map(r => ({ n: r.n, title: r.title }))));

router.get('/:n', wrap(async (req, res) => {
  const rep = reports[int(req.params.n, 'n')];
  if (!rep) throw fail(404, 'Hesabat tapılmadı');
  const r = await db.query(rep.sql);
  res.json({ n: rep.n, title: rep.title, fields: r.fields.map(f => f.name), rows: r.rows });
}));

module.exports = router;

const router = require('express').Router();
const db = require('../config/db');
const { wrap, fail } = require('../utils/http');
const { verifyPassword } = require('../utils/password');
const { ROLES, auth, createSession, destroySession } = require('../middleware/auth');

const attempts = new Map();   // "ip|email" -> { n, until }  (brute-force qoruması)

router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const key = `${req.ip}|${String(email).trim().toLowerCase()}`;
  const a = attempts.get(key);
  if (a && a.until > Date.now()) throw fail(429, 'Çox sayda uğursuz cəhd. 1 dəqiqə sonra yenidən cəhd edin');

  const valid = typeof email === 'string' && typeof password === 'string';
  const r = valid ? await db.query(`
      SELECT u.*, COALESCE(st.first_name || ' ' || st.last_name, i.first_name || ' ' || i.last_name, 'Registrar') AS name
      FROM users u
      LEFT JOIN students st ON st.student_id = u.student_id
      LEFT JOIN instructors i ON i.instructor_id = u.instructor_id
      WHERE lower(u.email) = lower($1)`, [email.trim()]) : { rows: [] };
  const u = r.rows[0];

  // Rol e-poçta görə avtomatik təyin olunur. Eyni mesaj: e-poçt və ya parol səhv olanda səbəbi açmırıq
  if (!u || !verifyPassword(password, u.password_hash)) {
    const prev = a && (a.until === 0 || a.until > Date.now()) ? a.n : 0;
    attempts.set(key, { n: prev + 1, until: prev + 1 >= 5 ? Date.now() + 60000 : 0 });
    throw fail(401, 'E-poçt və ya parol yanlışdır');
  }
  attempts.delete(key);

  const { token, session } = createSession({ role: u.role, id: u.student_id || u.instructor_id || null, name: u.name });
  res.json({ token, user: { role: session.role, id: session.id, name: session.name } });
}));

router.get('/me', auth(...ROLES), (req, res) =>
  res.json({ role: req.user.role, id: req.user.id, name: req.user.name }));

router.post('/logout', auth(...ROLES), (req, res) => {
  destroySession(req.token);
  res.json({ ok: true });
});

module.exports = router;

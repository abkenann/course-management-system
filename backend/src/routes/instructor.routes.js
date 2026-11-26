const router = require('express').Router();
const db = require('../config/db');
const { wrap, fail, int } = require('../utils/http');
const { auth, onlySelf } = require('../middleware/auth');

// Müəllim yalnız öz section-una çıxa bilər (registrar hamısına)
async function ownSection(req, sectionId) {
  const r = await db.query('SELECT instructor_id FROM sections WHERE section_id = $1', [sectionId]);
  if (!r.rows.length) throw fail(404, 'Section tapılmadı');
  if (req.user.role === 'instructor' && r.rows[0].instructor_id !== req.user.id) throw fail(403, 'Bu section sizə aid deyil');
}

router.get('/instructors/:id/sections', auth('instructor', 'registrar'), wrap(async (req, res) => {
  const id = int(req.params.id);
  onlySelf(req, id);
  const r = await db.query(`SELECT v.* FROM v_section_availability v JOIN sections s ON s.section_id = v.section_id
                            WHERE s.instructor_id = $1 AND v.registration_open ORDER BY v.course_code`, [id]);
  res.json(r.rows);
}));

router.get('/sections/:id/roster', auth('instructor', 'registrar'), wrap(async (req, res) => {
  const id = int(req.params.id);
  await ownSection(req, id);
  const [sec, roster, wl] = await Promise.all([
    db.query('SELECT * FROM v_section_availability WHERE section_id = $1', [id]),
    db.query(`SELECT e.enrollment_id, e.status, e.grade, st.student_id, st.email,
                     st.first_name || ' ' || st.last_name AS student
              FROM enrollments e JOIN students st ON st.student_id = e.student_id
              WHERE e.section_id = $1 AND e.status IN ('enrolled', 'completed') ORDER BY student`, [id]),
    db.query(`SELECT w.position, st.first_name || ' ' || st.last_name AS student
              FROM waitlist w JOIN students st ON st.student_id = w.student_id
              WHERE w.section_id = $1 ORDER BY w.position`, [id]),
  ]);
  res.json({ section: sec.rows[0], roster: roster.rows, waitlist: wl.rows });
}));

router.put('/enrollments/:id/grade', auth('instructor'), wrap(async (req, res) => {
  const id = int(req.params.id);
  const e = await db.query('SELECT section_id FROM enrollments WHERE enrollment_id = $1', [id]);
  if (!e.rows.length) throw fail(404, 'Qeydiyyat tapılmadı');
  await ownSection(req, e.rows[0].section_id);
  let g = req.body.grade;
  g = (g === '' || g == null) ? null : Number(g);
  if (g !== null && (!Number.isFinite(g) || g < 0 || g > 100)) throw fail(400, 'Qiymət 0-100 aralığında olmalıdır');
  await db.query(`UPDATE enrollments SET grade = $1 WHERE enrollment_id = $2 AND status IN ('enrolled', 'completed')`, [g, id]);
  res.json({ ok: true });
}));

module.exports = router;

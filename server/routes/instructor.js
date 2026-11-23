const router = require('express').Router();
const { query } = require('../db');
const { wrap, HttpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
router.use(requireRole('instructor', 'registrar'));

async function ownSection(req, sectionId) {
  const r = await query('SELECT instructor_id FROM sections WHERE section_id = $1', [sectionId]);
  if (!r.rows[0]) throw new HttpError(404, 'Section not found');
  if (req.user.role === 'instructor' && r.rows[0].instructor_id !== req.user.id)
    throw new HttpError(403, 'This is not your section');
}
router.get('/instructors/:id/sections', wrap(async (req, res) => {
  if (req.user.role === 'instructor' && req.user.id !== Number(req.params.id)) throw new HttpError(403, 'Not your data');
  res.json((await query(`SELECT v.* FROM v_section_availability v JOIN sections s USING (section_id)
    WHERE s.instructor_id = $1 AND v.semester = (SELECT name FROM semesters WHERE CURRENT_DATE BETWEEN reg_start AND reg_end ORDER BY start_date LIMIT 1)
    ORDER BY v.course_code`, [req.params.id])).rows.map(r => ({ ...r, enrolled: Number(r.enrolled), waitlisted: Number(r.waitlisted) })));
}));
router.get('/sections/:id/roster', wrap(async (req, res) => {
  await ownSection(req, Number(req.params.id));
  const e = await query(`SELECT e.enrollment_id, e.grade, st.first_name || ' ' || st.last_name AS name, st.email, d.name AS dept
    FROM enrollments e JOIN students st USING (student_id) JOIN departments d ON d.dept_id = st.dept_id
    WHERE e.section_id = $1 AND e.status = 'enrolled' ORDER BY st.last_name`, [req.params.id]);
  const w = await query(`SELECT w.position, st.first_name || ' ' || st.last_name AS name, st.email
    FROM waitlist w JOIN students st USING (student_id) WHERE w.section_id = $1 ORDER BY w.position`, [req.params.id]);
  res.json({ enrolled: e.rows, waitlist: w.rows });
}));
router.put('/enrollments/:id/grade', wrap(async (req, res) => {
  const g = req.body && req.body.grade;
  if (!Number.isInteger(g) || g < 0 || g > 100) throw new HttpError(400, 'Grade must be an integer between 0 and 100');
  const r = await query('SELECT section_id FROM enrollments WHERE enrollment_id = $1', [req.params.id]);
  if (!r.rows[0]) throw new HttpError(404, 'Enrollment not found');
  await ownSection(req, r.rows[0].section_id);
  await query('UPDATE enrollments SET grade = $1 WHERE enrollment_id = $2', [g, req.params.id]);
  res.json({ ok: true });
}));
router.post('/sections/:id/finalize', wrap(async (req, res) => {
  await ownSection(req, Number(req.params.id));
  const r = await query(`UPDATE enrollments SET status = 'completed' WHERE section_id = $1 AND status = 'enrolled' AND grade IS NOT NULL`, [req.params.id]);
  res.json({ finalized: r.rowCount });
}));
module.exports = router;

const router = require('express').Router();
const { query, pool } = require('../db');
const { wrap, HttpError } = require('../middleware/errors');
const { ownStudent, requireRole } = require('../middleware/auth');

async function tx(fn) {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
const OPEN = `(SELECT name FROM semesters WHERE CURRENT_DATE BETWEEN reg_start AND reg_end ORDER BY start_date LIMIT 1)`;

router.get('/sections', wrap(async (req, res) => {
  const { rows } = await query(`SELECT * FROM v_section_availability WHERE semester = ${OPEN} ORDER BY course_code, section_no`);
  rows.forEach(r => ['enrolled', 'free_seats', 'waitlisted'].forEach(k => r[k] = Number(r[k])));
  const sid = req.query.studentId ? Number(req.query.studentId) : null;
  if (sid) {
    ownStudent(req, sid);
    const miss = await query(`
      SELECT s.section_id, string_agg(pc.code || ' (min ' || p.min_grade || ')', ', ') AS missing
      FROM sections s JOIN prerequisites p ON p.course_id = s.course_id
      JOIN courses pc ON pc.course_id = p.prereq_course_id
      WHERE NOT EXISTS (SELECT 1 FROM enrollments e JOIN sections s2 ON s2.section_id = e.section_id
        WHERE e.student_id = $1 AND s2.course_id = p.prereq_course_id AND e.grade >= p.min_grade)
      GROUP BY s.section_id`, [sid]);
    const mine = await query(`
      SELECT e.section_id, 'enrolled' AS st FROM enrollments e WHERE e.student_id = $1 AND e.status = 'enrolled'
      UNION SELECT section_id, 'waitlisted' FROM waitlist WHERE student_id = $1
      UNION SELECT s.section_id, 'passed' FROM sections s WHERE EXISTS (SELECT 1 FROM enrollments e JOIN sections s2 ON s2.section_id = e.section_id
        WHERE e.student_id = $1 AND s2.course_id = s.course_id AND e.grade >= 60)`, [sid]);
    const m = Object.fromEntries(miss.rows.map(r => [r.section_id, r.missing]));
    const st = Object.fromEntries(mine.rows.map(r => [r.section_id, r.st]));
    rows.forEach(r => { r.missing = m[r.section_id] || null; r.eligible = !m[r.section_id]; r.mine = st[r.section_id] || null; });
  }
  res.json(rows);
}));

const act = fn => wrap(async (req, res) => {
  const { studentId, sectionId } = req.body || {};
  if (!Number.isInteger(studentId) || !Number.isInteger(sectionId)) throw new HttpError(400, 'studentId and sectionId must be integers');
  ownStudent(req, studentId);
  const r = await tx(c => c.query(`SELECT ${fn}($1, $2) AS result`, [studentId, sectionId]));
  res.json({ result: r.rows[0].result });
});
router.post('/register', requireRole('student', 'registrar'), act('register_student'));
router.post('/drop', requireRole('student', 'registrar'), act('drop_student'));

router.get('/students/:id/dashboard', wrap(async (req, res) => {
  const id = Number(req.params.id); ownStudent(req, id);
  const st = await query(`SELECT s.student_id, s.first_name, s.last_name, s.admission_year, d.name AS dept
    FROM students s JOIN departments d ON d.dept_id = s.dept_id WHERE s.student_id = $1`, [id]);
  if (!st.rows[0]) throw new HttpError(404, 'Student not found');
  const sum = await query('SELECT courses_passed, credits_earned, weighted_avg FROM v_student_summary WHERE student_id = $1', [id]);
  const load = await query(`SELECT COALESCE(SUM(c.credits),0)::int AS credits, COUNT(*)::int AS courses
    FROM enrollments e JOIN sections s ON s.section_id = e.section_id JOIN courses c ON c.course_id = s.course_id
    JOIN semesters sm ON sm.semester_id = s.semester_id
    WHERE e.student_id = $1 AND e.status = 'enrolled' AND sm.name = ${OPEN}`, [id]);
  const wl = await query('SELECT COUNT(*)::int AS n FROM waitlist WHERE student_id = $1', [id]);
  res.json({ ...st.rows[0], ...(sum.rows[0] || {}), load: load.rows[0], waitlisted: wl.rows[0].n });
}));

router.get('/students/:id/enrollments', wrap(async (req, res) => {
  const id = Number(req.params.id); ownStudent(req, id);
  const e = await query(`SELECT e.section_id, v.course_code, v.title, v.section_no, v.instructor, v.room, v.semester
    FROM enrollments e JOIN v_section_availability v ON v.section_id = e.section_id
    WHERE e.student_id = $1 AND e.status = 'enrolled' ORDER BY v.course_code`, [id]);
  const w = await query(`SELECT w.section_id, w.position, v.course_code, v.title, v.section_no
    FROM waitlist w JOIN v_section_availability v ON v.section_id = w.section_id
    WHERE w.student_id = $1 ORDER BY v.course_code`, [id]);
  res.json({ enrolled: e.rows, waitlist: w.rows });
}));

router.get('/students/:id/transcript', wrap(async (req, res) => {
  const id = Number(req.params.id); ownStudent(req, id);
  res.json((await query('SELECT * FROM v_student_transcript WHERE student_id = $1 ORDER BY start_date, course_code', [id])).rows);
}));
module.exports = router;

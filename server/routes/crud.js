// Registrar CRUD. Table/column names come ONLY from this whitelist; values are always parameterized.
const router = require('express').Router();
const { query } = require('../db');
const { wrap, HttpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
router.use(requireRole('registrar'));
const R = {
  courses: { t: 'courses', pk: ['course_id'], cols: ['code', 'title', 'credits', 'dept_id'],
    list: `SELECT c.*, d.code AS dept FROM courses c JOIN departments d ON d.dept_id = c.dept_id ORDER BY c.code` },
  prerequisites: { t: 'prerequisites', pk: ['course_id', 'prereq_course_id'], cols: ['course_id', 'prereq_course_id', 'min_grade'],
    list: `SELECT p.*, c.code AS course, pc.code AS prereq FROM prerequisites p JOIN courses c ON c.course_id = p.course_id
           JOIN courses pc ON pc.course_id = p.prereq_course_id ORDER BY c.code, pc.code` },
  sections: { t: 'sections', pk: ['section_id'], cols: ['course_id', 'semester_id', 'instructor_id', 'section_no', 'capacity', 'room'],
    list: `SELECT s.*, c.code AS course, sm.name AS semester, i.first_name || ' ' || i.last_name AS instructor,
           (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.section_id AND e.status = 'enrolled')::int AS enrolled
           FROM sections s JOIN courses c ON c.course_id = s.course_id JOIN semesters sm ON sm.semester_id = s.semester_id
           LEFT JOIN instructors i ON i.instructor_id = s.instructor_id ORDER BY sm.start_date DESC, c.code, s.section_no` },
  semesters: { t: 'semesters', pk: ['semester_id'], cols: ['name', 'start_date', 'end_date', 'reg_start', 'reg_end'],
    list: `SELECT *, (CURRENT_DATE BETWEEN reg_start AND reg_end) AS open FROM semesters ORDER BY start_date DESC` },
  students: { t: 'students', pk: ['student_id'], cols: ['first_name', 'last_name', 'email', 'dept_id', 'admission_year'],
    list: `SELECT s.*, d.code AS dept FROM students s JOIN departments d ON d.dept_id = s.dept_id ORDER BY s.student_id` },
  instructors: { t: 'instructors', pk: ['instructor_id'], cols: ['first_name', 'last_name', 'email', 'dept_id'],
    list: `SELECT i.*, d.code AS dept FROM instructors i JOIN departments d ON d.dept_id = i.dept_id ORDER BY i.instructor_id` },
};
const get = req => { const c = R[req.params.res]; if (!c) throw new HttpError(404, 'Unknown resource'); return c; };
const vals = (c, b) => c.cols.map(k => (b[k] === '' || b[k] === undefined ? null : b[k]));
const ids = (c, id) => { const p = String(id).split('-'); if (p.length !== c.pk.length) throw new HttpError(400, 'Bad id'); return p.map(Number); };

router.get('/lookups', wrap(async (req, res) => {
  const q = async sql => (await query(sql)).rows;
  res.json({
    dept: await q(`SELECT dept_id AS id, code || ' · ' || name AS label FROM departments ORDER BY code`),
    courses: await q(`SELECT course_id AS id, code || ' · ' || title AS label FROM courses ORDER BY code`),
    semesters: await q(`SELECT semester_id AS id, name AS label FROM semesters ORDER BY start_date DESC`),
    instructors: await q(`SELECT instructor_id AS id, first_name || ' ' || last_name AS label FROM instructors ORDER BY 2`) });
}));
router.get('/crud/:res', wrap(async (req, res) => {
  const c = get(req); res.json((await query(c.list)).rows.map(r => ({ ...r, id: c.pk.map(k => r[k]).join('-') })));
}));
router.post('/crud/:res', wrap(async (req, res) => {
  const c = get(req);
  const r = await query(`INSERT INTO ${c.t} (${c.cols.join(',')}) VALUES (${c.cols.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING *`, vals(c, req.body || {}));
  res.status(201).json(r.rows[0]);
}));
router.put('/crud/:res/:id', wrap(async (req, res) => {
  const c = get(req), v = vals(c, req.body || {}), n = c.cols.length;
  const r = await query(`UPDATE ${c.t} SET ${c.cols.map((k, i) => `${k} = $${i + 1}`).join(', ')} WHERE ${c.pk.map((k, i) => `${k} = $${n + i + 1}`).join(' AND ')} RETURNING *`, [...v, ...ids(c, req.params.id)]);
  if (!r.rows[0]) throw new HttpError(404, 'Row not found'); res.json(r.rows[0]);
}));
router.delete('/crud/:res/:id', wrap(async (req, res) => {
  const c = get(req);
  const r = await query(`DELETE FROM ${c.t} WHERE ${c.pk.map((k, i) => `${k} = $${i + 1}`).join(' AND ')}`, ids(c, req.params.id));
  if (!r.rowCount) throw new HttpError(404, 'Row not found'); res.json({ deleted: r.rowCount });
}));
router.post('/semesters/:id/registration', wrap(async (req, res) => {
  const open = !!(req.body && req.body.open);
  const r = open
    ? await query(`UPDATE semesters SET reg_start = CURRENT_DATE - 1, reg_end = CURRENT_DATE + 60 WHERE semester_id = $1 RETURNING *`, [req.params.id])
    : await query(`UPDATE semesters SET reg_end = CURRENT_DATE - 1, reg_start = LEAST(reg_start, CURRENT_DATE - 2) WHERE semester_id = $1 RETURNING *`, [req.params.id]);
  if (!r.rows[0]) throw new HttpError(404, 'Semester not found'); res.json(r.rows[0]);
}));
router.get('/enrollments', wrap(async (req, res) => {
  res.json((await query(`SELECT e.enrollment_id, e.student_id, e.section_id, st.first_name || ' ' || st.last_name AS student,
    v.course_code, v.semester, e.status, e.grade FROM enrollments e JOIN students st ON st.student_id = e.student_id
    JOIN v_section_availability v ON v.section_id = e.section_id ORDER BY e.enrolled_at DESC LIMIT 500`)).rows);
}));
module.exports = router;

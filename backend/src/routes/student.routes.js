const router = require('express').Router();
const db = require('../config/db');
const { MAX_CREDITS } = require('../config/env');
const { wrap, fail, int } = require('../utils/http');
const { auth, onlySelf } = require('../middleware/auth');

// Açıq semestrin section-ları (tələbə üçün uyğunluq bayraqları ilə)
router.get('/sections', auth('student', 'registrar'), wrap(async (req, res) => {
  const studentId = req.user.role === 'student' ? req.user.id : (req.query.studentId ? int(req.query.studentId, 'studentId') : null);
  const r = await db.query(`
    SELECT v.*,
      EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = $1::int AND e.section_id = v.section_id
              AND e.status = 'enrolled') AS is_enrolled,
      (SELECT w.position FROM waitlist w WHERE w.student_id = $1::int AND w.section_id = v.section_id) AS wait_pos,
      EXISTS (SELECT 1 FROM enrollments e JOIN sections s2 ON s2.section_id = e.section_id
              WHERE e.student_id = $1::int AND e.status = 'completed'
                AND s2.course_id = s.course_id AND e.grade >= 60) AS passed,
      CASE WHEN $1::int IS NULL THEN NULL ELSE (
        SELECT string_agg(pc.code, ', ' ORDER BY pc.code)
        FROM prerequisites p JOIN courses pc ON pc.course_id = p.prereq_course_id
        WHERE p.course_id = s.course_id
          AND NOT EXISTS (SELECT 1 FROM enrollments e JOIN sections s2 ON s2.section_id = e.section_id
                          WHERE e.student_id = $1::int AND e.status = 'completed'
                            AND s2.course_id = p.prereq_course_id AND e.grade >= p.min_grade)
      ) END AS missing
    FROM v_section_availability v
    JOIN sections s ON s.section_id = v.section_id
    WHERE v.registration_open
    ORDER BY v.course_code`, [studentId]);
  res.json(r.rows);
}));

// Qeydiyyat / drop: bütün məntiq bazadadır (register_student, drop_student, trigger)
const action = fn => wrap(async (req, res) => {
  const sectionId = int(req.body.sectionId, 'sectionId');
  const studentId = req.user.role === 'student' ? req.user.id : int(req.body.studentId, 'studentId');
  const r = await db.query(`SELECT ${fn}($1, $2) AS result`, [studentId, sectionId]);
  res.json({ result: r.rows[0].result });
});
router.post('/register', auth('student', 'registrar'), action('register_student'));
router.post('/drop', auth('student', 'registrar'), action('drop_student'));

router.get('/students/:id/me', auth('student', 'registrar'), wrap(async (req, res) => {
  const id = int(req.params.id);
  onlySelf(req, id);
  const [info, summary, enrolled, waitlist, transcript] = await Promise.all([
    db.query(`SELECT st.*, d.name AS dept FROM students st JOIN departments d ON d.dept_id = st.dept_id
              WHERE st.student_id = $1`, [id]),
    db.query('SELECT * FROM v_student_summary WHERE student_id = $1', [id]),
    db.query(`SELECT e.section_id, c.code, c.title, c.credits, sem.name AS semester,
                     (CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end) AS open
              FROM enrollments e
              JOIN sections s ON s.section_id = e.section_id
              JOIN courses c ON c.course_id = s.course_id
              JOIN semesters sem ON sem.semester_id = s.semester_id
              WHERE e.student_id = $1 AND e.status = 'enrolled' ORDER BY c.code`, [id]),
    db.query(`SELECT w.section_id, w.position, c.code, c.title
              FROM waitlist w JOIN sections s ON s.section_id = w.section_id
              JOIN courses c ON c.course_id = s.course_id
              WHERE w.student_id = $1 ORDER BY c.code`, [id]),
    db.query('SELECT * FROM v_student_transcript WHERE student_id = $1 ORDER BY start_date, course_code', [id]),
  ]);
  if (!info.rows.length) throw fail(404, 'Tələbə tapılmadı');
  const load = enrolled.rows.filter(r => r.open).reduce((a, r) => a + r.credits, 0);
  res.json({ student: info.rows[0], summary: summary.rows[0], load, maxCredits: MAX_CREDITS,
             enrolled: enrolled.rows, waitlist: waitlist.rows, transcript: transcript.rows });
}));

module.exports = router;

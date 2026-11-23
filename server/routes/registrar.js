const router = require('express').Router();
const { query } = require('../db');
const { wrap } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
router.get('/stats', requireRole('registrar'), wrap(async (req, res) => {
  const t = await query(`SELECT (SELECT COUNT(*) FROM students)::int students, (SELECT COUNT(*) FROM instructors)::int instructors,
    (SELECT COUNT(*) FROM courses)::int courses, (SELECT COUNT(*) FROM sections)::int sections,
    (SELECT COUNT(*) FROM enrollments WHERE status='enrolled')::int enrollments, (SELECT COUNT(*) FROM waitlist)::int waitlisted`);
  const f = await query(`SELECT section_id, course_code, section_no, capacity, enrolled, status FROM v_section_availability ORDER BY course_code, section_no`);
  res.json({ totals: t.rows[0], sections: f.rows });
}));
module.exports = router;

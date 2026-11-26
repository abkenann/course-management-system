// Registrar paneli: statistika və demo üçün siyahılar
const router = require('express').Router();
const db = require('../config/db');
const { wrap } = require('../utils/http');
const { auth } = require('../middleware/auth');

router.get('/people', auth('registrar'), wrap(async (req, res) => {
  const [s, i] = await Promise.all([
    db.query(`SELECT student_id AS id, first_name || ' ' || last_name AS name FROM students ORDER BY name`),
    db.query(`SELECT instructor_id AS id, first_name || ' ' || last_name AS name FROM instructors ORDER BY name`),
  ]);
  res.json({ students: s.rows, instructors: i.rows });
}));

router.get('/stats', auth('registrar'), wrap(async (req, res) => {
  const [c, s] = await Promise.all([
    db.query(`SELECT (SELECT COUNT(*) FROM students) AS students, (SELECT COUNT(*) FROM instructors) AS instructors,
                     (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM sections) AS sections,
                     (SELECT COUNT(*) FROM enrollments WHERE status = 'enrolled') AS active_enrollments,
                     (SELECT COUNT(*) FROM waitlist) AS waitlisted`),
    db.query(`SELECT section_id, course_code, title, section_no, instructor, room, capacity, enrolled, waitlisted, status
              FROM v_section_availability WHERE registration_open ORDER BY course_code, section_no`),
  ]);
  res.json({ counts: c.rows[0], sections: s.rows });
}));

module.exports = router;

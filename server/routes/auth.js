const router = require('express').Router();
const { query } = require('../db');
const { wrap } = require('../middleware/errors');
router.get('/demo-users', wrap(async (req, res) => {
  const s = await query(`SELECT student_id AS id, first_name || ' ' || last_name AS name FROM students ORDER BY student_id`);
  const i = await query(`SELECT instructor_id AS id, first_name || ' ' || last_name AS name FROM instructors ORDER BY instructor_id`);
  res.json({ students: s.rows, instructors: i.rows });
}));
module.exports = router;

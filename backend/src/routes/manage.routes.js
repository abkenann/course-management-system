// Registrar idarəetməsi: kurs, section və semestr CRUD + section-un tələbə siyahısı.
// Cədvəl/sütun adları kodda sabitdir, dəyərlər həmişə parametrlə ötürülür (SQL injection yoxdur).
const express = require('express');
const db = require('../config/db');
const { wrap, fail, int } = require('../utils/http');
const { auth } = require('../middleware/auth');

module.exports = (() => {
  const router = express.Router();
  router.use(auth('registrar'));

  // ---------- yoxlama köməkçiləri ----------
  const str = (v, name, max) => {
    const s = String(v ?? '').trim();
    if (!s) throw fail(400, `"${name}" boş ola bilməz`);
    if (s.length > max) throw fail(400, `"${name}" ən çox ${max} simvol ola bilər`);
    return s;
  };
  const optStr = (v, name, max) => {
    const s = String(v ?? '').trim();
    if (!s) return null;
    if (s.length > max) throw fail(400, `"${name}" ən çox ${max} simvol ola bilər`);
    return s;
  };
  const num = (v, name, min, max) => {
    const n = Number(v);
    if (v === '' || v == null || !Number.isInteger(n) || n < min || n > max)
      throw fail(400, `"${name}" ${min}–${max} aralığında tam ədəd olmalıdır`);
    return n;
  };
  const date = (v, name) => {
    if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)))
      throw fail(400, `"${name}" düzgün tarix deyil`);
    return v;
  };
  const optId = (v, name) => (v === '' || v == null ? null : int(v, name));

  // ---------- lookups (açılan siyahılar) ----------
  router.get('/lookups', wrap(async (req, res) => {
    const q = async sql => (await db.query(sql)).rows;
    const [departments, courses, semesters, instructors] = await Promise.all([
      q(`SELECT dept_id AS id, code || ' · ' || name AS label FROM departments ORDER BY code`),
      q(`SELECT course_id AS id, code || ' · ' || title AS label FROM courses ORDER BY code`),
      q(`SELECT semester_id AS id, name AS label FROM semesters ORDER BY start_date DESC`),
      q(`SELECT instructor_id AS id, first_name || ' ' || last_name AS label FROM instructors ORDER BY 2`),
    ]);
    res.json({ departments, courses, semesters, instructors });
  }));

  // ---------- KURSLAR ----------
  const courseBody = b => ({
    code: str(b.code, 'Kod', 10).toUpperCase(),
    title: str(b.title, 'Ad', 150),
    credits: num(b.credits, 'Kredit', 1, 10),
    dept_id: int(b.dept_id, 'Kafedra'),
  });

  router.get('/courses', wrap(async (req, res) => {
    const r = await db.query(`
      SELECT c.course_id, c.code, c.title, c.credits, c.dept_id, d.code AS dept,
             (SELECT COUNT(*) FROM sections s WHERE s.course_id = c.course_id)::int AS sections
      FROM courses c JOIN departments d ON d.dept_id = c.dept_id
      ORDER BY c.code`);
    res.json(r.rows);
  }));

  router.post('/courses', wrap(async (req, res) => {
    const v = courseBody(req.body || {});
    const r = await db.query(
      `INSERT INTO courses (code, title, credits, dept_id) VALUES ($1, $2, $3, $4) RETURNING *`,
      [v.code, v.title, v.credits, v.dept_id]);
    res.status(201).json(r.rows[0]);
  }));

  router.put('/courses/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const v = courseBody(req.body || {});
    const r = await db.query(
      `UPDATE courses SET code = $1, title = $2, credits = $3, dept_id = $4 WHERE course_id = $5 RETURNING *`,
      [v.code, v.title, v.credits, v.dept_id, id]);
    if (!r.rows.length) throw fail(404, 'Kurs tapılmadı');
    res.json(r.rows[0]);
  }));

  router.delete('/courses/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const n = (await db.query('SELECT COUNT(*)::int AS n FROM sections WHERE course_id = $1', [id])).rows[0].n;
    if (n) throw fail(409, `Bu kursa aid ${n} section var. Əvvəlcə onları silin`);
    const r = await db.query('DELETE FROM courses WHERE course_id = $1', [id]);
    if (!r.rowCount) throw fail(404, 'Kurs tapılmadı');
    res.json({ ok: true });
  }));

  // ---------- SEMESTRLƏR ----------
  const semesterBody = b => {
    const v = {
      name: str(b.name, 'Ad', 30),
      start_date: date(b.start_date, 'Semestrin başlanğıcı'),
      end_date: date(b.end_date, 'Semestrin sonu'),
      reg_start: date(b.reg_start, 'Qeydiyyatın başlanğıcı'),
      reg_end: date(b.reg_end, 'Qeydiyyatın sonu'),
    };
    if (v.start_date >= v.end_date) throw fail(400, 'Semestrin başlanğıcı sonundan əvvəl olmalıdır');
    if (v.reg_start >= v.reg_end) throw fail(400, 'Qeydiyyatın başlanğıcı sonundan əvvəl olmalıdır');
    if (v.reg_end > v.end_date) throw fail(400, 'Qeydiyyat semestr bitməzdən əvvəl bağlanmalıdır');
    return v;
  };

  router.get('/semesters', wrap(async (req, res) => {
    const r = await db.query(`
      SELECT sem.*, (CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end) AS open,
             (SELECT COUNT(*) FROM sections s WHERE s.semester_id = sem.semester_id)::int AS sections
      FROM semesters sem ORDER BY sem.start_date DESC`);
    res.json(r.rows);
  }));

  router.post('/semesters', wrap(async (req, res) => {
    const v = semesterBody(req.body || {});
    const r = await db.query(
      `INSERT INTO semesters (name, start_date, end_date, reg_start, reg_end) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [v.name, v.start_date, v.end_date, v.reg_start, v.reg_end]);
    res.status(201).json(r.rows[0]);
  }));

  router.put('/semesters/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const v = semesterBody(req.body || {});
    const r = await db.query(
      `UPDATE semesters SET name = $1, start_date = $2, end_date = $3, reg_start = $4, reg_end = $5
       WHERE semester_id = $6 RETURNING *`,
      [v.name, v.start_date, v.end_date, v.reg_start, v.reg_end, id]);
    if (!r.rows.length) throw fail(404, 'Semestr tapılmadı');
    res.json(r.rows[0]);
  }));

  router.delete('/semesters/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const n = (await db.query('SELECT COUNT(*)::int AS n FROM sections WHERE semester_id = $1', [id])).rows[0].n;
    if (n) throw fail(409, `Bu semestrdə ${n} section var. Əvvəlcə onları silin`);
    const r = await db.query('DELETE FROM semesters WHERE semester_id = $1', [id]);
    if (!r.rowCount) throw fail(404, 'Semestr tapılmadı');
    res.json({ ok: true });
  }));

  // ---------- SECTION-LAR ----------
  const sectionBody = b => ({
    course_id: int(b.course_id, 'Kurs'),
    semester_id: int(b.semester_id, 'Semestr'),
    instructor_id: optId(b.instructor_id, 'Müəllim'),
    section_no: num(b.section_no, 'Section nömrəsi', 1, 99),
    capacity: num(b.capacity, 'Tutum', 1, 1000),
    room: optStr(b.room, 'Otaq', 20),
  });

  router.get('/sections', wrap(async (req, res) => {
    const r = await db.query(`
      SELECT s.section_id, s.course_id, s.semester_id, s.instructor_id, s.section_no, s.capacity, s.room,
             c.code AS course_code, c.title, sem.name AS semester,
             (CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end) AS open,
             i.first_name || ' ' || i.last_name AS instructor,
             (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.section_id AND e.status = 'enrolled')::int AS enrolled,
             (SELECT COUNT(*) FROM waitlist w WHERE w.section_id = s.section_id)::int AS waitlisted
      FROM sections s
      JOIN courses c ON c.course_id = s.course_id
      JOIN semesters sem ON sem.semester_id = s.semester_id
      LEFT JOIN instructors i ON i.instructor_id = s.instructor_id
      ORDER BY sem.start_date DESC, c.code, s.section_no`);
    res.json(r.rows);
  }));

  router.post('/sections', wrap(async (req, res) => {
    const v = sectionBody(req.body || {});
    const r = await db.query(
      `INSERT INTO sections (course_id, semester_id, instructor_id, section_no, capacity, room)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [v.course_id, v.semester_id, v.instructor_id, v.section_no, v.capacity, v.room]);
    res.status(201).json(r.rows[0]);
  }));

  router.put('/sections/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const v = sectionBody(req.body || {});
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const cur = (await client.query(`
        SELECT s.course_id, s.semester_id,
               (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.section_id AND e.status = 'enrolled')::int AS enrolled,
               (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.section_id)::int
                 + (SELECT COUNT(*) FROM waitlist w WHERE w.section_id = s.section_id)::int AS linked
        FROM sections s WHERE s.section_id = $1 FOR UPDATE OF s`, [id])).rows[0];
      if (!cur) throw fail(404, 'Section tapılmadı');
      if (cur.linked && (cur.course_id !== v.course_id || cur.semester_id !== v.semester_id))
        throw fail(409, 'Tələbə qeydiyyatı olan section-un kursunu və ya semestrini dəyişmək olmaz');
      if (v.capacity < cur.enrolled)
        throw fail(400, `Tutum yazılmış tələbə sayından (${cur.enrolled}) az ola bilməz`);

      const r = await client.query(
        `UPDATE sections SET course_id = $1, semester_id = $2, instructor_id = $3, section_no = $4,
                capacity = $5, room = $6 WHERE section_id = $7 RETURNING *`,
        [v.course_id, v.semester_id, v.instructor_id, v.section_no, v.capacity, v.room, id]);

      // Tutum artıbsa, boşalan yerlərə gözləmə siyahısından növbə ilə tələbə yazılır (trigger ilə eyni məntiq)
      let promoted = 0;
      let free = v.capacity - cur.enrolled;
      while (free > 0) {
        const next = (await client.query(
          'SELECT waitlist_id, student_id FROM waitlist WHERE section_id = $1 ORDER BY position LIMIT 1', [id])).rows[0];
        if (!next) break;
        await client.query(
          `INSERT INTO enrollments (student_id, section_id, status) VALUES ($1, $2, 'enrolled')
           ON CONFLICT (student_id, section_id) DO UPDATE SET status = 'enrolled', grade = NULL, enrolled_at = now()`,
          [next.student_id, id]);
        await client.query('DELETE FROM waitlist WHERE waitlist_id = $1', [next.waitlist_id]);
        await client.query('UPDATE waitlist SET position = position - 1 WHERE section_id = $1', [id]);
        promoted++; free--;
      }
      await client.query('COMMIT');
      res.json({ ...r.rows[0], promoted });
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }));

  router.delete('/sections/:id', wrap(async (req, res) => {
    const id = int(req.params.id);
    const c = (await db.query(`
      SELECT (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = $1 AND e.status IN ('enrolled', 'completed'))::int AS students,
             (SELECT COUNT(*) FROM waitlist w WHERE w.section_id = $1)::int AS waitlisted`, [id])).rows[0];
    if (c.students || c.waitlisted)
      throw fail(409, `Bu section-da ${c.students} tələbə və ${c.waitlisted} gözləyən var, silmək olmaz`);
    const r = await db.query('DELETE FROM sections WHERE section_id = $1', [id]);
    if (!r.rowCount) throw fail(404, 'Section tapılmadı');
    res.json({ ok: true });
  }));

  // Section-a yazılmış tələbələrin məlumatları (panelda sətrə klikləyəndə)
  router.get('/sections/:id/students', wrap(async (req, res) => {
    const id = int(req.params.id);
    const [sec, students, wl] = await Promise.all([
      db.query('SELECT * FROM v_section_availability WHERE section_id = $1', [id]),
      db.query(`
        SELECT st.student_id, st.first_name || ' ' || st.last_name AS name, st.email, d.code AS dept,
               st.admission_year, e.status, e.grade, e.enrolled_at
        FROM enrollments e
        JOIN students st ON st.student_id = e.student_id
        JOIN departments d ON d.dept_id = st.dept_id
        WHERE e.section_id = $1 AND e.status IN ('enrolled', 'completed')
        ORDER BY st.last_name, st.first_name`, [id]),
      db.query(`
        SELECT w.position, st.student_id, st.first_name || ' ' || st.last_name AS name, st.email, d.code AS dept,
               st.admission_year
        FROM waitlist w
        JOIN students st ON st.student_id = w.student_id
        JOIN departments d ON d.dept_id = st.dept_id
        WHERE w.section_id = $1 ORDER BY w.position`, [id]),
    ]);
    if (!sec.rows.length) throw fail(404, 'Section tapılmadı');
    res.json({ section: sec.rows[0], students: students.rows, waitlist: wl.rows });
  }));

  return router;
})();

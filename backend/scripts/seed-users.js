// Hər tələbə və müəllim üçün giriş hesabı yaradır (parollar scrypt ilə hash-lənir).
//   registrar : admin@adnsu.edu.az / admin123
//   müəllim   : öz e-poçtu / teacher123   (məs. farid.ahmadov@adnsu.edu.az)
//   tələbə    : öz e-poçtu / student123   (məs. aysel.mammadova@adnsu.edu.az)
const db = require('../src/config/db');
const { hashPassword: hash } = require('../src/utils/password');

(async () => {
  try {
    await db.query('TRUNCATE users RESTART IDENTITY');
    const st = await db.query('SELECT student_id, email FROM students ORDER BY student_id');
    const ins = await db.query('SELECT instructor_id, email FROM instructors ORDER BY instructor_id');

    const rows = [['admin@adnsu.edu.az', hash('admin123'), 'registrar', null, null]];
    st.rows.forEach(s => rows.push([s.email.toLowerCase(), hash('student123'), 'student', s.student_id, null]));
    ins.rows.forEach(i => rows.push([i.email.toLowerCase(), hash('teacher123'), 'instructor', null, i.instructor_id]));

    for (const r of rows) {
      await db.query(
        'INSERT INTO users (email, password_hash, role, student_id, instructor_id) VALUES ($1, $2, $3, $4, $5)', r);
    }
    console.log(`${rows.length} hesab yaradıldı (1 registrar, ${ins.rows.length} müəllim, ${st.rows.length} tələbə).`);
    console.log('Registrar: admin@adnsu.edu.az / admin123 | Müəllim: farid.ahmadov@adnsu.edu.az / teacher123 | Tələbə: aysel.mammadova@adnsu.edu.az / student123');
  } catch (err) {
    console.error('XƏTA:', err.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
})();

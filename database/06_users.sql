-- =====================================================================
-- Course Registration System | 06_users.sql
-- Giriş hesabları. Parollar düz mətn yox, scrypt hash kimi saxlanır.
-- Hesabları yaradan: backend/scripts/seed-users.js (npm run db:users)
-- Hər hesab bir rola bağlıdır: student -> students, instructor -> instructors, registrar -> heç nəyə.
-- =====================================================================

DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    user_id        SERIAL       PRIMARY KEY,
    email          VARCHAR(120) NOT NULL UNIQUE,   -- giriş e-poçtla edilir
    password_hash  TEXT         NOT NULL,
    role           VARCHAR(12)  NOT NULL CHECK (role IN ('student', 'instructor', 'registrar')),
    student_id     INT          REFERENCES students(student_id)       ON DELETE CASCADE,
    instructor_id  INT          REFERENCES instructors(instructor_id) ON DELETE CASCADE,
    created_at     TIMESTAMP    NOT NULL DEFAULT now(),
    -- rol ilə bağlı sütun həmişə uyğun olmalıdır
    CONSTRAINT chk_user_role_link CHECK (
        (role = 'student'    AND student_id IS NOT NULL AND instructor_id IS NULL) OR
        (role = 'instructor' AND instructor_id IS NOT NULL AND student_id IS NULL) OR
        (role = 'registrar'  AND student_id IS NULL AND instructor_id IS NULL)
    )
);

CREATE UNIQUE INDEX uq_users_student    ON users (student_id)    WHERE student_id    IS NOT NULL;
CREATE UNIQUE INDEX uq_users_instructor ON users (instructor_id) WHERE instructor_id IS NOT NULL;

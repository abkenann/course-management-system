 -- =====================================================================
-- Course Registration System | 01_schema.sql
-- Skripti sifirdan istənilən vaxt işlətmək olar (əvvəlcə köhnə cədvəlləri silir)
-- =====================================================================

DROP TABLE IF EXISTS waitlist      CASCADE;
DROP TABLE IF EXISTS enrollments   CASCADE;
DROP TABLE IF EXISTS sections      CASCADE;
DROP TABLE IF EXISTS prerequisites CASCADE;
DROP TABLE IF EXISTS courses       CASCADE;
DROP TABLE IF EXISTS semesters     CASCADE;
DROP TABLE IF EXISTS instructors   CASCADE;
DROP TABLE IF EXISTS students      CASCADE;
DROP TABLE IF EXISTS departments   CASCADE;

-- ---------------------------------------------------------------------
-- 1. departments
-- ---------------------------------------------------------------------
CREATE TABLE departments (
    dept_id  SERIAL       PRIMARY KEY,
    code     VARCHAR(10)  NOT NULL UNIQUE,
    name     VARCHAR(100) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- 2. students
-- ---------------------------------------------------------------------
CREATE TABLE students (
    student_id      SERIAL       PRIMARY KEY,
    first_name      VARCHAR(50)  NOT NULL,
    last_name       VARCHAR(50)  NOT NULL,
    email           VARCHAR(100) NOT NULL UNIQUE,
    dept_id         INT          NOT NULL REFERENCES departments(dept_id) ON DELETE RESTRICT,
    admission_year  SMALLINT     NOT NULL CHECK (admission_year >= 2000),
    CONSTRAINT chk_students_email CHECK (email LIKE '%_@_%.__%')
);

-- ---------------------------------------------------------------------
-- 3. instructors
-- ---------------------------------------------------------------------
CREATE TABLE instructors (
    instructor_id  SERIAL       PRIMARY KEY,
    first_name     VARCHAR(50)  NOT NULL,
    last_name      VARCHAR(50)  NOT NULL,
    email          VARCHAR(100) NOT NULL UNIQUE,
    dept_id        INT          NOT NULL REFERENCES departments(dept_id) ON DELETE RESTRICT,
    CONSTRAINT chk_instructors_email CHECK (email LIKE '%_@_%.__%')
);

-- ---------------------------------------------------------------------
-- 4. courses
-- ---------------------------------------------------------------------
CREATE TABLE courses (
    course_id  SERIAL       PRIMARY KEY,
    code       VARCHAR(10)  NOT NULL UNIQUE,
    title      VARCHAR(150) NOT NULL,
    credits    SMALLINT     NOT NULL DEFAULT 3 CHECK (credits BETWEEN 1 AND 10),
    dept_id    INT          NOT NULL REFERENCES departments(dept_id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- 5. prerequisites (courses <-> courses, M:N, self-referencing)
-- ---------------------------------------------------------------------
CREATE TABLE prerequisites (
    course_id         INT           NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    prereq_course_id  INT           NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    min_grade         NUMERIC(5,2)  NOT NULL DEFAULT 60 CHECK (min_grade BETWEEN 0 AND 100),
    PRIMARY KEY (course_id, prereq_course_id),
    CONSTRAINT chk_prereq_not_self CHECK (course_id <> prereq_course_id)   -- BR7
);

-- ---------------------------------------------------------------------
-- 6. semesters
-- ---------------------------------------------------------------------
CREATE TABLE semesters (
    semester_id  SERIAL       PRIMARY KEY,
    name         VARCHAR(30)  NOT NULL UNIQUE,
    start_date   DATE         NOT NULL,
    end_date     DATE         NOT NULL,
    reg_start    DATE         NOT NULL,
    reg_end      DATE         NOT NULL,
    CONSTRAINT chk_sem_dates  CHECK (start_date < end_date),
    CONSTRAINT chk_reg_dates  CHECK (reg_start < reg_end),
    CONSTRAINT chk_reg_in_sem CHECK (reg_end <= end_date)
);

-- ---------------------------------------------------------------------
-- 7. sections
-- ---------------------------------------------------------------------
CREATE TABLE sections (
    section_id     SERIAL    PRIMARY KEY,
    course_id      INT       NOT NULL REFERENCES courses(course_id)       ON DELETE RESTRICT,
    semester_id    INT       NOT NULL REFERENCES semesters(semester_id)   ON DELETE RESTRICT,
    instructor_id  INT                REFERENCES instructors(instructor_id) ON DELETE SET NULL,  -- NULL = hələ təyin olunmayıb
    section_no     SMALLINT  NOT NULL DEFAULT 1 CHECK (section_no > 0),
    capacity       SMALLINT  NOT NULL CHECK (capacity > 0),                                      -- BR3
    room           VARCHAR(20),
    CONSTRAINT uq_section UNIQUE (course_id, semester_id, section_no)
);

-- ---------------------------------------------------------------------
-- 8. enrollments (students <-> sections, M:N)
-- ---------------------------------------------------------------------
CREATE TABLE enrollments (
    enrollment_id  SERIAL        PRIMARY KEY,
    student_id     INT           NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    section_id     INT           NOT NULL REFERENCES sections(section_id) ON DELETE CASCADE,
    status         VARCHAR(10)   NOT NULL DEFAULT 'enrolled'
                   CHECK (status IN ('enrolled', 'dropped', 'completed')),
    grade          NUMERIC(5,2)  CHECK (grade BETWEEN 0 AND 100),
    enrolled_at    TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT uq_enrollment UNIQUE (student_id, section_id)                                     -- BR5
);

-- ---------------------------------------------------------------------
-- 9. waitlist (students <-> sections, M:N)
-- ---------------------------------------------------------------------
CREATE TABLE waitlist (
    waitlist_id  SERIAL     PRIMARY KEY,
    student_id   INT        NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    section_id   INT        NOT NULL REFERENCES sections(section_id) ON DELETE CASCADE,
    position     INT        NOT NULL CHECK (position > 0),
    created_at   TIMESTAMP  NOT NULL DEFAULT now(),
    CONSTRAINT uq_waitlist_student  UNIQUE (student_id, section_id),
    -- DEFERRABLE: növbə sürüşdürülərkən (position = position - 1) müvəqqəti təkrar yaranmasın
    CONSTRAINT uq_waitlist_position UNIQUE (section_id, position) DEFERRABLE INITIALLY DEFERRED  -- BR4
);

-- =====================================================================
-- İNDEKSLƏR
-- =====================================================================

-- Multi-column: "section-da neçə nəfər enrolled-dır" sorğusu (view, capacity yoxlaması)
-- section_id bərabərlik, status filtr kimi işlədiyi üçün section_id birinci gəlir.
CREATE INDEX idx_enroll_section_status ON enrollments (section_id, status);

-- Tələbənin keçmişi, transkript, kredit limiti yoxlaması
CREATE INDEX idx_enroll_student ON enrollments (student_id);

-- Semestr üzrə kurs/section axtarışı (UI-da əsas siyahı)
CREATE INDEX idx_sections_sem_course ON sections (semester_id, course_id);

-- FK sütunlarında JOIN-ləri sürətləndirir (PostgreSQL FK üçün avtomatik indeks yaratmır)
CREATE INDEX idx_students_dept ON students (dept_id);
CREATE INDEX idx_courses_dept  ON courses (dept_id);
CREATE INDEX idx_prereq_prereq ON prerequisites (prereq_course_id);

-- waitlist(section_id, position) üçün ayrıca indeks lazım deyil:
-- uq_waitlist_position constraint-i onu avtomatik yaradır.

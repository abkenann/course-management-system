-- =====================================================================
-- Course Registration System | 05_tests.sql
-- Business-rule və constraint testləri (valid + invalid insert/update).
--
-- Necə işləyir:
--   * Hər test ayrıca "subtransaction"-da icra olunur və sonda GERİ QAYTARILIR,
--     yəni test datanı dəyişmir. Skripti istənilən qədər təkrar işlətmək olar.
--   * Test xətanı SQLSTATE koduna və ya [BRx] etiketinə görə yoxlayır
--     (mesaj mətni PostgreSQL-in dilindən asılı olmasın deyə).
--   * Nəticə cədvəli: PASS = test gözlənildiyi kimi davrandı.
--
-- İşlətmək: npm run db:test   (və ya pgAdmin-də bütün faylı F5)
-- Əvvəl: npm run db:reset
-- =====================================================================

DROP TABLE IF EXISTS pg_temp.test_results;
CREATE TEMP TABLE test_results (
    id          SERIAL PRIMARY KEY,
    category    TEXT,
    description TEXT,
    expected    TEXT,      -- ACCEPT (qəbul olunmalı) və ya REJECT (rədd olunmalı)
    actual      TEXT,      -- ACCEPTED və ya REJECTED
    sqlstate    TEXT,
    detail      TEXT,
    verdict     TEXT       -- PASS / FAIL
);

-- ---------------------------------------------------------------------
-- Köməkçi: bir testi icra edir, nəticəni qeyd edir, dəyişiklikləri geri qaytarır.
--   p_expect : 'ACCEPT' və ya 'REJECT'
--   p_match  : ACCEPT -> funksiyanın qaytardığı mətndə olmalı (istəyə bağlı)
--              REJECT -> SQLSTATE kodu (məs. 23505) ya da xəta mesajında olmalı fraqment
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.run_test(
    p_category TEXT, p_desc TEXT, p_sql TEXT, p_expect TEXT, p_match TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
    v_accepted BOOLEAN := FALSE;
    v_result   TEXT;
    v_detail   TEXT;
    v_state    TEXT := '';
    v_verdict  TEXT;
BEGIN
    BEGIN
        IF lower(left(ltrim(p_sql), 6)) = 'select' THEN
            EXECUTE p_sql INTO v_result;
        ELSE
            EXECUTE p_sql;
        END IF;
        v_accepted := TRUE;
        v_detail   := COALESCE(v_result, 'executed without error');
        -- test dəyişikliklərini geri qaytarmaq üçün qəsdən xüsusi xəta
        RAISE EXCEPTION 'rollback test' USING ERRCODE = 'XX999';
    EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE <> 'XX999' THEN
            v_accepted := FALSE;
            v_state    := SQLSTATE;
            v_detail   := SQLERRM;
        END IF;
    END;

    IF p_expect = 'ACCEPT' THEN
        v_verdict := CASE WHEN v_accepted
                           AND (p_match IS NULL OR strpos(v_detail, p_match) > 0)
                          THEN 'PASS' ELSE 'FAIL' END;
    ELSE
        v_verdict := CASE WHEN NOT v_accepted
                           AND (p_match IS NULL OR v_state = p_match OR strpos(v_detail, p_match) > 0)
                          THEN 'PASS' ELSE 'FAIL' END;
    END IF;

    INSERT INTO test_results (category, description, expected, actual, sqlstate, detail, verdict)
    VALUES (p_category, p_desc, p_expect,
            CASE WHEN v_accepted THEN 'ACCEPTED' ELSE 'REJECTED' END,
            v_state, v_detail, v_verdict);
END;
$$;


-- =====================================================================
-- A. CONSTRAINT TESTLƏRİ (valid və invalid DML)
--    SQLSTATE: 23502 NOT NULL | 23505 UNIQUE | 23503 FK | 23514 CHECK
-- =====================================================================

-- A1. Valid əlavələr
SELECT pg_temp.run_test('Constraint', 'Valid tələbə əlavə olunur',
  $$INSERT INTO students (first_name,last_name,email,dept_id,admission_year)
    VALUES ('Test','User','test.user@adnsu.edu.az',1,2026)$$, 'ACCEPT');

SELECT pg_temp.run_test('Constraint', 'Valid kurs əlavə olunur',
  $$INSERT INTO courses (code,title,credits,dept_id) VALUES ('TST101','Test Course',3,1)$$, 'ACCEPT');

-- A2. NOT NULL
SELECT pg_temp.run_test('NOT NULL', 'last_name olmadan tələbə rədd olunur',
  $$INSERT INTO students (first_name,email,dept_id,admission_year)
    VALUES ('X','x@adnsu.edu.az',1,2026)$$, 'REJECT', '23502');

-- A3. UNIQUE
SELECT pg_temp.run_test('UNIQUE', 'Təkrar email rədd olunur',
  $$INSERT INTO students (first_name,last_name,email,dept_id,admission_year)
    VALUES ('Dup','Mail','aysel.mammadova@adnsu.edu.az',1,2026)$$, 'REJECT', '23505');

SELECT pg_temp.run_test('UNIQUE', 'Təkrar kurs kodu rədd olunur',
  $$INSERT INTO courses (code,title,credits,dept_id) VALUES ('CSE101','Dup',3,1)$$, 'REJECT', '23505');

SELECT pg_temp.run_test('UNIQUE (BR5)', 'Eyni tələbə eyni section-a ikinci dəfə yazıla bilməz (DB səviyyəsi)',
  $$INSERT INTO enrollments (student_id,section_id) VALUES (1,10)$$, 'REJECT', '23505');

SELECT pg_temp.run_test('UNIQUE', 'Eyni kurs, semestr, section_no təkrar yaradıla bilməz',
  $$INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room)
    VALUES (1,3,1,1,10,'Z1')$$, 'REJECT', '23505');

SELECT pg_temp.run_test('UNIQUE (BR4)', 'Waitlist-də eyni position təkrar olunmur',
  $q$DO $d$ BEGIN
      SET CONSTRAINTS uq_waitlist_position IMMEDIATE;
      INSERT INTO waitlist (student_id,section_id,position) VALUES (4,9,1);
    END $d$$q$, 'REJECT', '23505');

-- A4. CHECK
SELECT pg_temp.run_test('CHECK', 'admission_year < 2000 rədd olunur',
  $$INSERT INTO students (first_name,last_name,email,dept_id,admission_year)
    VALUES ('Old','Student','old@adnsu.edu.az',1,1999)$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK', 'Yanlış email formatı rədd olunur',
  $$INSERT INTO students (first_name,last_name,email,dept_id,admission_year)
    VALUES ('Bad','Mail','invalid-email',1,2026)$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK', 'credits = 11 rədd olunur (1-10 olmalıdır)',
  $$INSERT INTO courses (code,title,credits,dept_id) VALUES ('BIG','Too big',11,1)$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK (BR7)', 'Kurs özünün prerequisite-i ola bilməz',
  $$INSERT INTO prerequisites (course_id,prereq_course_id) VALUES (1,1)$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK (BR3)', 'capacity = 0 rədd olunur',
  $$INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room)
    VALUES (1,3,1,2,0,'Z2')$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK', 'grade = 150 rədd olunur (0-100 olmalıdır)',
  $$UPDATE enrollments SET grade = 150 WHERE enrollment_id = 1$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK', 'Yanlış status dəyəri rədd olunur',
  $$UPDATE enrollments SET status = 'pending' WHERE enrollment_id = 1$$, 'REJECT', '23514');

SELECT pg_temp.run_test('CHECK', 'Semestr başlama tarixi bitmədən sonra ola bilməz',
  $$INSERT INTO semesters (name,start_date,end_date,reg_start,reg_end)
    VALUES ('Bad','2027-03-01','2027-01-01','2026-12-01','2026-12-15')$$, 'REJECT', 'chk_sem_dates');

-- A5. FOREIGN KEY
SELECT pg_temp.run_test('FK', 'Mövcud olmayan department ilə tələbə rədd olunur',
  $$INSERT INTO students (first_name,last_name,email,dept_id,admission_year)
    VALUES ('No','Dept','no.dept@adnsu.edu.az',999,2026)$$, 'REJECT', '23503');

SELECT pg_temp.run_test('FK', 'Mövcud olmayan kurs ilə section rədd olunur',
  $$INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room)
    VALUES (999,3,1,1,10,'Z3')$$, 'REJECT', '23503');

SELECT pg_temp.run_test('FK RESTRICT', 'Tələbəsi olan department silinə bilməz',
  $$DELETE FROM departments WHERE dept_id = 1$$, 'REJECT', '23503');

SELECT pg_temp.run_test('FK RESTRICT', 'Section-u olan kurs silinə bilməz',
  $$DELETE FROM courses WHERE course_id = 1$$, 'REJECT', '23503');

SELECT pg_temp.run_test('FK CASCADE', 'Tələbə silinəndə qeydiyyatları da silinir (icazə verilir)',
  $$DELETE FROM students WHERE student_id = 16$$, 'ACCEPT');

SELECT pg_temp.run_test('FK SET NULL', 'Müəllim silinəndə section qalır, instructor_id NULL olur',
  $$DELETE FROM instructors WHERE instructor_id = 4$$, 'ACCEPT');


-- =====================================================================
-- B. BİZNES QAYDALARI (register_student, drop_student, trigger, view)
--    Xəta mesajları [BRx] etiketi ilə başlayır.
-- =====================================================================

-- B1. Uğurlu qeydiyyat
SELECT pg_temp.run_test('Qeydiyyat', 'Boş yeri olan section-a yazılma (tələbə 8, CSE101)',
  $$SELECT register_student(8, 7)$$, 'ACCEPT', 'ENROLLED');

SELECT pg_temp.run_test('BR4', 'Dolu section-da tələbə waitlist-ə düşür (tələbə 14, DBMS201)',
  $$SELECT register_student(14, 9)$$, 'ACCEPT', 'WAITLISTED (position 4)');

SELECT pg_temp.run_test('BR9', 'Kəsilmiş kursu (55 < 60) yenidən yazmaq olar (tələbə 4, CSE101)',
  $$SELECT register_student(4, 7)$$, 'ACCEPT', 'ENROLLED');

-- B2. BR1: qeydiyyat dövrü
SELECT pg_temp.run_test('BR1', 'Bağlı semestrə qeydiyyat rədd olunur',
  $$SELECT register_student(1, 1)$$, 'REJECT', '[BR1]');

SELECT pg_temp.run_test('BR1', 'Bağlı semestrdə drop rədd olunur',
  $$SELECT drop_student(1, 5)$$, 'REJECT', '[BR1]');

-- B3. BR2: prerequisite
SELECT pg_temp.run_test('BR2', 'CSE101-i keçməyən tələbə CSE201-ə yazıla bilməz (tələbə 4)',
  $$SELECT register_student(4, 8)$$, 'REJECT', '[BR2]');

SELECT pg_temp.run_test('BR2', 'AI303: MAT201 çatışmır (tələbə 5), mesajda MAT201 göstərilir',
  $$SELECT register_student(5, 10)$$, 'REJECT', 'MAT201');

SELECT pg_temp.run_test('BR2', 'Heç bir tarixçəsi olmayan tələbə NN401-ə yazıla bilməz',
  $$SELECT register_student(16, 11)$$, 'REJECT', '[BR2]');

-- B4. BR5: dublikatlar
SELECT pg_temp.run_test('BR5', 'Artıq yazılı olduğu section-a yenidən yazıla bilməz',
  $$SELECT register_student(1, 10)$$, 'REJECT', '[BR5]');

SELECT pg_temp.run_test('BR5', 'Artıq waitlist-də olan tələbə yenidən əlavə oluna bilməz',
  $$SELECT register_student(1, 9)$$, 'REJECT', '[BR5]');

SELECT pg_temp.run_test('BR5', 'Eyni kursun ikinci section-una eyni semestrdə yazıla bilməz',
  $q$DO $d$ DECLARE v INT; BEGIN
      INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room)
      VALUES (1,3,1,2,30,'A103') RETURNING section_id INTO v;
      PERFORM register_student(16, v);   -- tələbə 16 artıq section 7 (CSE101)-dədir
    END $d$$q$, 'REJECT', '[BR5]');

-- B5. BR9: keçilmiş kurs
SELECT pg_temp.run_test('BR9', 'Artıq keçilmiş kursa (MAT201, 84) yenidən yazıla bilməz',
  $$SELECT register_student(1, 13)$$, 'REJECT', '[BR9]');

-- B6. BR6: kredit limiti (21)
SELECT pg_temp.run_test('BR6', '20 + 3 = 23 kredit > 21, rədd olunur',
  $q$DO $d$ DECLARE c1 INT; c2 INT; a INT; b INT; BEGIN
      INSERT INTO courses (code,title,credits,dept_id) VALUES ('BIG1','Big 1',10,1) RETURNING course_id INTO c1;
      INSERT INTO courses (code,title,credits,dept_id) VALUES ('BIG2','Big 2',10,1) RETURNING course_id INTO c2;
      INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room) VALUES (c1,3,1,1,10,'X1') RETURNING section_id INTO a;
      INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room) VALUES (c2,3,1,1,10,'X2') RETURNING section_id INTO b;
      INSERT INTO enrollments (student_id,section_id) VALUES (8,a),(8,b);
      PERFORM register_student(8, 7);
    END $d$$q$, 'REJECT', '[BR6]');

SELECT pg_temp.run_test('BR6', 'Sərhəd halı: 18 + 3 = 21 kredit icazə verilir',
  $q$DO $d$ DECLARE c1 INT; c2 INT; a INT; b INT; BEGIN
      INSERT INTO courses (code,title,credits,dept_id) VALUES ('BIG1','Big 1',10,1) RETURNING course_id INTO c1;
      INSERT INTO courses (code,title,credits,dept_id) VALUES ('BIG2','Big 2',8,1)  RETURNING course_id INTO c2;
      INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room) VALUES (c1,3,1,1,10,'X1') RETURNING section_id INTO a;
      INSERT INTO sections (course_id,semester_id,instructor_id,section_no,capacity,room) VALUES (c2,3,1,1,10,'X2') RETURNING section_id INTO b;
      INSERT INTO enrollments (student_id,section_id) VALUES (8,a),(8,b);
      PERFORM register_student(8, 7);
    END $d$$q$, 'ACCEPT');

-- B7. Mövcud olmayan obyektlər
SELECT pg_temp.run_test('Validasiya', 'Mövcud olmayan tələbə',
  $$SELECT register_student(999, 7)$$, 'REJECT', 'does not exist');

SELECT pg_temp.run_test('Validasiya', 'Mövcud olmayan section',
  $$SELECT register_student(1, 999)$$, 'REJECT', 'does not exist');

-- B8. Drop, waitlist və trigger (BR8)
SELECT pg_temp.run_test('BR8 trigger', 'Drop zamanı waitlist-dəki 1-ci tələbə avtomatik yazılır, növbə irəli çəkilir',
  $q$DO $d$ BEGIN
      PERFORM drop_student(5, 9);
      IF NOT EXISTS (SELECT 1 FROM enrollments
                      WHERE student_id = 1 AND section_id = 9 AND status = 'enrolled') THEN
          RAISE EXCEPTION 'promotion failed: student 1 not enrolled';
      END IF;
      IF EXISTS (SELECT 1 FROM waitlist WHERE student_id = 1 AND section_id = 9) THEN
          RAISE EXCEPTION 'student 1 still on waitlist';
      END IF;
      IF (SELECT position FROM waitlist WHERE student_id = 2 AND section_id = 9) <> 1
      OR (SELECT position FROM waitlist WHERE student_id = 3 AND section_id = 9) <> 2 THEN
          RAISE EXCEPTION 'queue not shifted';
      END IF;
    END $d$$q$, 'ACCEPT');

SELECT pg_temp.run_test('Waitlist', 'Waitlist-dən çıxan tələbədən sonrakılar irəli çəkilir',
  $q$DO $d$ BEGIN
      PERFORM drop_student(2, 9);
      IF (SELECT position FROM waitlist WHERE student_id = 1 AND section_id = 9) <> 1
      OR (SELECT position FROM waitlist WHERE student_id = 3 AND section_id = 9) <> 2 THEN
          RAISE EXCEPTION 'queue not shifted';
      END IF;
    END $d$$q$, 'ACCEPT');

SELECT pg_temp.run_test('Drop', 'Yazılı olmayan tələbə drop edə bilməz',
  $$SELECT drop_student(16, 10)$$, 'REJECT', 'not enrolled');

SELECT pg_temp.run_test('Drop', 'Drop edib yenidən yazılanda təkrar sətir yaranmır (status yenilənir)',
  $q$DO $d$ BEGIN
      PERFORM register_student(8, 7);
      PERFORM drop_student(8, 7);
      PERFORM register_student(8, 7);
      IF (SELECT COUNT(*) FROM enrollments WHERE student_id = 8 AND section_id = 7) <> 1 THEN
          RAISE EXCEPTION 'duplicate enrollment row';
      END IF;
    END $d$$q$, 'ACCEPT');

-- B9. View-lar
SELECT pg_temp.run_test('View', 'v_section_availability: dolu section "Full" göstərilir',
  $q$DO $d$ BEGIN
      IF (SELECT status FROM v_section_availability WHERE section_id = 9) <> 'Full' THEN
          RAISE EXCEPTION 'expected Full';
      END IF;
    END $d$$q$, 'ACCEPT');

SELECT pg_temp.run_test('View', 'v_section_availability: bağlı semestr "Closed" göstərilir',
  $q$DO $d$ BEGIN
      IF (SELECT status FROM v_section_availability WHERE section_id = 1) <> 'Closed' THEN
          RAISE EXCEPTION 'expected Closed';
      END IF;
    END $d$$q$, 'ACCEPT');


-- =====================================================================
-- NƏTİCƏ
-- =====================================================================
SELECT id::TEXT AS id, category, description, expected, actual, sqlstate, verdict, detail
FROM (
    SELECT id, id AS ord, category, description, expected, actual, sqlstate, verdict, detail
    FROM test_results
    UNION ALL
    SELECT NULL, 9999, 'TOTAL', 'Keçən testlər / ümumi',
           '', '', '',
           COUNT(*) FILTER (WHERE verdict = 'PASS') || ' / ' || COUNT(*),
           CASE WHEN COUNT(*) FILTER (WHERE verdict = 'FAIL') = 0
                THEN 'Bütün testlər keçdi' ELSE 'FAIL olan testlər var' END
    FROM test_results
) t
ORDER BY ord;

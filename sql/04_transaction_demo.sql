-- =====================================================================
-- Course Registration System | 04_transaction_demo.sql
-- COMMIT / ROLLBACK nümunələri. npm skriptlərinə QOŞULMUR, çünki data dəyişir.
-- pgAdmin Query Tool-da hər addımı seçib F5 ilə işlət (sətir-sətir, blok-blok).
-- Data pozulsa: npm run db:reset
-- =====================================================================


-- =====================================================================
-- DEMO 1: ROLLBACK, drop + waitlist promotion bir bütöv əməliyyat kimi geri qaytarılır
-- =====================================================================

-- 1a. Əvvəlki vəziyyət (DBMS201, section 9): enrolled 5 və 6, waitlist 1, 2, 3
SELECT student_id, status FROM enrollments WHERE section_id = 9 ORDER BY student_id;
SELECT position, student_id FROM waitlist WHERE section_id = 9 ORDER BY position;

-- 1b. Əməliyyat
BEGIN;
    SELECT drop_student(5, 9);   -- tələbə 5 drop edir, trigger tələbə 1-i avtomatik yazır
    -- Gözlənilən: 1 enrolled, 5 dropped, 6 enrolled
    SELECT student_id, status FROM enrollments WHERE section_id = 9 ORDER BY student_id;
    -- Gözlənilən waitlist: tələbə 2 -> #1, tələbə 3 -> #2
    SELECT position, student_id FROM waitlist WHERE section_id = 9 ORDER BY position;
ROLLBACK;

-- 1c. Yoxla: hər şey əvvəlki vəziyyətdədir (5 və 6 enrolled, waitlist 1, 2, 3)
SELECT student_id, status FROM enrollments WHERE section_id = 9 ORDER BY student_id;
SELECT position, student_id FROM waitlist WHERE section_id = 9 ORDER BY position;


-- =====================================================================
-- DEMO 2: ROLLBACK, ikinci addım xəta verir, birinci addım da ləğv olunur
-- Tələbə 4 iki kursa birlikdə yazılmaq istəyir:
--   CSE101 (section 7): uğurlu (55 ilə kəsilib, təkrar yaza bilər)
--   CSE201 (section 8): XƏTA, prerequisite CSE101 keçilməyib
-- =====================================================================
BEGIN;
    SELECT register_student(4, 7);   -- ENROLLED
    SELECT register_student(4, 8);   -- ERROR: [BR2] Prerequisites not met for CSE201: CSE101 (min 60)
    -- Xətadan sonra transaction "aborted" vəziyyətdədir, aşağıdakı ROLLBACK-i ayrıca işlət.
ROLLBACK;

-- Yoxla: 0 sətir (CSE101-ə yazılma da geri qaytarılıb)
SELECT * FROM enrollments WHERE student_id = 4 AND section_id = 7;


-- =====================================================================
-- DEMO 3: COMMIT, kursu dəyişmək (bir kursdan drop + digərinə yazılma)
-- Tələbə 15: MAT201-dən (section 13) çıxıb CSE101-ə (section 7) keçir.
-- =====================================================================
BEGIN;
    SELECT drop_student(15, 13);      -- DROPPED
    SELECT register_student(15, 7);   -- ENROLLED
COMMIT;

-- Yoxla: section 13 -> dropped, section 7 -> enrolled
SELECT section_id, status FROM enrollments
WHERE student_id = 15 AND section_id IN (7, 13)
ORDER BY section_id;

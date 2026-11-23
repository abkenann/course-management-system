-- =====================================================================
-- Course Registration System | 02_seed.sql
-- Təkrar işlədilə bilər: əvvəlcə cədvəlləri təmizləyir, ID-ləri 1-dən başladır.
-- ID-lər deterministikdir, ona görə aşağıda FK-lər rəqəmlə yazılıb.
-- =====================================================================

TRUNCATE waitlist, enrollments, sections, prerequisites, courses,
         semesters, instructors, students, departments
RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- departments (4)   1=CS  2=MATH  3=EE  4=BUS
-- ---------------------------------------------------------------------
INSERT INTO departments (code, name) VALUES
('CS',   'Computer Science'),
('MATH', 'Mathematics'),
('EE',   'Electrical Engineering'),
('BUS',  'Business Administration');

-- ---------------------------------------------------------------------
-- students (16)
-- ---------------------------------------------------------------------
INSERT INTO students (first_name, last_name, email, dept_id, admission_year) VALUES
('Aysel',  'Mammadova',  'aysel.mammadova@adnsu.edu.az',  1, 2023),  --  1
('Elvin',  'Hasanov',    'elvin.hasanov@adnsu.edu.az',    1, 2023),  --  2
('Nigar',  'Aliyeva',    'nigar.aliyeva@adnsu.edu.az',    1, 2024),  --  3
('Rashad', 'Guliyev',    'rashad.guliyev@adnsu.edu.az',   1, 2024),  --  4
('Leyla',  'Huseynova',  'leyla.huseynova@adnsu.edu.az',  1, 2024),  --  5
('Tural',  'Ismayilov',  'tural.ismayilov@adnsu.edu.az',  1, 2025),  --  6
('Sevinj', 'Rzayeva',    'sevinj.rzayeva@adnsu.edu.az',   2, 2023),  --  7
('Orkhan', 'Abbasov',    'orkhan.abbasov@adnsu.edu.az',   2, 2024),  --  8
('Gunay',  'Karimova',   'gunay.karimova@adnsu.edu.az',   3, 2023),  --  9
('Murad',  'Jafarov',    'murad.jafarov@adnsu.edu.az',    3, 2024),  -- 10
('Aynur',  'Najafova',   'aynur.najafova@adnsu.edu.az',   4, 2023),  -- 11
('Kamran', 'Sadigov',    'kamran.sadigov@adnsu.edu.az',   4, 2025),  -- 12
('Fidan',  'Mustafayeva','fidan.mustafayeva@adnsu.edu.az',1, 2025),  -- 13
('Ilkin',  'Bagirov',    'ilkin.bagirov@adnsu.edu.az',    1, 2025),  -- 14
('Zahra',  'Aliyeva',    'zahra.aliyeva@adnsu.edu.az',    2, 2025),  -- 15
('Samir',  'Valiyev',    'samir.valiyev@adnsu.edu.az',    1, 2026);  -- 16

-- ---------------------------------------------------------------------
-- instructors (5)
-- ---------------------------------------------------------------------
INSERT INTO instructors (first_name, last_name, email, dept_id) VALUES
('Farid',  'Ahmadov',   'farid.ahmadov@adnsu.edu.az',   1),  -- 1
('Sabina', 'Qasimova',  'sabina.qasimova@adnsu.edu.az', 1),  -- 2
('Ramil',  'Mehdiyev',  'ramil.mehdiyev@adnsu.edu.az',  2),  -- 3
('Lala',   'Hajiyeva',  'lala.hajiyeva@adnsu.edu.az',   3),  -- 4
('Vusal',  'Nasirov',   'vusal.nasirov@adnsu.edu.az',   4);  -- 5

-- ---------------------------------------------------------------------
-- courses (10)
-- ---------------------------------------------------------------------
INSERT INTO courses (code, title, credits, dept_id) VALUES
('CSE101',  'Introduction to Programming', 3, 1),  --  1
('MAT101',  'Calculus I',                  4, 2),  --  2
('CSE201',  'Data Structures',             3, 1),  --  3
('DBMS201', 'Database Systems',            3, 1),  --  4
('MAT201',  'Linear Algebra',              3, 2),  --  5
('AI303',   'Artificial Intelligence',     3, 1),  --  6
('NN401',   'Neural Networks',             3, 1),  --  7
('DM305',   'Data Mining',                 3, 1),  --  8
('EE101',   'Circuits I',                  4, 3),  --  9
('BUS101',  'Principles of Management',    3, 4);  -- 10

-- ---------------------------------------------------------------------
-- prerequisites (7)   (course_id, prereq_course_id, min_grade)
-- ---------------------------------------------------------------------
INSERT INTO prerequisites (course_id, prereq_course_id, min_grade) VALUES
(3, 1, 60),   -- CSE201  <- CSE101
(4, 3, 60),   -- DBMS201 <- CSE201
(5, 2, 60),   -- MAT201  <- MAT101
(6, 3, 65),   -- AI303   <- CSE201 (min 65)
(6, 5, 60),   -- AI303   <- MAT201
(7, 6, 70),   -- NN401   <- AI303  (min 70)
(8, 4, 60);   -- DM305   <- DBMS201

-- ---------------------------------------------------------------------
-- semesters (3)
-- 1 = Fall 2025 (keçmiş), 2 = Spring 2026 (keçmiş)
-- 3 = Spring 2027: qeydiyyat dövrü BU GÜNƏ görə hesablanır, yəni skript
--     nə vaxt işlədilsə də qeydiyyat açıq olur (BR1 testi üçün).
-- ---------------------------------------------------------------------
INSERT INTO semesters (name, start_date, end_date, reg_start, reg_end) VALUES
('Fall 2025',   '2025-09-15', '2026-01-23', '2025-08-18', '2025-09-12'),
('Spring 2026', '2026-02-09', '2026-06-05', '2026-01-12', '2026-02-06'),
('Spring 2027', CURRENT_DATE + 60, CURRENT_DATE + 180, CURRENT_DATE - 14, CURRENT_DATE + 30);

-- ---------------------------------------------------------------------
-- sections (13)   (course_id, semester_id, instructor_id, section_no, capacity, room)
-- ---------------------------------------------------------------------
INSERT INTO sections (course_id, semester_id, instructor_id, section_no, capacity, room) VALUES
-- Fall 2025
(1,  1, 1, 1, 30, 'A101'),   --  1 CSE101
(2,  1, 3, 1, 30, 'B201'),   --  2 MAT101
(9,  1, 4, 1, 25, 'C101'),   --  3 EE101
(10, 1, 5, 1, 30, 'D101'),   --  4 BUS101
-- Spring 2026
(3,  2, 2, 1, 25, 'A102'),   --  5 CSE201
(5,  2, 3, 1, 25, 'B202'),   --  6 MAT201
-- Spring 2027 (açıq qeydiyyat)
(1,  3, 1, 1, 30, 'A101'),   --  7 CSE101
(3,  3, 2, 1, 25, 'A102'),   --  8 CSE201
(4,  3, 1, 1,  2, 'A201'),   --  9 DBMS201  (kiçik tutum: dolu olacaq)
(6,  3, 2, 1,  2, 'A301'),   -- 10 AI303    (kiçik tutum: dolu olacaq)
(7,  3, 2, 1, 20, 'A302'),   -- 11 NN401    (heç kim prerequisite-i keçməyib)
(8,  3, 1, 1, 20, 'A202'),   -- 12 DM305    (heç kim prerequisite-i keçməyib)
(5,  3, 3, 1, 25, 'B202');   -- 13 MAT201

-- ---------------------------------------------------------------------
-- enrollments: tamamlanmış keçmiş kurslar (qiymətlərlə)
-- 60-dan aşağı qiymət = kursu keçməyib (prerequisite testləri üçün)
-- ---------------------------------------------------------------------
INSERT INTO enrollments (student_id, section_id, status, grade, enrolled_at) VALUES
-- Section 1: CSE101 (Fall 2025)
(1,  1, 'completed', 92, '2025-09-01'),
(2,  1, 'completed', 85, '2025-09-01'),
(3,  1, 'completed', 78, '2025-09-02'),
(4,  1, 'completed', 55, '2025-09-02'),   -- KEÇMƏYİB
(5,  1, 'completed', 88, '2025-09-03'),
(6,  1, 'completed', 70, '2025-09-03'),
(13, 1, 'completed', 81, '2025-09-04'),
(14, 1, 'completed', 64, '2025-09-04'),
-- Section 2: MAT101 (Fall 2025)
(1,  2, 'completed', 80, '2025-09-01'),
(2,  2, 'completed', 74, '2025-09-01'),
(3,  2, 'completed', 90, '2025-09-02'),
(4,  2, 'completed', 62, '2025-09-02'),
(5,  2, 'completed', 58, '2025-09-03'),   -- KEÇMƏYİB
(7,  2, 'completed', 95, '2025-09-03'),
(8,  2, 'completed', 83, '2025-09-04'),
(15, 2, 'completed', 77, '2025-09-04'),
(13, 2, 'completed', 69, '2025-09-05'),
-- Section 3: EE101 (Fall 2025)
(9,  3, 'completed', 88, '2025-09-01'),
(10, 3, 'completed', 72, '2025-09-02'),
-- Section 4: BUS101 (Fall 2025)
(11, 4, 'completed', 91, '2025-09-01'),
(12, 4, 'completed', 66, '2025-09-02'),
-- Section 5: CSE201 (Spring 2026)
(1,  5, 'completed', 90, '2026-01-20'),
(2,  5, 'completed', 81, '2026-01-20'),
(3,  5, 'completed', 73, '2026-01-21'),
(5,  5, 'completed', 77, '2026-01-21'),
(6,  5, 'completed', 65, '2026-01-22'),
(13, 5, 'completed', 59, '2026-01-22'),   -- KEÇMƏYİB (yenidən yazılıb, section 8)
(14, 5, 'completed', 68, '2026-01-23'),
-- Section 6: MAT201 (Spring 2026)
(1,  6, 'completed', 84, '2026-01-20'),
(2,  6, 'completed', 70, '2026-01-20'),
(3,  6, 'completed', 88, '2026-01-21'),
(7,  6, 'completed', 92, '2026-01-21'),
(8,  6, 'completed', 79, '2026-01-22');

-- ---------------------------------------------------------------------
-- enrollments: cari semestr (Spring 2027), enrolled_at = now() (default)
-- ---------------------------------------------------------------------
INSERT INTO enrollments (student_id, section_id, status) VALUES
-- Section 7: CSE101
(16, 7, 'enrolled'),
(11, 7, 'enrolled'),
(12, 7, 'enrolled'),
-- Section 8: CSE201
(13, 8, 'enrolled'),
-- Section 9: DBMS201 (capacity 2 -> DOLU)
(5,  9, 'enrolled'),
(6,  9, 'enrolled'),
-- Section 10: AI303 (capacity 2 -> DOLU)
(1, 10, 'enrolled'),
(2, 10, 'enrolled'),
-- Section 13: MAT201
(15, 13, 'enrolled'),
(13, 13, 'enrolled'),
(4,  13, 'dropped');   -- drop edilmiş qeydiyyat (capacity-ə sayılmır)

-- ---------------------------------------------------------------------
-- waitlist (4): yalnız prerequisite-i keçmiş tələbələr
-- ---------------------------------------------------------------------
INSERT INTO waitlist (student_id, section_id, position) VALUES
(1, 9, 1),   -- DBMS201 növbə #1
(2, 9, 2),   -- DBMS201 növbə #2
(3, 9, 3),   -- DBMS201 növbə #3
(3, 10, 1);  -- AI303   növbə #1

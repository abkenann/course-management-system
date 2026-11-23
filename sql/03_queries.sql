-- =====================================================================
-- Course Registration System | 03_queries.sql
-- 18 sorğu. pgAdmin-də hər sorğunu ayrıca seçib F5 ilə işlət
-- (pgAdmin bir dəfəyə yalnız sonuncu SELECT-in nəticəsini göstərir).
-- "Açıq semestr" = bu gün qeydiyyat dövrü içində olan semestr (Spring 2027).
-- =====================================================================


-- ---------------------------------------------------------------------
-- A. FİLTRLƏMƏ VƏ SIRALAMA
-- ---------------------------------------------------------------------

-- Q1. CS departamentinin 3 və daha çox kreditli kursları (kredit azalan, sonra kod üzrə)
-- Gözlənilən: 6 sətir (hamısı 3 kreditli CS kursu)
SELECT c.code, c.title, c.credits
FROM courses c
JOIN departments d ON d.dept_id = c.dept_id
WHERE d.code = 'CS' AND c.credits >= 3
ORDER BY c.credits DESC, c.code;

-- Q2. 2024-2025-ci illərdə qəbul olunmuş CS tələbələri (subquery ilə dept tapılır)
-- Gözlənilən: 6 sətir
SELECT student_id, first_name, last_name, email, admission_year
FROM students
WHERE admission_year BETWEEN 2024 AND 2025
  AND dept_id = (SELECT dept_id FROM departments WHERE code = 'CS')
ORDER BY admission_year DESC, last_name;


-- ---------------------------------------------------------------------
-- B. JOIN-LAR (INNER və OUTER)
-- ---------------------------------------------------------------------

-- Q3. INNER JOIN: açıq semestrdəki section-lar (kurs, müəllim, tutum, otaq)
-- Gözlənilən: 7 sətir
SELECT sem.name AS semester, c.code, c.title, s.section_no,
       i.first_name || ' ' || i.last_name AS instructor,
       s.capacity, s.room
FROM sections s
JOIN courses c     ON c.course_id    = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
JOIN instructors i ON i.instructor_id = s.instructor_id
WHERE CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end
ORDER BY c.code;

-- Q4. LEFT JOIN: hər tələbənin hazırda yazıldığı kurs sayı (0 olanlar da görünür)
-- Gözlənilən: 16 sətir; tələbə 13 -> 2, tələbə 1 -> 1, bəziləri 0
SELECT st.student_id, st.first_name || ' ' || st.last_name AS student,
       COUNT(e.enrollment_id) AS current_courses
FROM students st
LEFT JOIN enrollments e
       ON e.student_id = st.student_id AND e.status = 'enrolled'
GROUP BY st.student_id, st.first_name, st.last_name
ORDER BY current_courses DESC, st.last_name;

-- Q5. LEFT JOIN + IS NULL (anti-join): açıq semestrdə heç bir tələbəsi olmayan section-lar
-- Gözlənilən: 2 sətir (DM305, NN401)
SELECT c.code, c.title, s.section_no
FROM sections s
JOIN courses c     ON c.course_id    = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
LEFT JOIN enrollments e
       ON e.section_id = s.section_id AND e.status = 'enrolled'
WHERE CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end
  AND e.enrollment_id IS NULL
ORDER BY c.code;

-- Q6. LEFT JOIN + COUNT: müəllimlərin açıq semestrdəki section sayı (0 olanlar da görünür)
-- Gözlənilən: Ahmadov 3, Qasimova 3, Mehdiyev 1, Hajiyeva 0, Nasirov 0
SELECT i.first_name || ' ' || i.last_name AS instructor,
       COUNT(s.section_id) AS open_sections
FROM instructors i
LEFT JOIN (sections s
           JOIN semesters sem ON sem.semester_id = s.semester_id
                             AND CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end)
       ON s.instructor_id = i.instructor_id
GROUP BY i.instructor_id, i.first_name, i.last_name
ORDER BY open_sections DESC, i.last_name;


-- ---------------------------------------------------------------------
-- C. QRUPLAMA VƏ AGREQASİYA
-- ---------------------------------------------------------------------

-- Q7. Hər açıq section üçün tutum, yazılan, boş yer və status (UI-dakı cədvəlin əsası)
-- Gözlənilən: AI303 -> 2/2 Full, DBMS201 -> 2/2 Full, qalanları Available
SELECT c.code, s.section_no, s.capacity,
       COUNT(e.enrollment_id)                  AS enrolled,
       s.capacity - COUNT(e.enrollment_id)     AS free_seats,
       CASE WHEN COUNT(e.enrollment_id) >= s.capacity THEN 'Full' ELSE 'Available' END AS status
FROM sections s
JOIN courses c     ON c.course_id    = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
LEFT JOIN enrollments e
       ON e.section_id = s.section_id AND e.status = 'enrolled'
WHERE CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end
GROUP BY s.section_id, c.code, s.section_no, s.capacity
ORDER BY c.code;

-- Q8. Hər kurs üzrə tamamlayan sayı, orta, ən yüksək və ən aşağı qiymət
SELECT c.code, c.title,
       COUNT(*)              AS students,
       ROUND(AVG(e.grade),2) AS avg_grade,
       MAX(e.grade)          AS best,
       MIN(e.grade)          AS worst
FROM enrollments e
JOIN sections s ON s.section_id = e.section_id
JOIN courses c  ON c.course_id  = s.course_id
WHERE e.status = 'completed'
GROUP BY c.course_id, c.code, c.title
ORDER BY avg_grade DESC;

-- Q17. Hər tələbənin açıq semestrdəki kredit yükü (BR6 kredit limiti yoxlamasının əsası)
-- Gözlənilən: tələbə 13 -> 6 kredit, tələbə 1 -> 3 kredit və s.
SELECT st.student_id, st.first_name || ' ' || st.last_name AS student,
       SUM(c.credits) AS credit_load
FROM enrollments e
JOIN students st   ON st.student_id  = e.student_id
JOIN sections s    ON s.section_id   = e.section_id
JOIN courses c     ON c.course_id    = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
WHERE e.status = 'enrolled'
  AND CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end
GROUP BY st.student_id, st.first_name, st.last_name
ORDER BY credit_load DESC, st.last_name;


-- ---------------------------------------------------------------------
-- D. HAVING
-- ---------------------------------------------------------------------

-- Q9. Ən azı 5 tələbənin tamamladığı və orta balı 80-dən aşağı olan kurslar
-- Gözlənilən: CSE101 (76.63), MAT101 (76.44), CSE201 (73.29)
SELECT c.code, c.title, COUNT(*) AS students, ROUND(AVG(e.grade),2) AS avg_grade
FROM enrollments e
JOIN sections s ON s.section_id = e.section_id
JOIN courses c  ON c.course_id  = s.course_id
WHERE e.status = 'completed'
GROUP BY c.course_id, c.code, c.title
HAVING COUNT(*) >= 5 AND AVG(e.grade) < 80
ORDER BY avg_grade;

-- Q10. Ən azı 6 kredit tamamlamış tələbələrin kreditə görə çəkili orta balı
-- (qiymət 0-100 şkalasındadır, ona görə "GPA" yox, "weighted average" adlandırırıq)
SELECT st.student_id, st.first_name || ' ' || st.last_name AS student,
       SUM(c.credits) AS credits_completed,
       ROUND(SUM(e.grade * c.credits) / SUM(c.credits), 2) AS weighted_avg
FROM students st
JOIN enrollments e ON e.student_id = st.student_id AND e.status = 'completed'
JOIN sections s    ON s.section_id = e.section_id
JOIN courses c     ON c.course_id  = s.course_id
GROUP BY st.student_id, st.first_name, st.last_name
HAVING SUM(c.credits) >= 6
ORDER BY weighted_avg DESC;


-- ---------------------------------------------------------------------
-- E. SUBQUERY-LƏR
-- ---------------------------------------------------------------------

-- Q11. Skalyar subquery: bütün qiymətlərin ümumi ortasından yüksək alınan nəticələr
SELECT st.first_name || ' ' || st.last_name AS student, c.code, e.grade
FROM enrollments e
JOIN students st ON st.student_id = e.student_id
JOIN sections s  ON s.section_id  = e.section_id
JOIN courses c   ON c.course_id   = s.course_id
WHERE e.grade > (SELECT AVG(grade) FROM enrollments WHERE grade IS NOT NULL)
ORDER BY e.grade DESC, student;

-- Q12. NOT EXISTS: heç bir kursu hələ tamamlamamış tələbələr
-- Gözlənilən: 1 sətir (Samir Valiyev, 2026-da qəbul olunub)
SELECT st.student_id, st.first_name, st.last_name, st.admission_year
FROM students st
WHERE NOT EXISTS (SELECT 1
                  FROM enrollments e
                  WHERE e.student_id = st.student_id AND e.status = 'completed');

-- Q13. IN subquery: başqa kursun prerequisite-i olan kurslar
-- Gözlənilən: CSE101, MAT101, CSE201, DBMS201, MAT201, AI303
SELECT code, title
FROM courses
WHERE course_id IN (SELECT prereq_course_id FROM prerequisites)
ORDER BY code;

-- Q14. FROM-da subquery (derived table): hazırda dolu olan section-lar
-- Gözlənilən: AI303 və DBMS201 (2/2)
SELECT c.code, s.section_no, s.capacity, x.enrolled
FROM (SELECT section_id, COUNT(*) AS enrolled
      FROM enrollments
      WHERE status = 'enrolled'
      GROUP BY section_id) x
JOIN sections s ON s.section_id = x.section_id
JOIN courses c  ON c.course_id  = s.course_id
WHERE x.enrolled >= s.capacity
ORDER BY c.code;

-- Q15. Korrelyasiyalı NOT EXISTS: tələbənin section üçün ödəmədiyi prerequisite-lər
-- Aşağıdakı 4 (tələbə) və 8 (section) dəyərlərini dəyişib sına:
--   (4, 8)  -> CSE101 çatışmır (qiymət 55 < 60)
--   (5, 10) -> MAT201 çatışır (heç alınmayıb)
--   (1, 10) -> 0 sətir (hər şey ödənilib)
-- Bu məntiq register_student funksiyasında istifadə olunacaq (Addım 8).
SELECT c.code AS course, pc.code AS missing_prereq, p.min_grade
FROM sections s
JOIN courses c        ON c.course_id  = s.course_id
JOIN prerequisites p  ON p.course_id  = c.course_id
JOIN courses pc       ON pc.course_id = p.prereq_course_id
WHERE s.section_id = 8
  AND NOT EXISTS (SELECT 1
                  FROM enrollments e
                  JOIN sections s2 ON s2.section_id = e.section_id
                  WHERE e.student_id = 4
                    AND e.status = 'completed'
                    AND s2.course_id = p.prereq_course_id
                    AND e.grade >= p.min_grade);

-- Q18. SELECT içində skalyar subquery-lər: hər departamentdə tələbə, müəllim və kurs sayı
SELECT d.code, d.name,
       (SELECT COUNT(*) FROM students    st WHERE st.dept_id = d.dept_id) AS students,
       (SELECT COUNT(*) FROM instructors i  WHERE i.dept_id  = d.dept_id) AS instructors,
       (SELECT COUNT(*) FROM courses     c  WHERE c.dept_id  = d.dept_id) AS courses
FROM departments d
ORDER BY students DESC;


-- ---------------------------------------------------------------------
-- F. WAITLIST
-- ---------------------------------------------------------------------

-- Q16. Hər section üçün gözləmə siyahısı (FIFO sırası ilə)
-- Gözlənilən: DBMS201 -> Aysel(1), Elvin(2), Nigar(3); AI303 -> Nigar(1)
SELECT c.code, s.section_no, w.position,
       st.first_name || ' ' || st.last_name AS student,
       w.created_at
FROM waitlist w
JOIN students st ON st.student_id = w.student_id
JOIN sections s  ON s.section_id  = w.section_id
JOIN courses c   ON c.course_id   = s.course_id
ORDER BY c.code, w.position;

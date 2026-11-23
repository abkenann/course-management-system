-- =====================================================================
-- Course Registration System | 04_logic.sql
-- 3 view, 2 function (register_student, drop_student), 1 trigger
-- PostgreSQL 11+ tələb olunur (EXECUTE FUNCTION sintaksisi).
-- Xəta mesajları [BRx] ilə başlayır, hansı biznes qaydasının pozulduğunu göstərir.
-- =====================================================================


-- =====================================================================
-- VIEW 1: v_section_availability
-- Hər section üçün tutum, yazılan, boş yer, waitlist sayı və status.
-- UI-dakı "Course / Capacity / Enrolled / Status" cədvəli məhz bundan oxuyacaq.
-- =====================================================================
DROP VIEW IF EXISTS v_student_summary;
DROP VIEW IF EXISTS v_student_transcript;
DROP VIEW IF EXISTS v_section_availability;

CREATE VIEW v_section_availability AS
SELECT s.section_id,
       sem.name                                   AS semester,
       c.code                                     AS course_code,
       c.title,
       s.section_no,
       i.first_name || ' ' || i.last_name         AS instructor,
       s.room,
       s.capacity,
       COUNT(e.enrollment_id)                     AS enrolled,
       s.capacity - COUNT(e.enrollment_id)        AS free_seats,
       (SELECT COUNT(*) FROM waitlist w
         WHERE w.section_id = s.section_id)       AS waitlisted,
       (CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end) AS registration_open,
       CASE
           WHEN NOT (CURRENT_DATE BETWEEN sem.reg_start AND sem.reg_end) THEN 'Closed'
           WHEN COUNT(e.enrollment_id) >= s.capacity                     THEN 'Full'
           ELSE 'Available'
       END                                        AS status
FROM sections s
JOIN courses c     ON c.course_id     = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
LEFT JOIN instructors i ON i.instructor_id = s.instructor_id
LEFT JOIN enrollments e ON e.section_id = s.section_id AND e.status = 'enrolled'
GROUP BY s.section_id, sem.semester_id, c.course_id, i.instructor_id;


-- =====================================================================
-- VIEW 2: v_student_transcript
-- Tələbənin tamamladığı kurslar (qiymət, keçib/keçməyib).
-- Keçid balı 60-dır.
-- =====================================================================
CREATE VIEW v_student_transcript AS
SELECT st.student_id,
       st.first_name || ' ' || st.last_name AS student,
       sem.name       AS semester,
       sem.start_date,
       c.code         AS course_code,
       c.title,
       c.credits,
       e.grade,
       (e.grade >= 60) AS passed
FROM enrollments e
JOIN students st   ON st.student_id   = e.student_id
JOIN sections s    ON s.section_id    = e.section_id
JOIN courses c     ON c.course_id     = s.course_id
JOIN semesters sem ON sem.semester_id = s.semester_id
WHERE e.status = 'completed';


-- =====================================================================
-- VIEW 3: v_student_summary
-- Hər tələbə üçün keçdiyi kurs sayı, qazandığı kredit, çəkili orta bal.
-- =====================================================================
CREATE VIEW v_student_summary AS
SELECT st.student_id,
       st.first_name || ' ' || st.last_name AS student,
       d.code AS dept,
       COUNT(t.course_code) FILTER (WHERE t.passed)             AS courses_passed,
       COALESCE(SUM(t.credits) FILTER (WHERE t.passed), 0)      AS credits_earned,
       ROUND(SUM(t.grade * t.credits) / NULLIF(SUM(t.credits), 0), 2) AS weighted_avg
FROM students st
JOIN departments d ON d.dept_id = st.dept_id
LEFT JOIN v_student_transcript t ON t.student_id = st.student_id
GROUP BY st.student_id, d.dept_id;


-- =====================================================================
-- FUNCTION 1: register_student(student_id, section_id)
-- Qaydalar: BR1 qeydiyyat dövrü, BR2 prerequisite, BR3/BR4 tutum və waitlist,
--           BR5 dublikat, BR6 kredit limiti (21), BR9 keçilmiş kursu təkrar yazmaq olmaz.
-- Qaytarır: 'ENROLLED' və ya 'WAITLISTED (position N)'.
-- Qayda pozulanda EXCEPTION qaldırır, əməliyyat tam geri qaytarılır.
-- =====================================================================
CREATE OR REPLACE FUNCTION register_student(p_student_id INT, p_section_id INT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    c_max_credits CONSTANT INT     := 21;
    c_pass_grade  CONSTANT NUMERIC := 60;

    v_course_id   INT;
    v_semester_id INT;
    v_capacity    INT;
    v_credits     INT;
    v_code        TEXT;
    v_reg_start   DATE;
    v_reg_end     DATE;
    v_status      TEXT;
    v_missing     TEXT;
    v_load        INT;
    v_enrolled    INT;
    v_pos         INT;
BEGIN
    PERFORM 1 FROM students WHERE student_id = p_student_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student % does not exist', p_student_id;
    END IF;

    -- Section sətrini kilidləyirik: eyni anda iki tələbə son yerə yazılmasın.
    SELECT s.course_id, s.semester_id, s.capacity, c.credits, c.code, sem.reg_start, sem.reg_end
      INTO v_course_id, v_semester_id, v_capacity, v_credits, v_code, v_reg_start, v_reg_end
      FROM sections s
      JOIN courses c     ON c.course_id     = s.course_id
      JOIN semesters sem ON sem.semester_id = s.semester_id
     WHERE s.section_id = p_section_id
       FOR UPDATE OF s;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Section % does not exist', p_section_id;
    END IF;

    -- BR1: qeydiyyat dövrü
    IF CURRENT_DATE NOT BETWEEN v_reg_start AND v_reg_end THEN
        RAISE EXCEPTION '[BR1] Registration for % is closed (open % to %)',
                        v_code, v_reg_start, v_reg_end;
    END IF;

    -- BR5: dublikatlar
    SELECT status INTO v_status
      FROM enrollments
     WHERE student_id = p_student_id AND section_id = p_section_id;

    IF v_status = 'enrolled' THEN
        RAISE EXCEPTION '[BR5] Student % is already enrolled in this section', p_student_id;
    ELSIF v_status = 'completed' THEN
        RAISE EXCEPTION '[BR5] Student % has already completed this section', p_student_id;
    END IF;

    IF EXISTS (SELECT 1 FROM waitlist
                WHERE student_id = p_student_id AND section_id = p_section_id) THEN
        RAISE EXCEPTION '[BR5] Student % is already on the waitlist for this section', p_student_id;
    END IF;

    IF EXISTS (SELECT 1
                 FROM enrollments e
                 JOIN sections s2 ON s2.section_id = e.section_id
                WHERE e.student_id = p_student_id
                  AND e.status = 'enrolled'
                  AND s2.course_id = v_course_id
                  AND s2.semester_id = v_semester_id) THEN
        RAISE EXCEPTION '[BR5] Student % is already enrolled in another section of % this semester',
                        p_student_id, v_code;
    END IF;

    -- BR9: artıq keçilmiş kursa yenidən yazılmaq olmaz
    IF EXISTS (SELECT 1
                 FROM enrollments e
                 JOIN sections s2 ON s2.section_id = e.section_id
                WHERE e.student_id = p_student_id
                  AND e.status = 'completed'
                  AND s2.course_id = v_course_id
                  AND e.grade >= c_pass_grade) THEN
        RAISE EXCEPTION '[BR9] Student % has already passed %', p_student_id, v_code;
    END IF;

    -- BR2: prerequisite-lər
    SELECT string_agg(pc.code || ' (min ' || p.min_grade::INT || ')', ', ' ORDER BY pc.code)
      INTO v_missing
      FROM prerequisites p
      JOIN courses pc ON pc.course_id = p.prereq_course_id
     WHERE p.course_id = v_course_id
       AND NOT EXISTS (SELECT 1
                         FROM enrollments e
                         JOIN sections s2 ON s2.section_id = e.section_id
                        WHERE e.student_id = p_student_id
                          AND e.status = 'completed'
                          AND s2.course_id = p.prereq_course_id
                          AND e.grade >= p.min_grade);

    IF v_missing IS NOT NULL THEN
        RAISE EXCEPTION '[BR2] Prerequisites not met for %: %', v_code, v_missing;
    END IF;

    -- BR6: semestr üzrə kredit limiti
    SELECT COALESCE(SUM(c.credits), 0) INTO v_load
      FROM enrollments e
      JOIN sections s2 ON s2.section_id = e.section_id
      JOIN courses c   ON c.course_id   = s2.course_id
     WHERE e.student_id = p_student_id
       AND e.status = 'enrolled'
       AND s2.semester_id = v_semester_id;

    IF v_load + v_credits > c_max_credits THEN
        RAISE EXCEPTION '[BR6] Credit limit exceeded: % current + % new > % allowed',
                        v_load, v_credits, c_max_credits;
    END IF;

    -- BR3 / BR4: tutum və waitlist
    SELECT COUNT(*) INTO v_enrolled
      FROM enrollments
     WHERE section_id = p_section_id AND status = 'enrolled';

    IF v_enrolled < v_capacity THEN
        IF v_status = 'dropped' THEN
            -- (student_id, section_id) UNIQUE olduğu üçün köhnə sətri yenidən aktivləşdiririk
            UPDATE enrollments
               SET status = 'enrolled', grade = NULL, enrolled_at = now()
             WHERE student_id = p_student_id AND section_id = p_section_id;
        ELSE
            INSERT INTO enrollments (student_id, section_id)
            VALUES (p_student_id, p_section_id);
        END IF;
        RETURN 'ENROLLED';
    END IF;

    SELECT COALESCE(MAX(position), 0) + 1 INTO v_pos
      FROM waitlist WHERE section_id = p_section_id;

    INSERT INTO waitlist (student_id, section_id, position)
    VALUES (p_student_id, p_section_id, v_pos);

    RETURN 'WAITLISTED (position ' || v_pos || ')';
END;
$$;


-- =====================================================================
-- FUNCTION 2: drop_student(student_id, section_id)
-- Enrolled tələbəni drop edir (trigger waitlist-dən növbətini yazır).
-- Əgər tələbə waitlist-dədirsə, növbədən çıxarır və qalanları irəli çəkir.
-- =====================================================================
CREATE OR REPLACE FUNCTION drop_student(p_student_id INT, p_section_id INT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    v_reg_start DATE;
    v_reg_end   DATE;
    v_pos       INT;
BEGIN
    SELECT sem.reg_start, sem.reg_end
      INTO v_reg_start, v_reg_end
      FROM sections s
      JOIN semesters sem ON sem.semester_id = s.semester_id
     WHERE s.section_id = p_section_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Section % does not exist', p_section_id;
    END IF;

    -- BR1
    IF CURRENT_DATE NOT BETWEEN v_reg_start AND v_reg_end THEN
        RAISE EXCEPTION '[BR1] Add/drop period is closed (open % to %)', v_reg_start, v_reg_end;
    END IF;

    -- Waitlist-dəndirsə növbədən çıxar
    DELETE FROM waitlist
     WHERE student_id = p_student_id AND section_id = p_section_id
    RETURNING position INTO v_pos;

    IF FOUND THEN
        UPDATE waitlist SET position = position - 1
         WHERE section_id = p_section_id AND position > v_pos;
        RETURN 'REMOVED FROM WAITLIST';
    END IF;

    -- Enrolled-dırsa drop et (BR8: trigger işə düşür)
    UPDATE enrollments
       SET status = 'dropped'
     WHERE student_id = p_student_id AND section_id = p_section_id AND status = 'enrolled';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student % is not enrolled in or waitlisted for section %',
                        p_student_id, p_section_id;
    END IF;

    RETURN 'DROPPED';
END;
$$;


-- =====================================================================
-- TRIGGER: trg_promote_waitlist  (BR8)
-- enrollments.status 'enrolled' -> 'dropped' olanda, yer boşalırsa
-- waitlist-dəki 1-ci tələbə avtomatik 'enrolled' olur, qalanlar irəli çəkilir.
-- =====================================================================
CREATE OR REPLACE FUNCTION fn_promote_waitlist()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_capacity INT;
    v_enrolled INT;
    v_next     RECORD;
BEGIN
    SELECT capacity INTO v_capacity
      FROM sections WHERE section_id = NEW.section_id
       FOR UPDATE;

    SELECT COUNT(*) INTO v_enrolled
      FROM enrollments
     WHERE section_id = NEW.section_id AND status = 'enrolled';

    IF v_enrolled < v_capacity THEN
        SELECT waitlist_id, student_id INTO v_next
          FROM waitlist
         WHERE section_id = NEW.section_id
         ORDER BY position
         LIMIT 1;

        IF FOUND THEN
            INSERT INTO enrollments (student_id, section_id, status)
            VALUES (v_next.student_id, NEW.section_id, 'enrolled')
            ON CONFLICT (student_id, section_id)
            DO UPDATE SET status = 'enrolled', grade = NULL, enrolled_at = now();

            DELETE FROM waitlist WHERE waitlist_id = v_next.waitlist_id;

            -- uq_waitlist_position DEFERRABLE olduğu üçün müvəqqəti təkrar problem yaratmır
            UPDATE waitlist SET position = position - 1
             WHERE section_id = NEW.section_id;
        END IF;
    END IF;

    RETURN NULL;   -- AFTER trigger: qaytarılan dəyər nəzərə alınmır
END;
$$;

DROP TRIGGER IF EXISTS trg_promote_waitlist ON enrollments;

CREATE TRIGGER trg_promote_waitlist
AFTER UPDATE OF status ON enrollments
FOR EACH ROW
WHEN (OLD.status = 'enrolled' AND NEW.status = 'dropped')
EXECUTE FUNCTION fn_promote_waitlist();

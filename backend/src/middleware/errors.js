const { fail } = require('../utils/http');

const notFound = (req, res, next) => next(fail(404, 'Endpoint tapılmadı'));

const CONSTRAINT_MSG = {
  courses_code_key: 'Bu kodla kurs artıq mövcuddur',
  semesters_name_key: 'Bu adla semestr artıq mövcuddur',
  uq_section: 'Bu kurs üçün həmin semestrdə eyni nömrəli section artıq var',
  chk_sem_dates: 'Semestrin başlanğıcı sonundan əvvəl olmalıdır',
  chk_reg_dates: 'Qeydiyyatın başlanğıcı sonundan əvvəl olmalıdır',
  chk_reg_in_sem: 'Qeydiyyat semestr bitməzdən əvvəl bağlanmalıdır',
  courses_credits_check: 'Kredit 1–10 aralığında olmalıdır',
  sections_capacity_check: 'Tutum 0-dan böyük olmalıdır',
  sections_section_no_check: 'Section nömrəsi 0-dan böyük olmalıdır',
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: { message: err.message } });

  const tag = ((err.message || '').match(/^\[(BR\d)\]/) || [])[1] || null;   // bazadakı biznes qayda kodu
  let status = 500;
  if (err.code === 'P0001' || ['23502', '23503', '23514'].includes(err.code)) status = 400;
  else if (err.code === '23505') status = 409;
  if (status === 500) console.error(err);

  let message = err.message;
  if (!tag && CONSTRAINT_MSG[err.constraint]) message = CONSTRAINT_MSG[err.constraint];
  else if (!tag && err.code === '23503') message = 'Seçilmiş əlaqəli qeyd mövcud deyil və ya qeyd başqa məlumatlarla bağlıdır';
  else if (!tag && err.code === '23505') message = 'Bu qeyd artıq mövcuddur';

  res.status(status).json({ error: { code: err.code, tag, message: status === 500 ? 'Server xətası' : message } });
};

module.exports = { notFound, errorHandler };

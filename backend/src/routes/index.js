const router = require('express').Router();

router.use(require('./auth.routes'));
router.use(require('./student.routes'));
router.use(require('./instructor.routes'));
router.use(require('./registrar.routes'));
router.use('/reports', require('./reports.routes'));
router.use('/manage', require('./manage.routes'));

module.exports = router;

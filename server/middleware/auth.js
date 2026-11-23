const { HttpError } = require('./errors');
const ROLES = ['student', 'instructor', 'registrar'];
function auth(req, res, next) {
  const role = (req.get('X-Role') || '').toLowerCase();
  const id = parseInt(req.get('X-User-Id'), 10);
  if (!ROLES.includes(role)) return next(new HttpError(403, 'Not signed in'));
  if (role !== 'registrar' && !Number.isInteger(id)) return next(new HttpError(403, 'Missing user id'));
  req.user = { role, id: Number.isInteger(id) ? id : null };
  next();
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'Forbidden for role ' + req.user.role));
function ownStudent(req, studentId) {
  if (req.user.role === 'registrar') return;
  if (req.user.role !== 'student' || req.user.id !== Number(studentId)) throw new HttpError(403, 'You can only act on your own account');
}
module.exports = { auth, requireRole, ownStudent };

// Sessiyalar yaddaşda saxlanır (real sistemdə Redis/JWT olardı)
const crypto = require('crypto');
const { SESSION_TTL_MS } = require('../config/env');
const { fail } = require('../utils/http');

const ROLES = ['student', 'instructor', 'registrar'];
const sessions = new Map();   // token -> { role, id, name, exp }

function createSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  const session = { role: user.role, id: user.id, name: user.name, exp: Date.now() + SESSION_TTL_MS };
  sessions.set(token, session);
  return { token, session };
}

const destroySession = token => sessions.delete(token);

// auth('student', 'registrar') -> yalnız bu rolların girişinə icazə verir
const auth = (...roles) => (req, res, next) => {
  const token = (req.get('authorization') || '').replace(/^Bearer /, '');
  const s = sessions.get(token);
  if (!s || s.exp < Date.now()) {
    sessions.delete(token);
    return next(fail(401, 'Sessiya bitib, yenidən daxil olun'));
  }
  if (!roles.includes(s.role)) return next(fail(403, 'Bu əməliyyat üçün icazəniz yoxdur'));
  req.user = s;
  req.token = token;
  next();
};

// Registrar hamının, qalanları yalnız öz məlumatını görə bilər
const onlySelf = (req, id) => {
  if (req.user.role !== 'registrar' && req.user.id !== id) throw fail(403, 'Yalnız öz məlumatlarınıza çıxışınız var');
};

module.exports = { ROLES, auth, onlySelf, createSession, destroySession };

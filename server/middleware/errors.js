class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const MAP = { P0001: 400, '23502': 400, '23514': 400, '23503': 400, '23505': 409 };
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
function handler(err, req, res, next) {
  if (err instanceof HttpError)
    return res.status(err.status).json({ error: { code: 'HTTP', tag: null, message: err.message, hint: null } });
  const status = MAP[err.code] || 500;
  const tag = ((err.message || '').match(/^\[(BR\d+)/) || [])[1] || null;
  if (status === 500) console.error(err);
  res.status(status).json({ error: { code: err.code || 'ERR', tag,
    message: status === 500 ? 'Internal server error' : err.message, hint: err.hint || null } });
}
module.exports = { HttpError, wrap, handler };

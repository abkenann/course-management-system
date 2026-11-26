// Ümumi HTTP köməkçiləri
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

const fail = (status, message) => Object.assign(new Error(message), { status });

const int = (v, name = 'id') => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw fail(400, `${name} yanlışdır`);
  return n;
};

module.exports = { wrap, fail, int };

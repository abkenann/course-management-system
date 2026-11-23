export const session = {
  get: () => JSON.parse(sessionStorage.s || 'null'),
  set: v => sessionStorage.s = JSON.stringify(v), clear: () => sessionStorage.removeItem('s') };
export async function api(path, opts = {}) {
  const s = session.get() || {};
  const r = await fetch('/api' + path, { method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Role': s.role || '', 'X-User-Id': s.userId ?? '' },
    body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'Error'), j.error || {});
  return j;
}

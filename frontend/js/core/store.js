// Qlobal vəziyyət: sessiya (sessionStorage-də saxlanır) və səhifələr arası keş
let saved = null;
try { saved = JSON.parse(sessionStorage.getItem('session') || 'null'); } catch (_) { /* pozulmuş yazı */ }

export const store = {
  session: saved,      // { token, user: { role, id, name } }
  state: {},           // səhifələrin müvəqqəti məlumatı (kataloq, siyahılar və s.)
  loginMsg: '',
  onUnauthorized: null,
};

export function setSession(s) {
  store.session = s;
  sessionStorage.setItem('session', JSON.stringify(s));
}
export function clearSession() {
  store.session = null;
  sessionStorage.removeItem('session');
}

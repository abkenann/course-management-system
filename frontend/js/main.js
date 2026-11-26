import { store, clearSession } from './core/store.js';
import { api } from './core/api.js';
import { icon } from './core/icons.js';
import { route, setViews } from './core/router.js';
import { initActions } from './core/actions.js';
import { ROLE_LABEL, NAV } from './config.js';
import { $ } from './utils/dom.js';
import { esc, initials } from './utils/format.js';
import { renderLogin } from './pages/login.js';
import { dashboard, catalog, mine, transcript } from './pages/student.js';
import { sections, roster } from './pages/instructor.js';
import { stats } from './pages/registrar/dashboard.js';
import { mCourses, mSections, mSemesters } from './pages/registrar/manage.js';
import { demo } from './pages/registrar/demo.js';
import { reports } from './pages/registrar/reports.js';

setViews({
  student: { dashboard, catalog, mine, transcript },
  instructor: { sections, roster },
  registrar: { stats, courses: mCourses, msections: mSections, semesters: mSemesters, demo, reports },
});

function start() {
  document.body.classList.toggle('nologin', !store.session);
  $('#logout').hidden = !store.session;
  if (!store.session) {
    $('#who').innerHTML = ''; $('#nav').innerHTML = '';
    return renderLogin(store.loginMsg, start);
  }
  const u = store.session.user;
  $('#logout').innerHTML = `${icon('logout')}<span>Çıxış</span>`;
  $('#who').innerHTML = `<span class="avatar">${esc(initials(u.name))}</span><span class="who-t"><b>${esc(u.name)}</b><small>${ROLE_LABEL[u.role]}</small></span>`;
  $('#nav').innerHTML = `<div class="nav-title">Menyu</div>` +
    NAV[u.role].map(([k, l]) => `<a href="#/${k}" data-k="${k}">${icon(k)}<span>${esc(l)}</span></a>`).join('');
  route();
}

function logoutLocal(msg) {
  clearSession();
  store.loginMsg = msg || '';
  location.hash = '';
  start();
  store.loginMsg = '';
}
store.onUnauthorized = logoutLocal;

// Loqo (assets/logo.png); fayl yoxdursa mətn variantı göstərilir
const BRAND = `<img class="logo-img" src="assets/logo.png" alt="ADNSU">
  <span class="logo-fb" hidden><b>ADNSU</b><small>Azərbaycan Dövlət Neft və Sənaye Universiteti</small></span>`;
['#brand', '#brandTop'].forEach(sel => {
  const el = $(sel); el.innerHTML = BRAND;
  el.querySelector('img').addEventListener('error', e => { e.target.hidden = true; el.querySelector('.logo-fb').hidden = false; });
});

// Mobil menyu: ☰ ilə aç, kənara toxunanda, Esc ilə və ya keçid edəndə bağla
const closeMenu = () => document.body.classList.remove('menu-open');
$('#menuBtn').onclick = () => document.body.classList.toggle('menu-open');
$('#backdrop').onclick = closeMenu;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });

$('#logout').onclick = async () => {
  try { await api('/logout', { method: 'POST' }); } catch (_) { /* sessiya artıq bitib */ }
  logoutLocal();
};

initActions();
window.addEventListener('hashchange', route);

if (store.session) api('/me').then(start).catch(() => logoutLocal()); else start();

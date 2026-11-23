import { t, toggleLang, fmtDate } from './i18n.js';
import { api, session } from './api.js';
import { esc, toast, errToast, confirmModal, busy, skeleton } from './ui.js';
const $ = s => document.querySelector(s), main = $('#main');
const NAV = { student: [['dash','dash'],['catalog','catalog'],['my','my'],['transcript','transcript']],
  instructor: [['sections','sections']], registrar: [['stats','stats'],['rcourses','rcourses'],['rprereq','rprereq'],['rsections','rsections'],['rsemesters','rsemesters'],['rstudents','rstudents'],['rinstructors','rinstructors'],['monitor','monitor'],['reports','reports'],['demoPanel','demoPanel']] };
const ICON = { dash:'🏠', catalog:'📚', my:'🎓', transcript:'📜', sections:'🗂️', stats:'📊', rcourses:'📘', rprereq:'🔗', rsections:'🧩', rsemesters:'📅', rstudents:'🧑‍🎓', rinstructors:'👨‍🏫', monitor:'🛰️', reports:'🧾', demoPanel:'🧪' };
const uid = () => session.get().userId;

async function signIn() {
  $('#nav').innerHTML = ''; $('#logout').hidden = true;
  const u = await api('/demo-users');
  main.innerHTML = `<div class="card"><h2>${t('signin')}</h2><p class="hint">${t('demo')}</p>
   <label>${t('role')} <select id="r"><option value="student">${t('student')}</option><option value="instructor">${t('instructor')}</option><option value="registrar">${t('registrar')}</option></select></label>
   <label id="pl">${t('person')} <select id="p"></select></label> <button class="btn" id="go">${t('go')}</button></div>`;
  const fill = () => { const r = $('#r').value; $('#pl').hidden = r === 'registrar';
    $('#p').innerHTML = (r === 'student' ? u.students : u.instructors).map(x => `<option value="${x.id}">${esc(x.id + ' · ' + x.name)}</option>`).join(''); };
  $('#r').onchange = fill; fill();
  $('#go').onclick = () => { const role = $('#r').value; session.set({ role, userId: role === 'registrar' ? null : +$('#p').value }); location.hash = '#/' + role; boot(); };
}
const V = {};
V.dash = async () => {
  const d = await api(`/students/${uid()}/dashboard`), pct = Math.min(100, d.load.credits / 21 * 100);
  main.innerHTML = `<div class="card"><h2>${esc(d.first_name + ' ' + d.last_name)}</h2><p>${esc(d.dept)} · ${d.admission_year}</p>
   <p>${t('load')}: ${d.load.credits}/21</p><div class="bar"><i style="width:${pct}%"></i></div></div>
   <div class="grid">${[[d.load.courses,t('my')],[d.waitlisted,t('waitlist')],[d.credits_earned ?? 0,t('earned')],[d.weighted_avg ?? '–',t('avg')]]
     .map(([n,l]) => `<div class="card stat"><b>${esc(n)}</b>${l}</div>`).join('')}</div>`;
};
V.catalog = async () => {
  let rows = await api('/sections?studentId=' + uid()), q = '', st = '', sort = 'course_code', dir = 1;
  const draw = () => {
    const v = rows.filter(r => (r.course_code + r.title).toLowerCase().includes(q) && (!st || r.status === st))
      .sort((a, b) => (a[sort] > b[sort] ? 1 : -1) * dir);
    $('#tb').innerHTML = v.map(r => {
      const blocked = r.mine || r.status === 'Closed' || !r.eligible;
      const label = r.status === 'Full' ? t('waitlist') : t('register');
      const tip = r.mine ? t('already') : (!r.eligible ? t('missing') + r.missing : '');
      return `<tr><td>${esc(r.course_code)} ${esc(r.title)}<br>${r.eligible ? '' : `<span class="hint">${esc(t('missing') + r.missing)}</span>`}</td>
      <td>${esc(r.instructor)}</td><td>${esc(r.room)}</td><td>${r.capacity}</td><td>${r.enrolled}</td><td>${r.free_seats}</td><td>${r.waitlisted}</td>
      <td><span class="badge ${esc(r.status)}">${t(r.status)}</span></td>
      <td><button class="btn act" data-s="${r.section_id}" title="${esc(tip)}" ${blocked ? 'disabled' : ''}>${label}</button></td></tr>`; }).join('') || `<tr><td colspan="9">${t('empty')}</td></tr>`;
  };
  const cols = [['course_code','course'],['instructor','instr'],['room','room'],['capacity','cap'],['enrolled','enr'],['free_seats','free'],['waitlisted','wl'],['status','status']];
  main.innerHTML = `<div class="card"><input id="q" placeholder="${t('search')}" aria-label="${t('search')}"> <select id="f"><option value="">${t('status')}</option>
   ${['Available','Full','Closed'].map(s => `<option value="${s}">${t(s)}</option>`).join('')}</select>
   <div class="wrap"><table><thead><tr>${cols.map(([k,l]) => `<th data-k="${k}" tabindex="0">${t(l)}</th>`).join('')}<th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
  $('#q').oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $('#f').onchange = e => { st = e.target.value; draw(); };
  main.querySelectorAll('th[data-k]').forEach(h => h.onclick = () => { dir = sort === h.dataset.k ? -dir : 1; sort = h.dataset.k; draw(); });
  $('#tb').onclick = e => { const b = e.target.closest('.act'); if (b) busy(b, async () => {
    const r = await api('/register', { method: 'POST', body: { studentId: uid(), sectionId: +b.dataset.s } });
    toast(t('ok') + r.result); rows = await api('/sections?studentId=' + uid()); draw(); }); };
  draw();
};
V.my = async () => {
  const d = await api(`/students/${uid()}/enrollments`);
  const row = (r, extra, lbl, url) => `<tr><td>${esc(r.course_code + ' ' + r.title)}</td><td>${extra}</td><td><button class="btn danger" data-s="${r.section_id}">${lbl}</button></td></tr>`;
  main.innerHTML = `<div class="card"><h3>${t('my')}</h3><div class="wrap"><table>${d.enrolled.map(r => row(r, esc(r.room), t('drop'))).join('') || `<tr><td>${t('empty')}</td></tr>`}</table></div></div>
   <div class="card"><h3>${t('waitlist')}</h3><div class="wrap"><table>${d.waitlist.map(r => row(r, '#' + r.position, t('leave'))).join('') || `<tr><td>${t('empty')}</td></tr>`}</table></div></div>`;
  main.onclick = e => { const b = e.target.closest('button[data-s]'); if (b) busy(b, async () => {
    if (!await confirmModal(t('confirm'))) return;
    toast((await api('/drop', { method: 'POST', body: { studentId: uid(), sectionId: +b.dataset.s } })).result); V.my(); }); };
};
V.transcript = async () => {
  const rows = await api(`/students/${uid()}/transcript`), by = {};
  rows.forEach(r => (by[r.semester] ||= []).push(r));
  main.innerHTML = Object.entries(by).map(([s, rs]) => `<div class="card"><h3>${esc(s)}</h3><div class="wrap"><table>${rs.map(r =>
    `<tr><td>${esc(r.course_code + ' ' + r.title)}</td><td>${r.credits}</td><td>${esc(r.grade ?? '–')}</td><td><span class="badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? '✓' : '✗'}</span></td></tr>`).join('')}</table></div></div>`).join('') || `<div class="card">${t('empty')}</div>`;
};
V.sections = async () => {
  const secs = await api(`/instructors/${uid()}/sections`);
  main.innerHTML = `<div class="grid">${secs.map(s => `<div class="card"><b>${esc(s.course_code)}</b> ${esc(s.title)}<br>${t('enr')}: ${s.enrolled}/${s.capacity} · ${t('wl')}: ${s.waitlisted}<br><button class="btn" data-s="${s.section_id}">${t('roster')}</button></div>`).join('') || t('empty')}</div><div id="ro"></div>`;
  main.onclick = async e => { const b = e.target.closest('button[data-s]'); if (!b) return;
    const sid = b.dataset.s, d = await api(`/sections/${sid}/roster`), g = d.enrolled.map(x => x.grade).filter(x => x != null);
    $('#ro').innerHTML = `<div class="card"><div class="wrap"><table>${d.enrolled.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.dept)}</td>
      <td><input type="number" min="0" max="100" value="${esc(x.grade ?? '')}" data-e="${x.enrollment_id}" aria-label="${t('grade')}"></td><td><button class="btn sv">${t('save')}</button></td></tr>`).join('')}</table></div>
      <p>${g.length ? `avg ${(g.reduce((a, c) => a + c, 0) / g.length).toFixed(1)} · min ${Math.min(...g)} · max ${Math.max(...g)}` : ''}</p>
      <button class="btn danger fin" data-s="${sid}">${t('finalize')}</button>
      <h4>${t('waitlist')}</h4>${d.waitlist.map(w => `<div>#${w.position} ${esc(w.name)}</div>`).join('')}</div>`;
    $('#ro').onclick = ev => { const s = ev.target.closest('.sv'), f = ev.target.closest('.fin');
      if (s) busy(s, async () => { const i = s.closest('tr').querySelector('input'), v = i.value.trim();
        if (!/^\d{1,3}$/.test(v) || +v > 100) throw Object.assign(new Error('0–100'), { code: '23514' });
        await api(`/enrollments/${i.dataset.e}/grade`, { method: 'PUT', body: { grade: +v } }); toast('✓'); });
      if (f) busy(f, async () => { if (await confirmModal(t('warnFin'))) toast((await api(`/sections/${sid}/finalize`, { method: 'POST' })).finalized + ' ✓'); }); };
  };
};
V.stats = async () => {
  const d = await api('/stats');
  main.innerHTML = `<div class="grid">${Object.entries(d.totals).map(([k, v]) => `<div class="card stat"><b>${v}</b>${esc(k)}</div>`).join('')}</div>
   <div class="card">${d.sections.map(s => `<div>${esc(s.course_code)}-${s.section_no} ${s.enrolled}/${s.capacity}<div class="bar"><i style="width:${Math.min(100, s.enrolled / s.capacity * 100)}%"></i></div></div>`).join('')}</div>`;
};
V.reports = async () => {
  const list = await api('/reports');
  main.innerHTML = list.map(q => `<div class="card"><h3>Q${q.n}. ${esc(q.title)}</h3><pre class="wrap">${esc(q.sql)}</pre>
    <button class="btn rn" data-n="${q.n}">${t('run')}</button><div class="wrap out"></div></div>`).join('');
  main.onclick = e => { const b = e.target.closest('.rn'); if (b) busy(b, async () => {
    const r = await api('/reports/' + b.dataset.n), box = b.parentElement.querySelector('.out');
    box.innerHTML = `<table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(row =>
      `<tr>${r.columns.map(c => `<td>${esc(row[c] instanceof Date ? fmtDate(row[c]) : row[c])}</td>`).join('')}</tr>`).join('')}</tbody></table><small>${r.rows.length}</small>`; }); };
};
const PRESETS = [[8,7],[14,9],[4,8],[1,1],[1,10],[1,13]];
V.demoPanel = async () => {
  main.innerHTML = `<div class="card"><p class="hint">${t('note')}</p><label>${t('student_')} <input id="ds" type="number" value="8"></label>
   <label>${t('section_')} <input id="dc" type="number" value="7"></label> <button class="btn" id="dr">${t('register')}</button>
   <p>${PRESETS.map(([s, c]) => `<button class="btn pre" data-s="${s}" data-c="${c}">${s} → ${c}</button>`).join(' ')}</p><pre id="out"></pre></div>`;
  const run = (b, s, c) => busy(b, async () => { try { const r = await api('/register', { method: 'POST', body: { studentId: +s, sectionId: +c } }); $('#out').textContent = r.result; }
    catch (e) { $('#out').textContent = e.message; errToast(e); } });
  $('#dr').onclick = e => run(e.target, $('#ds').value, $('#dc').value);
  main.querySelectorAll('.pre').forEach(b => b.onclick = () => run(b, b.dataset.s, b.dataset.c));
};
function countUp(el) {
  const end = parseFloat(el.textContent); if (isNaN(end) || !/^\d+$/.test(el.textContent.trim())) return;
  const t0 = performance.now(); (function f(n) { const k = Math.min(1, (n - t0) / 700); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
}
function formModal(title, fields, vals, lk) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.innerHTML = `<h3>${esc(title)}</h3>` + fields.map(([k, type, src]) => `<label>${esc(k)}` + (type === 'fk'
      ? `<select name="${k}"><option value=""></option>${(lk[src] || []).map(o => `<option value="${o.id}" ${String(vals[k]) === String(o.id) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
      : `<input name="${k}" type="${type}" value="${esc(type === 'date' ? String(vals[k] ?? '').slice(0, 10) : vals[k] ?? '')}">`) + '</label>').join('')
      + `<p><button class="btn ok">${t('save')}</button> <button class="btn ghost no">${t('cancel')}</button></p>`;
    d.onclick = e => { if (e.target.classList.contains('no')) { d.close(); res(null); }
      if (e.target.classList.contains('ok')) { res(Object.fromEntries(fields.map(([k]) => [k, d.querySelector(`[name="${k}"]`).value]))); d.close(); } };
    d.oncancel = () => res(null); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
  });
}
const R = {
  rcourses: ['courses', ['code','title','credits','dept'], [['code','text'],['title','text'],['credits','number'],['dept_id','fk','dept']]],
  rprereq: ['prerequisites', ['course','prereq','min_grade'], [['course_id','fk','courses'],['prereq_course_id','fk','courses'],['min_grade','number']]],
  rsections: ['sections', ['course','semester','instructor','section_no','capacity','enrolled','room'], [['course_id','fk','courses'],['semester_id','fk','semesters'],['instructor_id','fk','instructors'],['section_no','number'],['capacity','number'],['room','text']]],
  rsemesters: ['semesters', ['name','start_date','end_date','reg_start','reg_end','open'], [['name','text'],['start_date','date'],['end_date','date'],['reg_start','date'],['reg_end','date']]],
  rstudents: ['students', ['student_id','first_name','last_name','email','dept','admission_year'], [['first_name','text'],['last_name','text'],['email','email'],['dept_id','fk','dept'],['admission_year','number']]],
  rinstructors: ['instructors', ['instructor_id','first_name','last_name','email','dept'], [['first_name','text'],['last_name','text'],['email','email'],['dept_id','fk','dept']]],
};
async function crud(key) {
  const [name, cols, fields] = R[key], [rows, lk] = await Promise.all([api('/crud/' + name), api('/lookups')]);
  const cell = (r, k) => k === 'open' ? `<span class="badge ${r.open ? 'Available' : 'Closed'}">${r.open ? t('open') : t('closed')}</span>` : esc(/date|reg_/.test(k) ? fmtDate(r[k]) : r[k]);
  main.innerHTML = `<div class="card"><div class="bar2"><h2>${t(key)}</h2><button class="btn" id="add">＋ ${t('add')}</button></div>
   <div class="wrap"><table><thead><tr>${cols.map(k => `<th>${esc(k)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map(r =>
    `<tr>${cols.map(k => `<td>${cell(r, k)}</td>`).join('')}<td style="white-space:nowrap">${key === 'rprereq' ? '' : `<button class="btn ghost ed" data-id="${esc(r.id)}">✏️</button> `}
     ${key === 'rsemesters' ? `<button class="btn ghost rg" data-id="${r.id}" data-o="${r.open ? 0 : 1}">${r.open ? t('closeReg') : t('openReg')}</button> ` : ''}<button class="btn danger dl" data-id="${esc(r.id)}">🗑</button></td></tr>`).join('') || `<tr><td>${t('empty')}</td></tr>`}</tbody></table></div></div>`;
  const save = async (vals, id) => { await api('/crud/' + name + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: vals }); toast(t('saved')); crud(key); };
  $('#add').onclick = async e => { const v = await formModal(t('add'), fields, {}, lk); if (v) busy(e.target, () => save(v)); };
  $('.card tbody').onclick = e => { const b = e.target.closest('button[data-id]'); if (!b) return; const id = b.dataset.id, row = rows.find(r => String(r.id) === id);
    busy(b, async () => {
      if (b.classList.contains('ed')) { const v = await formModal(t('edit'), fields, row, lk); if (v) await save(v, id); }
      else if (b.classList.contains('dl')) { if (await confirmModal(t('confirm'))) { await api('/crud/' + name + '/' + id, { method: 'DELETE' }); toast(t('deleted')); crud(key); } }
      else { await api(`/semesters/${id}/registration`, { method: 'POST', body: { open: b.dataset.o === '1' } }); toast(t('saved')); crud(key); } }); };
}
for (const k in R) V[k] = () => crud(k);
V.monitor = async () => {
  const rows = await api('/enrollments'); let q = '', st = '';
  const draw = () => $('#mb').innerHTML = rows.filter(r => (r.student + r.course_code + r.semester).toLowerCase().includes(q) && (!st || r.status === st)).map(r =>
    `<tr><td>${esc(r.student)}</td><td>${esc(r.course_code)}</td><td>${esc(r.semester)}</td><td>${esc(r.status)}</td><td>${esc(r.grade ?? '–')}</td>
     <td>${r.status === 'enrolled' ? `<button class="btn danger" data-s="${r.student_id}" data-c="${r.section_id}">${t('drop')}</button>` : ''}</td></tr>`).join('');
  main.innerHTML = `<div class="card"><h2>${t('monitor')}</h2><input id="mq" placeholder="${t('search')}"> <select id="ms"><option value="">${t('status')}</option><option>enrolled</option><option>completed</option><option>dropped</option></select>
   <div class="wrap"><table><thead><tr><th>${t('student')}</th><th>${t('course')}</th><th>Semester</th><th>${t('status')}</th><th>${t('grade')}</th><th></th></tr></thead><tbody id="mb"></tbody></table></div></div>`;
  $('#mq').oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $('#ms').onchange = e => { st = e.target.value; draw(); };
  $('#mb').onclick = e => { const b = e.target.closest('button[data-s]'); if (b) busy(b, async () => { if (!await confirmModal(t('confirm'))) return;
    toast((await api('/drop', { method: 'POST', body: { studentId: +b.dataset.s, sectionId: +b.dataset.c } })).result); V.monitor(); }); };
  draw();
};
async function route() {
  const s = session.get(); if (!s) return;
  const view = (location.hash.split('/')[2]) || NAV[s.role][0][0];
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#/' + s.role + '/' + view));
  skeleton(main); main.onclick = null; main.classList.remove('in'); void main.offsetWidth; main.classList.add('in');
  try { await (V[view] || V[NAV[s.role][0][0]])(); document.querySelectorAll('.stat b').forEach(countUp); } catch (e) { main.innerHTML = ''; errToast(e); }
}
async function boot() {
  const s = session.get();
  $('#demo').textContent = t('demo'); $('#logout').textContent = t('logout'); $('#lang').textContent = t('lang') === 'lang' ? (localStorage.lang === 'en' ? 'AZ' : 'EN') : '';
  if (!s) return signIn().catch(e => errToast(e));
  $('#logout').hidden = false;
  $('#nav').innerHTML = NAV[s.role].map(([k, l]) => `<a href="#/${s.role}/${k}"><span>${ICON[k] || '•'}</span>${t(l)}</a>`).join('');
  route();
}
$('#burger').onclick = () => $('#nav').classList.toggle('open');
$('#nav').onclick = () => $('#nav').classList.remove('open');
$('#lang').onclick = () => { toggleLang(); boot(); };
$('#logout').onclick = () => { session.clear(); location.hash = ''; boot(); };
window.onhashchange = route; boot();

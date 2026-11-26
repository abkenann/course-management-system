import { store } from '../../core/store.js';
import { api, toast } from '../../core/api.js';
import { registerActions } from '../../core/actions.js';
import { route } from '../../core/router.js';
import { formDialog } from '../../ui/dialog.js';
import { table } from '../../ui/components.js';
import { $ } from '../../utils/dom.js';
import { esc, dmy } from '../../utils/format.js';
import './students-dialog.js';

// ---------- kurs / section / semestr idarəsi ----------
const MANAGE = {
  course: {
    path: '/manage/courses', idKey: 'course_id', one: 'kurs',
    fields: lk => [
      { name: 'code', label: 'Kod', required: true, maxlength: 10, placeholder: 'məs. CSE301' },
      { name: 'title', label: 'Ad', required: true, maxlength: 150 },
      { name: 'credits', label: 'Kredit', type: 'number', required: true, min: 1, max: 10, value: 3 },
      { name: 'dept_id', label: 'Kafedra', type: 'select', required: true, options: lk.departments },
    ],
    name: r => `${r.code} ${r.title}`,
  },
  section: {
    path: '/manage/sections', idKey: 'section_id', one: 'section',
    fields: lk => [
      { name: 'course_id', label: 'Kurs', type: 'select', required: true, options: lk.courses },
      { name: 'semester_id', label: 'Semestr', type: 'select', required: true, options: lk.semesters },
      { name: 'instructor_id', label: 'Müəllim', type: 'select', options: lk.instructors, empty: '— Təyin olunmayıb —' },
      { name: 'section_no', label: 'Section nömrəsi', type: 'number', required: true, min: 1, max: 99, value: 1 },
      { name: 'capacity', label: 'Tutum', type: 'number', required: true, min: 1, max: 1000, value: 30 },
      { name: 'room', label: 'Otaq', maxlength: 20 },
    ],
    name: r => `${r.course_code} S${r.section_no} (${r.semester})`,
  },
  semester: {
    path: '/manage/semesters', idKey: 'semester_id', one: 'semestr',
    fields: () => [
      { name: 'name', label: 'Ad', required: true, maxlength: 30, placeholder: 'məs. Fall 2027' },
      { name: 'start_date', label: 'Semestrin başlanğıcı', type: 'date', required: true },
      { name: 'end_date', label: 'Semestrin sonu', type: 'date', required: true },
      { name: 'reg_start', label: 'Qeydiyyatın başlanğıcı', type: 'date', required: true },
      { name: 'reg_end', label: 'Qeydiyyatın sonu', type: 'date', required: true },
    ],
    name: r => r.name,
  },
};
const manageHead = (title, sub, res, btn) => `<div class="page-head"><div><h1>${title}</h1><p class="muted">${sub}</p></div>
  <button class="primary" data-act="new" data-res="${res}">+ ${btn}</button></div>`;
const rowBtns = (res, id, extra = '') => `<div class="row-actions">${extra}<button data-act="edit" data-res="${res}" data-id="${id}">Redaktə</button>
  <button class="danger" data-act="del" data-res="${res}" data-id="${id}">Sil</button></div>`;

export async function mCourses() {
  const [rows, lk] = await Promise.all([api('/manage/courses'), api('/manage/lookups')]);
  store.state.lk = lk; store.state.rows = { ...store.state.rows, course: rows };
  $('#main').innerHTML = manageHead('Kurslar', 'Kursların əlavə olunması, redaktəsi və silinməsi', 'course', 'Yeni kurs') +
    `<div class="card">${table([
      ['Kod', r => `<b>${esc(r.code)}</b>`], ['Ad', r => esc(r.title)], ['Kredit', r => esc(r.credits)],
      ['Kafedra', r => esc(r.dept)], ['Section sayı', r => esc(r.sections)],
      ['', r => rowBtns('course', r.course_id)],
    ], rows, 'Hələ kurs yoxdur')}</div>`;
}

export async function mSections() {
  const [rows, lk] = await Promise.all([api('/manage/sections'), api('/manage/lookups')]);
  store.state.lk = lk; store.state.rows = { ...store.state.rows, section: rows };
  $('#main').innerHTML = manageHead('Section-lar', 'Section-ların əlavə olunması, redaktəsi və silinməsi', 'section', 'Yeni section') +
    `<div class="toolbar"><input id="q" placeholder="Kurs və ya müəllim axtar…" aria-label="Axtarış">
      <select id="sf" aria-label="Semestr"><option value="">Bütün semestrlər</option>${lk.semesters.map(x => `<option value="${x.id}">${esc(x.label)}</option>`).join('')}</select></div>
    <div class="card" id="tbl"></div>`;
  $('#q').oninput = drawSections; $('#sf').onchange = drawSections;
  drawSections();
}
function drawSections() {
  const q = $('#q').value.toLowerCase(), sf = $('#sf').value;
  const rows = store.state.rows.section.filter(r => (!sf || String(r.semester_id) === sf) &&
    `${r.course_code} ${r.title} ${r.instructor || ''}`.toLowerCase().includes(q));
  $('#tbl').innerHTML = table([
    ['Kurs', r => `<b>${esc(r.course_code)}</b><br><small>${esc(r.title)}</small>`], ['Section', r => esc(r.section_no)],
    ['Semestr', r => `${esc(r.semester)} <span class="badge ${r.open ? 'ok' : 'mute'}">${r.open ? 'Açıq' : 'Bağlı'}</span>`],
    ['Müəllim', r => esc(r.instructor || '-')], ['Otaq', r => esc(r.room || '-')],
    ['Yazılıb', r => `${esc(r.enrolled)} / ${esc(r.capacity)}`], ['Növbə', r => esc(r.waitlisted)],
    ['', r => rowBtns('section', r.section_id, `<button data-act="students" data-id="${r.section_id}">Tələbələr</button>`)],
  ], rows, 'Uyğun section tapılmadı');
}

export async function mSemesters() {
  const rows = await api('/manage/semesters');
  store.state.rows = { ...store.state.rows, semester: rows };
  $('#main').innerHTML = manageHead('Semestrlər', 'Semestrlərin və qeydiyyat dövrlərinin idarəsi', 'semester', 'Yeni semestr') +
    `<div class="card">${table([
      ['Ad', r => `<b>${esc(r.name)}</b>`], ['Semestr dövrü', r => `${dmy(r.start_date)} – ${dmy(r.end_date)}`],
      ['Qeydiyyat dövrü', r => `${dmy(r.reg_start)} – ${dmy(r.reg_end)}`],
      ['Qeydiyyat', r => `<span class="badge ${r.open ? 'ok' : 'mute'}">${r.open ? 'Açıq' : 'Bağlı'}</span>`],
      ['Section sayı', r => esc(r.sections)], ['', r => rowBtns('semester', r.semester_id)],
    ], rows, 'Hələ semestr yoxdur')}</div>`;
}


const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const findRow = b => {
  const m = MANAGE[b.dataset.res];
  return { m, row: store.state.rows[b.dataset.res].find(r => String(r[m.idKey]) === b.dataset.id) };
};

registerActions({
  new(b) {
    const m = MANAGE[b.dataset.res];
    formDialog({ title: 'Yeni ' + m.one, fields: m.fields(store.state.lk || {}), onSave: async body => {
      await api(m.path, { method: 'POST', body });
      toast(cap(m.one) + ' əlavə olundu');
    } });
  },
  edit(b) {
    const { m, row } = findRow(b);
    if (!row) return;
    formDialog({ title: cap(m.one) + ' redaktəsi', fields: m.fields(store.state.lk || {}), values: row, onSave: async body => {
      const r = await api(`${m.path}/${row[m.idKey]}`, { method: 'PUT', body });
      toast('Dəyişikliklər saxlanıldı', 'ok', r.promoted ? `${r.promoted} tələbə gözləmə siyahısından section-a yazıldı` : '');
    } });
  },
  async del(b) {
    const { m, row } = findRow(b);
    if (!row || !confirm(`"${m.name(row)}" silinsin?`)) return;
    await api(`${m.path}/${row[m.idKey]}`, { method: 'DELETE' });
    toast(cap(m.one) + ' silindi');
    route();
  },
});

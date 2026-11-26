import { store } from '../core/store.js';
import { api, toast } from '../core/api.js';
import { registerActions } from '../core/actions.js';
import { route } from '../core/router.js';
import { table, badge, hero, statCard } from '../ui/components.js';
import { $ } from '../utils/dom.js';
import { esc, pct, greeting } from '../utils/format.js';

// ---------- tələbə ----------
export async function dashboard() {
  const d = await api(`/students/${store.session.user.id}/me`);
  const s = d.student, sm = d.summary || {};
  $('#main').innerHTML = hero(`${greeting()}, ${s.first_name}`, [s.dept, `${s.admission_year}-ci il qəbulu`, s.email]) + `
    <div class="cards">
      ${statCard(d.enrolled.length, 'Cari kurslar', 'catalog')}
      ${statCard(d.waitlist.length, 'Gözləmə siyahısında', 'clock')}
      ${statCard(esc(sm.credits_earned ?? 0), 'Qazanılmış kredit', 'award')}
      ${statCard(esc(sm.weighted_avg ?? '-'), 'Çəkili orta bal', 'trend')}
    </div>
    <div class="card"><h3>Semestr kredit yükü: ${d.load} / ${d.maxCredits}</h3>
      <div class="bar" role="progressbar" aria-valuenow="${d.load}" aria-valuemax="${d.maxCredits}"><i class="${d.load >= d.maxCredits ? 'full' : ''}" style="width:${pct(d.load, d.maxCredits)}%"></i></div></div>`;
}

export async function catalog() {
  store.state.sections = await api('/sections');
  $('#main').innerHTML = `<h1>Kurs kataloqu</h1><p class="muted">Açıq qeydiyyat semestri: ${esc(store.state.sections[0]?.semester ?? '-')}</p>
    <div class="toolbar"><input id="q" placeholder="Kurs və ya müəllim axtar…" aria-label="Axtarış">
    <select id="st" aria-label="Status"><option value="">Bütün statuslar</option><option value="Available">Mövcuddur</option><option value="Full">Dolu</option></select></div>
    <div class="card" id="tbl"></div>`;
  $('#q').oninput = drawCatalog; $('#st').onchange = drawCatalog;
  drawCatalog();
}
function catalogAction(r) {
  if (r.is_enrolled) return '<span class="muted">Yazılısınız</span>';
  if (r.wait_pos) return `<span class="muted">Növbədə #${esc(r.wait_pos)}</span>`;
  if (r.passed) return '<span class="muted">Keçilib</span>';
  if (r.missing) return `<span class="miss">Çatışmır: ${esc(r.missing)}</span>`;
  const full = r.status === 'Full';
  return `<button class="${full ? '' : 'primary'}" data-act="register" data-section="${r.section_id}">${full ? 'Növbəyə yaz' : 'Qeydiyyat'}</button>`;
}
function drawCatalog() {
  const q = $('#q').value.toLowerCase(), st = $('#st').value;
  const rows = store.state.sections.filter(r => (!st || r.status === st) &&
    `${r.course_code} ${r.title} ${r.instructor}`.toLowerCase().includes(q));
  $('#tbl').innerHTML = table([
    ['Kurs', r => `<b>${esc(r.course_code)}</b><br><small>${esc(r.title)}</small>`],
    ['Müəllim', r => esc(r.instructor || '-')], ['Otaq', r => esc(r.room || '-')],
    ['Tutum', r => esc(r.capacity)], ['Yazılıb', r => esc(r.enrolled)], ['Boş', r => esc(r.free_seats)],
    ['Növbə', r => esc(r.waitlisted)], ['Status', r => badge(r.status)], ['', catalogAction],
  ], rows, 'Uyğun kurs tapılmadı');
}

export async function mine() {
  const d = await api(`/students/${store.session.user.id}/me`);
  $('#main').innerHTML = `<h1>Kurslarım</h1>
    <div class="card"><h3>Cari kurslar</h3>${table([
      ['Kurs', r => `<b>${esc(r.code)}</b> ${esc(r.title)}`], ['Kredit', r => esc(r.credits)], ['Semestr', r => esc(r.semester)],
      ['', r => r.open ? `<button class="danger" data-act="drop" data-section="${r.section_id}">Drop et</button>` : ''],
    ], d.enrolled, 'Hazırda yazıldığınız kurs yoxdur')}</div>
    <div class="card"><h3>Gözləmə siyahısı</h3>${table([
      ['Kurs', r => `<b>${esc(r.code)}</b> ${esc(r.title)}`], ['Sıra', r => `#${esc(r.position)}`],
      ['', r => `<button data-act="drop" data-section="${r.section_id}">Növbədən çıx</button>`],
    ], d.waitlist, 'Gözləmə siyahınız boşdur')}</div>`;
}

export async function transcript() {
  const d = await api(`/students/${store.session.user.id}/me`);
  const sm = d.summary || {};
  $('#main').innerHTML = `<h1>Transkript</h1>
    <div class="cards"><div class="card stat"><b>${esc(sm.courses_passed ?? 0)}</b><span>Keçilən kurs</span></div>
    <div class="card stat"><b>${esc(sm.credits_earned ?? 0)}</b><span>Qazanılmış kredit</span></div>
    <div class="card stat"><b>${esc(sm.weighted_avg ?? '-')}</b><span>Çəkili orta bal</span></div></div>
    <div class="card">${table([
      ['Semestr', r => esc(r.semester)], ['Kurs', r => `<b>${esc(r.course_code)}</b> ${esc(r.title)}`],
      ['Kredit', r => esc(r.credits)], ['Qiymət', r => esc(r.grade)],
      ['Nəticə', r => `<span class="badge ${r.passed ? 'ok' : 'err'}">${r.passed ? 'Keçib' : 'Keçməyib'}</span>`],
    ], d.transcript, 'Hələ tamamlanmış kurs yoxdur')}</div>`;
}


registerActions({
  async register(b) {
    const r = await api('/register', { method: 'POST', body: { sectionId: Number(b.dataset.section) } });
    toast(r.result.startsWith('WAITLISTED') ? `Gözləmə siyahısına əlavə olundunuz (${r.result.match(/\d+/)[0]}-ci sıra)` : 'Uğurla qeydiyyatdan keçdiniz');
    route();
  },
  async drop(b) {
    if (!confirm('Əminsiniz?')) return;
    const r = await api('/drop', { method: 'POST', body: { sectionId: Number(b.dataset.section) } });
    toast(r.result === 'DROPPED' ? 'Kurs drop edildi' : 'Gözləmə siyahısından çıxarıldınız');
    route();
  },
});

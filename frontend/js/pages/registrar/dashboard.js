import { store } from '../../core/store.js';
import { api } from '../../core/api.js';
import { table, badge, hero, statCard } from '../../ui/components.js';
import { $ } from '../../utils/dom.js';
import { esc, pct, greeting } from '../../utils/format.js';
import './students-dialog.js';

// ---------- registrar paneli ----------
export async function stats() {
  const d = await api('/stats'), c = d.counts;
  const cards = [['students', 'Tələbə'], ['instructors', 'Müəllim'], ['courses', 'Kurs'], ['sections', 'Section'],
                 ['active_enrollments', 'Aktiv qeydiyyat'], ['waitlisted', 'Gözləmədə']];
  const icons = { students: 'users', instructors: 'user', courses: 'courses', sections: 'sections', active_enrollments: 'check', waitlisted: 'clock' };
  $('#main').innerHTML = hero(`${greeting()}, ${store.session.user.name}`, ['Registrar', 'İdarəetmə paneli']) + `
    <div class="cards">${cards.map(([k, l]) => statCard(esc(c[k]), l, icons[k])).join('')}</div>
    <div class="card"><h3>Section doluluğu (açıq semestr)</h3>
    <p class="muted tip">Kursdakı tələbələrin məlumatlarını görmək üçün sətrə klikləyin.</p>${table([
      ['Kurs', r => `<b>${esc(r.course_code)}</b> <small>S${esc(r.section_no)}</small><br><small>${esc(r.title)}</small>`],
      ['Müəllim', r => esc(r.instructor || '-')],
      ['Doluluq', r => `<div class="bar"><i class="${r.status === 'Full' ? 'full' : ''}" style="width:${pct(r.enrolled, r.capacity)}%"></i></div>`],
      ['Yazılıb', r => `${esc(r.enrolled)} / ${esc(r.capacity)}`], ['Növbə', r => esc(r.waitlisted)], ['Status', r => badge(r.status)],
      ['', () => '<span class="chev" aria-hidden="true">›</span>'],
    ], d.sections, 'Açıq semestrdə section yoxdur',
    r => `class="click" tabindex="0" role="button" data-act="students" data-id="${r.section_id}" aria-label="${esc(r.course_code)} tələbələrini göstər"`)}</div>`;
}

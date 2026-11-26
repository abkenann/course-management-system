// Sabitlər: rol adları, menyu, xəta mesajları, status etiketləri
export const ROLE_LABEL = { student: 'Tələbə', instructor: 'Müəllim', registrar: 'Registrar' };
export const HINT = {
  student: 'Tələbə: aysel.mammadova@adnsu.edu.az / student123',
  instructor: 'Müəllim: farid.ahmadov@adnsu.edu.az / teacher123',
  registrar: 'Registrar: admin@adnsu.edu.az / admin123',
};
export const FRIENDLY = {
  BR1: 'Qeydiyyat (və ya drop) dövrü bağlıdır.',
  BR2: 'Prerequisite kurslar keçilməyib.',
  BR5: 'Təkrar qeydiyyat mümkün deyil.',
  BR6: 'Semestr üzrə 21 kredit limiti aşılır.',
  BR9: 'Bu kurs artıq uğurla keçilib.',
};
export const NAV = {
  student: [['dashboard', 'Panel'], ['catalog', 'Kurs kataloqu'], ['mine', 'Kurslarım'], ['transcript', 'Transkript']],
  instructor: [['sections', 'Section-larım']],
  registrar: [['stats', 'Panel'], ['courses', 'Kurslar'], ['msections', 'Section-lar'], ['semesters', 'Semestrlər'],
              ['demo', 'Qaydalar və demo'], ['reports', 'Hesabatlar']],
};
export const BADGE = { Available: ['Mövcuddur', 'ok'], Full: ['Dolu', 'err'], Closed: ['Bağlı', 'mute'] };
export const STU_STATUS = { enrolled: 'Yazılıb', completed: 'Tamamlayıb' };

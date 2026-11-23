export const D = {
 az:{signin:'Demo giriş',role:'Rol',student:'Tələbə',instructor:'Müəllim',registrar:'Registrar',person:'Şəxs',go:'Daxil ol',logout:'Çıxış',
  demo:'Demo rejim: simulyasiya olunmuş giriş',dash:'Panel',catalog:'Kurs kataloqu',my:'Kurslarım',transcript:'Transkript',sections:'Bölmələrim',stats:'Statistika',reports:'Hesabatlar (SQL)',rcourses:'Kurslar',rprereq:'Ön şərtlər',rsections:'Bölmələr',rsemesters:'Semestrlər',rstudents:'Tələbələr',rinstructors:'Müəllimlər',monitor:'Qeydiyyat monitoru',add:'Əlavə et',edit:'Redaktə',del:'Sil',cancel:'Ləğv et',openReg:'Qeydiyyatı aç',closeReg:'Qeydiyyatı bağla',open:'Açıq',closed:'Bağlı',saved:'Yadda saxlandı',deleted:'Silindi',demoPanel:'Qaydalar demosu',
  register:'Qeydiyyat',waitlist:'Gözləmə siyahısı',drop:'Çıxar',leave:'Siyahıdan çıx',search:'Axtar…',course:'Kurs',instr:'Müəllim',room:'Otaq',cap:'Tutum',enr:'Qeydiyyatlı',free:'Boş yer',wl:'Gözləyən',status:'Status',
  Available:'Açıq',Full:'Dolu',Closed:'Bağlı',already:'Artıq qeydiyyatdadır / keçilib',missing:'Çatışmayan ön şərt: ',ok:'Uğurlu: ',load:'Kredit yükü',earned:'Qazanılan kredit',avg:'Orta bal',
  roster:'Siyahı',save:'Saxla',finalize:'Qiymətləri yekunlaşdır',warnFin:'Yekunlaşdırılan sətirlər tutuma sayılmayacaq. Davam edək?',confirm:'Əminsiniz?',yes:'Bəli',no:'Ləğv et',grade:'Qiymət',
  note:'Bu əməliyyatlar məlumatı dəyişir.',run:'İşlət',student_:'Tələbə ID',section_:'Bölmə ID',empty:'Məlumat yoxdur',
  BR1:'Qeydiyyat pəncərəsi bağlıdır.',BR2:'Ön şərtlər ödənilməyib.',BR3:'Tutum dolub.',BR5:'Təkrar qeydiyyat mümkün deyil.',BR6:'Semestr üçün 21 kreditdən çox ola bilməz.',BR9:'Bu kurs artıq keçilib.',
  e23505:'Bu qeyd artıq mövcuddur.',e23503:'Əlaqəli qeyd tapılmadı.',e23514:'Dəyər məhdudiyyətə uyğun deyil.',e23502:'Məcburi sahə boşdur.'},
 en:{signin:'Demo sign-in',role:'Role',student:'Student',instructor:'Instructor',registrar:'Registrar',person:'Person',go:'Sign in',logout:'Log out',
  demo:'Demo mode: simulated sign-in',dash:'Dashboard',catalog:'Course Catalog',my:'My Courses',transcript:'Transcript',sections:'My Sections',stats:'Statistics',reports:'Reports (SQL)',rcourses:'Courses',rprereq:'Prerequisites',rsections:'Sections',rsemesters:'Semesters',rstudents:'Students',rinstructors:'Instructors',monitor:'Enrollment monitor',add:'Add',edit:'Edit',del:'Delete',cancel:'Cancel',openReg:'Open registration',closeReg:'Close registration',open:'Open',closed:'Closed',saved:'Saved',deleted:'Deleted',demoPanel:'Rules Demo',
  register:'Register',waitlist:'Join waitlist',drop:'Drop',leave:'Leave waitlist',search:'Search…',course:'Course',instr:'Instructor',room:'Room',cap:'Capacity',enr:'Enrolled',free:'Free',wl:'Waitlisted',status:'Status',
  Available:'Available',Full:'Full',Closed:'Closed',already:'Already enrolled / waitlisted / passed',missing:'Missing prerequisites: ',ok:'Success: ',load:'Credit load',earned:'Credits earned',avg:'Weighted avg',
  roster:'Roster',save:'Save',finalize:'Finalize grades',warnFin:'Finalized rows stop counting toward capacity. Continue?',confirm:'Are you sure?',yes:'Yes',no:'Cancel',grade:'Grade',
  note:'These actions change data.',run:'Run',student_:'Student ID',section_:'Section ID',empty:'No data',
  BR1:'Registration window is closed.',BR2:'Prerequisites not met.',BR3:'Section is full.',BR5:'Duplicate enrollment not allowed.',BR6:'Max 21 credits per semester.',BR9:'Course already passed.',
  e23505:'This record already exists.',e23503:'Related record not found.',e23514:'Value violates a constraint.',e23502:'Required field is empty.'}};
let lang = localStorage.lang || 'az';
export const t = k => D[lang][k] || k;
export const getLang = () => lang;
export const toggleLang = () => { lang = lang === 'az' ? 'en' : 'az'; localStorage.lang = lang; };
export const fmtDate = d => {
  const m = typeof d === 'string' && d.match(/^(\d{4})-(\d\d)-(\d\d)/); if (m) return m[3] + '.' + m[2] + '.' + m[1]; const x = new Date(d); return String(x.getDate()).padStart(2,'0') + '.' + String(x.getMonth()+1).padStart(2,'0') + '.' + x.getFullYear(); };

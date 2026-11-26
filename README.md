# ADNSU Kurs Qeydiyyat Sistemi

Üç hissəyə bölünüb: **database**, **backend** (API), **frontend** (brauzer interfeysi).

```
course-registration/
├── database/            SQL faylları (sxem, test data, sorğular, məntiq, istifadəçilər)
├── backend/
│   ├── src/
│   │   ├── server.js        serveri işə salır
│   │   ├── app.js           express tətbiqi (API + frontend fayllarını verir)
│   │   ├── config/          env.js (mühit dəyişənləri), db.js (PostgreSQL bağlantısı)
│   │   ├── middleware/      auth.js (sessiya, rol yoxlaması), errors.js (xəta mesajları)
│   │   ├── routes/          auth, student, instructor, registrar, reports, manage (CRUD)
│   │   ├── services/        reports.js (hesabat sorğularını oxuyur)
│   │   └── utils/           http.js, password.js
│   ├── scripts/             run-sql.js, seed-users.js, test-connection.js
│   ├── .env                 PostgreSQL parametrləri (.env.example-a bax)
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── assets/logo.png      loqo faylı buraya qoyulur
│   ├── css/                 base, layout, components, pages, responsive
│   └── js/
│       ├── main.js          başlanğıc: menyu, giriş/çıxış
│       ├── config.js        sabitlər (menyu, mesajlar, etiketlər)
│       ├── core/            api, router, store, actions, icons
│       ├── ui/              components (cədvəl, banner, kart), dialog
│       ├── utils/           dom, format
│       └── pages/           login, student, instructor, registrar/*
└── package.json         kök skriptlər (start, db:reset ...)
```

## Quraşdırma və işə salma
1. PostgreSQL-də `course_registration` bazasını yaradın.
2. `backend/.env` faylında bağlantı məlumatlarını yazın (`backend/.env.example`-a bax).
3. Layihə kökündə:
```
npm install        # backend asılılıqlarını da quraşdırır
npm run db:reset   # baza sxemi, test data, məntiq və hesablar
npm start          # http://localhost:3000
```

## Giriş
Rol e-poçta görə avtomatik təyin olunur.
- Registrar: `admin@adnsu.edu.az` / `admin123`
- Müəllim: `farid.ahmadov@adnsu.edu.az` / `teacher123`
- Tələbə: `aysel.mammadova@adnsu.edu.az` / `student123`

## Registrar imkanları
- **Panel**: statistika və section doluluğu. Sətrə klikləyəndə həmin section-un tələbələri açılır.
- **Kurslar / Section-lar / Semestrlər**: əlavə et, redaktə et, sil. Tələbəsi olan section və section-u olan kurs/semestr silinmir.
- **Hesabatlar**: hazır hesabatlar (sorğu mətni göstərilmir).

## Responsiv dizayn
Desktop, planşet və telefonda işləyir: ≤900px-də yan panel çəkmə menyuya çevrilir, ≤640px-də cədvəllər kartlara, dialoqlar alt panelə çevrilir.

## API (`/api`)
`POST /login` · `GET /me` · `POST /logout` · `GET /sections` · `POST /register` · `POST /drop` · `GET /students/:id/me` ·
`GET /instructors/:id/sections` · `GET /sections/:id/roster` · `PUT /enrollments/:id/grade` · `GET /stats` · `GET /people` ·
`GET /reports`, `GET /reports/:n` · `/manage/*` (registrar CRUD: lookups, courses, semesters, sections, sections/:id/students)

## Digər skriptlər
`npm run test:db` (bağlantı yoxlaması) · `npm run db:users` (hesabları yenidən yarat) · `npm run db:test` (SQL testləri) · `npm run dev` (avto-yenidən başlatma)

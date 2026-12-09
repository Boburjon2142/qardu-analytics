# Qarshi davlat universiteti statistika paneli

Dasturchilar uchun texnik tavsif (arxitektura, API, xavfsizlik, kutubxonalar): [DASTURCHILAR.md](DASTURCHILAR.md).

Tillar: lotin, kirill, rus, ingliz (`web/i18n.js`). Fonlar: yorug', qorong'i, Aurora. Planshetlar: 37 ta (`seed.py`). Yulduzchali (*) raqamlar taxminiy: haqiqiysi kiritilganda belgi o'chadi.

Python 3 yetarli, boshqa o'rnatish kerak emas. `start.bat` ni oching yoki:

```bash
python server.py
```

Manzil: http://127.0.0.1:8000. Birinchi ishga tushganda namunaviy akkauntlar `data/credentials.txt` fayliga yoziladi.

## Moslash

- Tashkilot nomi, ma'lumotnoma va xarita nuqtalari: `config.json`.
- Boshlang'ich ko'rsatkichlar va planshetlar: `seed.py`. `VERSION` oshirilsa, ular qayta yuklanadi: foydalanuvchilar saqlanadi, kiritilgan qiymatlar va planshet tahrirlari o'chadi.
- Planshet matni tahrirlansa, yangi matn qaysi tilda yozilgan bo'lsa, rus va ingliz sahifalarida ham shunday ko'rinadi. Tarjimasini `web/i18n.js` ga qo'shing.
- Foydalanuvchi qo'shish yoki parolni almashtirish:

```bash
python server.py adduser LOGIN "F.I.O" prorector 1
```

Rollar: `admin` (hammasi), `rector` va `viewer` (faqat ko'rish), `prorector` (o'z yo'nalishidagi qo'lda kiritiladigan qatorlar).

## Boshqaruv

- **Nazorat** (`/nazorat`): to'ldirish muddati, mas'ullar holati, ma'lumotlar mosligi, davrlarni saqlash.
- **Foydalanuvchilar** (`/foydalanuvchilar`): akkaunt qo'shish, rol, parol. Har kim o'z parolini chap pastdagi qulf belgisidan almashtiradi.
- **Excel'dan yuklash**: "Ko'rsatkichlar" sahifasidan yuklangan faylni to'ldirib, qayta yuklang; o'zgarishlar avval ko'rsatiladi.
- **Zaxira**: `data/backups` papkasida kuniga bitta nusxa, oxirgi 14 tasi saqlanadi.

## Internetga chiqarish

Standart holatda sayt faqat shu kompyuterda ochiladi. Serverga qo'yishda uni HTTPS beradigan reverse proxy (masalan, Nginx) ortida ishlating va `STATS_SECURE=1` o'rnating. Tayyor namunalar: `deploy/nginx.conf.example` va `deploy/stats.service`.

Xavfsizlik bo'yicha sozlamalar (muhit o'zgaruvchilari):

- `STATS_SECURE=1`: cookie faqat HTTPS orqali yuboriladi va mijoz IP manzili Nginx bergan `X-Real-IP` sarlavhasidan olinadi.
- `STATS_PROXY=1`: HTTPS siz, lekin proxy ortida ishlaganda faqat IP ni `X-Real-IP` dan olish.
- `STATS_BACKUP_DIR=/yo'l`: kunlik zaxiraning ikkinchi nusxasi shu papkaga ham yoziladi (boshqa disk yoki tarmoq papkasi; oxirgi 30 tasi saqlanadi).

Login himoyasi: bitta IP va login uchun 5 ta xato urinishdan keyin 5 daqiqa, bitta login uchun barcha IP lardan 20 ta xatodan keyin 15 daqiqa, bitta IP dan jami 100 ta xatodan keyin 15 daqiqa blok. Kirishlar va xato urinishlar server jurnaliga (`LOGIN OK`, `LOGIN XATO`, `LOGIN BLOKLANGAN`) va **Nazorat → Xavfsizlik jurnali** ga yoziladi (foydalanuvchi, rol, planshet, sozlama o'zgarishlari ham; 400 kun saqlanadi).

- **Kirish**: bitta login va bitta parol (kamida 8 belgi). Keyinchalik HEMIS orqali kirish qo'shiladi.
- **Sessiya**: 12 soatdan keyin yoki 2 soat harakatsizlikdan keyin tugaydi.
- **Rasmlar**: faqat haqiqiy JPEG, bitta foydalanuvchiga sutkada 60 ta / 150 MB, jami 2 GB; faqat tizimga kirganlarga ko'rinadi.
- **Mas'ul xodim** faqat o'z planshetidagi matnlar tarjimasini o'zgartiradi; hujjat havolalarini faqat administrator o'zgartiradi.

Serverga qo'yishdan oldin: `data/credentials.txt` dagi parollarni saytda almashtiring va faylni o'chiring; `data/` papkasidagi eski zaxiralarni serverga nusxalamang.

## Planshetni tahrirlash

Administrator "Tahrirlash" tugmasini bosadi. "+" bo'lim ichiga qator qo'shadi, "Yangi bo'lim" 25 xil blokdan birini qo'shadi; bo'limni surish, kengligini tanlash va o'chirish ham shu yerda. Yuklangan rasmlar `web/img/uploads` papkasida saqlanadi.

Planshet raqamlari "Ko'rsatkichlar" bo'limiga bog'langan: bog'langan katak tahrirda ko'k rangda va qo'lda o'zgarmaydi. "Ko'rsatkichga ulash" tugmasi yoki katakning o'zini bosib ulash va uzish mumkin. Jadval kataklari qo'lda qoladi.

## Hali ulanmagan

HEMIS sinxronlashi yo'q: "HEMIS" belgili qatorlar hozircha bazadagi qiymatlar, ularni administrator tahrirlaydi.

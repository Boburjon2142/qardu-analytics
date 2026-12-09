"""Qarshi davlat universiteti boshlang'ich ma'lumotlari.

Raqamlar universitetning "QarDU-planshet" ma'lumotnomasidan olingan. Ma'lumotnomada yo'q
qatorlar Est(...) bilan taxminiy qiymat oladi va saytda shunday belgilanadi.
VERSION oshirilsa, server ko'rsatkichlar va planshetlarni shu fayldan qayta yuklaydi
(foydalanuvchilar saqlanadi, qo'lda kiritilgan qiymatlar o'chadi).
"""
import copy

VERSION = 5
SOURCE = "QarDU ma'lumotnomasi"
ESTIMATE = "Taxminiy qiymat"
AUTO_LABEL = "Avtomatik hisob"
# Boshqa ko'rsatkichlardan hisoblanadigan qiymatlar: (bog'liq kalitlar, hisoblash)
FORMULAS = {
    "sci.potential": (("staff.dsc", "staff.phd", "staff.total"), lambda d, p, t: round((d + p) / t * 100, 1) if t else None),
    "grad.total": (("emp.employed", "emp.yellow", "emp.none"), lambda a, b, c: a + b + c),
}
# Qatorlari umumiy sonni to'liq tashkil qiladigan ko'rsatkichlar: bosh qator yig'indidan hisoblanadi.
AUTO_SUM = {
    "form.sum", "course.sum", "admission.total", "dual.total", "joint.programs", "emp.employed", "doc.total",
    "def.total", "pub.total", "house.total", "edu.total", "sup.total", "ev.total", "sch.total", "tal.total", "soc.total",
}
H, M = "hemis", "manual"


class Est(float):
    """Ma'lumotnomada yo'q, yaqin taxminiy qiymat."""


def ind(code, name, source, key, value, rows=()):
    """Ko'rsatkich: bosh qator va ichki qatorlar [(yorliq, kalit, qiymat), ...]."""
    return {"code": code, "name": name, "source": source, "key": key, "value": value, "rows": list(rows)}



DIRECTIONS = [
    {"name": "O'quv ishlari", "responsible": "O'quv ishlari bo'yicha prorektor", "icon": "cap", "indicators": [
        ind("1", "Fakultetlar soni", H, "org.faculties", 6),
        ind("2", "Kafedralar soni", H, "org.departments", 45),
        ind("3", "Bakalavr ta'lim yo'nalishlari", H, "programs.total", 78),
        ind("4", "Magistratura mutaxassisliklari", H, "programs.master", 28),
        ind("5", "Doktorantura ixtisosliklari", H, "programs.doc", 26),
        ind("6", "Talabalar soni, jami", H, "students.total", 14288, [
            ("Bakalavriat", "students.bachelor", Est(13462)), ("Magistratura", "students.master", Est(826)),
            ("Qizlar", "students.female", Est(8430)), ("O'g'il bolalar", "students.male", Est(5858)),
        ]),
        ind("6.1", "Ta'lim shakli bo'yicha talabalar", H, "form.sum", Est(13462), [
            ("Kunduzgi", "form.day", Est(8150)), ("Sirtqi", "form.ext", Est(4460)),
            ("Kechki", "form.eve", Est(430)), ("Masofaviy", "form.dist", Est(422)),
        ]),
        ind("6.2", "Kurslar bo'yicha talabalar", H, "course.sum", Est(13462), [
            ("1-kurs", "course.1", Est(3210)), ("2-kurs", "course.2", Est(2980)), ("3-kurs", "course.3", Est(2870)),
            ("4-kurs", "course.4", Est(2640)), ("5-kurs", "course.5", Est(1762)),
        ]),
        ind("7", "Qabul qilinganlar soni", M, "admission.total", Est(3650), [
            ("Bakalavriat", "admission.bachelor", Est(3280)), ("Magistratura", "admission.master", Est(370)),
        ]),
        ind("8", "Dual ta'lim talabalari (3–4-kurslar)", M, "dual.total", 4858, [
            ("Tillar", "dual.lang", 1552), ("Pedagogika, sport va san'at", "dual.ped", 807),
            ("Tibbiyot", "dual.med", 757), ("Fizika-matematika", "dual.phys", 683),
            ("Iqtisodiyot va ijtimoiy fanlar", "dual.econ", 532), ("Tabiiy fanlar va agronomiya", "dual.nat", 527),
        ]),
        ind("8.1", "Dual ta'lim yo'nalishlari", M, "dual.programs", 60),
        ind("9", "Qo'shma ta'lim dasturlari", M, "joint.programs", 11, [
            ("Bakalavriat", "joint.bachelor", 6), ("Magistratura", "joint.master", 5),
        ]),
        ind("10", "Hamkor xorijiy universitetlar", M, "joint.unis", 9, [
            ("TOP-500", "joint.top500", 1), ("TOP-1000", "joint.top1000", 2),
        ]),
        ind("11", "Bitiruvchilar soni", M, "grad.total", 3604),
        ind("12", "Band bitiruvchilar", M, "emp.employed", 2106, [
            ("Yuridik shaxsda bandlar (ishchilar)", "emp.legal", 1775),
            ("O'qishni davom ettirayotganlar (magistr)", "emp.master", 117),
            ("Shartnoma asosida ishlayotganlar", "emp.contract", 70),
            ("Yuridik shaxsda bandlar (ta'sischi)", "emp.founder", 63),
            ("YaTT", "emp.ie", 52),
            ("O'qishni davom ettirayotganlar (ikkinchi ta'lim)", "emp.second", 22),
            ("Davlat xizmatchisi", "emp.civil", 7),
        ]),
        ind("12.1", "Band bo'lmaganlar", M, "emp.none", 532),
        ind("12.2", "Sariq toifa", M, "emp.yellow", 966),
    ]},
    {"name": "Ilmiy-innovatsion faoliyat va xalqaro hamkorlik", "responsible": "Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "icon": "spark", "indicators": [
        ind("13", "Professor-o'qituvchilar", H, "staff.total", 642, [
            ("Fan doktori (DSc)", "staff.dsc", 52), ("Fan nomzodi (PhD)", "staff.phd", 258),
        ]),
        ind("13.1", "Ayol professor-o'qituvchilar", H, "women.total", Est(268)),
        ind("13.2", "O'rtacha yosh", H, "age.all", Est(44)),
        ind("14", "Ilmiy salohiyat (%)", M, "sci.potential", 55),
        ind("15", "Ilmiy kengashlar", M, "sci.councils", 7),
        ind("16", "Kunduzgi doktorantura", M, "doc.total", Est(96), [("PhD", "doc.phd", Est(84)), ("DSc", "doc.dsc", Est(12))]),
        ind("17", "Ilmiy himoyalar", M, "def.total", 340, [("DSc", "def.dsc", 51), ("PhD", "def.phd", 298)]),
        ind("18", "Ilmiy nashrlar (2026-yil)", M, "pub.total", 2725, [
            ("OAK", "pub.oak", 1200), ("Xorijiy", "pub.foreign", 1100), ("Scopus", "pub.scopus", 215),
            ("WoS", "pub.wos", 100), ("Monografiya", "pub.mono", 110),
        ]),
        ind("19", "Scopus va Web of Science maqolalari", M, "pub.sw", 1150),
        ind("20", "Ixtiro uchun patentlar", M, "pat.total", 50),
        ind("21", "Mahalliy loyihalar", M, "proj.local", 4, [("Mablag' (mlrd so'm)", "proj.local.sum", 5.251)]),
        ind("22", "Xalqaro loyihalar", M, "proj.intl", 4, [("Mablag' (AQSh dollari)", "proj.intl.sum", 1182000)]),
        ind("23", "Startap loyihalar", M, "proj.start", 5, [("Mablag' (mlrd so'm)", "proj.start.sum", 3.4)]),
        ind("24", "Xo'jalik shartnomalari", M, "proj.econ", 65, [("Mablag' (mlrd so'm)", "proj.econ.sum", 3.7)]),
        # Xalqaro hamkorlik alohida prorektor emas: Ilmiy ishlar prorektori yo'nalishiga kiradi.
        ind("25", "QS Asia University Rankings", M, "rank.qs_asia", 925, [
            ("QS: Markaziy Osiyo", "rank.qs_ca", 52), ("QS: O'zbekiston", "rank.qs_uz", 15),
        ]),
        ind("26", "GreenMetric World Ranking", M, "rank.green", 327),
        ind("27", "THE Impact Rankings", M, "rank.the", 1500),
        ind("28", "Xorijiy ilmiy stajirovkalar", M, "intern.total", 263, [
            ("«El-yurt umidi» jamg'armasi", "intern.ey", 8), ("Fulbright dasturi", "intern.fb", 5),
            ("Innovatsion rivojlanish agentligidan", "intern.ag", 10),
        ]),
        ind("29", "Xorijiy talabalar soni", H, "foreign.total", 100),
    ]},
    {"name": "Yoshlar masalalari va ma'naviy-ma'rifiy ishlar", "responsible": "Yoshlar masalalari va ma'naviy-ma'rifiy ishlar bo'yicha birinchi prorektor", "icon": "users", "indicators": [
        ind("30", "Talabalar turar joyi holati", M, "house.total", 9320, [
            ("Talabalar turar joyida yashaydi", "house.dorm", 2483),
            ("Ijara xonadonlarida istiqomat qiladi", "house.rent", 1175),
            ("O'z uyi va yaqin qarindoshining uyida yashaydi", "house.own", 5662),
        ]),
        ind("31", "Tarbiyaviy ishlar xodimlari", M, "edu.total", 77, [
            ("Tyutorlar", "edu.tutor", 47), ("Dekan o'rinbosarlari", "edu.vice", 12),
            ("Tarbiyachi-pedagoglar", "edu.ped", 10), ("«Qalqon» xodimlari", "edu.shield", 4),
            ("Psixologlar", "edu.psy", 2), ("Profilaktika inspektorlari", "edu.ins", 2),
        ]),
        ind("32", "Moddiy rag'batlantirilganlar", M, "sup.total", 4005, [
            ("Talaba-yoshlar", "sup.students", 2750), ("Professor-o'qituvchi va ishchi-xodimlar", "sup.staff", 1255),
        ]),
        ind("33", "Tadbirlar soni", M, "ev.total", 3743, [
            ("Ma'naviy-ma'rifiy ishlar samaradorligi", "ev.moral", 1180),
            ("5 muhim tashabbus doirasidagi tadbirlar", "ev.five", 745),
            ("Vatanparvarlik, g'urur va iftixor", "ev.patriot", 680),
            ("Huquqbuzarliklarning oldini olish", "ev.law", 578),
            ("Hamkorlikdagi ma'naviy tadbirlar", "ev.joint", 560),
        ]),
        ind("34", "Tadbirlar qamrovi", M, "cov.total", 36900),
        ind("35", "Stipendiya sohiblari", M, "sch.total", 67, [
            ("O'zbekiston Respublikasi Prezidenti stipendiantlari", "sch.president", 8),
            ("Nomli davlat stipendiyasi sovrindorlari", "sch.named", 59),
        ]),
        ind("36", "Olimpiada va tanlov g'oliblari", M, "tal.total", 74, [
            ("Xalqaro va Respublika fan olimpiadasi g'oliblari", "tal.olymp", 22),
            ("Turli nufuzli tanlov va musobaqa g'oliblari", "tal.contest", 52),
        ]),
        ind("37", "Sport musobaqalari g'oliblari", M, "win.sport", 228),
        ind("38", "Ko'rik-tanlovlar g'oliblari", M, "win.art", 174),
        ind("39", "Biriktirilgan maktablar", M, "part.schools", 468, [
            ("Biriktirilgan MFY", "part.mfy", 10), ("Tuman", "part.dist", 6),
        ]),
    ]},
    {"name": "Moliya-iqtisod va xo'jalik ishlari", "responsible": "Moliya-iqtisod ishlari bo'yicha prorektor", "icon": "coin", "indicators": [
        ind("40", "O'quv binolari", M, "bld.total", 10),
        ind("41", "Jami o'quv o'rinlari", M, "seats.total", 8480),
        ind("42", "Navbatlilik koeffitsiyenti", M, "shift.now", 1.5),
        ind("43", "Yotoqxona o'rinlari", M, "dorm.beds", 3000, [
            ("Yangi qurilgan", "dorm.new", 600), ("Ta'mirlangan va jihozlangan", "dorm.ren", 2400),
        ]),
        ind("44", "Interaktiv panellar", M, "eq.panel", 112),
        ind("45", "O'quv laboratoriya jihozlari", M, "eq.lab", 2125),
        ind("46", "Ilmiy laboratoriya jihozlari", M, "eq.sci", 95),
        ind("47", "O'quv adabiyotlari", M, "eq.books", 410801),
        ind("48", "Kompyuterlar", M, "eq.pc", 1305),
        ind("49", "Quyosh panellari (kVt/soat)", M, "en.solar", 1545),
        ind("50", "Tejalgan elektr energiyasi (MVt)", M, "en.saved", 3652, [("Elektr korxonalariga uzatildi", "en.sold", 1614.2)]),
        ind("51", "Tejalgan tabiiy gaz (m³)", M, "en.gas", 80000),
        ind("52", "Talabalarga xizmat turlari", M, "svc.types", 60),
        ind("53", "Talabalar oshxonasi (o'rin)", M, "svc.canteen", 300),
        ind("54", "Umumiy hudud (ga)", M, "area.total", Est(68.4)),
        ind("55", "Ijtimoiy-maishiy obyektlar", M, "soc.total", Est(27), [
            ("Yotoqxonalar", "soc.dorm", Est(10)), ("Kutubxonalar", "soc.lib", Est(7)),
            ("Sport zallari", "soc.sport", Est(6)), ("Faollar zallari", "soc.hall", Est(4)),
        ]),
    ]},
]


# --- Planshet bloklari: stat.kstu.uz slaydlari namunasida. Yulduzcha (est) - taxminiy qiymat. ---
def tile(v, l, ic=None, est=False, c="cobalt", **kw):
    item = {"v": v, "l": l, "c": c, **kw}
    if ic:
        item["ic"] = ic
    if est:
        item["est"] = True
    return item


def E(v, l, ic=None, **kw):
    return tile(v, l, ic, True, **kw)


def B(kind, span=12, est=False, **kw):
    block = {"type": kind, "span": span, **kw}
    if est:
        block["est"] = True
    return block


def stats(items, span=12, cols=None, title=None, filled=False, **kw):
    return B("stats", span, title=title, items=items, cols=cols or len(items), filled=filled, **kw)


def hb(title, rows, span=4, left=None, right=None, est=False):
    items = [dict(zip(("l", "v", "b"), r)) for r in rows]
    return B("hbar", span, est, title=title, items=items, left=left, right=right)


def cards(rows, span=12, cols=4, title=None, est=False):
    return B("cards", span, est, title=title, cols=cols, items=[dict(zip(("t", "d", "v"), r)) for r in rows])


def tbl(title, cols, rows, span=8, est=False):
    return B("table", span, est, title=title, cols=cols, rows=rows)


def sec(title, note=None):
    return B("section", 12, title=title, note=note)


def chips(title, items, span=4):
    return B("pills", span, title=title, items=items)


def banner(big, title, text, span=4, est=False):
    return B("banner", span, est, big=big, title=title, text=text)


def note(k, t, d=None, est=False):
    return B("notebar", 12, est, k=k, t=t, d=d)


def split(title, segs, span=6, est=False):
    return B("split", span, est, title=title, segs=[{"n": n, "v": v, "c": c} for n, v, c in segs])


def pie(title, center, sub, rows, span=3, est=False):
    return B("donut", span, est, title=title, center=center, sub=sub, items=[{"l": l, "v": v, "p": p, "c": c} for l, v, p, c in rows])


def steps(items):
    return B("steps", 12, items=[{"t": t, "d": d} for t, d in items])


def head(title, sub, meta=None, meta_sub=None, goal=None):
    return {"type": "head", "title": title, "sub": sub, "meta": meta, "metaSub": meta_sub, "goal": goal}


ORG, YEAR = "QARSHI DAVLAT UNIVERSITETI", "2025/2026"
FACS = ["Tillar", "Pedagogika, sport va san'at", "Tibbiyot", "Fizika-matematika", "Iqtisodiyot va ijtimoiy fanlar", "Tabiiy fanlar va agronomiya"]
SO, SI, SX, SY, SM = "O'quv ishlari bo'yicha prorektor", "Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "Yoshlar masalalari va ma'naviy-ma'rifiy ishlar bo'yicha birinchi prorektor", "Moliya-iqtisod ishlari bo'yicha prorektor"
PROJ = B("projects", 6, title="Loyiha va shartnomalar", items=[
    {"n": "4", "t": "Mahalliy loyihalar", "a": "5,251 mlrd so'm", "c": "cobalt"}, {"n": "4", "t": "Xalqaro loyihalar", "a": "1 182 000 $", "c": "cyan"},
    {"n": "5", "t": "Startap loyihalar", "a": "3,4 mlrd so'm", "c": "violet"}, {"n": "65", "t": "Xo'jalik shartnomalari", "a": "3,7 mlrd so'm", "c": "gold"}])
PUBS = hb("Ilmiy nashrlar", [("OAK", 1200), ("Xorijiy", 1100), ("Scopus", 215), ("Monografiya", 110), ("WoS", 100)], 6)
RANKS = B("ranks", 7, title="Xalqaro reytinglardagi o'rinlar", items=[
    {"src": "QS", "v": "925", "l": "Asia University Rankings", "c": "gold"}, {"src": "QS", "v": "52", "l": "Asia — Central Asia", "c": "cyan"},
    {"src": "QS", "v": "15", "l": "Uzbekistan University Ranking", "c": "cobalt"}, {"src": "THE", "v": "1500+", "l": "Impact Rankings (TOP)", "c": "rose"},
    {"src": "UI", "v": "327", "l": "GreenMetric World Ranking", "c": "violet"}])
SLIDER = B("slider", 8, title="Rekonstruksiya · edi → bo'ldi", before="EDI", after="BO'LDI", hint="Surg'ichni surib solishtiring", items=[
    {"n": "Xorijiy tillar binosi", "a": "/img/cmp/1a.jpg", "b": "/img/cmp/1b.jpg"}, {"n": "Stadion", "a": "/img/cmp/2a.jpg", "b": "/img/cmp/2b.jpg"},
    {"n": "Talabalarga xizmat ko'rsatish markazi", "a": "/img/cmp/3a.jpg", "b": "/img/cmp/3b.jpg"}, {"n": "Talabalar oshxonasi", "a": "/img/cmp/4a.jpg", "b": "/img/cmp/4b.jpg"},
    {"n": "Xalqaro laboratoriyalar markazi", "a": "/img/cmp/5a.jpg", "b": "/img/cmp/5b.jpg"}])
SEATS = stats([tile("8 480", "jami o'quv o'rni"), tile("1,5", "navbatlilik koeffitsiyenti")], 4, 1, "Universitet jami o'quv o'rinlari")
EMP_SPLIT = [("Bandlar 58,44%", 2106, "cyan"), ("Sariq toifa 26,80%", 966, "gold"), ("Ishsizlar 14,76%", 532, "rose")]
FORMS = [("Kunduzgi", 8150), ("Sirtqi", 4460), ("Magistratura", 826), ("Kechki", 430), ("Masofaviy", 422)]

BOARDS = [
    {"title": "Qarshi davlat universiteti", "scope": "Umumiy", "blocks": [
        head(ORG, "Ta'lim, ilm-fan va innovatsiyalar markazi", "2026", "Asosiy ko'rsatkichlar"),
        stats([tile("14 288", "nafar talaba", "cap"), tile("642", "professor-o'qituvchi", "users"), E("68,4 ga", "umumiy hudud", "map"),
               tile("6 / 45", "fakultet / kafedra", "building"), tile("132", "ta'lim dasturi", "board"), tile("55%", "ilmiy salohiyat", "spark")], 8, 3),
        banner("QS 925", "Asia University Rankings", "Markaziy Osiyoda 52-o'rin, O'zbekistonda 15-o'rin"),
        hb("Infratuzilma", [("O'quv binolari", 10), ("Yotoqxonalar", 10), ("Kutubxonalar", 7), ("Sport zallari", 6), ("Faollar zallari", 4)], 5, est=True),
        stats([tile("8 480 o'rin", "10 ta o'quv binosi"), tile("3 000 o'rin", "yotoqxonalar"), tile("300 o'rin", "talabalar oshxonasi"), tile("410 801", "o'quv adabiyotlari")], 3, 1, "O'rinlar"),
        chips("Fakultetlar", FACS)]},
    {"title": "O'quv ishlari · 1/2", "scope": SO, "blocks": [
        head("O'QUV ISHLARI", "Bajarilgan vazifalar", YEAR, "6 ta fakultet · 45 ta kafedra"),
        hb("Yo'nalish va mutaxassisliklar", [("Bakalavriat", 78), ("Magistratura", 28), ("Doktorantura", 26)], 3),
        stats([E("3 650", "jami qabul"), E("12", "yangi yo'nalish"), E("3 280", "bakalavr"), E("370", "magistr")], 3, 2, "Qabul: 2026/2027"),
        pie("Kadrlar: 642 nafar", "55%", "ilmiy salohiyat", [("DSc", 52, "8,1%", "cobalt"), ("PhD", 258, "40,2%", "cyan"), ("Qolganlar", 332, "51,7%", "gold")]),
        hb("Talabalar kontingenti", [("Kunduzgi", 7640, 8150), ("Sirtqi", 4780, 4460), ("Magistratura", 742, 826), ("Kechki", 360, 430), ("Masofaviy", 310, 422)], 3, "2025/2026", "2026/2027", est=True),
        sec("Erishilgan natijalar"),
        cards([("Dual ta'lim", "3–4-kurs talabalari", "4 858"), ("Qo'shma dasturlar", "9 ta universitet bilan", "11"), ("Stajirovka", "yosh olim xorijda", "263"),
               ("Xorijlik talabalar", "qabul qilindi", "100+"), ("Ilmiy nashrlar", "2026-yilda", "2 725"), ("Bitiruvchilar bandligi", "2 106 / 3 604", "58,44%")], 12, 6),
        sec("Bir yilda amalga oshiriladigan ishlar"),
        cards([("Dual ta'lim", "qamrovni kengaytirish", "5 500"), ("Modulli tizim", "barcha yo'nalishlarda", "100%"), ("Qo'shma dasturlar", "yangi hamkorlar bilan", "15"),
               ("Xorijiy tilda fanlar", "2-kursdan boshlab", "15%"), ("Bitiruvchilar bandligi", "maqsadli ko'rsatkich", "75%")], 12, 5, est=True)]},
    {"title": "O'quv ishlari · 2/2", "scope": SO, "blocks": [
        head("O'QUV ISHLARI", "Kelgusi vazifalar", "2026/2027", "9 ta strategik yo'nalish"),
        banner("9", "strategik yo'nalish", "Universitetni mintaqaviy miqyosda raqobatbardosh ta'lim markaziga aylantirish", 12),
        cards([("Dual ta'lim", "Hamkor tashkilotlar bilan amaliyotga asoslangan o'quv rejalarini kengaytirish", "5 500"),
               ("Modulli tizim", "Barcha yo'nalishlarda modulli o'qitishga to'liq o'tish", "100%"),
               ("Qo'shma dasturlar", "TOP-1000 oliygohlari bilan dasturlar sonini oshirish", "15"),
               ("Ikki tilli mutaxassis", "2-kursdan xorijiy tilda o'tiladigan fanlar ulushini oshirish", "15%"),
               ("Raqamli kontent", "Masofaviy platformaga elektron fanlarni joylashtirish", "150"),
               ("Akademik audit", "Eskirgan o'quv rejalarini yangilash", "78"),
               ("Malaka oshirish", "Professor-o'qituvchilarni xorijda malaka oshirishga yuborish", "300"),
               ("Amaliyot bazalari", "Hamkor tashkilotlar sonini ko'paytirish", "120"),
               ("Bitiruvchilar bandligi", "Sariq toifadagilarni bandlikka jalb etish", "75%")], 12, 3, est=True),
        note("Maqsad", "Ta'lim — amaliyot — bandlik", "Har bir bitiruvchini mehnat bozorida raqobatbardosh mutaxassis sifatida tayyorlash.")]},
    {"title": "Ilmiy-innovatsion faoliyat", "scope": SI, "blocks": [
        head("ILMIY-INNOVATSION FAOLIYAT", "Erishilgan natijalar va bir yillik rejalar", goal="Ilmiy salohiyatni oshirish va natijalarni amaliyotga joriy etish"),
        sec("Erishilgan natijalar"),
        B("ring", 3, title="Ilmiy salohiyat", percent=55, center="55%", sub="ilmiy salohiyat"),
        stats([tile("52", "DSc"), tile("258", "PhD"), tile("7", "ilmiy kengash"), tile("340", "himoya")], 3, 2, "Kadrlar"),
        PROJ,
        PUBS,
        stats([tile("1 150", "Scopus va Web of Science maqolalari"), tile("50+", "ixtiro uchun patent"), tile("110", "monografiya")], 6, 3, "Nashrlar va patentlar"),
        sec("Bir yilda amalga oshiriladigan ishlar"),
        cards([("Ilmiy salohiyat", "maqsadli ko'rsatkich", "60%"), ("Himoyalar", "PhD va DSc", "90"), ("Scopus va WoS", "yangi maqolalar", "400"), ("Startaplar", "talaba va olimlar", "10")], 12, 4, est=True)]},
    {"title": "Iqtidorli talabalar", "scope": SY, "blocks": [
        head("IQTIDORLI TALABALAR", "O'quv yili hisoboti va kelgusi rejalar", YEAR, "o'quv yili"),
        stats([tile("67", "nafar stipendiant", "cap"), tile("22", "fan olimpiadasi g'olibi", "spark"), tile("52", "tanlov va musobaqa g'olibi", "check"), E("31 ta", "to'garak", "users"), E("780", "to'garak a'zosi", "user")], 12, 5, filled=True),
        hb("Stipendiya g'oliblari", [("Nomli davlat stipendiyasi", 59), ("Prezident stipendiyasi", 8)], 4),
        hb("To'garaklar", [("Aniq fanlar", 12), ("Tillar", 8), ("Tibbiyot", 6), ("Ijtimoiy fanlar", 5)], 4, est=True),
        cards([("Saralash", "1-kursdan iqtidorli talabalarni aniqlash"), ("Ustoz-shogird", "DSc va PhD olimlarni biriktirish"), ("Ilmiy ko'nikma", "Scopus va WoS uchun maqola yozish"), ("Monitoring", "To'garaklarni muvofiqlashtirish")], 4, 2, "Maqsad va vazifalar"),
        tbl("Natijalar va rejalar", ["Yo'nalish", "2025/2026", "2026/2027 rejasi"], [
            ["Stipendiyalar", "67 nafar g'olib", "80 nafar"], ["To'garaklar", "31 ta · 780 talaba", "36 ta · 900 talaba"],
            ["Fan olimpiadalari", "22 nafar g'olib", "30 nafar"], ["Talabalar maqolalari (Scopus, WoS)", "18 ta", "30 ta"]], 12, est=True),
        note("Xulosa", "Iqtidorlarni erta aniqlash natijani belgilaydi", "Saralash birinchi semestrdan boshlanadi.")]},
    {"title": "Xalqaro hamkorlik", "scope": SX, "blocks": [
        head("XALQARO HAMKORLIK", "Erishilgan natijalar va bir yillik rejalar", "2025 · 2027"),
        RANKS,
        stats([tile("9", "universitet"), tile("11", "qo'shma dastur"), tile("1", "TOP-500"), tile("2", "TOP-1000")], 5, 2, "Qo'shma ta'lim dasturlari"),
        hb("Xorijiy stajirovkalar: 263 nafar", [("Innovatsion rivojlanish agentligidan", 10), ("«El-yurt umidi» jamg'armasi", 8), ("Fulbright dasturi", 5)], 5),
        chips("Stajirovka davlatlari", ["Angliya", "Fransiya", "Ispaniya", "Turkiya", "Belarus", "Belgiya", "Latviya", "Polsha", "Gruziya", "Xitoy"], 7),
        tbl("Bir yil ichida amalga oshiriladigan ishlar", ["Yo'nalish", "Reja", "Kutilayotgan natija"], [
            ["Qo'shma ta'lim", "TOP-1000 oliygohlari bilan yangi dasturlar", "15 ta dastur"], ["Akademik mobillik", "Olim va yosh tadqiqotchilar stajirovkasi", "320 nafar"],
            ["QS va THE reytinglari", "Ma'lumotlarni muntazam kiritish", "QS Asia: 850"], ["UI GreenMetric", "Yashil kampus loyihalari", "TOP-300"]], 12, est=True)]},
    {"title": "Yoshlar masalalari va ma'naviy-ma'rifiy ishlar", "scope": SY, "blocks": [
        head("YOSHLAR MASALALARI VA MA'NAVIY-MA'RIFIY ISHLAR", "Ma'naviy-ma'rifiy ishlar va profilaktika yo'nalishidagi faoliyat", YEAR, "o'quv yili"),
        stats([tile("3 743", "o'tkazilgan tadbir", "clock"), tile("36 900+", "qamrab olinganlar", "users"), tile("77", "tarbiyaviy ishlar xodimi", "user"), tile("228", "sport g'olibi", "check"), tile("174", "ko'rik-tanlov g'olibi", "spark")], 12, 5, filled=True),
        hb("Tadbirlar yo'nalishlari", [("Ma'naviy-ma'rifiy ishlar samaradorligi", 1180), ("5 muhim tashabbus doirasidagi tadbirlar", 745), ("Vatanparvarlik, g'urur va iftixor", 680), ("Huquqbuzarliklarning oldini olish", 578), ("Hamkorlikdagi ma'naviy tadbirlar", 560)], 5),
        hb("Tarbiyaviy ishlar xodimlari", [("Tyutorlar", 47), ("Dekan o'rinbosarlari", 12), ("Tarbiyachi-pedagoglar", 10), ("«Qalqon» xodimlari", 4), ("Psixologlar", 2), ("Profilaktika inspektorlari", 2)], 4),
        pie("Talabalar turar joyi", "9 320", "talaba", [("Yotoqxona", 2483, "26,6%", "cobalt"), ("Ijara", 1175, "12,6%", "cyan"), ("O'z uyi", 5662, "60,7%", "gold")]),
        chips("To'garaklar", ["Zakovat", "8 turdagi klub", "12 turdagi sport to'garagi", "Kitobxonlik", "Musiqa", "San'at", "Teatr", "IT-sohasi"], 6),
        cards([("Moddiy rag'batlantirish", "talaba-yoshlar", "2 750"), ("Maktablar bilan ishlash", "6 ta tumanda", "468")], 6, 2),
        note("Yutuq", "«Lochin» futbol klubi O'zbekiston kubogi 1/8 finaliga yo'l oldi")]},
    {"title": "Moliya-iqtisod va xo'jalik ishlari", "scope": SM, "blocks": [
        head("MOLIYA-IQTISOD VA XO'JALIK ISHLARI", "Moliyaviy-xo'jalik faoliyati", "2026", "Moddiy-texnik baza"),
        stats([tile("3 652 MVt", "tejalgan elektr energiyasi", "spark"), tile("3,6 mlrd so'm", "tejalgan mablag'", "coin"), tile("1 545 kVt/soat", "quyosh panellari", "sun"), tile("80 000 m³", "tejalgan tabiiy gaz", "globe")], 12, 4, filled=True),
        stats([tile("300", "harakat datchikli chiroqlar"), tile("5", "suv isitish geliokollektori"), tile("8", "ko'mir qozonlari"), tile("20", "tejamkor gorelkalar")], 4, 2, "Yashil energiya va tejamkorlik"),
        stats([tile("8 480", "jami o'quv o'rni"), tile("3 000", "yotoq o'rinlari")], 4, 1, "O'quv o'rinlari va yotoqxonalar"),
        hb("Budjetdan tashqari tushumlar, mlrd so'm", [("Xo'jalik shartnomalari", 2.4, 3.7), ("Grant loyihalari", 3.1, 5.3), ("Ijara xizmatlari", 0.9, 1.2)], 4, "2025", "2026", est=True),
        sec("Yangilangan va yaratilgan"),
        stats([tile("15 000 m²", "yomg'irlatib sug'orish"), tile("20 000 m²", "tomchilatib sug'orish"), tile("2 655", "mevali va manzarali ko'chatlar"), tile("15 000 m²", "zamonaviy bruschatkalar"), tile("2,5 km", "beton va asfalt"), tile("2,7 km", "sug'orish tarmoqlari")], 12, 6),
        B("soon", 12, title="2026-yilda ishga tushiriladi", items=[{"t": "Xalqaro ilmiy laboratoriyalar markazi", "c": "violet", "ic": "spark"}, {"t": "Stadion", "c": "cyan", "ic": "chart"}, {"t": "Bolalar bog'chasi", "c": "gold", "ic": "building"}, {"t": "Toza ichimlik suvi olish binolari", "c": "cobalt", "ic": "globe"}])]},
    {"title": "Xotin-qizlar uchun imkoniyatlar", "scope": SY, "blocks": [
        head("XOTIN-QIZLAR UCHUN IMKONIYATLAR", "Ta'lim va ilm-fanga keng jalb etish", YEAR, "o'quv yili"),
        banner("8 430", "talaba-qiz", "jami 14 288 nafar talabadan", 3, est=True),
        hb("Ta'lim shakllari bo'yicha", [("Kunduzgi", 5120), ("Sirtqi", 2340), ("Magistratura", 470), ("Kechki", 260), ("Masofaviy", 240)], 5, est=True),
        hb("Yashash joyi bo'yicha", [("O'z uyidan qatnaydi", 5140), ("Talabalar turar joyi", 2150), ("Ijarada", 880), ("Qarindoshlarnikida", 260)], 4, est=True),
        sec("Xodima ayollar, ilm-fan va faoliyat"),
        stats([E("268", "o'qituvchi ayollar"), E("96", "ilmiy darajali ayollar"), E("11", "rahbar ayollar"), E("54", "ilmiy ish qilayotgan"), E("120", "iqtidorli talaba-qizlar"), E("38", "qo'shimcha davlat granti"), E("12", "davlat stipendiyasi sohibasi"), E("24", "nogironligi bor talaba-qiz")], 12, 4),
        cards([("Gender tengligi", "Tadbirlar va seminarlar"), ("Reproduktiv salomatlik", "Seminar-treninglar"), ("Xotin-qizlar psixologi", "Har bir murojaatchi bilan alohida ishlash"), ("Mentorlik", "Yetakchi qizlar dasturi")], 12, 4),
        note("2030", "Strategik maqsad", "Xotin-qizlarning rahbarlikdagi ishtirokini kengaytirish va xavfsiz muhitni mustahkamlash.")]},
    {"title": "Axborot-resurs markazi", "scope": SM, "blocks": [
        head("AXBOROT-RESURS MARKAZI", "Kutubxona fondi, raqamli xizmatlar va ma'naviy-ma'rifiy tadbirlar", "2026", "410 801 nusxa"),
        banner("410 801", "nusxa o'quv adabiyoti", "Universitet kutubxonasi fondi", 4),
        hb("Fond tarkibi", [("O'quv qo'llanma", 168400), ("Darslik", 142300), ("Badiiy", 62100), ("Ilmiy", 38001)], 4, est=True),
        hb("A'zolar", [("Talabalar", 11240), ("Professor-o'qituvchilar", 642), ("Xodimlar", 380), ("Magistr, doktorant", 420)], 4, est=True),
        sec("Raqamli kutubxona va jihozlar"),
        stats([E("18 600", "raqamlashtirilgan adabiyot"), E("42 000", "bibliografik yozuv"), E("9 800", "ro'yxatdan o'tgan foydalanuvchi"), E("86", "kompyuter"), E("10", "printer va skaner"), E("44", "xodim")], 12, 6),
        sec("Ma'naviy-ma'rifiy tadbirlar"),
        cards([("Kitobxonlik haftaligi", "Adabiyotlar taqdimoti, kitob ko'rgazmalari"), ("«Eng yaxshi kitobxon talaba»", "Mutolaa madaniyatini yuksaltirish tanlovi"), ("Elektron resurslar", "Elektron adabiyot, audio va video darslar")], 12, 3)]},
    {"title": "Registrator ofisi faoliyati", "scope": SO, "blocks": [
        head("REGISTRATOR OFISI FAOLIYATI", "Qabul, o'quv jarayoni va talabalarga xizmat ko'rsatish", YEAR, "o'quv yili"),
        banner("60+", "turdagi xizmat", "Talaba va professor-o'qituvchilar uchun", 3),
        stats([tile("8", "xizmat menejeri"), tile("8", "ma'lumotlar bazasi menejeri")], 3, 1, "Tuzilma"),
        hb("Qamrab olingan talabalar", FORMS, 3, est=True),
        pie("Bitiruvchilar bandligi", "58,44%", "band", [("Bandlar", 2106, "2 106", "cyan"), ("Sariq toifa", 966, "966", "gold"), ("Ishsizlar", 532, "532", "rose")]),
        chips("Elektron platformalar", ["HEMIS", "My.edu.uz", "Transfer.edu.uz", "Billing.edu.uz", "Diplom.edu.uz", "Kontrakt.edu.uz", "My.gov.uz", "Career.edu.uz"], 6),
        hb("Bandlik turlari", [("Yuridik shaxsda bandlar (ishchilar)", 1775), ("O'qishni davom ettirayotganlar (magistr)", 117), ("Shartnoma asosida ishlayotganlar", 70), ("Yuridik shaxsda bandlar (ta'sischi)", 63), ("YaTT", 52)], 6),
        cards([("Front office", "Talabalarga xizmat ko'rsatish, ariza va ma'lumotnomalar"), ("Back office", "Ma'lumotlar bazasi va hujjatlarni yuritish"), ("Onlayn kanallar", "Sayt va Telegram orqali savol-javob"), ("Xorijiy talabalar", "Viza, ro'yxatga olish, konsultatsiya")], 12, 4)]},
    {"title": "Xodimlar tarkibi va kadrlar barqarorligi", "scope": "Kadrlar bo'limi", "blocks": [
        head("XODIMLAR TARKIBI VA KADRLAR BARQARORLIGI", "Xodimlar soni, yosh tarkibi, yosh mutaxassislar va kadrlar qo'nimsizligi", "2026", "9 oy"),
        stats([E("1 310", "jami xodim", "users"), tile("642", "professor-o'qituvchi", "cap"), E("44,0", "o'rtacha yosh", "clock"), E("126", "yosh mutaxassis", "user")], 12, 4, filled=True),
        hb("Yosh tarkibi", [("30 yoshgacha", 182), ("31–40 yosh", 468), ("41–50 yosh", 322), ("51–60 yosh", 226), ("60 dan katta", 112)], 4, est=True),
        hb("Xodimlar harakati", [("Qabul qilingan", 58, 41), ("Ishdan ketgan", 96, 72)], 4, "2025", "2026", est=True),
        hb("Ishdan ketish sabablari", [("O'z xohishiga ko'ra", 58), ("Boshqa tashkilotga o'tish", 14), ("Pensiyaga chiqish", 9)], 4, est=True),
        tbl("Kadrlar qo'nimsizligi", ["Ko'rsatkich", "2025", "2026, 9 oy"], [["Davr boshida", "1 348", "1 310"], ["Qabul qilingan", "+58", "+41"], ["Ishdan ketgan", "−96", "−72"], ["Qo'nimsizlik", "7,1%", "5,5%"]], 6, est=True),
        B("steps2", 6, title="Barqarorlik choralari", items=["Ishdan ketish sabablarini muntazam tahlil qilish", "Mehnat sharoiti bo'yicha suhbatlar", "Yangi xodimlar moslashuvini nazorat qilish", "Rag'batlantirish tizimini yaxshilash"])]},
    {"title": "Magistratura bo'limi", "scope": SO, "blocks": [
        head("MAGISTRATURA BO'LIMI", "Magistraturaga qabul, bitiruvchilar bandligi va o'qishga tavsiya etilganlar", "2026–2027", "o'quv yili"),
        banner("370", "nafar · 2026–2027", "2025–2026 ga nisbatan +58 nafar", 3, est=True),
        stats([tile("28", "mutaxassislik"), E("826", "magistrant"), E("214", "bitiruvchi"), E("13", "xorijiy talaba")], 3, 2, "Asosiy ko'rsatkichlar"),
        hb("Qabul dinamikasi", [("2025–2026", 312), ("2026–2027", 370), ("2027–2028 prognoz", 410)], 3, est=True),
        pie("Bitiruvchilar bandligi", "92,5%", "band", [("Ta'minlangan", 198, "92,5%", "cyan"), ("Ta'minlanmagan", 16, "7,5%", "rose")], est=True),
        hb("Fakultetlar kesimida magistrantlar", [("Tillar", 214), ("Pedagogika, sport va san'at", 168), ("Iqtisodiyot va ijtimoiy fanlar", 146), ("Fizika-matematika", 128), ("Tabiiy fanlar va agronomiya", 104), ("Tibbiyot", 66)], 8, est=True),
        stats([E("41", "tabaqalashtirilgan kontrakt"), tile("117", "bakalavr bitiruvchilari magistraturada")], 4, 1, "O'qishga tavsiya etilganlar")]},
    {"title": "Korrupsiyaga qarshi kurashish", "scope": "Komplayens-nazorat", "blocks": [
        head("KORRUPSIYAGA QARSHI KURASHISH", "Xizmat tekshiruvlari, murojaatlar, intizomiy choralar va profilaktika", "2026", "yanvar–oktabr"),
        stats([tile("—", "xizmat tekshiruvlari", "search"), tile("—", "kelib tushgan murojaatlar", "info"), tile("—", "intizomiy choralar", "check"), tile("578", "profilaktik tadbir", "clock"), tile("7 000+", "talaba qamrab olindi", "users")], 12, 5, filled=True),
        B("textcard", 6, title="Profilaktika va targ'ibot", text="Korrupsiya, kiber-jinoyatchilik, giyohvandlik, diniy ekstremizm va terrorizmga qarshi kurashish va ularning oldini olish tadbirlari."),
        chips("Tadbir turlari", ["Uchrashuvlar", "Ochiq muloqot", "Ma'naviy-ma'rifiy", "Davra suhbatlari"], 6),
        sec("Asosiy yo'nalishlar"),
        steps([("Manfaatlar to'qnashuvi", "oldini olish"), ("Moliyaviy intizom", "hisobdorlikni kuchaytirish"), ("Mehnat intizomi", "qoidalarga rioya"), ("Moddiy boyliklar", "maqsadli foydalanish"), ("Halollik madaniyati", "targ'ibot va profilaktika")]),
        note("Eslatma", "Tekshiruv va intizomiy chora raqamlari faqat rasmiy hisobotdan kiritiladi")]},
    {"title": "Ta'lim sifatini nazorat qilish", "scope": "Ta'lim sifati bo'limi", "blocks": [
        head("TA'LIM SIFATINI NAZORAT QILISH", "Ta'lim sifati: amalga oshirilgan ishlar va ustuvor vazifalar", goal="Ta'lim sifatining barqaror o'sishi va natijalari uchun har bir rahbarning shaxsiy mas'uliyati"),
        sec("Amalga oshirilgan ishlar", YEAR),
        stats([E("8", "baholash yo'nalishi"), E("47", "mezon"), E("272", "indikator")], 4, 1, "Davlat akkreditatsiyasi"),
        B("steps2", 4, title="Xalqaro akkreditatsiya", items=["Tayyorgarlik ishlari", "O'z-o'zini baholash", "Ekspertlar uchun hujjatlar", "Ekspertlar tashrifi"]),
        B("steps2", 4, title="Ichki nazorat sikli", items=["Dars monitoringi", "Tahlil", "Kamchilik bartarafi", "Qayta nazorat"]),
        sec("Oldimizda turgan ustuvor vazifalar", "2026/2027"),
        steps([("Akkreditatsiya", "dalillarni yakunlash"), ("Ta'lim natijalari", "baholashni takomillashtirish"), ("Raqamli vositalar", "samarali foydalanish"), ("Monitoring", "qayta nazoratni kuchaytirish"), ("Pedagogik mahorat", "zamonaviy texnologiyalar"), ("Manfaatdor tomonlar", "fikrlarni inobatga olish")]),
        chips("Talaba mas'uliyati", ["Bilim va kompetensiya", "Mustaqil ta'lim", "Akademik halollik", "O'quv intizomi", "Raqamli resurslar", "Kasbiy rivojlanish"], 12)]},
    {"title": "Raqamli texnologiyalar va infratuzilma", "scope": "Raqamli texnologiyalar markazi", "blocks": [
        head("RAQAMLI TEXNOLOGIYALAR VA INFRATUZILMA", "Raqamli texnologiyalarni tatbiq etish va raqamli infratuzilma", YEAR, "o'quv yili"),
        stats([tile("1 305", "jami kompyuterlar", "board"), E("80%", "hududda Wi-Fi qamrovi", "globe"), E("1 000 Mbit/s", "internet tezligi", "spark"), E("10", "o'quv binosi optik tolada", "building"), tile("60+", "elektron xizmat turi", "check")], 12, 5, filled=True),
        B("hub", 6, title="HEMIS va integratsiyalashgan tizimlar", center="HEMIS", sub="axborot tizimi", left=["Ma'muriy boshqaruv", "O'quv jarayoni", "Ilmiy faoliyat", "Moliyaviy faoliyat"], right=["KPI reyting", "LMS", "Dars jadvali", "Raqamli kutubxona"]),
        hb("Raqamli jihozlar", [("Sinflardagi kompyuterlar", 1305), ("Interaktiv panellar", 112), ("Wi-Fi uskunalari", 180), ("Kamerali xonalar", 240), ("Infokiosklar", 12), ("Face-ID qurilmalari", 14)], 6, est=True),
        sec("Raqamli xizmatlar va natijalar"),
        cards([("Masofaviy ta'lim", "LMS platformasi", "422"), ("Raqamli kutubxona", "elektron adabiyotlar", "18 600"), ("Call-markaz", "kiruvchi va chiquvchi liniya", "6"), ("Face-ID", "yotoqxonalarda nazorat", "10")], 12, 4, est=True),
        note("Maqsad", "Barcha tizimlarni HEMIS bilan integratsiyalash va boshqaruvni to'liq raqamlashtirish")]},
    {"title": "«Kelajakka qadam» dasturi", "scope": SY, "blocks": [
        head(ORG, "«Kelajakka qadam» dasturi doirasida amalga oshirilgan ishlar", "2026", "Holat: oktabr"),
        banner("286", "nafar talaba", "imtiyozli kredit ajratildi", 4, est=True),
        stats([E("54", "yangi biznes loyiha"), E("14", "tavsiyanoma jarayonda"), E("8 460", "mln so'm kredit"), tile("3 604", "bitiruvchi (2025)")], 8, 4, filled=True),
        hb("Talabalar soni, o'quv yillari bo'yicha", [("2024–2025", 72), ("2025–2026", 198), ("2026–2027", 16)], 4, est=True),
        tbl("Fakultetlar kesimida", ["Fakultet", "Talaba", "Summa, mln"], [["Tillar", "68", "2 010"], ["Pedagogika, sport va san'at", "42", "1 240"], ["Tibbiyot", "46", "1 360"], ["Fizika-matematika", "38", "1 120"], ["Iqtisodiyot va ijtimoiy fanlar", "58", "1 720"], ["Tabiiy fanlar va agronomiya", "34", "1 010"]], 8, est=True),
        split("Bitiruvchilar bandligi", EMP_SPLIT, 12),
        note("Maqsad", "Ta'lim — amaliyot — bandlik", "Talabalarni zamonaviy kasb egasi va tadbirkor sifatida tayyorlash.")]},
    {"title": "Jismoniy va yuridik shaxslarning murojaatlari", "scope": SO, "blocks": [
        head("JISMONIY VA YURIDIK SHAXSLARNING MUROJAATLARI", "Murojaatlar va ular bilan ishlash holati", "2025 · 2026", "Holat: oktabr"),
        banner("214", "ta murojaat", "2025-yil — 106 ta, 2026-yil — 108 ta", 4, est=True),
        stats([E("82", "ijobiy hal qilingan"), E("128", "tushuntirish berilgan"), E("4", "hozirda jarayonda"), E("2×", "elektron murojaatlar o'sishi")], 8, 4, filled=True),
        hb("Murojaat shakli", [("Virtual", 58, 26), ("Elektron", 27, 54), ("Yozma", 21, 28)], 4, "2025", "2026", est=True),
        tbl("Ko'rib chiqish natijalari", ["Ko'rsatkich", "2025", "2026", "O'zgarish"], [["Ijobiy hal qilingan", "36", "46", "+10"], ["Tushuntirish berilgan", "70", "58", "−12"], ["Jarayonda", "0", "4", "+4"], ["Jami", "106", "108", "+2"]], 8, est=True),
        chips("Eng ko'p murojaat mavzulari", ["O'qishni ko'chirish va qayta tiklash", "Diplom masalalari", "Kontrakt to'lovlari"], 12),
        note("Xulosa", "Murojaatlar asosan elektron shaklga o'tmoqda", "Barcha murojaatlar belgilangan muddatda ko'rib chiqiladi.")]},
    {"title": "Rekonstruksiya va yangi binolar", "scope": SM, "blocks": [
        head("REKONSTRUKSIYA VA YANGI BINOLAR", "Edi va bo'ldi · o'quv o'rinlari", "2026"),
        SLIDER, SEATS,
        B("rooms", 12, title="Tillar fakulteti binosi", big="1 000", bigt="o'rinli yangi o'quv binosi", items=[
            {"v": "4", "t": "ma'ruzalar zali", "c": "gold"}, {"v": "1", "t": "«Jalingo» media studiyasi", "c": "rose"}, {"v": "1", "t": "sinxron tarjima xonasi", "c": "violet"},
            {"v": "6", "t": "til markazlari", "c": "cobalt"}, {"v": "5", "t": "lingafon xonasi", "c": "cyan"}, {"v": "56", "t": "o'quv xonalari", "c": "amber"}])]},
]


# --- Qo'shimcha planshetlar ---
L = lambda v, l, tpl, ic=None, **kw: tile(v, l, ic, link={"v": tpl}, **kw)
SDG = [("Qashshoqlikka barham berish", "1001+"), ("Ochlikka barham berish", "601–800"), ("Sifatli sog'liqni saqlash", "1001–1500"), ("Sifatli ta'lim", "1500+"),
       ("Gender tengligi", "1001–1500"), ("Toza suv va sanitariya", "801–1000"), ("Arzon va toza energiya", "601–800"), ("Munosib mehnat va iqtisodiy o'sish", "1001+"),
       ("Sanoat, innovatsiya va infratuzilma", "801–1000"), ("Tengsizlikni qisqartirish", "1001+"), ("Barqaror shaharlar va aholi punktlari", "801–1000"), ("Mas'uliyatli iste'mol va ishlab chiqarish", "801+"),
       ("Iqlim o'zgarishiga qarshi kurash", "801–1000"), ("Dengiz ekotizimlarini asrash", "601+"), ("Quruqlikdagi ekotizimlarni asrash", "601–800"), ("Tinchlik, adolat va kuchli institutlar", "1001+")]
# Fakultet: nom, sarlavha, dual kaliti, talaba, kafedra, o'qituvchi, DSc, PhD, nashr, yo'nalish (dualdan tashqari hammasi taxminiy)
FACULTIES = [
    ("Tillar fakulteti", "TILLAR FAKULTETI", "Tillar", "dual.lang", 3870, 11, 178, 12, 72, 720, 18, 92),
    ("Pedagogika, sport va san'at fakulteti", "PEDAGOGIKA, SPORT VA SAN'AT FAKULTETI", "Pedagogika, sport va san'at", "dual.ped", 2450, 8, 124, 9, 48, 470, 14, 84),
    ("Tibbiyot fakulteti", "TIBBIYOT FAKULTETI", "Tibbiyot", "dual.med", 1890, 7, 92, 11, 34, 430, 8, 88),
    ("Fizika-matematika fakulteti", "FIZIKA-MATEMATIKA FAKULTETI", "Fizika-matematika", "dual.phys", 1920, 7, 98, 9, 42, 460, 14, 90),
    ("Iqtisodiyot va ijtimoiy fanlar fakulteti", "IQTISODIYOT VA IJTIMOIY FANLAR FAKULTETI", "Iqtisodiyot va ijtimoiy fanlar", "dual.econ", 1820, 6, 82, 6, 34, 360, 14, 81),
    ("Tabiiy fanlar va agronomiya fakulteti", "TABIIY FANLAR VA AGRONOMIYA FAKULTETI", "Tabiiy fanlar va agronomiya", "dual.nat", 1512, 6, 68, 5, 28, 285, 10, 79),
]


def _n(x):
    return f"{x:,}".replace(",", " ")


def faculty_board(name, upper, short, dual_key, students, deps, staff, dsc, phd, pubs, progs, kpi):
    pot = f"{(dsc + phd) / staff * 100:.1f}".replace(".", ",") + "%"
    shares = [round(students * s) for s in (0.28, 0.26, 0.24)]
    shares.append(students - sum(shares))
    other = staff - dsc - phd
    return {"title": name, "scope": "Dekanat", "blocks": [
        head(upper, "Fakultet ko'rsatkichlari", YEAR, "o'quv yili"),
        stats([E(_n(students), "talaba", "cap"), E(str(deps), "kafedra", "building"), E(str(staff), "o'qituvchi", "users"), E(pot, "salohiyat", "spark"), L("0", "dual ta'lim talabasi", "{%s}" % dual_key, "brief")], 12, 5, filled=True),
        hb("Kurslar bo'yicha talabalar", [(f"{i}-kurs", v) for i, v in enumerate(shares, 1)], 4, est=True),
        pie("Ilmiy tarkib", pot, "salohiyat", [("DSc", dsc, f"{dsc / staff * 100:.1f}%".replace(".", ","), "cobalt"), ("PhD", phd, f"{phd / staff * 100:.1f}%".replace(".", ","), "cyan"), ("Qolganlar", other, f"{other / staff * 100:.1f}%".replace(".", ","), "gold")], 4, est=True),
        stats([E(_n(pubs), "ilmiy nashr"), E(str(progs), "ta'lim yo'nalishi"), E(str(kpi), "KPI bali"), E(str(round(staff * 0.4)), "stajirovkadagilar")], 4, 2, "Natijalar"),
        sec("Bir yilda amalga oshiriladigan ishlar"),
        cards([("O'quv rejalari", "ish beruvchilar bilan yangilash"), ("Ilmiy salohiyat", "himoyalarni ko'paytirish"), ("Hamkorlik", "yangi hamkor tashkilotlar"), ("Talabalar", "dual ta'lim qamrovini oshirish")], 12, 4),
    ]}


BOARDS += [
    {"title": "Barqaror rivojlanish maqsadlari", "scope": SX, "blocks": [
        head("BARQAROR RIVOJLANISH MAQSADLARI", "THE Impact Rankings bo'yicha o'rinlar", "2026", "THE Impact"),
        stats([tile(r, n) for n, r in SDG], 12, 4)]},
    {"title": "Ilmiy kengashlar va himoyalar", "scope": SI, "blocks": [
        head("ILMIY KENGASHLAR VA HIMOYALAR", "Ilmiy darajalar berish va himoyalar holati", YEAR, "o'quv yili"),
        stats([L("0", "ilmiy kengash", "{sci.councils}", "building"), L("0", "jami himoyalar", "{def.total}", "cap"), L("0", "DSc himoyasi", "{def.dsc}", "spark"), L("0", "PhD himoyasi", "{def.phd}", "check")], 12, 4, filled=True),
        hb("Kunduzgi doktorantura", [("PhD", 84), ("DSc", 12)], 4, est=True),
        pie("Himoyalar tarkibi", "340", "himoya", [("DSc", 51, "14,6%", "cobalt"), ("PhD", 298, "85,4%", "cyan")], 4),
        cards([("Himoya rejasi", "keyingi o'quv yili", "90"), ("Tayanch doktorantlar", "yangi qabul", "45"), ("Xalqaro taqrizchilar", "himoyalarga jalb etish", "12")], 4, 1, "Rejalar", est=True),
        note("Maqsad", "Har bir himoya amaliy natijaga aylansin")]},
    {"title": "Fakultetlar reytingi (KPI)", "scope": SO, "blocks": [
        head("FAKULTETLAR REYTINGI (KPI)", "Fakultetlarning asosiy ko'rsatkichlari bo'yicha solishtirish", YEAR, "o'quv yili"),
        tbl("Fakultetlar kesimida", ["Fakultet", "Talaba", "O'qituvchi", "DSc + PhD", "Nashr", "KPI"], [[f[2], _n(f[4]), str(f[6]), str(f[7] + f[8]), _n(f[9]), str(f[11])] for f in sorted(FACULTIES, key=lambda x: -x[11])], 8, est=True),
        hb("KPI bali", [(f[2], f[11]) for f in sorted(FACULTIES, key=lambda x: -x[11])], 4, est=True),
        chips("Baholash mezonlari", ["O'quv sifati", "Ilmiy salohiyat", "Nashrlar", "Bitiruvchilar bandligi", "Xalqaro hamkorlik", "Ma'naviy-ma'rifiy ishlar"], 12)]},
    *[faculty_board(*f) for f in FACULTIES],
    {"title": "Tibbiyot ta'limi va klinik bazalar", "scope": SO, "blocks": [
        head("TIBBIYOT TA'LIMI VA KLINIK BAZALAR", "Klinik amaliyot va simulyatsion ta'lim", YEAR, "o'quv yili"),
        stats([E("14", "klinik baza", "building"), L("0", "dual ta'lim talabasi", "{dual.med}", "brief"), E("1", "simulyatsiya markazi", "spark"), E("46", "amaliyot rahbari", "users")], 12, 4, filled=True),
        hb("Amaliyot bazalari", [("Oilaviy poliklinikalar", 6), ("Ko'p tarmoqli shifoxonalar", 5), ("Ixtisoslashgan markazlar", 3)], 5, est=True),
        cards([("Klinik ko'nikmalar", "Simulyatorlarda amaliy mashg'ulotlar"), ("Bemor bilan muloqot", "Tibbiy etika va muloqot treninglari"), ("Hamkor shifoxonalar", "Amaliyot shartnomalarini kengaytirish"), ("Malaka oshirish", "Klinik ustozlar uchun kurslar")], 7, 2, "Yo'nalishlar"),
        note("Maqsad", "Nazariya va klinik amaliyotni birlashtirish")]},
    {"title": "Xorijiy tillar va sertifikatlar", "scope": SX, "blocks": [
        head("XORIJIY TILLAR VA SERTIFIKATLAR", "Til sertifikatlari va til markazlari", YEAR, "o'quv yili"),
        stats([E("412", "IELTS 6.0 va yuqori", "cap"), E("1 280", "CEFR B2 va yuqori", "check"), tile("6", "til markazlari", "globe"), tile("5", "lingafon xonasi", "board")], 12, 4, filled=True),
        hb("Sertifikatlar", [("Ingliz tili", 1420), ("Nemis tili", 96), ("Koreys tili", 84), ("Xitoy tili", 62), ("Rus tili", 40)], 6, est=True),
        cards([("Bepul kurslar", "Talabalar uchun IELTS va CEFR tayyorlov"), ("Sertifikat ustamasi", "O'qituvchilar uchun rag'batlantirish"), ("Til klublari", "Haftalik suhbat mashg'ulotlari"), ("Sinxron tarjima", "Xalqaro tadbirlar uchun xona")], 6, 2, "Yo'nalishlar")]},
    {"title": "Maktablar bilan ishlash", "scope": SY, "blocks": [
        head("MAKTABLAR BILAN ISHLASH", "Kasbga yo'naltirish va o'quvchi-yoshlar bilan hamkorlik", YEAR, "o'quv yili"),
        stats([L("0", "biriktirilgan maktab", "{part.schools}", "building"), L("0", "biriktirilgan mahalla", "{part.mfy}", "home"), L("0", "tuman", "{part.dist}", "map"), L("0", "o'tkazilgan tadbir", "{ev.joint}", "clock"), tile("5 500", "yoshlar qamrab olingan", "users")], 12, 5, filled=True),
        hb("Kasbga yo'naltirish tadbirlari", [("Ochiq eshiklar kuni", 24), ("Maktabga tashriflar", 186), ("Fan olimpiadalari", 32), ("Mahorat darslari", 58)], 6, est=True),
        cards([("Abituriyentlar", "Qabulga tayyorlov kurslari"), ("O'qituvchilar", "Maktab o'qituvchilari malakasi"), ("Iqtidorli o'quvchilar", "Universitet laboratoriyalarida mashg'ulot"), ("Mahalla", "Ma'naviy-ma'rifiy tadbirlar")], 6, 2, "Yo'nalishlar")]},
    {"title": "Qabul komissiyasi", "scope": SO, "blocks": [
        head("QABUL KOMISSIYASI", "Arizalar, kvota va o'tish ballari", "2026/2027", "o'quv yili"),
        stats([E("18 400", "topshirilgan ariza", "edit"), L("0", "jami qabul", "{admission.total}", "cap"), E("1 420", "davlat granti", "coin"), E("5,0", "bir o'ringa ariza", "users"), E("142,6", "o'rtacha o'tish bali", "chart")], 12, 5, filled=True),
        hb("Viloyatlar kesimida arizalar", [("Qashqadaryo", 11200), ("Surxondaryo", 2900), ("Samarqand", 1400), ("Buxoro", 1300), ("Boshqa viloyatlar", 1600)], 6, est=True),
        hb("Eng ko'p ariza tushgan fakultetlar", [(f[2], round(f[4] * 1.37)) for f in FACULTIES[:4]], 6, est=True),
        note("Maqsad", "Sifatli abituriyentlarni jalb etish", "Maktablar bilan ishlash va ochiq eshiklar kunlari orqali.")]},
    {"title": "O'zlashtirish va davomat", "scope": SO, "blocks": [
        head("O'ZLASHTIRISH VA DAVOMAT", "Talabalarning o'quv natijalari", YEAR, "o'quv yili"),
        stats([E("78,4%", "o'rtacha o'zlashtirish", "chart"), E("91,2%", "davomat", "check"), E("3,62", "o'rtacha GPA", "cap"), E("6,1%", "akademik qarzdorlar", "info")], 12, 4, filled=True),
        hb("Fakultetlar kesimida o'zlashtirish, %", [(f[2], v) for f, v in zip(FACULTIES, (80.2, 77.5, 82.1, 76.4, 75.8, 74.9))], 7, est=True),
        split("Baholar taqsimoti", [("A'lo 24%", 24, "cyan"), ("Yaxshi 46%", 46, "cobalt"), ("Qoniqarli 24%", 24, "gold"), ("Qarzdor 6%", 6, "rose")], 5, est=True),
        note("Maqsad", "Akademik qarzdorlikni kamaytirish")]},
    {"title": "Kontrakt to'lovlari", "scope": SM, "blocks": [
        head("KONTRAKT TO'LOVLARI", "Reja, tushum va qarzdorlik", YEAR, "o'quv yili"),
        stats([E("186,4", "reja, mlrd so'm", "coin"), E("162,8", "tushum, mlrd so'm", "check"), E("87,3%", "bajarilish", "chart"), E("23,6", "qarzdorlik, mlrd so'm", "info")], 12, 4, filled=True),
        hb("Fakultetlar kesimida tushum, mlrd so'm", [(f[2], v) for f, v in zip(FACULTIES, (46.2, 29.4, 28.8, 22.1, 20.6, 15.7))], 7, est=True),
        split("To'lov holati", [("To'liq to'laganlar 62%", 62, "cyan"), ("Qisman to'laganlar 31%", 31, "gold"), ("To'lamaganlar 7%", 7, "rose")], 5, est=True),
        note("Eslatma", "Raqamlar buxgalteriya hisobotidan kiritiladi")]},
    {"title": "Bitiruvchilar kuzatuvi", "scope": SO, "blocks": [
        head("BITIRUVCHILAR KUZATUVI", "Ish beruvchilar, karyera yo'li va alumni", YEAR, "o'quv yili"),
        stats([L("0", "jami bitiruvchilar", "{grad.total}", "cap"), L("0", "jami bandlar", "{emp.employed}", "brief"), E("820", "alumni a'zolari", "users"), E("146", "hamkor ish beruvchi", "building")], 12, 4, filled=True),
        split("Bandlik holati", EMP_SPLIT, 12),
        hb("Bandlik sohalari", [("Ta'lim", 1120), ("Sog'liqni saqlash", 320), ("Xizmat ko'rsatish", 290), ("Davlat boshqaruvi", 180), ("Ishlab chiqarish", 196)], 6, est=True),
        cards([("Karyera markazi", "Rezyume va suhbatga tayyorlash"), ("Ish yarmarkalari", "Yiliga ikki marta"), ("Alumni klubi", "Bitiruvchilar uchrashuvlari"), ("Mentorlik", "Bitiruvchilar talabalarga ustoz")], 6, 2, "Yo'nalishlar")]},
    {"title": "Startap va inkubatsiya", "scope": SI, "blocks": [
        head("STARTAP VA INKUBATSIYA", "Talaba va olimlarning innovatsion loyihalari", YEAR, "o'quv yili"),
        stats([L("0", "startap loyiha", "{proj.start}", "spark"), tile("3,4 mlrd so'm", "jalb qilingan mablag'", "coin", link={"v": "{proj.start.sum} mlrd so'm"}), E("48", "g'oya inkubatsiyada", "edit"), E("12", "tijoratlashtirilgan", "check")], 12, 4, filled=True),
        steps([("G'oya", "tanlov va saralash"), ("Inkubatsiya", "mentorlik va o'qitish"), ("Prototip", "laboratoriya va sinov"), ("Moliyalashtirish", "grant va investor"), ("Bozor", "tijoratlashtirish")]),
        hb("Loyihalar yo'nalishi", [("Ta'lim texnologiyalari", 18), ("Tibbiyot", 11), ("Qishloq xo'jaligi", 10), ("Xizmat ko'rsatish", 9)], 6, est=True),
        cards([("Inkubator", "Talabalar uchun ish joylari"), ("Mentorlar", "Tadbirkorlar va olimlar"), ("Grantlar", "Tanlovlar orqali moliyalashtirish"), ("Patentlash", "Intellektual mulkni himoya qilish")], 6, 2, "Yo'nalishlar")]},
    {"title": "Rektorning yillik hisoboti", "scope": "Umumiy — barcha prorektorlar", "blocks": [
        head("REKTORNING YILLIK HISOBOTI", "O'quv yili yakunlari va asosiy natijalar", YEAR, "o'quv yili"),
        stats([L("0", "talaba", "{students.total}", "cap"), L("0", "o'qituvchi", "{staff.total}", "users"), tile("55%", "salohiyat", "spark", link={"v": "{sci.potential}%"}), L("0", "ilmiy nashr", "{pub.total}", "board"), L("0", "bitiruvchi", "{grad.total}", "brief")], 12, 5, filled=True),
        B("ranks", 12, title="Xalqaro reytinglardagi o'rinlar", items=copy.deepcopy(RANKS["items"])),
        sec("Asosiy natijalar"),
        cards([("Dual ta'lim", "3–4-kurs talabalari", "4 858"), ("Qo'shma dasturlar", "9 ta universitet bilan", "11"), ("Stajirovka", "yosh olim xorijda", "263"), ("Tadbirlar", "o'tkazilgan tadbirlar", "3 743")], 12, 4),
        note("Xulosa", "Universitet barcha yo'nalishlarda barqaror rivojlanmoqda")]},
    # Qiymatlar taxminiy (est): bo'lim haqiqiy raqamlarni tahrirlash oynasida kiritadi.
    {"title": "Arxiv bo'limi", "scope": SO, "blocks": [
        head("ARXIV BO'LIMI", "Hujjatlarni saqlash, raqamlashtirish va ma'lumotnomalar", YEAR, "o'quv yili"),
        stats([E("48 600", "saqlovdagi yig'ma jild", "doc"), E("31 200", "raqamlashtirilgan hujjat", "grid"), E("64%", "raqamlashtirish darajasi", "chart"), E("2 140", "berilgan ma'lumotnoma", "check")], 12, 4, filled=True),
        pie("Fond tarkibi", "48 600", "yig'ma jild", [("Talabalar shaxsiy ishlari", 28400, "58,4%", "cobalt"), ("Xodimlar shaxsiy ishlari", 9600, "19,8%", "cyan"),
                                                    ("Buyruq va qarorlar", 6200, "12,8%", "violet"), ("Moliyaviy hujjatlar", 4400, "9,1%", "gold")], 4, est=True),
        hb("Berilgan ma'lumotnomalar", [("Ish staji to'g'risida", 920), ("O'qiganlik haqida", 640), ("Akademik ma'lumotnoma", 380), ("Diplom dublikati", 200)], 4, est=True),
        hb("Raqamlashtirilgan hujjatlar, yillar bo'yicha", [("2023", 6800), ("2024", 9400), ("2025", 15000)], 4, est=True),
        sec("Saqlash va xizmatlar"),
        tbl("Saqlash muddatlari", ["Hujjat turi", "Saqlash muddati", "2025-yilda qabul qilindi"],
            [["Talabalar shaxsiy ishlari", "75 yil", "3 100"], ["Xodimlar shaxsiy ishlari", "75 yil", "420"], ["Rektor buyruqlari", "Doimiy", "860"], ["Moliyaviy hisobotlar", "5 yil", "540"]], 7, est=True),
        cards([("Elektron arxiv", "HEMIS bilan integratsiya"), ("Onlayn so'rov", "Ma'lumotnomani masofadan buyurtma qilish"),
               ("Yong'in xavfsizligi", "Avtomatik o'chirish tizimi"), ("Iqlim nazorati", "18–20 °C harorat, 55% namlik")], 5, 2, "Sharoit va xizmatlar"),
        note("Maqsad", "Arxivni to'liq raqamlashtirish", "2027-yilgacha barcha yig'ma jildlarni elektron shaklga o'tkazish.")]},
    {"title": "Buxgalteriya", "scope": SM, "blocks": [
        head("BUXGALTERIYA", "Byudjet, daromad, xarajat va moliyaviy hisobot", "2026", "moliya yili · holat: oktabr"),
        stats([E("412,6", "yillik byudjet, mlrd so'm", "coin"), E("318,9", "ijro, mlrd so'm", "check"), E("77,3%", "byudjet ijrosi", "chart"), E("1 480", "ish haqi oluvchi xodim", "users")], 12, 4, filled=True),
        pie("Daromad manbalari", "412,6", "mlrd so'm", [("Kontrakt to'lovlari", 186.4, "45,2%", "cobalt"), ("Davlat byudjeti", 142.0, "34,4%", "cyan"),
                                                    ("Boshqa daromadlar", 43.6, "10,6%", "gold"), ("Grant va loyihalar", 40.6, "9,8%", "violet")], 4, est=True),
        hb("Xarajatlar tarkibi, mlrd so'm", [("Ish haqi va ustamalar", 198.4), ("Stipendiyalar", 38.2), ("Jihozlar va ta'mirlash", 32.5), ("Boshqa xarajatlar", 25.2), ("Kommunal xizmatlar", 24.6)], 4, est=True),
        hb("Choraklar bo'yicha ijro, mlrd so'm", [("I chorak", 98.2), ("II chorak", 112.5), ("III chorak", 108.2)], 4, est=True),
        sec("Hisobot va nazorat"),
        tbl("Moliyaviy hisobotlar", ["Hisobot", "Davriyligi", "Holat"],
            [["Byudjet ijrosi", "Har chorak", "Topshirildi"], ["Soliq hisoboti", "Har oy", "Topshirildi"], ["Statistik hisobot", "Har yil", "Jarayonda"], ["Tashqi audit", "Har yil", "Rejada"]], 7, est=True),
        cards([("Elektron to'lov", "Click, Payme va bank kartalari"), ("Ish haqi", "Har oyning 10–15-sanalarida"),
               ("Xarid shartnomalari", "Davlat xaridlari portali orqali"), ("Ichki audit", "Yiliga ikki marta")], 5, 2, "Ish yo'nalishlari"),
        note("Maqsad", "Byudjet ijrosini 100% ga yetkazish", "Kontrakt qarzdorligini kamaytirish va xarajatlarni reja asosida olib borish.")]},
]


# Planshet -> unga biriktirilgan prorektorlar (bir planshet bir nechta prorektorga biriktirilishi mumkin).
# Prorektor barcha planshetlarni ko'radi, lekin faqat shu ro'yxatdagilarini tahrirlaydi.
BOARD_DIRECTIONS = {}
for _scope, _titles in (
    (SO, ["O'quv ishlari", "Axborot-resurs markazi", "Registrator ofisi faoliyati", "Magistratura bo'limi", "Ta'lim sifatini nazorat qilish",
          "Raqamli texnologiyalar va infratuzilma", "«Kelajakka qadam» dasturi", "Fakultetlar", "Maktablar bilan ishlash", "Qabul komissiyasi",
          "O'zlashtirish va davomat", "Kontrakt to'lovlari", "Bitiruvchilar kuzatuvi"]),
    (SI, ["Ilmiy-innovatsion faoliyat", "Iqtidorli talabalar", "Xalqaro hamkorlik", "Ta'lim sifatini nazorat qilish", "Ilmiy kengashlar va himoyalar",
          "Fakultetlar", "Xorijiy tillar va sertifikatlar", "Startap va inkubatsiya"]),
    (SM, ["Moliya-iqtisod va xo'jalik ishlari", "Rekonstruksiya va yangi binolar", "Kontrakt to'lovlari", "Buxgalteriya"]),
    (SY, ["Iqtidorli talabalar", "Yoshlar masalalari va ma'naviy-ma'rifiy ishlar", "Xotin-qizlar uchun imkoniyatlar", "Maktablar bilan ishlash"]),
):
    for _t in _titles:
        BOARD_DIRECTIONS.setdefault(_t, []).append(_scope)
# Seed nomlari bazadagi keyingi nomlardan farq qiladi: ikkalasi ham biriktiriladi.
for _old, _new in (("O'quv ishlari · 1/2", "O'quv ishlari"), ("O'quv ishlari · 2/2", "O'quv ishlari"), ("Fakultetlar reytingi (KPI)", "Fakultetlar")):
    BOARD_DIRECTIONS[_old] = BOARD_DIRECTIONS[_new]
# Yopiq planshetlar: faqat rektor, biriktirilgan prorektor va mas'ul xodim (hamda administrator) ko'radi.
RESTRICTED = {"Buxgalteriya"}
# Umumiy planshetlar: hech kim tahrirlamaydi, barcha qiymatlari boshqa planshetlardagi ko'rsatkichlardan keladi.
SUMMARY = {"Qarshi davlat universiteti"}

# --- Planshet qiymatlarini ko'rsatkichlarga bog'lash ---
# Shablon: {kalit}, {a+b-c}, {a%b} foiz, {a^b} o'sish foizi, {a/b} nisbat.
def _R(kind, title, field, value, **link):
    return kind, title, field, value, link


_T = "Talabalar kontingenti"
_Q = "Qamrab olingan talabalar"
_K = "Kadrlar: 642 nafar"
_PCT = "{emp.employed%grad.total}"
ITEM_RULES = [
    _R("stats", None, "l", "nafar talaba", v="{students.total}"),
    _R("stats", None, "l", "professor-o'qituvchi", v="{staff.total}"),
    _R("stats", None, "l", "fakultet / kafedra", v="{org.faculties} / {org.departments}"),
    _R("stats", None, "l", "ta'lim dasturi", v="{programs.total+programs.master+programs.doc}"),
    _R("stats", None, "l", "ilmiy salohiyat", v="{sci.potential}%"),
    _R("stats", "O'rinlar", "v", "8 480 o'rin", v="{seats.total} o'rin", l="{bld.total} ta o'quv binosi"),
    _R("stats", "O'rinlar", "l", "yotoqxonalar", v="{dorm.beds} o'rin"),
    _R("stats", "O'rinlar", "l", "talabalar oshxonasi", v="{svc.canteen} o'rin"),
    _R("stats", "O'rinlar", "l", "o'quv adabiyotlari", v="{eq.books}"),
    _R("hbar", "Infratuzilma", "l", "O'quv binolari", v="{bld.total}"),
    _R("hbar", "Yo'nalish va mutaxassisliklar", "l", "Bakalavriat", v="{programs.total}"),
    _R("hbar", "Yo'nalish va mutaxassisliklar", "l", "Magistratura", v="{programs.master}"),
    _R("hbar", "Yo'nalish va mutaxassisliklar", "l", "Doktorantura", v="{programs.doc}"),
    _R("stats", "Qabul: 2026/2027", "l", "jami qabul", v="{admission.total}"),
    _R("stats", "Qabul: 2026/2027", "l", "bakalavr", v="{admission.bachelor}"),
    _R("stats", "Qabul: 2026/2027", "l", "magistr", v="{admission.master}"),
    _R("donut", _K, "l", "DSc", v="{staff.dsc}"),
    _R("donut", _K, "l", "PhD", v="{staff.phd}"),
    _R("donut", _K, "l", "Qolganlar", v="{staff.total-staff.dsc-staff.phd}"),
    _R("hbar", _T, "l", "Kunduzgi", b="{form.day}"),
    _R("hbar", _T, "l", "Sirtqi", b="{form.ext}"),
    _R("hbar", _T, "l", "Magistratura", b="{students.master}"),
    _R("hbar", _T, "l", "Kechki", b="{form.eve}"),
    _R("hbar", _T, "l", "Masofaviy", b="{form.dist}"),
    _R("cards", None, "d", "3–4-kurs talabalari", v="{dual.total}"),
    _R("cards", None, "d", "9 ta universitet bilan", v="{joint.programs}", d="{joint.unis} ta universitet bilan"),
    _R("cards", None, "d", "yosh olim xorijda", v="{intern.total}"),
    _R("cards", None, "d", "qabul qilindi", v="{foreign.total}+"),
    _R("cards", None, "d", "2026-yilda", v="{pub.total}"),
    _R("cards", None, "d", "2 106 / 3 604", v=_PCT + "%", d="{emp.employed} / {grad.total}"),
    _R("stats", "Kadrlar", "l", "DSc", v="{staff.dsc}"),
    _R("stats", "Kadrlar", "l", "PhD", v="{staff.phd}"),
    _R("stats", "Kadrlar", "l", "ilmiy kengash", v="{sci.councils}"),
    _R("stats", "Kadrlar", "l", "himoya", v="{def.total}"),
    _R("projects", None, "t", "Mahalliy loyihalar", n="{proj.local}", a="{proj.local.sum} mlrd so'm"),
    _R("projects", None, "t", "Xalqaro loyihalar", n="{proj.intl}", a="{proj.intl.sum} $"),
    _R("projects", None, "t", "Startap loyihalar", n="{proj.start}", a="{proj.start.sum} mlrd so'm"),
    _R("projects", None, "t", "Xo'jalik shartnomalari", n="{proj.econ}", a="{proj.econ.sum} mlrd so'm"),
    _R("hbar", "Ilmiy nashrlar", "l", "OAK", v="{pub.oak}"),
    _R("hbar", "Ilmiy nashrlar", "l", "Xorijiy", v="{pub.foreign}"),
    _R("hbar", "Ilmiy nashrlar", "l", "Scopus", v="{pub.scopus}"),
    _R("hbar", "Ilmiy nashrlar", "l", "WoS", v="{pub.wos}"),
    _R("hbar", "Ilmiy nashrlar", "l", "Monografiya", v="{pub.mono}"),
    _R("stats", "Nashrlar va patentlar", "l", "Scopus va Web of Science maqolalari", v="{pub.sw}"),
    _R("stats", "Nashrlar va patentlar", "l", "ixtiro uchun patent", v="{pat.total}+"),
    _R("stats", "Nashrlar va patentlar", "l", "monografiya", v="{pub.mono}"),
    _R("stats", None, "l", "nafar stipendiant", v="{sch.total}"),
    _R("stats", None, "l", "fan olimpiadasi g'olibi", v="{tal.olymp}"),
    _R("stats", None, "l", "tanlov va musobaqa g'olibi", v="{tal.contest}"),
    _R("hbar", "Stipendiya g'oliblari", "l", "Nomli davlat stipendiyasi", v="{sch.named}"),
    _R("hbar", "Stipendiya g'oliblari", "l", "Prezident stipendiyasi", v="{sch.president}"),
    _R("ranks", None, "l", "Asia University Rankings", v="{rank.qs_asia}"),
    _R("ranks", None, "l", "Asia — Central Asia", v="{rank.qs_ca}"),
    _R("ranks", None, "l", "Uzbekistan University Ranking", v="{rank.qs_uz}"),
    _R("ranks", None, "l", "Impact Rankings (TOP)", v="{rank.the}+"),
    _R("ranks", None, "l", "GreenMetric World Ranking", v="{rank.green}"),
    _R("stats", "Qo'shma ta'lim dasturlari", "l", "universitet", v="{joint.unis}"),
    _R("stats", "Qo'shma ta'lim dasturlari", "l", "qo'shma dastur", v="{joint.programs}"),
    _R("stats", "Qo'shma ta'lim dasturlari", "l", "TOP-500", v="{joint.top500}"),
    _R("stats", "Qo'shma ta'lim dasturlari", "l", "TOP-1000", v="{joint.top1000}"),
    _R("hbar", "Xorijiy stajirovkalar: 263 nafar", "l", "Innovatsion rivojlanish agentligidan", v="{intern.ag}"),
    _R("hbar", "Xorijiy stajirovkalar: 263 nafar", "l", "«El-yurt umidi» jamg'armasi", v="{intern.ey}"),
    _R("hbar", "Xorijiy stajirovkalar: 263 nafar", "l", "Fulbright dasturi", v="{intern.fb}"),
    _R("stats", None, "l", "o'tkazilgan tadbir", v="{ev.total}"),
    _R("stats", None, "l", "qamrab olinganlar", v="{cov.total}+"),
    _R("stats", None, "l", "tarbiyaviy ishlar xodimi", v="{edu.total}"),
    _R("stats", None, "l", "sport g'olibi", v="{win.sport}"),
    _R("stats", None, "l", "ko'rik-tanlov g'olibi", v="{win.art}"),
    _R("hbar", "Tadbirlar yo'nalishlari", "l", "Ma'naviy-ma'rifiy ishlar samaradorligi", v="{ev.moral}"),
    _R("hbar", "Tadbirlar yo'nalishlari", "l", "5 muhim tashabbus doirasidagi tadbirlar", v="{ev.five}"),
    _R("hbar", "Tadbirlar yo'nalishlari", "l", "Vatanparvarlik, g'urur va iftixor", v="{ev.patriot}"),
    _R("hbar", "Tadbirlar yo'nalishlari", "l", "Huquqbuzarliklarning oldini olish", v="{ev.law}"),
    _R("hbar", "Tadbirlar yo'nalishlari", "l", "Hamkorlikdagi ma'naviy tadbirlar", v="{ev.joint}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "Tyutorlar", v="{edu.tutor}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "Dekan o'rinbosarlari", v="{edu.vice}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "Tarbiyachi-pedagoglar", v="{edu.ped}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "«Qalqon» xodimlari", v="{edu.shield}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "Psixologlar", v="{edu.psy}"),
    _R("hbar", "Tarbiyaviy ishlar xodimlari", "l", "Profilaktika inspektorlari", v="{edu.ins}"),
    _R("donut", "Talabalar turar joyi", "l", "Yotoqxona", v="{house.dorm}"),
    _R("donut", "Talabalar turar joyi", "l", "Ijara", v="{house.rent}"),
    _R("donut", "Talabalar turar joyi", "l", "O'z uyi", v="{house.own}"),
    _R("cards", None, "d", "talaba-yoshlar", v="{sup.students}"),
    _R("cards", None, "d", "6 ta tumanda", v="{part.schools}", d="{part.dist} ta tumanda"),
    _R("stats", None, "l", "tejalgan elektr energiyasi", v="{en.saved} MVt"),
    _R("stats", None, "l", "quyosh panellari", v="{en.solar} kVt/soat"),
    _R("stats", None, "l", "tejalgan tabiiy gaz", v="{en.gas} m³"),
    _R("stats", None, "l", "jami o'quv o'rni", v="{seats.total}"),
    _R("stats", None, "l", "navbatlilik koeffitsiyenti", v="{shift.now}"),
    _R("stats", None, "l", "yotoq o'rinlari", v="{dorm.beds}"),
    _R("hbar", "Kunduzgi doktorantura", "l", "PhD", v="{doc.phd}"),
    _R("hbar", "Kunduzgi doktorantura", "l", "DSc", v="{doc.dsc}"),
    _R("donut", "Himoyalar tarkibi", "l", "DSc", v="{def.dsc}"),
    _R("donut", "Himoyalar tarkibi", "l", "PhD", v="{def.phd}"),
    _R("stats", None, "l", "o'qituvchi ayollar", v="{women.total}"),
    _R("hbar", _Q, "l", "Kunduzgi", v="{form.day}"),
    _R("hbar", _Q, "l", "Sirtqi", v="{form.ext}"),
    _R("hbar", _Q, "l", "Magistratura", v="{students.master}"),
    _R("hbar", _Q, "l", "Kechki", v="{form.eve}"),
    _R("hbar", _Q, "l", "Masofaviy", v="{form.dist}"),
    _R("donut", "Bitiruvchilar bandligi", "l", "Bandlar", v="{emp.employed}", p="{emp.employed}"),
    _R("donut", "Bitiruvchilar bandligi", "l", "Sariq toifa", v="{emp.yellow}", p="{emp.yellow}"),
    _R("donut", "Bitiruvchilar bandligi", "l", "Ishsizlar", v="{emp.none}", p="{emp.none}"),
    _R("hbar", "Bandlik turlari", "l", "Yuridik shaxsda bandlar (ishchilar)", v="{emp.legal}"),
    _R("hbar", "Bandlik turlari", "l", "O'qishni davom ettirayotganlar (magistr)", v="{emp.master}"),
    _R("hbar", "Bandlik turlari", "l", "Shartnoma asosida ishlayotganlar", v="{emp.contract}"),
    _R("hbar", "Bandlik turlari", "l", "Yuridik shaxsda bandlar (ta'sischi)", v="{emp.founder}"),
    _R("hbar", "Bandlik turlari", "l", "YaTT", v="{emp.ie}"),
    _R("stats", None, "l", "o'rtacha yosh", v="{age.all}"),
    _R("stats", None, "l", "mutaxassislik", v="{programs.master}"),
    _R("stats", None, "l", "magistrant", v="{students.master}"),
    _R("stats", None, "l", "bakalavr bitiruvchilari magistraturada", v="{emp.master}"),
    _R("hbar", "Qabul dinamikasi", "l", "2026–2027", v="{admission.master}"),
    _R("stats", None, "l", "profilaktik tadbir", v="{ev.law}"),
    _R("stats", None, "l", "jami kompyuterlar", v="{eq.pc}"),
    _R("stats", None, "l", "elektron xizmat turi", v="{svc.types}+"),
    _R("hbar", "Raqamli jihozlar", "l", "Sinflardagi kompyuterlar", v="{eq.pc}"),
    _R("hbar", "Raqamli jihozlar", "l", "Interaktiv panellar", v="{eq.panel}"),
    _R("stats", None, "l", "bitiruvchi (2025)", v="{grad.total}"),
    _R("split", None, "n", "Bandlar 58,44%", v="{emp.employed}", n="Bandlar " + _PCT + "%"),
    _R("split", None, "n", "Sariq toifa 26,80%", v="{emp.yellow}", n="Sariq toifa {emp.yellow%grad.total}%"),
    _R("split", None, "n", "Ishsizlar 14,76%", v="{emp.none}", n="Ishsizlar {emp.none%grad.total}%"),
]
# (blok turi, sarlavha yoki banner katta matni, qaysi maydon solishtiriladi, shablonlar)
BLOCK_RULES = [
    ("banner", "big", "QS 925", {"big": "QS {rank.qs_asia}", "text": "Markaziy Osiyoda {rank.qs_ca}-o'rin, O'zbekistonda {rank.qs_uz}-o'rin"}),
    ("banner", "title", "talaba-qiz", {"big": "{students.female}", "text": "jami {students.total} nafar talabadan"}),
    ("banner", "title", "nusxa o'quv adabiyoti", {"big": "{eq.books}", "text": "Universitet kutubxonasi fondi"}),
    ("banner", "title", "turdagi xizmat", {"big": "{svc.types}+"}),
    ("banner", "title", "nafar · 2026–2027", {"big": "{admission.master}"}),
    ("donut", "title", _K, {"title": "Kadrlar: {staff.total} nafar", "center": "{sci.potential}%"}),
    ("donut", "title", "Talabalar turar joyi", {"center": "{house.total}"}),
    ("donut", "title", "Bitiruvchilar bandligi", {"center": _PCT + "%"}),
    ("ring", "title", "Ilmiy salohiyat", {"percent": "{sci.potential}", "center": "{sci.potential}%"}),
    ("donut", "title", "Himoyalar tarkibi", {"center": "{def.total}"}),
    ("hbar", "title", "Xorijiy stajirovkalar: 263 nafar", {"title": "Xorijiy stajirovkalar: {intern.total} nafar"}),
    ("head", "metaSub", "6 ta fakultet · 45 ta kafedra", {"metaSub": "{org.faculties} ta fakultet · {org.departments} ta kafedra"}),
    ("head", "metaSub", "410 801 nusxa", {"metaSub": "{eq.books} nusxa"}),
]


def apply_links(blocks):
    """Planshet bloklariga ko'rsatkich bog'lanishlarini qo'shadi (matn va tuzilmaga tegmaydi)."""
    for block in blocks:
        for kind, field, value, link in BLOCK_RULES:
            if block.get("type") == kind and block.get(field) == value:
                block.setdefault("link", {}).update(link)
        for kind, title, field, value, link in ITEM_RULES:
            if block.get("type") != kind or (title is not None and block.get("title") != title):
                continue
            for key in ("items", "segs"):
                for item in block.get(key) or []:
                    if isinstance(item, dict) and item.get(field) == value:
                        item.setdefault("link", {}).update(link)
    return blocks


for _board in BOARDS:
    apply_links(_board["blocks"])

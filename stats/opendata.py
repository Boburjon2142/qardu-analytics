"""Ochiq manbalardan ko'rsatkichlar: OpenAlex (ilmiy ishlar, iqtiboslar, xalqaro hamkorlik, O'zbekiston OTMlari orasidagi o'rin).

Faqat Python standart kutubxonasi. OpenAlex bepul, kalitsiz va litsenziyasi CC0. QS, THE va GreenMetric ochiq API bermaydi,
shuning uchun ularning o'rinlari qo'lda kiritiladi.
"""
import json
import urllib.parse
import urllib.request
from datetime import datetime

API = "https://api.openalex.org"
SOURCE = "OpenAlex"
TIMEOUT = 30
YEARS = 5
TOP = 6

COUNTRIES = {
    "Russia": "Rossiya", "China": "Xitoy", "India": "Hindiston", "Azerbaijan": "Ozarbayjon", "Saudi Arabia": "Saudiya Arabistoni",
    "Pakistan": "Pokiston", "Iraq": "Iroq", "South Korea": "Janubiy Koreya", "Turkey": "Turkiya", "Türkiye": "Turkiya",
    "Morocco": "Marokash", "Iran": "Eron", "Kazakhstan": "Qozog'iston", "United States": "AQSh", "Germany": "Germaniya",
    "United Kingdom": "Buyuk Britaniya", "Japan": "Yaponiya", "Malaysia": "Malayziya", "Egypt": "Misr", "Tajikistan": "Tojikiston",
    "Kyrgyzstan": "Qirg'iziston", "Turkmenistan": "Turkmaniston", "Poland": "Polsha", "France": "Fransiya", "Italy": "Italiya",
    "Spain": "Ispaniya", "Belarus": "Belarus", "Ukraine": "Ukraina", "Indonesia": "Indoneziya", "Vietnam": "Vyetnam",
    "Bangladesh": "Bangladesh", "Nigeria": "Nigeriya", "Jordan": "Iordaniya", "United Arab Emirates": "BAA", "Latvia": "Latviya",
    "Czechia": "Chexiya", "Hungary": "Vengriya", "Australia": "Avstraliya", "Canada": "Kanada", "Afghanistan": "Afg'oniston",
}
FIELDS = {
    "Arts and Humanities": "San'at va gumanitar fanlar", "Social Sciences": "Ijtimoiy fanlar",
    "Agricultural and Biological Sciences": "Qishloq xo'jaligi va biologiya", "Business, Management and Accounting": "Biznes va menejment",
    "Economics, Econometrics and Finance": "Iqtisodiyot va moliya", "Psychology": "Psixologiya", "Materials Science": "Materialshunoslik",
    "Engineering": "Muhandislik", "Computer Science": "Informatika", "Mathematics": "Matematika", "Medicine": "Tibbiyot",
    "Environmental Science": "Ekologiya", "Physics and Astronomy": "Fizika va astronomiya", "Chemistry": "Kimyo",
    "Earth and Planetary Sciences": "Yer haqidagi fanlar", "Energy": "Energetika", "Health Professions": "Sog'liqni saqlash",
    "Biochemistry, Genetics and Molecular Biology": "Biokimyo va genetika", "Chemical Engineering": "Kimyoviy texnologiya",
    "Pharmacology, Toxicology and Pharmaceutics": "Farmakologiya", "Nursing": "Hamshiralik", "Neuroscience": "Neyrofanlar",
    "Decision Sciences": "Qaror qabul qilish fanlari", "Immunology and Microbiology": "Immunologiya va mikrobiologiya",
    "Veterinary": "Veterinariya", "Dentistry": "Stomatologiya",
}

# Ko'rsatkichlar: (yo'nalish mas'uli, kod, nomi, bosh kalit, [ichki kalitlar]). Ichki qator yorliqlari har yangilanishda yoziladi.
INDICATORS = [
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA1", "OpenAlex: ilmiy ishlar soni", "oa.works", [f"oa.y{i}" for i in range(YEARS)]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA2", "OpenAlex: iqtiboslar soni", "oa.cited", ["oa.cited.y0"]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA3", "OpenAlex: h-indeks", "oa.h", ["oa.i10", "oa.mean2y"]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA4", "Ochiq kirishdagi ishlar ulushi (%)", "oa.oa_pct", ["oa.oa"]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA5", "O'zbekiston OTMlari orasida o'rin (OpenAlex, ishlar soni)", "oa.rank_uz",
     ["oa.rank_uz_cited", "oa.rank_uz_h", "oa.uz_total"]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA6", "Eng faol ilmiy sohalar (OpenAlex)", "oa.fields", [f"oa.f{i}" for i in range(1, TOP + 1)]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA7", "Xorijiy hammualliflikdagi ilmiy ishlar (OpenAlex)", "oa.intl",
     [f"oa.c{i}" for i in range(1, TOP + 1)]),
    ("Ilmiy ishlar va innovatsiyalar bo'yicha prorektor", "OA8", "Ilmiy hamkor davlatlar soni (OpenAlex)", "oa.countries", []),
]


def _get(path, params, mailto=""):
    if mailto:
        params = {**params, "mailto": mailto}
    url = f"{API}{path}?{urllib.parse.urlencode(params, safe=':,>!|')}"
    request = urllib.request.Request(url, headers={"User-Agent": "QarDU-statistika-paneli/1.0", "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        if response.status != 200:
            raise OSError(f"OpenAlex javobi: {response.status}")
        return json.load(response)


def _groups(inst, extra, group_by, mailto):
    flt = f"institutions.id:{inst}" + (f",{extra}" if extra else "")
    return _get("/works", {"filter": flt, "group_by": group_by}, mailto)["group_by"]


def fetch(cfg):
    """Qaytaradi: {kalit: (yorliq yoki None, qiymat)} va ma'lumot manbasi havolalari."""
    inst = str(cfg.get("openalex_id") or "").strip().rsplit("/", 1)[-1]
    if not inst.startswith("I") or not inst[1:].isdigit():
        raise ValueError("config.json: open_data.openalex_id noto'g'ri (masalan, I4210128068)")
    mailto = str(cfg.get("mailto") or "").strip()
    out = {}
    info = _get(f"/institutions/{inst}", {}, mailto)
    stats = info.get("summary_stats") or {}
    out["oa.works"] = (None, info["works_count"])
    out["oa.cited"] = (None, info["cited_by_count"])
    out["oa.h"] = (None, stats.get("h_index"))
    out["oa.i10"] = ("i10-indeks", stats.get("i10_index"))
    out["oa.mean2y"] = ("2 yillik o'rtacha iqtibos", round(stats.get("2yr_mean_citedness") or 0, 2))

    year = datetime.now().year
    by_year = {int(g["key"]): g["count"] for g in _groups(inst, "", "publication_year", mailto) if str(g["key"]).isdigit()}
    for i in range(YEARS):
        y = year - (YEARS - 1) + i
        out[f"oa.y{i}"] = (f"{y}-yil", by_year.get(y, 0))
    cited = {c["year"]: c["cited_by_count"] for c in info.get("counts_by_year", [])}
    out["oa.cited.y0"] = (f"{year}-yilda olingan iqtiboslar", cited.get(year, 0))

    oa = {g["key"]: g["count"] for g in _groups(inst, "", "open_access.is_oa", mailto)}
    total = sum(oa.values())
    out["oa.oa"] = ("Ochiq kirishdagi ishlar", oa.get("true", 0))
    out["oa.oa_pct"] = (None, round(oa.get("true", 0) / total * 100, 1) if total else None)

    fields = _groups(inst, "", "primary_topic.field.id", mailto)[:TOP]
    for i in range(TOP):
        g = fields[i] if i < len(fields) else None
        out[f"oa.f{i + 1}"] = (FIELDS.get(g["key_display_name"], g["key_display_name"]) if g else "—", g["count"] if g else None)
    out["oa.fields"] = (None, sum(g["count"] for g in fields))

    intl = _get("/works", {"filter": f"institutions.id:{inst},countries_distinct_count:>1", "per-page": 1}, mailto)["meta"]["count"]
    out["oa.intl"] = (None, intl)
    countries = [g for g in _groups(inst, "countries_distinct_count:>1", "authorships.countries", mailto) if not g["key"].endswith("/UZ")]
    for i in range(TOP):
        g = countries[i] if i < len(countries) else None
        out[f"oa.c{i + 1}"] = (COUNTRIES.get(g["key_display_name"], g["key_display_name"]) if g else "—", g["count"] if g else None)
    out["oa.countries"] = (None, len(countries))

    country = info.get("country_code") or "UZ"
    peers = _get("/institutions", {"filter": f"country_code:{country},type:education", "per-page": 200,
                                   "select": "id,works_count,cited_by_count,summary_stats"}, mailto)["results"]
    ids = [r["id"] for r in peers]

    def rank(key):
        if info["id"] not in ids:
            return None
        ordered = sorted(peers, key=lambda r: -key(r))
        return 1 + [r["id"] for r in ordered].index(info["id"])

    out["oa.rank_uz"] = (None, rank(lambda r: r["works_count"]))
    out["oa.rank_uz_cited"] = ("Iqtiboslar bo'yicha o'rin", rank(lambda r: r["cited_by_count"]))
    out["oa.rank_uz_h"] = ("h-indeks bo'yicha o'rin", rank(lambda r: (r.get("summary_stats") or {}).get("h_index") or 0))
    out["oa.uz_total"] = ("Solishtirilgan OTMlar soni", len(peers))
    links = {"OpenAlex": f"https://openalex.org/institutions/{inst}"}
    if cfg.get("ror"):
        links["ROR"] = f"https://ror.org/{cfg['ror']}"
    return out, {"name": info.get("display_name"), "links": links}

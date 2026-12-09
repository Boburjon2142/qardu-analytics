"""Avtomatik tarjima va o'zbek kirill -> lotin o'girish.

Xizmat: Google Cloud Translation kaliti bo'lsa Google, aks holda bepul MyMemory (kalitsiz, kuniga ~5000 belgi).
Google kaliti quyidagidan biridan olinadi (chatga yoki kodga yozilmaydi):
  - GOOGLE_TRANSLATE_KEY muhit o'zgaruvchisi
  - data/secret/google_translate.key fayli (bitta qatorda kalit)
Faqat yangi kiritilgan yoki o'zgargan matnlar tarjima qilinadi.
"""
import html
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
KEY_FILE = ROOT / "data" / "secret" / "google_translate.key"
ENDPOINT = "https://translation.googleapis.com/language/translate/v2"
GOOGLE_LANG = {"lat": "uz", "ru": "ru", "en": "en"}
TIMEOUT = 25
BATCH = 100  # bitta so'rovdagi matnlar soni (Google chegarasi 128)


class TranslateError(Exception):
    pass


def api_key():
    key = os.environ.get("GOOGLE_TRANSLATE_KEY", "").strip()
    if not key and KEY_FILE.exists():
        key = KEY_FILE.read_text(encoding="utf-8").strip()
    return key


MYMEMORY = "https://api.mymemory.translated.net/get"
MM_LANG = {"lat": "uz", "ru": "ru", "en": "en"}


def provider():
    return "Google" if api_key() else "MyMemory"


def enabled():
    return True


def mt(texts, source, target):
    """Matnlar ro'yxatini tarjima qiladi (source/target: lat | ru | en)."""
    texts = list(texts)
    if not texts:
        return []
    return google(texts, source, target) if api_key() else mymemory(texts, source, target)


def mymemory(texts, source, target):
    out = []
    for text in texts:
        if len(text.encode("utf-8")) > 480:
            raise TranslateError("Matn juda uzun: bepul tarjima 500 baytgacha matnni qabul qiladi")
        url = f"{MYMEMORY}?" + urllib.parse.urlencode({"q": text, "langpair": f"{MM_LANG[source]}|{MM_LANG[target]}"})
        request = urllib.request.Request(url, headers={"User-Agent": "QarDU-stat/1.0"})
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
                data = json.load(response)
        except OSError as e:
            raise TranslateError(f"Tarjima xizmatiga ulanib bo'lmadi: {e}") from None
        result = html.unescape((data.get("responseData") or {}).get("translatedText") or "")
        if str(data.get("responseStatus")) != "200" or not result or "MYMEMORY WARNING" in result.upper():
            raise TranslateError("Bepul tarjima chegarasi tugadi yoki xizmat javob bermadi, ertaga qayta urinib ko'ring")
        out.append(norm_uz(result) if target == "lat" else result)
    return out


def norm_uz(text):
    """Google o'zbekcha natijasidagi ʻ ʼ ‘ ’ belgilarini oddiy apostrofga keltiradi (sayt shunday yozadi)."""
    return re.sub(r"[ʻʼ‘’`]", "'", text)


def google(texts, source, target):
    """Matnlar ro'yxatini tarjima qiladi. source/target: lat | ru | en."""
    key = api_key()
    if not key:
        raise TranslateError("Tarjima kaliti o'rnatilmagan")
    out = []
    for i in range(0, len(texts), BATCH):
        chunk = texts[i:i + BATCH]
        body = urllib.parse.urlencode([("q", t) for t in chunk] + [
            ("source", GOOGLE_LANG[source]), ("target", GOOGLE_LANG[target]), ("format", "text")]).encode()
        request = urllib.request.Request(f"{ENDPOINT}?key={urllib.parse.quote(key)}", data=body,
                                         headers={"Content-Type": "application/x-www-form-urlencoded"})
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
                data = json.load(response)
        except urllib.error.HTTPError as e:
            try:
                msg = json.load(e)["error"]["message"]
            except Exception:
                msg = str(e)
            raise TranslateError(f"Google tarjima xatosi: {msg}") from None
        except OSError as e:
            raise TranslateError(f"Google tarjimaga ulanib bo'lmadi: {e}") from None
        items = data.get("data", {}).get("translations", [])
        if len(items) != len(chunk):
            raise TranslateError("Google tarjima javobi to'liq emas")
        for item in items:
            text = item.get("translatedText", "")
            out.append(norm_uz(text) if target == "lat" else text)
    return out


# --- O'zbek kirill -> lotin ---
_CY = {
    "а": "a", "б": "b", "в": "v", "г": "g", "ғ": "g'", "д": "d", "ж": "j", "з": "z", "и": "i", "й": "y",
    "к": "k", "қ": "q", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t",
    "у": "u", "ў": "o'", "ф": "f", "х": "x", "ҳ": "h", "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "'", "ь": "",
    "э": "e", "ю": "yu", "я": "ya", "ё": "yo", "ц": "ts", "ы": "i",
}
_VOWELS = set("аеёиоуўэюяaeiou")


def cyr_to_lat(text):
    out = []
    for i, ch in enumerate(text):
        low = ch.lower()
        if low == "е":
            prev = text[i - 1].lower() if i else ""
            lat = "ye" if (not prev or not prev.isalpha() or prev in _VOWELS or prev in "ъь") else "e"
        elif low == "ц":
            prev = text[i - 1].lower() if i else ""
            lat = "s" if (prev and prev.isalpha() and prev not in _VOWELS) else "ts"
        elif low in _CY:
            lat = _CY[low]
        else:
            out.append(ch)
            continue
        if ch != low and lat:
            nxt = text[i + 1] if i + 1 < len(text) else ""
            whole_upper = nxt.isalpha() and nxt.isupper()
            lat = lat.upper() if whole_upper else lat[0].upper() + lat[1:]
        out.append(lat)
    return "".join(out)


def to_source(texts, lang):
    """Boshqa tilda kiritilgan matnlarni manba tiliga (o'zbek lotin) o'giradi."""
    if lang == "lat":
        return list(texts)
    if lang == "cyr":
        return [cyr_to_lat(t) for t in texts]
    return mt(texts, lang, "lat")


# --- Planshetdagi tarjima qilinadigan matnlar ---
SKIP_KEYS = {"link", "type", "c", "ic", "dot", "src", "cols", "span", "filled", "tone"}
_URL = re.compile(r"^(/|https?:|data:)")


def board_texts(x, key=None, out=None):
    """Planshet bloklaridagi foydalanuvchiga ko'rinadigan matnlar (ulanish shablonlari, ranglar, rasm manzillari emas)."""
    if out is None:
        out = set()
    if isinstance(x, dict):
        for k, v in x.items():
            if k not in SKIP_KEYS:
                board_texts(v, k, out)
    elif isinstance(x, list):
        for v in x:
            board_texts(v, key, out)
    elif isinstance(x, str):
        t = x.strip()
        if len(re.findall(r"[A-Za-z]", t)) >= 2 and not _URL.match(t) and "{" not in t and len(t) <= 2000:
            out.add(t)
    return out

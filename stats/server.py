#!/usr/bin/env python3
"""Universitet statistika paneli: faqat Python standart kutubxonasi bilan ishlaydi.

Ishga tushirish:   python server.py
Foydalanuvchi:     python server.py adduser LOGIN "F.I.O" admin|rector|prorector|viewer [yo'nalish_id]
"""
import argparse
import base64
import getpass
import hashlib
import hmac
import io
import json
import math
import mimetypes
import os
import re
import secrets
import shutil
import sqlite3
import sys
import threading
import time
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from xml.sax.saxutils import escape

import opendata
import translate
import seed

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
DATA = ROOT / "data"
DB_PATH = DATA / "stats.db"
CONFIG = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))

SESSION_SECONDS = 12 * 3600
IDLE_SECONDS = 2 * 3600                   # 2 soat harakatsizlikdan keyin sessiya tugaydi
MAX_BODY = 512 * 1024
MAX_UPLOAD = 6 * 1024 * 1024
PBKDF2_ROUNDS = 600_000
MAX_FAILS, LOCK_SECONDS = 5, 300          # bitta IP + login juftligi uchun
MAX_ACC_FAILS, ACC_LOCK_SECONDS = 20, 900 # bitta login uchun barcha IP lardan (taqsimlangan brute-force)
MAX_IP_FAILS, IP_LOCK_SECONDS = 100, 900  # bitta IP dan har xil loginlar uchun (NAT ortidagi xodimlar bloklanmasin)
MIN_PASSWORD = 8
UPLOAD_DAY_FILES, UPLOAD_DAY_BYTES = 60, 150 * 1024 * 1024   # bitta foydalanuvchiga sutkada
UPLOAD_TOTAL_BYTES = 2 * 1024 * 1024 * 1024                 # web/img/uploads + avatars jami
ROLES = ("admin", "rector", "prorector", "editor", "viewer")
SECURE_COOKIE = os.environ.get("STATS_SECURE") == "1"
# Nginx ortida mijozning haqiqiy IP manzili X-Real-IP sarlavhasida keladi.
CF_PROXY = os.environ.get("STATS_PROXY") == "cf"
TRUST_PROXY = SECURE_COOKIE or CF_PROXY or os.environ.get("STATS_PROXY") == "1"
# Zaxiraning ikkinchi nusxasi uchun boshqa disk yoki tarmoq papkasi (ixtiyoriy).
BACKUP_COPY_DIR = os.environ.get("STATS_BACKUP_DIR")
# Panel boshqa saytning ichida (masalan stat.qarshidu.uz/panel/) ishlasa: STATS_BASE_PATH=/panel.
# Bo'sh bo'lsa panel domen ildizida ishlaydi (avvalgidek).
BASE_PATH = os.environ.get("STATS_BASE_PATH", "").strip().rstrip("/")
if BASE_PATH and not re.fullmatch(r"/[A-Za-z0-9._~-]+(/[A-Za-z0-9._~-]+)*", BASE_PATH):
    raise SystemExit("STATS_BASE_PATH noto'g'ri: masalan /panel")
COOKIE_PATH = BASE_PATH or "/"
# Panel boshqa server (masalan Next.js dev proksi) ortida Host sarlavhasini o'zgartirsa, Origin bilan
# mos kelmaydi. Shunda ishonchli origin'lar vergul bilan beriladi: STATS_TRUSTED_ORIGINS=http://localhost:3000.
# Standart bo'sh: faqat Origin == Host qabul qilinadi (Nginx Host'ni o'zgartirmaydi).
TRUSTED_ORIGINS = {o.strip().lower().rstrip("/") for o in os.environ.get("STATS_TRUSTED_ORIGINS", "").split(",") if o.strip()}
# Login sahifasidagi "Asosiy sahifaga qaytish" tugmasi manzili. /panel ostida standart "/" (portal
# bosh sahifasi); mustaqil rejimda bo'sh (tugma ko'rinmaydi), lokal sinov uchun masalan http://localhost:3000/.
PORTAL_URL = os.environ.get("STATS_PORTAL_URL", "/" if BASE_PATH else "").strip()
if PORTAL_URL and not re.fullmatch(r"(/(?!/)[A-Za-z0-9._~/-]*|https?://[A-Za-z0-9.:\[\]-]+(/[A-Za-z0-9._~/-]*)?)", PORTAL_URL):
    raise SystemExit("STATS_PORTAL_URL noto'g'ri: masalan / yoki https://stat.qarshidu.uz/")

CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self' https://cdnjs.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://cdnjs.cloudflare.com",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
])
PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"

SCHEMA = """
CREATE TABLE IF NOT EXISTS user(
  id INTEGER PRIMARY KEY, login TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL,
  full_name TEXT NOT NULL, role TEXT NOT NULL, direction_id INTEGER);
CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires REAL NOT NULL);
CREATE TABLE IF NOT EXISTS direction(id INTEGER PRIMARY KEY, name TEXT, responsible TEXT, icon TEXT, sort INTEGER);
CREATE TABLE IF NOT EXISTS indicator(
  id INTEGER PRIMARY KEY, direction_id INTEGER NOT NULL, code TEXT, name TEXT, source TEXT, sort INTEGER);
CREATE TABLE IF NOT EXISTS row_value(
  id INTEGER PRIMARY KEY, indicator_id INTEGER NOT NULL, key TEXT UNIQUE, label TEXT, value REAL,
  is_main INTEGER DEFAULT 0, sort INTEGER, updated_at TEXT, updated_by TEXT);
CREATE TABLE IF NOT EXISTS edit_log(
  id INTEGER PRIMARY KEY, ts TEXT, user_name TEXT, row_id INTEGER, old REAL, new REAL);
CREATE TABLE IF NOT EXISTS board(
  id INTEGER PRIMARY KEY, title TEXT, scope TEXT, sort INTEGER, blocks TEXT, updated_at TEXT, updated_by TEXT);
CREATE TABLE IF NOT EXISTS board_version(
  id INTEGER PRIMARY KEY, board_id INTEGER NOT NULL, blocks TEXT, ts TEXT, user_name TEXT);
CREATE TABLE IF NOT EXISTS setting(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS snapshot(period TEXT, key TEXT, value REAL, ts TEXT, PRIMARY KEY(period, key));
CREATE TABLE IF NOT EXISTS custom_i18n(source TEXT, lang TEXT, text TEXT, PRIMARY KEY(source, lang));
CREATE TABLE IF NOT EXISTS user_board(user_id INTEGER NOT NULL, board_id INTEGER NOT NULL, PRIMARY KEY(user_id, board_id));
CREATE TABLE IF NOT EXISTS fac_value(key TEXT NOT NULL, fac TEXT NOT NULL, value REAL, updated_at TEXT, updated_by TEXT, PRIMARY KEY(key, fac));
CREATE TABLE IF NOT EXISTS board_direction(board_id INTEGER NOT NULL, direction_id INTEGER NOT NULL, PRIMARY KEY(board_id, direction_id));
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at REAL NOT NULL, ts TEXT, user_name TEXT, ip TEXT, action TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS upload(name TEXT PRIMARY KEY, user_id INTEGER, size INTEGER, at REAL);
CREATE INDEX IF NOT EXISTS ix_audit_at ON audit(at);
CREATE INDEX IF NOT EXISTS ix_upload_user ON upload(user_id, at);
CREATE INDEX IF NOT EXISTS ix_indicator_dir ON indicator(direction_id);
CREATE INDEX IF NOT EXISTS ix_row_indicator ON row_value(indicator_id);
CREATE INDEX IF NOT EXISTS ix_version_board ON board_version(board_id);
"""

_fails = {}
_fails_lock = threading.Lock()
# Login paytidagi PBKDF2 hisoblashlari bir vaqtda ko'pi bilan shuncha: protsessorni band qilish hujumiga qarshi.
_hash_slots = threading.BoundedSemaphore(4)


def login_blocked(*keys):
    with _fails_lock:
        stamp = time.time()
        for key, limit in keys:
            count, until = _fails.get(key, (0, 0))
            if count >= limit and until > stamp:
                return True
    return False


def note_login_fail(*keys):
    with _fails_lock:
        stamp = time.time()
        if len(_fails) > 5000:
            for old in [k for k, (_, until) in _fails.items() if until < stamp]:
                del _fails[old]
        for key, window in keys:
            count, until = _fails.get(key, (0, 0))
            _fails[key] = (count + 1 if until > stamp - 3600 else 1, stamp + window)


def now():
    return datetime.now().strftime("%d.%m.%Y, %H:%M")


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), PBKDF2_ROUNDS).hex()
    return salt, digest


def password_problem(password, login=""):
    """Parol uzunligi: 8 dan 256 belgigacha. Muammo bo'lmasa None."""
    if not MIN_PASSWORD <= len(str(password)) <= 256:
        return f"Parol kamida {MIN_PASSWORD} belgidan iborat bo'lsin"
    return None


def audit_write(conn, user_name, ip, action, detail=""):
    conn.execute("INSERT INTO audit(at,ts,user_name,ip,action,detail) VALUES(?,?,?,?,?,?)",
                 (time.time(), now(), user_name, ip, action, str(detail)[:500]))


def jpeg_valid(content):
    """JPEG tuzilmasini tekshiradi: SOI, to'g'ri segmentlar, SOF va SOS, oxirida EOI."""
    if len(content) < 128 or content[:2] != b"\xff\xd8" or content[-2:] != b"\xff\xd9":
        return False
    pos, seen_sof = 2, False
    while pos + 4 <= len(content):
        if content[pos] != 0xFF:
            return False
        marker = content[pos + 1]
        if marker == 0xFF:
            pos += 1
            continue
        if marker in (0x01, *range(0xD0, 0xD8)):
            pos += 2
            continue
        length = int.from_bytes(content[pos + 2:pos + 4], "big")
        if length < 2 or pos + 2 + length > len(content):
            return False
        if marker in (0xC0, 0xC1, 0xC2):
            seen_sof = True
        if marker == 0xDA:
            return seen_sof
        pos += 2 + length
    return False


def json_depth(x):
    """JSON chuqurligi (rekursiyasiz): juda chuqur tuzilmalar bilan serverni qulatishga qarshi."""
    deepest, stack = 0, [(x, 1)]
    while stack:
        item, depth = stack.pop()
        deepest = max(deepest, depth)
        if isinstance(item, dict):
            stack.extend((v, depth + 1) for v in item.values())
        elif isinstance(item, list):
            stack.extend((v, depth + 1) for v in item)
    return deepest


def text_values(x):
    """JSON ichidagi barcha matn qiymatlari (planshet matnlari)."""
    if isinstance(x, dict):
        for v in x.values():
            yield from text_values(v)
    elif isinstance(x, list):
        for v in x:
            yield from text_values(v)
    elif isinstance(x, str):
        yield x


_tr_lock = threading.Lock()


def auto_translate(conn, texts):
    """Berilgan manba (o'zbek lotin) matnlari uchun yetishmayotgan ruscha va inglizcha tarjimalarni yozadi."""
    if not translate.enabled():
        return 0
    texts = sorted({t.strip() for t in texts if t and t.strip()})
    done = 0
    with _tr_lock:
        for lang in ("ru", "en"):
            have = {r["source"] for r in conn.execute("SELECT source FROM custom_i18n WHERE lang=?", (lang,))}
            missing = [t for t in texts if t not in have]
            if not missing:
                continue
            for source, text in zip(missing, translate.mt(missing, "lat", lang)):
                conn.execute("INSERT INTO custom_i18n(source,lang,text,auto) VALUES(?,?,?,1) ON CONFLICT(source,lang) DO NOTHING",
                             (source, lang, text))
                done += 1
    return done


def add_user(conn, login, password, full_name, role, direction_id=None):
    if role not in ROLES:
        raise ValueError(f"Noma'lum rol: {role}")
    salt, digest = hash_password(password)
    conn.execute(
        "INSERT INTO user(login,salt,hash,full_name,role,direction_id) VALUES(?,?,?,?,?,?) "
        "ON CONFLICT(login) DO UPDATE SET salt=excluded.salt,hash=excluded.hash,"
        "full_name=excluded.full_name,role=excluded.role,direction_id=excluded.direction_id",
        (login, salt, digest, full_name, role, direction_id),
    )


def load_seed(conn):
    """Ko'rsatkichlar va planshetlarni seed.py dan yuklaydi; foydalanuvchilarga tegmaydi."""
    for table in ("edit_log", "board_version", "board", "row_value", "indicator", "direction"):
        conn.execute(f"DELETE FROM {table}")
    stamp = now()
    for d_sort, direction in enumerate(seed.DIRECTIONS):
        d_id = conn.execute(
            "INSERT INTO direction(name,responsible,icon,sort) VALUES(?,?,?,?)",
            (direction["name"], direction["responsible"], direction["icon"], d_sort),
        ).lastrowid
        for i_sort, item in enumerate(direction["indicators"]):
            i_id = conn.execute(
                "INSERT INTO indicator(direction_id,code,name,source,sort) VALUES(?,?,?,?,?)",
                (d_id, item["code"], item["name"], item["source"], i_sort),
            ).lastrowid
            main = [(item["name"], item["key"], item["value"], 1)]
            rows = main + [(label, key, value, 0) for label, key, value in item["rows"]]
            for r_sort, (label, key, value, is_main) in enumerate(rows):
                conn.execute(
                    "INSERT INTO row_value(indicator_id,key,label,value,is_main,sort,updated_at,updated_by)"
                    " VALUES(?,?,?,?,?,?,?,?)",
                    (i_id, key, label, None if value is None else float(value), is_main, r_sort,
                     stamp if value is not None else None,
                     None if value is None else seed.SOURCE),
                )
    for sort, board in enumerate(seed.BOARDS):
        conn.execute(
            "INSERT INTO board(title,scope,sort,blocks,updated_at,updated_by) VALUES(?,?,?,?,?,?)",
            (board["title"], board["scope"], sort, json.dumps(board["blocks"], ensure_ascii=False), stamp, seed.SOURCE),
        )
    seed_board_links(conn)
    conn.execute(f"PRAGMA user_version={int(seed.VERSION)}")


def seed_board_links(conn):
    """seed.BOARD_DIRECTIONS bo'yicha planshetlarni prorektorlarga biriktiradi, seed.RESTRICTED dagilarni yopadi."""
    conn.execute("DELETE FROM board_direction")
    directions = {r["responsible"]: r["id"] for r in conn.execute("SELECT id,responsible FROM direction")}
    for board in conn.execute("SELECT id,title FROM board").fetchall():
        for responsible in seed.BOARD_DIRECTIONS.get(board["title"], ()):
            conn.execute("INSERT OR IGNORE INTO board_direction(board_id,direction_id) VALUES(?,?)", (board["id"], directions[responsible]))
        conn.execute("UPDATE board SET restricted=?, summary=? WHERE id=?",
                     (int(board["title"] in seed.RESTRICTED), int(board["title"] in seed.SUMMARY), board["id"]))


def migrate_v5(conn):
    """2021 bilan solishtirish qatorlarini olib tashlaydi, planshetlarni yangilaydi; kiritilgan qiymatlar saqlanadi."""
    old = "(SELECT id FROM row_value WHERE key LIKE '%21' OR key LIKE 'pub21.%')"
    conn.execute(f"DELETE FROM edit_log WHERE row_id IN {old}")
    conn.execute("DELETE FROM row_value WHERE key LIKE '%21' OR key LIKE 'pub21.%'")
    conn.execute("DELETE FROM indicator WHERE id NOT IN (SELECT indicator_id FROM row_value)")
    conn.execute("UPDATE indicator SET name='Ilmiy himoyalar' WHERE name LIKE 'Ilmiy himoyalar (%'")
    conn.execute("UPDATE row_value SET label='Ilmiy himoyalar' WHERE label LIKE 'Ilmiy himoyalar (%'")
    conn.execute("DELETE FROM board")
    stamp = now()
    for sort, board in enumerate(seed.BOARDS):
        conn.execute("INSERT INTO board(title,scope,sort,blocks,updated_at,updated_by) VALUES(?,?,?,?,?,?)",
                     (board["title"], board["scope"], sort, json.dumps(board["blocks"], ensure_ascii=False), stamp, seed.SOURCE))
    seed_board_links(conn)
    conn.execute(f"PRAGMA user_version={int(seed.VERSION)}")


def backup_once():
    """Kuniga bitta zaxira nusxa: data/backups, oxirgi 14 tasi saqlanadi."""
    folder = DATA / "backups"
    folder.mkdir(exist_ok=True)
    target = folder / f"stats-{datetime.now():%Y-%m-%d}.db"
    if not target.exists():
        with db() as source:
            copy = sqlite3.connect(target)
            source.backup(copy)
            copy.close()
    for old in sorted(folder.glob("stats-*.db"))[:-14]:
        old.unlink()
    if BACKUP_COPY_DIR:
        # Ikkinchi nusxa boshqa diskda: asosiy disk buzilsa yoki shifrlansa ham ma'lumot qoladi.
        remote = Path(BACKUP_COPY_DIR)
        remote.mkdir(parents=True, exist_ok=True)
        if not (remote / target.name).exists():
            shutil.copy2(target, remote / target.name)
        for old in sorted(remote.glob("stats-*.db"))[:-30]:
            old.unlink()


def backup_loop():
    while True:
        try:
            backup_once()
        except (OSError, sqlite3.Error) as error:
            sys.stderr.write(f"Zaxira xatosi: {error!r}\n")
        time.sleep(6 * 3600)


OPEN = "open"  # ochiq manbadan avtomatik yangilanadigan ko'rsatkichlar
_open_lock = threading.Lock()
# API orqali yozilgan qiymatlar shu nomlar bilan belgilanadi (HEMIS ulanganda u ham "HEMIS" deb yozadi).
API_ACTORS = {opendata.SOURCE, "HEMIS"}


def api_locked(source, updated_by):
    """API orqali kelgan qiymatni hech kim (administrator ham) qo'lda o'zgartira olmaydi."""
    return source == OPEN or updated_by in API_ACTORS


def api_keys(conn):
    return {r["key"] for r in conn.execute(
        "SELECT row_value.key,row_value.updated_by,indicator.source FROM row_value JOIN indicator ON indicator.id=row_value.indicator_id "
        "WHERE row_value.key IS NOT NULL") if api_locked(r["source"], r["updated_by"])}


def open_status(conn):
    row = conn.execute("SELECT value FROM setting WHERE key='opendata.status'").fetchone()
    return json.loads(row["value"]) if row else {}


def open_sync(actor=opendata.SOURCE):
    """OpenAlex'dan ko'rsatkichlarni oladi va bazaga yozadi. Tarmoq xatosida eski qiymatlar saqlanadi."""
    cfg = CONFIG.get("open_data") or {}
    with _open_lock:
        stamp = now()
        try:
            values, meta = opendata.fetch(cfg)
        except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
            with db() as conn:
                status = {**open_status(conn), "error": str(error)[:300], "tried_at": stamp}
                conn.execute("INSERT OR REPLACE INTO setting(key,value) VALUES('opendata.status',?)", (json.dumps(status, ensure_ascii=False),))
            return status
        changed = 0
        with db() as conn:
            directions = {r["responsible"]: r["id"] for r in conn.execute("SELECT id,responsible FROM direction")}
            for responsible, code, name, key, subkeys in opendata.INDICATORS:
                d_id = directions.get(responsible)
                if d_id is None:
                    continue
                found = conn.execute("SELECT indicator_id FROM row_value WHERE key=?", (key,)).fetchone()
                if found:
                    i_id = found["indicator_id"]
                    conn.execute("UPDATE indicator SET name=?, source=? WHERE id=?", (name, OPEN, i_id))
                else:
                    sort = conn.execute("SELECT COALESCE(MAX(sort),-1)+1 FROM indicator WHERE direction_id=?", (d_id,)).fetchone()[0]
                    i_id = conn.execute("INSERT INTO indicator(direction_id,code,name,source,sort) VALUES(?,?,?,?,?)",
                                        (d_id, code, name, OPEN, sort)).lastrowid
                for r_sort, k in enumerate([key, *subkeys]):
                    label, value = values.get(k, (None, None))
                    label = name if k == key else (label or k)
                    value = None if value is None else float(value)
                    row = conn.execute("SELECT id,value FROM row_value WHERE key=?", (k,)).fetchone()
                    if row is None:
                        conn.execute("INSERT INTO row_value(indicator_id,key,label,value,is_main,sort,updated_at,updated_by) VALUES(?,?,?,?,?,?,?,?)",
                                     (i_id, k, label, value, int(k == key), r_sort, stamp, opendata.SOURCE))
                        changed += 1
                        continue
                    conn.execute("UPDATE row_value SET label=?, value=?, sort=?, updated_at=?, updated_by=? WHERE id=?",
                                 (label, value, r_sort, stamp, opendata.SOURCE, row["id"]))
                    if row["value"] != value:
                        conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)", (stamp, actor, row["id"], row["value"], value))
                        changed += 1
            status = {"ok_at": stamp, "tried_at": stamp, "error": None, "changed": changed, "name": meta["name"], "links": meta["links"]}
            conn.execute("INSERT OR REPLACE INTO setting(key,value) VALUES('opendata.status',?)", (json.dumps(status, ensure_ascii=False),))
        return status


def open_loop():
    """Har refresh_hours soatda bir marta yangilaydi (server ishga tushganda oxirgi yangilanish eski bo'lsa darhol)."""
    hours = float((CONFIG.get("open_data") or {}).get("refresh_hours") or 24)
    time.sleep(10)
    while True:
        try:
            with db() as conn:
                last = open_status(conn).get("ok_at")
            age = (datetime.now() - datetime.strptime(last, "%d.%m.%Y, %H:%M")).total_seconds() if last else None
            if age is None or age >= hours * 3600:
                status = open_sync()
                if status.get("error"):
                    sys.stderr.write(f"OpenAlex xatosi: {status['error']}\n")
        except (OSError, sqlite3.Error, ValueError) as error:
            sys.stderr.write(f"Ochiq manba xatosi: {error!r}\n")
        time.sleep(3600)


def recompute_total(conn, indicator_id, stamp, actor, force=True):
    """Yig'indili ko'rsatkichning bosh qatorini yangilaydi; boshqa ko'rsatkichlar uchun None qaytaradi."""
    rows = conn.execute("SELECT id,key,value,is_main,updated_by FROM row_value WHERE indicator_id=?", (indicator_id,)).fetchall()
    main = next((r for r in rows if r["is_main"]), None)
    if main is None or main["key"] not in seed.AUTO_SUM:
        return None
    parts = [r for r in rows if not r["is_main"]]
    known = [r["value"] for r in parts if r["value"] is not None]
    total = float(sum(known)) if known else None
    author = seed.AUTO_LABEL
    if force or total != main["value"]:
        conn.execute("UPDATE row_value SET value=?,updated_at=?,updated_by=? WHERE id=?", (total, stamp, author, main["id"]))
        if total != main["value"]:
            conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)", (stamp, actor, main["id"], main["value"], total))
    return {"total": total, "total_by": author}


def recompute_formulas(conn, stamp, actor, force=True):
    """FORMULAS bo'yicha qiymatlarni yangilaydi; biror qiymat o'zgarsa True qaytaradi."""
    changed = False
    rows = {r["key"]: r for r in conn.execute("SELECT id,key,value,updated_by FROM row_value WHERE key IS NOT NULL")}
    for key, (deps, fn) in seed.FORMULAS.items():
        target = rows.get(key)
        values = [rows[d]["value"] if d in rows else None for d in deps]
        if target is None:
            continue
        value = None if any(v is None for v in values) else fn(*values)
        author = seed.AUTO_LABEL
        if value != target["value"] or (force and author != target["updated_by"]):
            conn.execute("UPDATE row_value SET value=?,updated_at=?,updated_by=? WHERE id=?", (value, stamp, author, target["id"]))
            if value != target["value"]:
                conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)", (stamp, actor, target["id"], target["value"], value))
                changed = True
    return changed


def init_db():
    DATA.mkdir(exist_ok=True)
    with db() as conn:
        conn.executescript(SCHEMA)
        columns = {r["name"] for r in conn.execute("PRAGMA table_info(user)")}
        for column in ("position", "photo", "created_at"):
            if column not in columns:
                conn.execute(f"ALTER TABLE user ADD COLUMN {column} TEXT")
        if "last_seen" not in {r["name"] for r in conn.execute("PRAGMA table_info(session)")}:
            conn.execute("ALTER TABLE session ADD COLUMN last_seen REAL")
        conn.execute("DELETE FROM audit WHERE at<?", (time.time() - 400 * 86400,))
        conn.execute("UPDATE user SET created_at=? WHERE created_at IS NULL", (now().split(",")[0],))
        if "auto" not in {r["name"] for r in conn.execute("PRAGMA table_info(custom_i18n)")}:
            conn.execute("ALTER TABLE custom_i18n ADD COLUMN auto INTEGER NOT NULL DEFAULT 0")
        if "archived" not in {r["name"] for r in conn.execute("PRAGMA table_info(board)")}:
            conn.execute("ALTER TABLE board ADD COLUMN archived INTEGER NOT NULL DEFAULT 0")
        if "restricted" not in {r["name"] for r in conn.execute("PRAGMA table_info(board)")}:
            conn.execute("ALTER TABLE board ADD COLUMN restricted INTEGER NOT NULL DEFAULT 0")
        if "summary" not in {r["name"] for r in conn.execute("PRAGMA table_info(board)")}:
            conn.execute("ALTER TABLE board ADD COLUMN summary INTEGER NOT NULL DEFAULT 0")
        version = conn.execute("PRAGMA user_version").fetchone()[0]
        if version < 3:
            load_seed(conn)
        elif version < seed.VERSION:
            migrate_v5(conn)
        for row in conn.execute("SELECT indicator_id FROM row_value WHERE is_main=1 AND key IN (%s)" % ",".join("?" * len(seed.AUTO_SUM)),
                                sorted(seed.AUTO_SUM)).fetchall():
            recompute_total(conn, row["indicator_id"], now(), seed.AUTO_LABEL, force=False)
        recompute_formulas(conn, now(), seed.AUTO_LABEL, force=False)
        auto_snapshot(conn)
        for row in conn.execute("SELECT id,blocks FROM board").fetchall():
            blocks = json.loads(row["blocks"])
            if stamp_uids(blocks):
                conn.execute("UPDATE board SET blocks=? WHERE id=?", (json.dumps(blocks, ensure_ascii=False), row["id"]))
        conn.execute("UPDATE user SET full_name='Rektor' WHERE full_name='Rektor (namuna)'")
        conn.execute("UPDATE user SET full_name='O''quv ishlari bo''yicha prorektor' WHERE full_name IN ('O''quv ishlari prorektori (namuna)','O''quv ishlari prorektori')")
        if conn.execute("SELECT COUNT(*) FROM user").fetchone()[0]:
            return
        accounts = [
            ("admin", "Administrator", "admin", None),
            ("rektor", "Rektor", "rector", None),
            ("prorektor1", "O'quv ishlari bo'yicha prorektor", "prorector", 1),
        ]
        lines = ["Boshlang'ich akkauntlar. Ishga tushirishdan oldin parollarni almashtiring.", ""]
        for login, full_name, role, direction_id in accounts:
            password = secrets.token_urlsafe(12)
            add_user(conn, login, password, full_name, role, direction_id)
            lines.append(f"{login}\t{password}\t{role}")
        (DATA / "credentials.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"Akkauntlar yaratildi: {DATA / 'credentials.txt'}")


def clean_number(raw):
    """Qiymatni tekshiradi: None (bo'sh) yoki manfiy bo'lmagan chekli son."""
    if raw is None:
        return None
    if isinstance(raw, bool) or not isinstance(raw, (int, float)):
        raise ValueError("Qiymat son bo'lishi kerak")
    if not math.isfinite(raw) or raw < 0 or raw > 1e12:
        raise ValueError("Qiymat noto'g'ri")
    return float(raw)


def user_boards(conn, user_id):
    return [r[0] for r in conn.execute("SELECT board_id FROM user_board WHERE user_id=? ORDER BY board_id", (user_id,))]


def strip_est(node):
    """"Taxminiy" (est) belgisini bloklardan butunlay olib tashlaydi."""
    if isinstance(node, list):
        return [strip_est(x) for x in node]
    if isinstance(node, dict):
        return {k: strip_est(v) for k, v in node.items() if k != "est"}
    return node


def auto_snapshot(conn):
    """Har oy bir marta joriy qiymatlar davr sifatida saqlanadi (masalan, "2026-11"): Batafsil oynada dinamika shundan olinadi."""
    period = datetime.now().strftime("%Y-%m")
    if conn.execute("SELECT 1 FROM snapshot WHERE period=? LIMIT 1", (period,)).fetchone():
        return
    conn.execute("INSERT INTO snapshot(period,key,value,ts) SELECT ?,key,value,? FROM row_value WHERE value IS NOT NULL AND key IS NOT NULL",
                 (period, now()))


def stamp_uids(blocks):
    """Belgisi yo'q bloklarga doimiy belgi (uid) beradi. Birorta qo'shilgan bo'lsa True."""
    used = {b.get("uid") for b in blocks if isinstance(b, dict)}
    changed = False
    for b in blocks:
        if isinstance(b, dict) and not b.get("uid"):
            uid = secrets.token_hex(5)
            while uid in used:
                uid = secrets.token_hex(5)
            b["uid"] = uid
            used.add(uid)
            changed = True
    return changed


def board_directions(conn, board_id):
    return [r[0] for r in conn.execute("SELECT direction_id FROM board_direction WHERE board_id=? ORDER BY direction_id", (board_id,))]


def can_edit_board(conn, user, board_id):
    """Administrator hamma planshetni, prorektor o'z yo'nalishiga biriktirilganlarini,
    mas'ul xodim faqat o'ziga biriktirilganlarini tahrirlaydi."""
    summary = conn.execute("SELECT summary FROM board WHERE id=?", (board_id,)).fetchone()
    if summary and summary["summary"]:
        # Umumiy planshet faqat ma'lumot beradi: uni hech kim, administrator ham tahrirlamaydi.
        # Administrator faqat boshqa planshetdan blok qo'shadi yoki olib tashlaydi.
        return False
    if user["role"] == "admin":
        return True
    if user["role"] == "prorector":
        return user["direction_id"] is not None and conn.execute(
            "SELECT 1 FROM board_direction WHERE board_id=? AND direction_id=?", (board_id, user["direction_id"])).fetchone() is not None
    return user["role"] == "editor" and conn.execute(
        "SELECT 1 FROM user_board WHERE user_id=? AND board_id=?", (user["id"], board_id)).fetchone() is not None


def can_view_board(conn, user, board_id):
    """Yopiq planshetni faqat administrator, rektor va unga biriktirilgan prorektor yoki mas'ul xodim ko'radi.
    Mas'ul xodim esa umuman faqat o'ziga biriktirilgan planshetlarni ko'radi."""
    row = conn.execute("SELECT restricted FROM board WHERE id=?", (board_id,)).fetchone()
    if not row:
        return False
    if user["role"] == "editor":
        return conn.execute("SELECT 1 FROM user_board WHERE user_id=? AND board_id=?", (user["id"], board_id)).fetchone() is not None
    if not row["restricted"] or user["role"] in ("admin", "rector"):
        return True
    return can_edit_board(conn, user, board_id)


def editable_boards(conn, user):
    """Foydalanuvchi tahrirlay oladigan planshetlar (administrator uchun - hammasi)."""
    if user["role"] == "admin":
        return [r[0] for r in conn.execute("SELECT id FROM board WHERE summary=0")]
    if user["role"] == "prorector":
        return [r[0] for r in conn.execute("SELECT board_id FROM board_direction JOIN board ON board.id=board_id "
                                           "WHERE direction_id=? AND board.summary=0", (user["direction_id"],))]
    if user["role"] == "editor":
        return [b for b in user_boards(conn, user["id"]) if can_edit_board(conn, user, b)]
    return []


def board_keys(blocks):
    """Planshetda ko'rsatkichga ulangan kalitlar ({a+b} kabi shablonlardan)."""
    out = set()

    def visit(node):
        if isinstance(node, list):
            for x in node:
                visit(x)
        elif isinstance(node, dict):
            for k, v in node.items():
                if k == "link" and isinstance(v, dict):
                    for tpl in v.values():
                        for expr in re.findall(r"\{([^}]*)\}", str(tpl)):
                            out.update(m.rstrip("@") for m in re.findall(r"[a-z][\w.]*@?", expr))
                elif k != "detail":
                    visit(v)
    visit(blocks)
    return out


def all_keys(node, out=None):
    """Planshetdagi barcha ulangan kalitlar, batafsil oynalardagilari bilan birga."""
    out = set() if out is None else out
    if isinstance(node, list):
        for x in node:
            all_keys(x, out)
    elif isinstance(node, dict):
        for k, v in node.items():
            if k == "link" and isinstance(v, dict):
                out |= board_keys([{"link": v}])
            else:
                all_keys(v, out)
    return out


def editor_keys(conn, user):
    """Mas'ul xodim ko'ra oladigan ko'rsatkich kalitlari: faqat o'z planshetlarida ulanganlari. Boshqalar uchun None (cheklovsiz)."""
    if user["role"] != "editor":
        return None
    keys = set()
    for r in conn.execute("SELECT board.blocks FROM user_board JOIN board ON board.id=user_board.board_id WHERE user_board.user_id=?", (user["id"],)):
        all_keys(json.loads(r["blocks"]), keys)
    return keys


def fixed_keys(conn):
    """Planshetdan qo'lda o'zgartirib bo'lmaydigan kalitlar: API, HEMIS, OpenAlex va avtomatik hisoblanadiganlar."""
    out = set(seed.FORMULAS)
    for r in conn.execute("SELECT row_value.key,row_value.is_main,row_value.updated_by,indicator.source FROM row_value "
                          "JOIN indicator ON indicator.id=row_value.indicator_id WHERE row_value.key IS NOT NULL"):
        if api_locked(r["source"], r["updated_by"]) or (r["is_main"] and r["key"] in seed.AUTO_SUM):
            out.add(r["key"])
    return out


USER_PUBLIC = ("id", "login", "full_name", "role", "direction_id", "position", "photo", "created_at")


def user_public(conn, row):
    return {**{k: row[k] for k in USER_PUBLIC}, "boards": user_boards(conn, row["id"])}


def people_map(conn):
    """Yo'nalish -> prorektor ismi va planshet doirasi (scope) -> mas'ul xodimlar ro'yxati."""
    prorectors = {r["direction_id"]: dict(r) for r in conn.execute(
        "SELECT * FROM user WHERE role='prorector' AND direction_id IS NOT NULL ORDER BY id DESC")}
    staff = {}
    for r in conn.execute("SELECT DISTINCT board_direction.direction_id, user.full_name FROM user_board "
                          "JOIN user ON user.id=user_board.user_id JOIN board_direction ON board_direction.board_id=user_board.board_id "
                          "WHERE user.role='editor' ORDER BY user.full_name"):
        staff.setdefault(r["direction_id"], []).append(r["full_name"])
    return prorectors, staff


def remove_avatar(url):
    """Eski profil rasmini diskdan o'chiradi (faqat avatars papkasidagi fayl)."""
    if url and re.fullmatch(r"/img/avatars/[0-9a-f]{32}\.jpg", url):
        (WEB / url.lstrip("/")).unlink(missing_ok=True)


def can_edit(user, direction_id, source):
    """Ko'rsatkichlar sahifasida hech kim (administrator ham) qiymatni o'zgartirmaydi:
    raqamlar faqat planshetlardan keladi (planshetdagi ulangan qiymat o'zgarsa, ko'rsatkich ham yangilanadi)."""
    return False


def load_directions(conn, user, direction_id=None):
    query = "SELECT * FROM direction" + (" WHERE id=?" if direction_id else "") + " ORDER BY sort"
    directions = [dict(r) for r in conn.execute(query, (direction_id,) if direction_id else ())]
    prorectors, staff = people_map(conn)
    for direction in directions:
        person = prorectors.get(direction["id"])
        direction["person"] = person["full_name"] if person else None
        direction["staff"] = staff.get(direction["id"], [])
        indicators = [dict(r) for r in conn.execute(
            "SELECT * FROM indicator WHERE direction_id=? ORDER BY sort", (direction["id"],))]
        manual_total = manual_filled = hemis_total = open_total = 0
        stamps = []
        for indicator in indicators:
            rows = [dict(r) for r in conn.execute(
                "SELECT * FROM row_value WHERE indicator_id=? ORDER BY sort", (indicator["id"],))]
            for row in rows:
                row["can_edit"] = can_edit(user, direction["id"], indicator["source"])
                if indicator["source"] == seed.M:
                    manual_total += 1
                    manual_filled += row["value"] is not None
                elif indicator["source"] == OPEN:
                    open_total += 1
                else:
                    hemis_total += 1
                row["api"] = api_locked(indicator["source"], row["updated_by"])
                if row["api"]:
                    row["can_edit"] = False
                if row["updated_at"]:
                    stamps.append((datetime.strptime(row["updated_at"], "%d.%m.%Y, %H:%M"), row["updated_at"], row["updated_by"]))
            indicator["auto_sum"] = bool(rows) and (rows[0]["key"] in seed.AUTO_SUM or rows[0]["key"] in seed.FORMULAS)
            indicator["auto_kind"] = ("sum" if rows[0]["key"] in seed.AUTO_SUM else "formula") if indicator["auto_sum"] else None
            if indicator["auto_sum"]:
                rows[0]["can_edit"] = False
            indicator["rows"] = rows
        direction["indicators"] = indicators
        direction["manual_total"] = manual_total
        direction["manual_filled"] = manual_filled
        direction["hemis_total"] = hemis_total
        direction["open_total"] = open_total
        latest = max(stamps, key=lambda s: s[0]) if stamps else None
        direction["last_at"] = latest[1] if latest else None
        direction["last_by"] = latest[2] if latest else None
    allowed = editor_keys(conn, user)
    if allowed is not None:
        # Mas'ul xodimga faqat o'z planshetlaridagi ko'rsatkichlar beriladi.
        for direction in directions:
            kept = []
            for indicator in direction["indicators"]:
                rows = [r for r in indicator["rows"] if r["key"] in allowed]
                if rows:
                    kept.append({**indicator, "rows": rows})
            direction["indicators"] = kept
        directions = [d for d in directions if d["indicators"]]
    return directions


def build_xlsx(directions):
    header = ["Yo'nalish", "Raqam", "Ko'rsatkich", "Qator", "Qiymat", "Manba", "Kiritdi", "Sana"]
    table = [header]
    for direction in directions:
        for indicator in direction["indicators"]:
            for row in indicator["rows"]:
                table.append([
                    direction["name"], indicator["code"], indicator["name"],
                    "" if row["is_main"] else row["label"], row["value"],
                    "HEMIS" if indicator["source"] == seed.H else opendata.SOURCE if indicator["source"] == OPEN else "Qo'lda",
                    row["updated_by"] or "", row["updated_at"] or "",
                ])

    def cell(col, row_no, value):
        ref = f"{chr(65 + col)}{row_no}"
        if value is None:
            return ""
        if isinstance(value, (int, float)):
            return f'<c r="{ref}"><v>{value:g}</v></c>' if abs(value) < 1e6 else f'<c r="{ref}"><v>{value:.0f}</v></c>'
        return f'<c r="{ref}" t="inlineStr"><is><t xml:space="preserve">{escape(str(value))}</t></is></c>'

    rows_xml = "".join(
        f'<row r="{no}">' + "".join(cell(col, no, value) for col, value in enumerate(values)) + "</row>"
        for no, values in enumerate(table, 1)
    )
    ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    files = {
        "[Content_Types].xml": decl + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        "</Types>",
        "_rels/.rels": decl + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="{rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        "xl/workbook.xml": decl + f'<workbook xmlns="{ns}" xmlns:r="{rel}"><sheets>'
        '<sheet name="Korsatkichlar" sheetId="1" r:id="rId1"/></sheets></workbook>',
        "xl/_rels/workbook.xml.rels": decl + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="{rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
        "xl/worksheets/sheet1.xml": decl + f'<worksheet xmlns="{ns}"><cols><col min="1" max="4" width="36" customWidth="1"/>'
        f'<col min="5" max="8" width="16" customWidth="1"/></cols><sheetData>{rows_xml}</sheetData></worksheet>',
    }
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, content in files.items():
            archive.writestr(name, content)
    return buffer.getvalue()


class ApiError(Exception):
    def __init__(self, status, message, **extra):
        super().__init__(message)
        self.status, self.message, self.extra = status, message, extra


def read_xlsx(raw):
    """Excel faylidan (raqam, qator, qiymat) ro'yxatini o'qiydi."""
    try:
        archive = zipfile.ZipFile(io.BytesIO(raw))
    except zipfile.BadZipFile:
        raise ApiError(400, "Excel fayl noto'g'ri")
    if sum(item.file_size for item in archive.infolist()) > 50 * 1024 * 1024:
        raise ApiError(400, "Excel fayl noto'g'ri")

    def parse(name):
        content = archive.read(name)
        if b"<!DOCTYPE" in content:
            raise ApiError(400, "Excel fayl noto'g'ri")
        return ET.fromstring(content)

    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    names = set(archive.namelist())
    shared = []
    if "xl/sharedStrings.xml" in names:
        shared = ["".join(t.text or "" for t in si.iter(ns + "t")) for si in parse("xl/sharedStrings.xml").findall(ns + "si")]
    if "xl/worksheets/sheet1.xml" not in names:
        raise ApiError(400, "Excel fayl noto'g'ri")
    table = []
    try:
        for row in parse("xl/worksheets/sheet1.xml").iter(ns + "row"):
            cells = {}
            for cell in row.findall(ns + "c"):
                column = re.match(r"[A-Z]+", cell.get("r", "")).group()
                value = cell.find(ns + "v")
                if cell.get("t") == "s" and value is not None:
                    cells[column] = shared[int(value.text)]
                elif cell.get("t") == "inlineStr":
                    cells[column] = "".join(t.text or "" for t in cell.iter(ns + "t"))
                elif value is not None:
                    cells[column] = value.text
            table.append(cells)
    except (ET.ParseError, AttributeError, IndexError, ValueError):
        raise ApiError(400, "Excel fayl noto'g'ri")
    if not table or table[0].get("B") != "Raqam" or table[0].get("E") != "Qiymat":
        raise ApiError(400, "Excel fayl noto'g'ri")
    return [(str(c.get("B", "")).removesuffix(".0"), str(c.get("D", "")), c.get("E")) for c in table[1:]]


class Handler(BaseHTTPRequestHandler):
    server_version = "Stats"
    sys_version = ""
    # Sekin yoki yarim ochiq ulanishlar (slowloris) oqimni abadiy band qilmasin.
    timeout = 20

    def log_message(self, fmt, *args):
        sys.stderr.write(f"{self.log_date_time_string()} {fmt % args}\n")

    def send_bytes(self, status, body, content_type, extra=()):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Permissions-Policy", PERMISSIONS_POLICY)
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        if SECURE_COOKIE:
            self.send_header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        self.send_header("Cache-Control", "no-store")
        for key, value in extra:
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_json(self, data, status=200, extra=()):
        self.send_bytes(status, json.dumps(data, ensure_ascii=False).encode(), "application/json; charset=utf-8", extra)

    def body(self, limit=MAX_BODY):
        # Aniq MIME turi: "text/plain; x=application/json" kabi aldovlar (CSRF) o'tmaydi.
        if self.headers.get_content_type() != "application/json":
            raise ApiError(415, "JSON kutilmoqda")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ApiError(400, "Noto'g'ri so'rov")
        if length < 0 or length > limit:
            raise ApiError(413, "So'rov juda katta")
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, RecursionError):
            raise ApiError(400, "Noto'g'ri JSON")
        if not isinstance(data, dict) or json_depth(data) > 40:
            raise ApiError(400, "Noto'g'ri JSON")
        return data

    def client_ip(self):
        ip = self.client_address[0]
        if TRUST_PROXY and ip in ("127.0.0.1", "::1"):
            # STATS_PROXY=cf: Cloudflare tunneli CF-Connecting-IP ni o'zi qo'yadi; nginx (STATS_PROXY=1) esa X-Real-IP ni.
            real = self.headers.get("CF-Connecting-IP" if CF_PROXY else "X-Real-IP", "").strip()
            if real:
                return real[:64]
        return ip

    def token(self):
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        return cookie["sid"].value if "sid" in cookie else None

    def session_user(self, conn, touch=True):
        """Sessiya egasi yoki None. Sessiya 12 soatdan keyin yoki 2 soat harakatsizlikdan keyin tugaydi."""
        token = self.token()
        if not token:
            return None
        digest = hashlib.sha256(token.encode()).hexdigest()
        stamp = time.time()
        row = conn.execute(
            "SELECT user.*, session.last_seen AS _seen FROM session JOIN user ON user.id=session.user_id "
            "WHERE token=? AND expires>? AND (session.last_seen IS NULL OR session.last_seen>?)",
            (digest, stamp, stamp - IDLE_SECONDS),
        ).fetchone()
        if not row:
            return None
        if touch and (row["_seen"] or 0) < stamp - 60:
            conn.execute("UPDATE session SET last_seen=? WHERE token=?", (stamp, digest))
        return dict(row)

    def current_user(self, conn):
        user = self.session_user(conn)
        if user:
            return user
        raise ApiError(401, "Tizimga kiring")

    def audit(self, conn, user, action, detail=""):
        audit_write(conn, user["full_name"] if isinstance(user, dict) else user, self.client_ip(), action, detail)

    def audit_now(self, user_name, action, detail=""):
        """Xato bilan tugaydigan so'rovlar uchun: asosiy tranzaksiya bekor bo'lsa ham yozuv qoladi."""
        try:
            with db() as conn:
                audit_write(conn, user_name, self.client_ip(), action, detail)
        except sqlite3.Error as error:
            sys.stderr.write(f"Audit xatosi: {error!r}\n")

    def same_origin(self):
        """O'zgartiruvchi so'rovlar faqat shu saytning o'zidan kelishi kerak (CSRF ga qarshi ikkinchi qatlam)."""
        site = self.headers.get("Sec-Fetch-Site")
        if site and site not in ("same-origin", "none"):
            return False
        origin = self.headers.get("Origin")
        if origin:
            if origin.lower().rstrip("/") in TRUSTED_ORIGINS:
                return True
            return urlsplit(origin).netloc.lower() == (self.headers.get("Host") or "").lower()
        return True

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        self.dispatch("GET")

    def do_POST(self):
        self.dispatch("POST")

    def do_PUT(self):
        self.dispatch("PUT")

    def do_DELETE(self):
        self.dispatch("DELETE")

    def dispatch(self, method):
        url = urlsplit(self.path)
        path = url.path
        if BASE_PATH:
            # Faqat BASE_PATH ostidagi yo'llar panelga tegishli; qolganlari bu serverda yo'q.
            if path == BASE_PATH:
                return self.send_bytes(301, b"", "text/plain", extra=[("Location", BASE_PATH + "/")])
            if not path.startswith(BASE_PATH + "/"):
                return self.send_json({"error": "Topilmadi"}, 404)
            url = url._replace(path=path[len(BASE_PATH):])
        if not url.path.startswith("/api/"):
            if method != "GET":
                return self.send_json({"error": "Topilmadi"}, 404)
            return self.static(url.path)
        try:
            if method not in ("GET", "HEAD") and not self.same_origin():
                raise ApiError(403, "So'rov boshqa saytdan keldi")
            with db() as conn:
                self.api(conn, method, url.path, parse_qs(url.query))
        except ApiError as error:
            self.send_json({"error": error.message, **getattr(error, "extra", {})}, error.status)
        except RecursionError:
            self.send_json({"error": "Noto'g'ri so'rov"}, 400)
        except Exception as error:  # noqa: BLE001 - foydalanuvchiga ichki xato matni ko'rsatilmaydi
            sys.stderr.write(f"Xato: {error!r}\n")
            self.send_json({"error": "Server xatosi"}, 500)

    def static(self, path):
        target = (WEB / path.lstrip("/")).resolve()
        if not target.is_relative_to(WEB) or not target.is_file():
            target = WEB / "index.html"
        elif target.parent in (WEB / "img" / "uploads", WEB / "img" / "avatars"):
            # Yuklangan rasmlar va xodimlar suratlari faqat tizimga kirganlarga ko'rinadi.
            with db() as conn:
                if not self.session_user(conn, touch=False):
                    return self.send_json({"error": "Tizimga kiring"}, 401)
        content_type = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type.endswith("javascript"):
            content_type += "; charset=utf-8"
        body = target.read_bytes()
        if (BASE_PATH or PORTAL_URL) and target.name == "index.html":
            html = body.decode("utf-8")
            if BASE_PATH:
                html = re.sub(r'(href|src)="/(?!/)', lambda m: f'{m.group(1)}="{BASE_PATH}/', html)
            metas = (f'\n  <meta name="app-base" content="{BASE_PATH}">' if BASE_PATH else "") + \
                    (f'\n  <meta name="portal-url" content="{PORTAL_URL}">' if PORTAL_URL else "")
            html = html.replace("<head>", "<head>" + metas, 1)
            body = html.encode("utf-8")
        self.send_bytes(200, body, content_type)

    PUBLIC_HOME_KEYS = (
        "students.total", "students.bachelor", "students.master", "doc.total",
        "org.departments", "programs.total", "programs.master",
        "staff.total", "staff.dsc", "staff.phd", "women.total", "sci.potential",
        # Bosh sahifadagi qolgan kartalar (panelning bosh sahifasi bilan bir xil jami sonlar):
        "programs.doc", "dual.total", "foreign.total", "sch.total",
        "sci.councils", "intern.total",
        "pub.total", "pub.oak", "pub.foreign", "pub.scopus", "pub.wos", "pub.mono",
        "def.total", "pat.total", "pub.sw",
        "grad.total", "emp.employed", "emp.yellow", "emp.none",
        "bld.total", "seats.total", "dorm.beds", "eq.pc", "eq.panel", "eq.books",
        "org.faculties", "rank.qs_asia", "rank.green",
        # Xodimlar sahifasi: tarbiyaviy ishlar xodimlari va xorijiy stajirovkalar taqsimoti.
        "edu.total", "edu.tutor", "edu.vice", "edu.ped", "edu.shield", "edu.psy", "edu.ins",
        "intern.ey", "intern.fb", "intern.ag",
    )

    def public_home(self, conn):
        """Ochiq portal bosh sahifasi uchun: faqat ro'yxatdagi jami sonlar, tizimga kirmasdan."""
        marks = ",".join("?" * len(self.PUBLIC_HOME_KEYS))
        rows = conn.execute(f"SELECT key,value,updated_at FROM row_value WHERE value IS NOT NULL AND key IN ({marks})",
                            self.PUBLIC_HOME_KEYS).fetchall()
        stamps = [r["updated_at"] for r in rows if r["updated_at"]]
        updated = max(stamps, key=lambda t: datetime.strptime(t, "%d.%m.%Y, %H:%M")) if stamps else None
        return self.send_json({"values": {r["key"]: r["value"] for r in rows},
                               "faculties": len(seed.FACS), "updated": updated})

    def public_structure(self, conn):
        """Ochiq portal uchun boshqaruv tuzilmasi: faqat lavozim, F.I.Sh. va yo'nalish nomi.
        Rasm, login, mas'ul xodimlar va planshetlar bu yerga chiqmaydi."""
        prorectors, _ = people_map(conn)
        person = lambda u: {"name": u["full_name"], "position": u["position"]} if u else None
        rector = conn.execute("SELECT full_name,position FROM user WHERE role='rector' ORDER BY id LIMIT 1").fetchone()
        branches = [{"direction": d["name"], "responsible": d["responsible"], "person": person(prorectors.get(d["id"]))}
                    for d in conn.execute("SELECT id,name,responsible FROM direction ORDER BY sort")]
        return self.send_json({"rector": person(rector), "branches": branches})

    def api(self, conn, method, path, query):
        if (method, path) == ("GET", "/api/public/structure"):
            return self.public_structure(conn)
        if (method, path) == ("GET", "/api/public/home"):
            return self.public_home(conn)
        if (method, path) == ("GET", "/api/config"):
            row = conn.execute("SELECT value FROM setting WHERE key='site'").fetchone()
            site = json.loads(row["value"]) if row else {}
            cfg = {**CONFIG, "about": site.get("about", CONFIG.get("about", [])),
                   "map": {**CONFIG.get("map", {}), **({"places": site["places"]} if "places" in site else {})}}
            return self.send_json(cfg)
        if (method, path) == ("PUT", "/api/site"):
            return self.put_site(conn, self.current_user(conn))
        if (method, path) == ("POST", "/api/login"):
            return self.login(conn)
        user = self.current_user(conn)
        if (method, path) == ("POST", "/api/logout"):
            digest = hashlib.sha256((self.token() or "").encode()).hexdigest()
            conn.execute("DELETE FROM session WHERE token=?", (digest,))
            return self.send_json({"ok": True}, extra=[("Set-Cookie", f"sid=; Path={COOKIE_PATH}; Max-Age=0; HttpOnly; SameSite=Strict")])
        if (method, path) == ("GET", "/api/me"):
            return self.send_json(user_public(conn, user))
        if (method, path) == ("POST", "/api/me/password"):
            return self.change_password(conn, user)
        if (method, path) == ("GET", "/api/audit"):
            self.require_admin(user)
            rows = conn.execute("SELECT ts,user_name,ip,action,detail FROM audit ORDER BY id DESC LIMIT 300").fetchall()
            return self.send_json([dict(r) for r in rows])
        if (method, path) == ("POST", "/api/me/photo"):
            return self.set_photo(conn, user)
        if (method, path) == ("DELETE", "/api/me/photo"):
            return self.drop_photo(conn, user)
        if (method, path) == ("GET", "/api/structure"):
            if user["role"] == "editor":
                raise ApiError(403, "Ruxsat yo'q")
            return self.structure(conn, user)
        if (method, path) == ("GET", "/api/values"):
            auto_snapshot(conn)
            rows = conn.execute("SELECT key,value,updated_by FROM row_value WHERE key IS NOT NULL").fetchall()
            values = {r["key"]: r["value"] for r in rows}
            values["_est"] = []  # "taxminiy" belgisi ishlatilmaydi
            values["_api"] = sorted(api_keys(conn))
            values["_fixed"] = sorted(fixed_keys(conn))
            values["_auto"] = sorted(seed.AUTO_SUM)
            # Oxirgi kiritish sanasi (eskirgan ma'lumot belgisi uchun) va fakultetlar kesimi
            values["_upd"] = {r["key"]: r["updated_at"] for r in conn.execute(
                "SELECT key,updated_at FROM row_value WHERE key IS NOT NULL AND updated_at IS NOT NULL")}
            fac = {}
            for r in conn.execute("SELECT key,fac,value FROM fac_value WHERE value IS NOT NULL"):
                fac.setdefault(r["key"], {})[r["fac"]] = r["value"]
            values["_fac"] = fac
            values["_facs"] = list(seed.FACS)
            values["_labels"] = {r["key"]: r["label"] for r in conn.execute(
                "SELECT row_value.key,row_value.label FROM row_value JOIN indicator ON indicator.id=row_value.indicator_id "
                "WHERE indicator.source=? AND row_value.is_main=0", (OPEN,))}
            stamps = [r["updated_at"] for r in conn.execute("SELECT updated_at FROM row_value WHERE updated_at IS NOT NULL")]
            values["_updated"] = max(stamps, key=lambda t: datetime.strptime(t, "%d.%m.%Y, %H:%M")) if stamps else None
            allowed = editor_keys(conn, user)
            if allowed is not None:
                values = {k: v for k, v in values.items() if k.startswith("_") or k in allowed}
                for meta in ("_est", "_api", "_fixed"):
                    values[meta] = [k for k in values[meta] if k in allowed]
                values["_labels"] = {k: v for k, v in values["_labels"].items() if k in allowed}
            return self.send_json(values)
        if (method, path) == ("GET", "/api/opendata"):
            return self.send_json({**open_status(conn), "source": opendata.SOURCE,
                                   "refresh_hours": (CONFIG.get("open_data") or {}).get("refresh_hours", 24)})
        if (method, path) == ("POST", "/api/opendata/sync"):
            self.require_admin(user)
            self.audit_now(user["full_name"], "opendata.sync")
            return self.send_json(open_sync(user["full_name"]))
        if (method, path) == ("GET", "/api/indicators"):
            return self.send_json(load_directions(conn, user))
        if (method, path) == ("GET", "/api/indicators/export"):
            return self.export(conn, user, query)
        match = re.fullmatch(r"/api/indicators/(\d+)", path)
        if match and method == "GET":
            found = load_directions(conn, user, int(match[1]))
            if not found:
                raise ApiError(404, "Yo'nalish topilmadi")
            return self.send_json(found[0])
        match = re.fullmatch(r"/api/rows/(\d+)", path)
        if match and method == "PUT":
            return self.update_row(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/rows/(\d+)/fac", path)
        if match and method == "PUT":
            return self.update_fac(conn, user, int(match[1]))
        if (method, path) == ("GET", "/api/boards"):
            return self.send_json(self.list_boards(conn, user))
        if (method, path) == ("GET", "/api/boards/archive"):
            self.require_admin(user)
            rows = conn.execute("SELECT id,title,scope,updated_at,updated_by FROM board WHERE archived=1 ORDER BY title").fetchall()
            return self.send_json([dict(r) for r in rows])
        match = re.fullmatch(r"/api/boards/(\d+)/(archive|unarchive)", path)
        if match and method == "POST":
            return self.archive_board(conn, user, int(match[1]), match[2] == "archive")
        if (method, path) == ("POST", "/api/uploads"):
            return self.upload(conn, user)
        match = re.fullmatch(r"/api/boards/(\d+)", path)
        if match and method == "PUT":
            return self.save_board(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/versions", path)
        if match and method == "GET":
            if not can_view_board(conn, user, int(match[1])):
                raise ApiError(404, "Planshet topilmadi")
            rows = conn.execute(
                "SELECT id,ts,user_name FROM board_version WHERE board_id=? ORDER BY id DESC LIMIT 50", (int(match[1]),))
            return self.send_json([dict(r) for r in rows])
        match = re.fullmatch(r"/api/boards/(\d+)/refs", path)
        if match and method == "POST":
            return self.add_board_ref(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/refs/remove", path)
        if match and method == "POST":
            return self.remove_summary_block(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/fac", path)
        if match and method == "PUT":
            return self.save_board_fac(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/values", path)
        if match and method == "PUT":
            return self.save_board_values(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/access", path)
        if match and method == "PUT":
            return self.set_board_access(conn, user, int(match[1]))
        match = re.fullmatch(r"/api/boards/(\d+)/restore/(\d+)", path)
        if match and method == "POST":
            return self.restore_board(conn, user, int(match[1]), int(match[2]))
        if (method, path) == ("POST", "/api/translate"):
            return self.translate_texts(conn, user)
        if (method, path) == ("GET", "/api/i18n"):
            return self.get_custom_i18n(conn)
        if (method, path) == ("PUT", "/api/i18n"):
            return self.put_custom_i18n(conn, user)
        if path == "/api/users":
            self.require_admin(user)
            if method == "GET":
                return self.list_users(conn)
            if method == "POST":
                return self.create_user(conn, user)
        match = re.fullmatch(r"/api/users/(\d+)", path)
        if match:
            self.require_admin(user)
            if method == "PUT":
                return self.update_user(conn, user, int(match[1]))
            if method == "DELETE":
                return self.delete_user(conn, user, int(match[1]))
        if (method, path) == ("POST", "/api/boards"):
            return self.create_board(conn, user)
        if (method, path) == ("POST", "/api/boards/reorder"):
            return self.reorder_boards(conn, user)
        match = re.fullmatch(r"/api/boards/(\d+)", path)
        if match and method == "DELETE":
            return self.delete_board(conn, user, int(match[1]))
        if (method, path) == ("GET", "/api/settings"):
            return self.get_settings(conn)
        if (method, path) == ("PUT", "/api/settings"):
            return self.put_settings(conn, user)
        if (method, path) == ("GET", "/api/snapshots"):
            return self.get_snapshots(conn, user)
        if (method, path) == ("POST", "/api/snapshots"):
            return self.save_snapshot(conn, user)
        match = re.fullmatch(r"/api/snapshots/([\w.-]{1,20})", unquote(path))
        if match and method == "DELETE":
            self.require_admin(user)
            self.audit(conn, user, "snapshot.delete", match[1])
            conn.execute("DELETE FROM snapshot WHERE period=?", (match[1],))
            return self.send_json({"ok": True})
        if (method, path) == ("POST", "/api/indicators/import"):
            return self.import_xlsx(conn, user)
        raise ApiError(404, "Topilmadi")

    def login(self, conn):
        data = self.body()
        login, password = str(data.get("login", "")).strip()[:64], str(data.get("password", ""))[:256]
        ip = self.client_ip()
        pair_key, acc_key, ip_key = ("pair", ip, login.lower()), ("acc", login.lower()), ("ip", ip)
        fail_keys = ((pair_key, LOCK_SECONDS), (acc_key, ACC_LOCK_SECONDS), (ip_key, IP_LOCK_SECONDS))
        if login_blocked((pair_key, MAX_FAILS), (acc_key, MAX_ACC_FAILS), (ip_key, MAX_IP_FAILS)):
            self.log_message("LOGIN BLOKLANGAN ip=%s login=%r", ip, login)
            self.audit_now(login, "login.blocked")
            raise ApiError(429, "Urinishlar ko'p. Bir necha daqiqadan keyin qayta urining")
        row = conn.execute("SELECT * FROM user WHERE login=?", (login,)).fetchone()
        salt = row["salt"] if row else "0" * 32
        if not _hash_slots.acquire(timeout=5):
            raise ApiError(503, "Server band. Birozdan keyin qayta urining")
        try:
            _, digest = hash_password(password, salt)
        finally:
            _hash_slots.release()
        if not row or not hmac.compare_digest(digest, row["hash"]):
            note_login_fail(*fail_keys)
            self.log_message("LOGIN XATO ip=%s login=%r", ip, login)
            self.audit_now(login, "login.fail")
            raise ApiError(401, "Login yoki parol noto'g'ri")
        with _fails_lock:
            _fails.pop(pair_key, None)
        self.log_message("LOGIN OK ip=%s login=%r", ip, login)
        self.audit(conn, row["full_name"], "login.ok", login)
        token = secrets.token_urlsafe(32)
        conn.execute("DELETE FROM session WHERE expires<? OR last_seen<?", (time.time(), time.time() - IDLE_SECONDS))
        conn.execute("INSERT INTO session(token,user_id,expires,last_seen) VALUES(?,?,?,?)",
                     (hashlib.sha256(token.encode()).hexdigest(), row["id"], time.time() + SESSION_SECONDS, time.time()))
        conn.commit()
        cookie = f"sid={token}; Path={COOKIE_PATH}; Max-Age={SESSION_SECONDS}; HttpOnly; SameSite=Strict"
        if SECURE_COOKIE:
            cookie += "; Secure"
        self.send_json({"ok": True}, extra=[("Set-Cookie", cookie)])

    def export(self, conn, user, query):
        selected = query.get("dir", ["all"])[0]
        direction_id = int(selected) if selected.isdigit() else None
        if selected != "all" and direction_id is None:
            raise ApiError(400, "Noto'g'ri yo'nalish")
        content = build_xlsx(load_directions(conn, user, direction_id))
        self.send_bytes(200, content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        [("Content-Disposition", 'attachment; filename="korsatkichlar.xlsx"')])

    def update_fac(self, conn, user, row_id):
        """Ko'rsatkich qatorining fakultetlar kesimi (hozircha yopiq: ko'rsatkichlar sahifasida tahrirlash yo'q)."""
        raise ApiError(403, "Ko'rsatkichlar planshetlardan olinadi: qiymatni tegishli planshetda o'zgartiring")
        row = conn.execute(
            "SELECT row_value.*, indicator.direction_id, indicator.source FROM row_value "
            "JOIN indicator ON indicator.id=row_value.indicator_id WHERE row_value.id=?", (row_id,)).fetchone()
        if not row or not row["key"]:
            raise ApiError(404, "Qator topilmadi")
        if user["role"] != "admin" and not can_edit(user, row["direction_id"], row["source"]):
            raise ApiError(403, "Bu qatorni o'zgartirishga ruxsat yo'q")
        data = self.body().get("values")
        if not isinstance(data, dict) or any(f not in seed.FACS for f in data):
            raise ApiError(400, "Fakultetlar ro'yxati noto'g'ri")
        stamp = now()
        for fac, raw in data.items():
            try:
                value = clean_number(raw)
            except ValueError as error:
                raise ApiError(400, f"{fac}: {error}")
            conn.execute("INSERT INTO fac_value(key,fac,value,updated_at,updated_by) VALUES(?,?,?,?,?) "
                         "ON CONFLICT(key,fac) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by",
                         (row["key"], fac, value, stamp, user["full_name"]))
        self.audit(conn, user, "row.fac", row["key"])
        self.send_json({"ok": True})

    def update_row(self, conn, user, row_id):
        raise ApiError(403, "Ko'rsatkichlar planshetlardan olinadi: qiymatni tegishli planshetda o'zgartiring")
        row = conn.execute(
            "SELECT row_value.*, indicator.direction_id, indicator.source FROM row_value "
            "JOIN indicator ON indicator.id=row_value.indicator_id WHERE row_value.id=?", (row_id,)).fetchone()
        if not row:
            raise ApiError(404, "Qator topilmadi")
        if not can_edit(user, row["direction_id"], row["source"]):
            raise ApiError(403, "Bu qatorni o'zgartirishga ruxsat yo'q")
        if api_locked(row["source"], row["updated_by"]):
            raise ApiError(403, "Bu qiymat API orqali avtomatik keladi, uni qo'lda o'zgartirib bo'lmaydi")
        if (row["is_main"] and row["key"] in seed.AUTO_SUM) or row["key"] in seed.FORMULAS:
            raise ApiError(400, "Umumiy son qatorlardan avtomatik hisoblanadi")
        try:
            value = clean_number(self.body().get("value"))
        except ValueError as error:
            raise ApiError(400, str(error))
        stamp = now()
        conn.execute("UPDATE row_value SET value=?,updated_at=?,updated_by=? WHERE id=?",
                     (value, stamp, user["full_name"], row_id))
        conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)",
                     (stamp, user["full_name"], row_id, row["value"], value))
        total = recompute_total(conn, row["indicator_id"], stamp, user["full_name"])
        recalc = recompute_formulas(conn, stamp, user["full_name"])
        self.send_json({"value": value, "updated_at": stamp, "updated_by": user["full_name"], "recalc": recalc, **(total or {})})

    # --- Foydalanuvchilar ---
    def clean_user_fields(self, conn, data, creating):
        name = str(data.get("full_name", "")).strip()[:120]
        role = data.get("role")
        if not name:
            raise ApiError(400, "Ism kiritilmagan")
        if role not in ROLES:
            raise ApiError(400, "Rol noto'g'ri")
        direction = data.get("direction_id") or None
        if role == "prorector":
            if not isinstance(direction, int) or not conn.execute("SELECT 1 FROM direction WHERE id=?", (direction,)).fetchone():
                raise ApiError(400, "Prorektor uchun yo'nalish tanlang")
        else:
            direction = None
        boards = []
        if role == "editor":
            raw = data.get("boards")
            known = {r[0] for r in conn.execute("SELECT id FROM board")}
            if not isinstance(raw, list) or not all(isinstance(b, int) and not isinstance(b, bool) and b in known for b in raw):
                raise ApiError(400, "Planshetlar ro'yxati noto'g'ri")
            boards = sorted(set(raw))
            if not boards:
                raise ApiError(400, "Mas'ul xodim uchun kamida bitta planshet tanlang")
        password = data.get("password") or ""
        if creating or password:
            problem = password_problem(password, str(data.get("login") or ""))
            if problem:
                raise ApiError(400, problem)
        position = str(data.get("position") or "").strip()[:160]
        return name, role, direction, str(password), boards, position

    def set_user_boards(self, conn, user_id, boards):
        conn.execute("DELETE FROM user_board WHERE user_id=?", (user_id,))
        conn.executemany("INSERT INTO user_board(user_id,board_id) VALUES(?,?)", [(user_id, b) for b in boards])

    def list_users(self, conn):
        rows = conn.execute("SELECT * FROM user ORDER BY id").fetchall()
        self.send_json([user_public(conn, r) for r in rows])

    def create_user(self, conn, user):
        data = self.body()
        login = str(data.get("login", "")).strip()
        if not re.fullmatch(r"[A-Za-z0-9_.-]{3,32}", login):
            raise ApiError(400, "Login 3-32 ta lotin harf yoki raqamdan iborat bo'lsin")
        if conn.execute("SELECT 1 FROM user WHERE login=?", (login,)).fetchone():
            raise ApiError(400, "Bunday login mavjud")
        name, role, direction, password, boards, position = self.clean_user_fields(conn, data, True)
        add_user(conn, login, password, name, role, direction)
        user_id = conn.execute("SELECT id FROM user WHERE login=?", (login,)).fetchone()[0]
        # Administrator bergan parol vaqtinchalik: foydalanuvchi birinchi kirishda o'zinikini qo'yadi.
        conn.execute("UPDATE user SET position=?,created_at=? WHERE id=?", (position or None, now().split(",")[0], user_id))
        self.set_user_boards(conn, user_id, boards)
        self.audit(conn, user, "user.create", f"{login} ({role})")
        self.send_json({"ok": True})

    def update_user(self, conn, user, user_id):
        target = conn.execute("SELECT * FROM user WHERE id=?", (user_id,)).fetchone()
        if not target:
            raise ApiError(404, "Foydalanuvchi topilmadi")
        data = self.body()
        data["login"] = target["login"]
        name, role, direction, password, boards, position = self.clean_user_fields(conn, data, False)
        admins = conn.execute("SELECT COUNT(*) FROM user WHERE role='admin'").fetchone()[0]
        if target["role"] == "admin" and role != "admin" and admins <= 1:
            raise ApiError(400, "Oxirgi administrator rolini o'zgartirib bo'lmaydi")
        conn.execute("UPDATE user SET full_name=?,role=?,direction_id=?,position=? WHERE id=?", (name, role, direction, position or None, user_id))
        self.set_user_boards(conn, user_id, boards)
        changes = []
        if target["role"] != role:
            changes.append(f"rol {target['role']} -> {role}")
        if password:
            salt, digest = hash_password(password)
            conn.execute("UPDATE user SET salt=?,hash=? WHERE id=?", (salt, digest, user_id))
            conn.execute("DELETE FROM session WHERE user_id=? AND token<>?",
                         (user_id, hashlib.sha256((self.token() or "").encode()).hexdigest()))
            changes.append("parol")
        self.audit(conn, user, "user.update", f"{target['login']}: {', '.join(changes) or 'maʼlumotlar'}")
        self.send_json({"ok": True})

    def delete_user(self, conn, user, user_id):
        if user_id == user["id"]:
            raise ApiError(400, "O'zingizni o'chira olmaysiz")
        target = conn.execute("SELECT role,login FROM user WHERE id=?", (user_id,)).fetchone()
        if not target:
            raise ApiError(404, "Foydalanuvchi topilmadi")
        if target["role"] == "admin" and conn.execute("SELECT COUNT(*) FROM user WHERE role='admin'").fetchone()[0] <= 1:
            raise ApiError(400, "Oxirgi administratorni o'chirib bo'lmaydi")
        self.audit(conn, user, "user.delete", target["login"])
        conn.execute("DELETE FROM session WHERE user_id=?", (user_id,))
        conn.execute("DELETE FROM user_board WHERE user_id=?", (user_id,))
        remove_avatar(conn.execute("SELECT photo FROM user WHERE id=?", (user_id,)).fetchone()[0])
        conn.execute("DELETE FROM user WHERE id=?", (user_id,))
        self.send_json({"ok": True})

    def change_password(self, conn, user):
        data = self.body()
        old, new = str(data.get("old", ""))[:256], str(data.get("new", ""))[:256]
        self.check_own_password(user, old)
        problem = password_problem(new, user["login"])
        if problem:
            raise ApiError(400, problem)
        salt, digest = hash_password(new)
        conn.execute("UPDATE user SET salt=?,hash=? WHERE id=?", (salt, digest, user["id"]))
        conn.execute("DELETE FROM session WHERE user_id=? AND token<>?",
                     (user["id"], hashlib.sha256((self.token() or "").encode()).hexdigest()))
        self.audit(conn, user, "password.change")
        self.send_json({"ok": True})

    def check_own_password(self, user, password):
        """Joriy parolni tekshiradi: login bilan bir xil cheklovlar (taxmin qilishga qarshi)."""
        pair_key = ("pw", self.client_ip(), user["login"].lower())
        if login_blocked((pair_key, MAX_FAILS)):
            raise ApiError(429, "Urinishlar ko'p. Bir necha daqiqadan keyin qayta urining")
        if not _hash_slots.acquire(timeout=5):
            raise ApiError(503, "Server band. Birozdan keyin qayta urining")
        try:
            _, digest = hash_password(password, user["salt"])
        finally:
            _hash_slots.release()
        if not hmac.compare_digest(digest, user["hash"]):
            note_login_fail((pair_key, LOCK_SECONDS))
            self.audit_now(user["full_name"], "password.wrong")
            raise ApiError(400, "Joriy parol noto'g'ri")

    # --- Planshetlar ro'yxati ---
    def create_board(self, conn, user):
        self.require_admin(user)
        data = self.body()
        title = str(data.get("title", "")).strip()[:120]
        if not title:
            raise ApiError(400, "Planshet nomini kiriting")
        source = data.get("copy_from")
        if source:
            row = conn.execute("SELECT blocks,scope FROM board WHERE id=?", (source,)).fetchone()
            if not row:
                raise ApiError(404, "Planshet topilmadi")
            blocks, scope = row["blocks"], row["scope"]
        else:
            blocks = json.dumps([{"type": "head", "title": title.upper(), "sub": "Izoh", "meta": "2026", "metaSub": None, "goal": None}], ensure_ascii=False)
            scope = str(data.get("scope") or "Umumiy")[:120]
        sort = conn.execute("SELECT COALESCE(MAX(sort),-1)+1 FROM board").fetchone()[0]
        stamp = now()
        board_id = conn.execute("INSERT INTO board(title,scope,sort,blocks,updated_at,updated_by) VALUES(?,?,?,?,?,?)",
                                (title, scope, sort, blocks, stamp, user["full_name"])).lastrowid
        self.audit(conn, user, "board.create", f"#{board_id} {title}")
        self.send_json({"id": board_id})

    def delete_board(self, conn, user, board_id):
        self.require_admin(user)
        if conn.execute("SELECT COUNT(*) FROM board WHERE archived=0 AND id<>?", (board_id,)).fetchone()[0] < 1:
            raise ApiError(400, "Oxirgi planshetni o'chirib bo'lmaydi")
        found = conn.execute("SELECT title FROM board WHERE id=?", (board_id,)).fetchone()
        self.audit(conn, user, "board.delete", f"#{board_id} {found['title'] if found else ''}")
        conn.execute("DELETE FROM board_version WHERE board_id=?", (board_id,))
        conn.execute("DELETE FROM user_board WHERE board_id=?", (board_id,))
        conn.execute("DELETE FROM board_direction WHERE board_id=?", (board_id,))
        conn.execute("DELETE FROM board WHERE id=?", (board_id,))
        self.send_json({"ok": True})

    def reorder_boards(self, conn, user):
        self.require_admin(user)
        ids = self.body().get("ids")
        known = sorted(r[0] for r in conn.execute("SELECT id FROM board WHERE archived=0"))
        if not isinstance(ids, list) or sorted(ids) != known:
            raise ApiError(400, "Ro'yxat noto'g'ri")
        for sort, board_id in enumerate(ids):
            conn.execute("UPDATE board SET sort=? WHERE id=?", (sort, board_id))
        self.audit(conn, user, "board.reorder")
        self.send_json({"ok": True})

    def archive_board(self, conn, user, board_id, archive):
        """Planshet arxivga olinadi (ro'yxatdan yashiriladi, versiyalari saqlanadi) yoki qaytariladi."""
        self.require_admin(user)
        if not conn.execute("SELECT 1 FROM board WHERE id=?", (board_id,)).fetchone():
            raise ApiError(404, "Planshet topilmadi")
        if archive and conn.execute("SELECT COUNT(*) FROM board WHERE archived=0 AND id<>?", (board_id,)).fetchone()[0] < 1:
            raise ApiError(400, "Oxirgi planshetni arxivga olib bo'lmaydi")
        sort = conn.execute("SELECT COALESCE(MAX(sort),-1)+1 FROM board WHERE archived=0").fetchone()[0]
        conn.execute("UPDATE board SET archived=?, sort=CASE WHEN ? THEN sort ELSE ? END WHERE id=?",
                     (1 if archive else 0, archive, sort, board_id))
        self.audit(conn, user, "board.archive" if archive else "board.unarchive", f"#{board_id}")
        self.send_json({"ok": True})

    # --- Sozlamalar, davrlar, tarjimalar ---
    def put_site(self, conn, user):
        """Universitet sahifasi: umumiy ma'lumotlar va xaritadagi binolar (administrator o'zgartiradi)."""
        self.require_admin(user)
        data = self.body()
        about, places = data.get("about"), data.get("places")
        if not isinstance(about, list) or len(about) > 60 or not all(
                isinstance(r, list) and len(r) == 2 and all(isinstance(x, str) and len(x) <= 600 for x in r) for r in about):
            raise ApiError(400, "Ma'lumotlar ro'yxati noto'g'ri")
        if not isinstance(places, list) or not 1 <= len(places) <= 80:
            raise ApiError(400, "Xaritada kamida bitta joy bo'lishi kerak")
        clean = []
        for i, p in enumerate(places, 1):
            try:
                name, kind = str(p["name"]).strip()[:120], str(p.get("type") or "bld")
                lat, lng = float(p["lat"]), float(p["lng"])
            except (KeyError, TypeError, ValueError):
                raise ApiError(400, f"{i}-joy noto'g'ri")
            if not name or kind not in ("main", "bld", "dorm") or not (-90 <= lat <= 90 and -180 <= lng <= 180):
                raise ApiError(400, f"{i}-joy noto'g'ri")
            clean.append({"name": name, "type": kind, "lat": lat, "lng": lng, **({"num": str(p["num"])[:4]} if p.get("num") else {})})
        value = json.dumps({"about": [[k.strip(), t.strip()] for k, t in about if k.strip()], "places": clean}, ensure_ascii=False)
        conn.execute("INSERT INTO setting(key,value) VALUES('site',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (value,))
        self.audit(conn, user, "site.save", f"{len(about)} ta ma'lumot, {len(clean)} ta joy")
        self.send_json({"ok": True})

    def get_settings(self, conn):
        self.send_json({r["key"]: r["value"] for r in conn.execute("SELECT key,value FROM setting")})

    def put_settings(self, conn, user):
        self.require_admin(user)
        deadline = str(self.body().get("deadline", ""))
        if deadline and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", deadline):
            raise ApiError(400, "Sana noto'g'ri")
        conn.execute("INSERT INTO setting(key,value) VALUES('deadline',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (deadline,))
        self.audit(conn, user, "settings.deadline", deadline)
        self.send_json({"ok": True})

    def get_snapshots(self, conn, user):
        periods, data = [], {}
        allowed = editor_keys(conn, user)
        for row in conn.execute("SELECT period,key,value FROM snapshot ORDER BY period"):
            if allowed is not None and row["key"] not in allowed:
                continue
            if row["period"] not in periods:
                periods.append(row["period"])
            data.setdefault(row["key"], {})[row["period"]] = row["value"]
        self.send_json({"periods": periods, "data": data})

    def save_snapshot(self, conn, user):
        self.require_admin(user)
        period = str(self.body().get("period", "")).strip()
        if not re.fullmatch(r"[\w.-]{1,20}", period):
            raise ApiError(400, "Davr nomi noto'g'ri")
        stamp = now()
        conn.execute("DELETE FROM snapshot WHERE period=?", (period,))
        conn.execute("INSERT INTO snapshot(period,key,value,ts) SELECT ?,key,value,? FROM row_value WHERE value IS NOT NULL AND key IS NOT NULL", (period, stamp))
        self.audit(conn, user, "snapshot.save", period)
        self.send_json({"ok": True})

    def get_custom_i18n(self, conn):
        out = {}
        for row in conn.execute("SELECT source,lang,text,auto FROM custom_i18n"):
            entry = out.setdefault(row["source"], {})
            entry[row["lang"]] = row["text"]
            if row["auto"]:
                entry.setdefault("_a", []).append(row["lang"])
        self.send_json({"_on": translate.enabled(), "items": out})

    def translate_texts(self, conn, user):
        """Boshqa tilda (kirill, rus, ingliz) kiritilgan matnlarni manba tiliga - o'zbek lotinga o'giradi."""
        self.require_board_editor(conn, user)
        data = self.body()
        lang, texts = data.get("lang"), data.get("texts")
        if lang not in ("cyr", "ru", "en") or not isinstance(texts, list) or len(texts) > 500 or not all(isinstance(t, str) for t in texts):
            raise ApiError(400, "Ro'yxat noto'g'ri")
        texts = [t[:2000] for t in texts]
        try:
            self.send_json({"texts": translate.to_source(texts, lang)})
        except translate.TranslateError as e:
            raise ApiError(502, str(e))

    def put_custom_i18n(self, conn, user):
        self.require_board_editor(conn, user)
        items = self.body().get("items")
        if not isinstance(items, list) or len(items) > 2000:
            raise ApiError(400, "Ro'yxat noto'g'ri")
        allowed = None
        if user["role"] != "admin":
            # Mas'ul xodim faqat o'ziga biriktirilgan planshetlardagi matnlarning tarjimasini yozadi,
            # sayt menyusi va boshqa planshetlar tarjimasini emas.
            allowed = set()
            ids = editable_boards(conn, user)
            for r in conn.execute("SELECT title, blocks FROM board WHERE id IN (%s)" % ",".join("?" * len(ids)), ids):
                allowed.add(r["title"])
                allowed.update(s.strip() for s in text_values(json.loads(r["blocks"])))
        for item in items:
            if not isinstance(item, dict) or item.get("lang") not in ("cyr", "ru", "en"):
                raise ApiError(400, "Ro'yxat noto'g'ri")
            source, text = str(item.get("source", ""))[:2000], str(item.get("text", ""))[:2000]
            if allowed is not None and source.strip() not in allowed:
                raise ApiError(403, "Faqat o'z planshetingizdagi matnlar tarjimasini o'zgartira olasiz")
            conn.execute("INSERT INTO custom_i18n(source,lang,text,auto) VALUES(?,?,?,0) ON CONFLICT(source,lang) DO UPDATE SET text=excluded.text, auto=0",
                         (source, item["lang"], text))
        self.send_json({"ok": True})

    # --- Excel'dan yuklash ---
    def import_xlsx(self, conn, user):
        raise ApiError(403, "Ko'rsatkichlar planshetlardan olinadi: qiymatni tegishli planshetda o'zgartiring")
        if user["role"] not in ("admin", "prorector"):
            raise ApiError(403, "Ruxsat yo'q")
        data = self.body(MAX_UPLOAD)
        try:
            raw = base64.b64decode(str(data.get("data", "")), validate=True)
        except ValueError:
            raise ApiError(400, "Excel fayl noto'g'ri")
        index = {}
        for direction in load_directions(conn, user):
            for indicator in direction["indicators"]:
                for row in indicator["rows"]:
                    index[(indicator["code"], "" if row["is_main"] else row["label"])] = row
        changes, denied, unknown, invalid = [], 0, 0, 0
        for code, label, cell in read_xlsx(raw):
            if cell in (None, ""):
                continue
            row = index.get((code, label))
            if row is None:
                unknown += 1
                continue
            if (row["is_main"] and row["key"] in seed.AUTO_SUM) or row["key"] in seed.FORMULAS:
                continue
            try:
                value = clean_number(float(str(cell).replace(" ", "").replace(",", ".")))
            except ValueError:
                invalid += 1
                continue
            if not row["can_edit"]:
                denied += row["value"] != value
                continue
            if row["value"] != value:
                changes.append({"id": row["id"], "indicator_id": row["indicator_id"], "label": label or code, "code": code, "old": row["value"], "new": value})
        if data.get("apply"):
            stamp = now()
            for change in changes:
                conn.execute("UPDATE row_value SET value=?,updated_at=?,updated_by=? WHERE id=?", (change["new"], stamp, user["full_name"], change["id"]))
                conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)", (stamp, user["full_name"], change["id"], change["old"], change["new"]))
            for indicator_id in {c["indicator_id"] for c in changes}:
                recompute_total(conn, indicator_id, stamp, user["full_name"])
            recompute_formulas(conn, stamp, user["full_name"])
            self.audit(conn, user, "excel.import", f"{len(changes)} ta qiymat")
        self.send_json({"changes": changes, "denied": denied, "unknown": unknown, "invalid": invalid, "applied": bool(data.get("apply"))})

    def require_admin(self, user):
        if user["role"] != "admin":
            raise ApiError(403, "Faqat administrator o'zgartira oladi")

    def require_board_editor(self, conn, user, board_id=None):
        """board_id berilsa shu planshetga, berilmasa kamida bitta planshetga tahrir huquqi kerak."""
        if user["role"] == "admin" and board_id is None:
            return
        if board_id is None:
            allowed = bool(editable_boards(conn, user))
        else:
            allowed = can_edit_board(conn, user, board_id)
        if not allowed:
            raise ApiError(403, "Bu planshetni o'zgartirishga ruxsat yo'q")

    def store_board(self, conn, user, board_id, blocks_json):
        current = conn.execute("SELECT blocks FROM board WHERE id=?", (board_id,)).fetchone()
        if not current:
            raise ApiError(404, "Planshet topilmadi")
        blocks = json.loads(blocks_json)
        if stamp_uids(blocks):
            blocks_json = json.dumps(blocks, ensure_ascii=False)
        stamp = now()
        conn.execute("INSERT INTO board_version(board_id,blocks,ts,user_name) VALUES(?,?,?,?)",
                     (board_id, current["blocks"], stamp, user["full_name"]))
        conn.execute("UPDATE board SET blocks=?,updated_at=?,updated_by=? WHERE id=?",
                     (blocks_json, stamp, user["full_name"], board_id))
        return {"updated_at": stamp, "updated_by": user["full_name"]}

    def read_jpeg(self):
        data = self.body(MAX_UPLOAD)
        raw = data.get("data") if isinstance(data, dict) else None
        prefix = "data:image/jpeg;base64,"
        if not isinstance(raw, str) or not raw.startswith(prefix):
            raise ApiError(400, "Rasm noto'g'ri")
        try:
            content = base64.b64decode(raw[len(prefix):], validate=True)
        except ValueError:
            raise ApiError(400, "Rasm noto'g'ri")
        if not jpeg_valid(content):
            raise ApiError(400, "Rasm noto'g'ri")
        return content

    def store_image(self, conn, user, folder, content):
        """Kvotani tekshirib, JPEG ni tasodifiy nom bilan saqlaydi va hisobga oladi."""
        day = time.time() - 86400
        files, size = conn.execute("SELECT COUNT(*), COALESCE(SUM(size),0) FROM upload WHERE user_id=? AND at>?",
                                   (user["id"], day)).fetchone()
        if files >= UPLOAD_DAY_FILES or size + len(content) > UPLOAD_DAY_BYTES:
            raise ApiError(429, "Bugungi yuklash limiti tugadi. Ertaga qayta urining")
        total = sum(p.stat().st_size for d in ("uploads", "avatars") if (WEB / "img" / d).is_dir() for p in (WEB / "img" / d).iterdir())
        if total + len(content) > UPLOAD_TOTAL_BYTES:
            raise ApiError(507, "Serverda rasmlar uchun joy tugadi. Administratorga murojaat qiling")
        folder.mkdir(parents=True, exist_ok=True)
        name = secrets.token_hex(16) + ".jpg"
        (folder / name).write_bytes(content)
        conn.execute("INSERT INTO upload(name,user_id,size,at) VALUES(?,?,?,?)", (f"{folder.name}/{name}", user["id"], len(content), time.time()))
        return name

    def set_photo(self, conn, user):
        """Profil rasmi: har bir foydalanuvchi faqat o'zinikini almashtiradi."""
        content = self.read_jpeg()
        folder = WEB / "img" / "avatars"
        name = self.store_image(conn, user, folder, content)
        remove_avatar(user["photo"])
        url = f"/img/avatars/{name}"
        conn.execute("UPDATE user SET photo=? WHERE id=?", (url, user["id"]))
        self.send_json({"photo": url})

    def drop_photo(self, conn, user):
        remove_avatar(user["photo"])
        conn.execute("UPDATE user SET photo=NULL WHERE id=?", (user["id"],))
        self.send_json({"ok": True})

    def list_boards(self, conn, user):
        """Faol planshetlar: foydalanuvchi ko'ra oladiganlari, biriktirilgan prorektorlar va tahrir huquqi bilan."""
        names = {r["id"]: r["responsible"] for r in conn.execute("SELECT id,responsible FROM direction")}
        editable = set(editable_boards(conn, user))
        # Umumiy planshetdagi havola bloklari uchun manbalar. Yopiq planshetdan (masalan, Buxgalteriya) olingan blok
        # faqat administrator, rektor va o'sha planshetga biriktirilgan prorektorga ko'rinadi: mas'ul xodim yopiq
        # planshetning o'zini ko'radi, lekin uning bloki umumiy planshetda unga chiqmaydi.
        sources = {}
        for r in conn.execute("SELECT id,title,blocks,restricted FROM board WHERE archived=0").fetchall():
            if not can_view_board(conn, user, r["id"]):
                continue
            if r["restricted"] and user["role"] not in ("admin", "rector") and not (
                    user["role"] == "prorector" and user["direction_id"] in board_directions(conn, r["id"])):
                continue
            sources[r["id"]] = r
        by_uid = {}
        for b_id, r in sources.items():
            for block in json.loads(r["blocks"]):
                if isinstance(block, dict) and block.get("uid"):
                    by_uid.setdefault((b_id, block["uid"]), (r["title"], block))

        def expand(blocks):
            """Havola bloki ({"type": "ref"}) manba planshetdagi blokning joriy holati bilan almashtiriladi.
            Manba ko'rinmasa (yopiq planshet) yoki o'chirilgan bo'lsa, blok faqat administratorga bo'sh joy sifatida qoladi."""
            res = []
            for block in blocks:
                ref = block.get("ref") if block.get("type") == "ref" else None
                if not isinstance(ref, dict):
                    res.append(block)
                    continue
                found = by_uid.get((ref.get("board"), ref.get("uid")))
                if found:
                    res.append({**json.loads(json.dumps(found[1])), "span": block.get("span") or found[1].get("span"),
                                "ref": {**ref, "from": found[0]}})
                elif user["role"] == "admin":
                    res.append(block)
            return res
        out = []
        for r in conn.execute("SELECT board.*, (SELECT COUNT(*) FROM board_version WHERE board_id=board.id) AS versions "
                              "FROM board WHERE archived=0 ORDER BY sort").fetchall():
            if not can_view_board(conn, user, r["id"]):
                continue
            dirs = board_directions(conn, r["id"])
            out.append({**dict(r), "blocks": expand(json.loads(r["blocks"])), "directions": dirs, "restricted": bool(r["restricted"]), "summary": bool(r["summary"]),
                        "scope": " · ".join(names[d] for d in dirs if d in names) or r["scope"], "can_edit": r["id"] in editable})
        return out

    @staticmethod
    def keep_uids(conn, board_id, blocks):
        """Umumiy planshet havola qilgan bloklarning belgisi (uid) saqlashda yoki eski versiyani qaytarishda yo'qolmasin."""
        row = conn.execute("SELECT blocks FROM board WHERE id=?", (board_id,)).fetchone()
        old = json.loads(row["blocks"]) if row else []
        used = {b.get("uid") for b in blocks if isinstance(b, dict)}
        for i, b in enumerate(old[:len(blocks)]):
            uid = b.get("uid")
            if uid and uid not in used and isinstance(blocks[i], dict) and not blocks[i].get("uid") and blocks[i].get("type") == b.get("type"):
                blocks[i]["uid"] = uid
        return blocks

    @staticmethod
    def compact_ref(block):
        """Havola bloki bazada faqat manbaga ishora va kenglik sifatida saqlanadi."""
        ref = block.get("ref")
        if not isinstance(ref, dict):
            return block
        try:
            return {"type": "ref", "ref": {"board": int(ref["board"]), "uid": str(ref["uid"])[:40]}, "span": int(block.get("span") or 4)}
        except (KeyError, TypeError, ValueError):
            raise ApiError(400, "Havola bloki noto'g'ri")

    def remove_summary_block(self, conn, user, board_id):
        """Umumiy planshetdan blokni olib tashlash (faqat administrator); manba planshetdagi blokka tegilmaydi."""
        self.require_admin(user)
        target = conn.execute("SELECT blocks,summary FROM board WHERE id=?", (board_id,)).fetchone()
        if not target or not target["summary"]:
            raise ApiError(400, "Bu amal faqat umumiy planshet uchun")
        blocks = json.loads(target["blocks"])
        index = self.body().get("index")
        if not isinstance(index, int) or isinstance(index, bool) or not 0 <= index < len(blocks) or blocks[index].get("type") == "head":
            raise ApiError(400, "Blok topilmadi")
        removed = blocks.pop(index)
        self.audit(conn, user, "board.unref", f"#{board_id} {removed.get('type')} {removed.get('title') or ''}"[:200])
        self.send_json(self.store_board(conn, user, board_id, json.dumps(blocks, ensure_ascii=False)))

    def add_board_ref(self, conn, user, board_id):
        """Umumiy planshetga boshqa planshetdagi blokni havola sifatida qo'shadi: manba o'zgarsa, bu yerda ham o'zgaradi."""
        self.require_admin(user)
        target = conn.execute("SELECT blocks,summary FROM board WHERE id=?", (board_id,)).fetchone()
        if not target or not target["summary"]:
            raise ApiError(400, "Blok faqat umumiy planshetga qo'shiladi")
        data = self.body()
        source_id, index = data.get("board"), data.get("index")
        source = conn.execute("SELECT blocks,summary,archived FROM board WHERE id=?", (source_id,)).fetchone() if isinstance(source_id, int) else None
        if not source or source["summary"] or source["archived"]:
            raise ApiError(404, "Planshet topilmadi")
        blocks = json.loads(source["blocks"])
        if not isinstance(index, int) or isinstance(index, bool) or not 0 <= index < len(blocks) or blocks[index].get("type") in ("head", "ref"):
            raise ApiError(400, "Blok topilmadi")
        block = blocks[index]
        if not block.get("uid"):
            block["uid"] = secrets.token_hex(5)
            # Manba planshetga faqat belgi qo'shiladi: ko'rinishi o'zgarmaydi, shuning uchun yangi versiya yozilmaydi.
            conn.execute("UPDATE board SET blocks=? WHERE id=?", (json.dumps(blocks, ensure_ascii=False), source_id))
        mine = json.loads(target["blocks"])
        if any(b.get("type") == "ref" and b.get("ref") == {"board": source_id, "uid": block["uid"]} for b in mine):
            raise ApiError(400, "Bu blok planshetda allaqachon bor")
        mine.append({"type": "ref", "ref": {"board": source_id, "uid": block["uid"]}, "span": int(block.get("span") or 4)})
        self.audit(conn, user, "board.ref", f"#{board_id} <- #{source_id}/{block['uid']}")
        self.send_json(self.store_board(conn, user, board_id, json.dumps(mine, ensure_ascii=False)))

    def save_board_fac(self, conn, user, board_id):
        """Planshetdagi ulangan ko'rsatkichning fakultetlar kesimi: shu planshetni tahrirlay oladigan foydalanuvchi kiritadi."""
        self.require_board_editor(conn, user, board_id)
        row = conn.execute("SELECT blocks FROM board WHERE id=?", (board_id,)).fetchone()
        if not row:
            raise ApiError(404, "Planshet topilmadi")
        data = self.body()
        key, values = data.get("key"), data.get("values")
        if key not in board_keys(json.loads(row["blocks"])) - fixed_keys(conn) or re.match(r"(org|rank|oa|shift|sci)\.", str(key)):
            raise ApiError(403, "Bu ko'rsatkichning fakultetlar kesimini shu planshetdan kiritib bo'lmaydi")
        if not isinstance(values, dict) or any(f not in seed.FACS for f in values):
            raise ApiError(400, "Fakultetlar ro'yxati noto'g'ri")
        stamp = now()
        for fac, raw in values.items():
            try:
                value = clean_number(raw)
            except ValueError as error:
                raise ApiError(400, f"{fac}: {error}")
            conn.execute("INSERT INTO fac_value(key,fac,value,updated_at,updated_by) VALUES(?,?,?,?,?) "
                         "ON CONFLICT(key,fac) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by",
                         (key, fac, value, stamp, user["full_name"]))
        self.audit(conn, user, "board.fac", f"#{board_id} {key}")
        self.send_json({"ok": True})

    def save_board_values(self, conn, user, board_id):
        """Planshetdagi ko'rsatkichga ulangan qiymatlarni shu planshet orqali o'zgartirish.
        Faqat shu planshetni tahrirlay oladigan foydalanuvchi va faqat planshetda ulangan qo'lda kiritiladigan kalitlar."""
        self.require_board_editor(conn, user, board_id)
        row = conn.execute("SELECT blocks FROM board WHERE id=?", (board_id,)).fetchone()
        if not row:
            raise ApiError(404, "Planshet topilmadi")
        data = self.body().get("values")
        if not isinstance(data, dict) or len(data) > 500:
            raise ApiError(400, "Qiymatlar noto'g'ri")
        allowed = board_keys(json.loads(row["blocks"])) - fixed_keys(conn)
        stamp, changed, indicators = now(), [], set()
        for key, raw in data.items():
            if key not in allowed:
                raise ApiError(403, f"«{key}» qiymatini bu planshetdan o'zgartirib bo'lmaydi")
            try:
                value = clean_number(raw)
            except ValueError as error:
                raise ApiError(400, str(error))
            found = conn.execute("SELECT id,value,indicator_id FROM row_value WHERE key=?", (key,)).fetchone()
            if not found or found["value"] == value:
                continue
            conn.execute("UPDATE row_value SET value=?,updated_at=?,updated_by=? WHERE id=?", (value, stamp, user["full_name"], found["id"]))
            conn.execute("INSERT INTO edit_log(ts,user_name,row_id,old,new) VALUES(?,?,?,?,?)",
                         (stamp, user["full_name"], found["id"], found["value"], value))
            changed.append(key)
            indicators.add(found["indicator_id"])
        for indicator_id in indicators:
            recompute_total(conn, indicator_id, stamp, user["full_name"])
        if changed:
            recompute_formulas(conn, stamp, user["full_name"])
            self.audit(conn, user, "board.values", f"#{board_id} {', '.join(changed)}"[:300])
        self.send_json({"changed": changed})

    def set_board_access(self, conn, user, board_id):
        """Administrator planshetni prorektorlarga biriktiradi va yopiq yoki ochiqligini belgilaydi."""
        self.require_admin(user)
        if not conn.execute("SELECT 1 FROM board WHERE id=?", (board_id,)).fetchone():
            raise ApiError(404, "Planshet topilmadi")
        data = self.body()
        known = {r[0] for r in conn.execute("SELECT id FROM direction")}
        dirs = data.get("directions")
        if not isinstance(dirs, list) or not all(isinstance(d, int) and not isinstance(d, bool) and d in known for d in dirs):
            raise ApiError(400, "Prorektorlar ro'yxati noto'g'ri")
        dirs = sorted(set(dirs))
        restricted = bool(data.get("restricted"))
        conn.execute("DELETE FROM board_direction WHERE board_id=?", (board_id,))
        conn.executemany("INSERT INTO board_direction(board_id,direction_id) VALUES(?,?)", [(board_id, d) for d in dirs])
        conn.execute("UPDATE board SET restricted=? WHERE id=?", (int(restricted), board_id))
        self.audit(conn, user, "board.access", f"#{board_id} {dirs}" + (" yopiq" if restricted else ""))
        self.send_json({"ok": True})

    def structure(self, conn, user):
        """Boshqaruv tuzilmasi: rektor, prorektorlar, ularning yo'nalishlari va planshetlari."""
        prorectors, staff = people_map(conn)
        person = lambda u: {k: u[k] for k in ("full_name", "position", "photo")} if u else None
        rector = conn.execute("SELECT * FROM user WHERE role='rector' ORDER BY id LIMIT 1").fetchone()
        boards = self.list_boards(conn, user)
        branches = []
        for d in conn.execute("SELECT * FROM direction ORDER BY sort"):
            own = [{"id": b["id"], "title": b["title"]} for b in boards if d["id"] in b["directions"]]
            branches.append({"direction_id": d["id"], "direction": d["name"], "responsible": d["responsible"], "icon": d["icon"],
                             "person": person(prorectors.get(d["id"])), "boards": own, "staff": staff.get(d["id"], [])})
        # Rektorga planshet biriktirilmaydi: har bir planshet o'z prorektori ostida ko'rinadi.
        self.send_json({"rector": person(rector), "branches": branches})

    def upload(self, conn, user):
        """Planshet rasmi: administrator yoki mas'ul xodim, faqat JPEG (brauzer rasmni JPEG qilib yuboradi)."""
        self.require_board_editor(conn, user)
        name = self.store_image(conn, user, WEB / "img" / "uploads", self.read_jpeg())
        self.send_json({"url": f"/img/uploads/{name}"})

    @staticmethod
    def board_shape(x):
        """Tuzilma: kalitlar va ro'yxat uzunliklari; oddiy qiymatlar (matn, son) hisobga olinmaydi."""
        if isinstance(x, dict):
            return {k: Handler.board_shape(v) for k, v in x.items() if k not in ("est", "uid")}
        if isinstance(x, list):
            return [Handler.board_shape(v) for v in x]
        return None

    @staticmethod
    def board_fixed(x, path=""):
        """Mas'ul xodim o'zgartira olmaydigan qismlar: ulanishlar, batafsil oyna, kenglik, tur, rang."""
        out = []
        if isinstance(x, dict):
            for k, v in x.items():
                # "url": hujjat havolasini faqat administrator o'zgartiradi (fishing havolaga qarshi).
                if k in ("link", "detail", "span", "type", "cols", "filled", "c", "ic", "src", "url") and not isinstance(v, list):
                    out.append((f"{path}.{k}", json.dumps(v, ensure_ascii=False, sort_keys=True)))
                else:
                    out.extend(Handler.board_fixed(v, f"{path}.{k}"))
        elif isinstance(x, list):
            for i, v in enumerate(x):
                out.extend(Handler.board_fixed(v, f"{path}.{i}"))
        return out

    @staticmethod
    def link_list(node, out=None, inner=None, in_detail=False):
        """Ko'rsatkich ulanishlari matn ko'rinishida: planshetning o'zidagilari (out) va batafsil oynalar ichidagilari (inner)."""
        out = [] if out is None else out
        inner = [] if inner is None else inner
        if isinstance(node, list):
            for x in node:
                Handler.link_list(x, out, inner, in_detail)
        elif isinstance(node, dict):
            for k, v in node.items():
                if k == "link" and isinstance(v, dict):
                    (inner if in_detail else out).extend(json.dumps([f, t], ensure_ascii=False) for f, t in v.items())
                else:
                    Handler.link_list(v, out, inner, in_detail or k == "detail")
        return out

    NUM_CHARS = re.compile(r"[\d\s.,+\-−–%]")

    @classmethod
    def only_numbers_changed(cls, old, new, path=""):
        """Mas'ul xodim uchun: mavjud matnlar o'zgarmaydi, faqat raqamlar o'zgaradi; ro'yxatlar oxiriga yangi qator qo'shiladi.
        Batafsil oyna (detail) ichi erkin tahrirlanadi. Qoida buzilsa - xato joyi, aks holda None."""
        if isinstance(old, dict):
            if not isinstance(new, dict):
                return path
            for k, v in old.items():
                if k in ("detail", "est"):
                    continue
                if k not in new:
                    return f"{path}.{k}"
                if k in ("span", "cols", "type", "c", "ic", "src", "url", "filled", "uid", "ref", "owner") and v != new[k]:
                    return f"{path}.{k}"  # ko'rinish, rang va kenglik o'zgarmaydi
                bad = cls.only_numbers_changed(v, new[k], f"{path}.{k}")
                if bad:
                    return bad
            extra = set(new) - set(old) - {"detail", "est"}
            return f"{path}.{sorted(extra)[0]}" if extra else None
        if isinstance(old, list):
            if not isinstance(new, list) or len(new) < len(old):
                return path
            for i, v in enumerate(old):
                bad = cls.only_numbers_changed(v, new[i], f"{path}.{i}")
                if bad:
                    return bad
            return None  # oxiriga qo'shilgan yangi qatorlar - yangi ma'lumot
        if old == new or (isinstance(old, (int, float)) and not isinstance(old, bool) and isinstance(new, (int, float)) and not isinstance(new, bool)):
            return None
        numeric = lambda x: x is None or isinstance(x, (int, float)) and not isinstance(x, bool) or isinstance(x, str) and bool(re.search(r"\d", x))
        if numeric(old) and numeric(new):
            skeleton = lambda x: cls.NUM_CHARS.sub("", x) if isinstance(x, str) else ""
            if old is None or new is None or skeleton(old) == skeleton(new):
                return None
        return path

    def check_board_change(self, conn, user, board_id, blocks):
        """Administrator hammasini o'zgartiradi. Prorektor (o'z planshetida) bo'lim qo'shadi, o'chiradi, joyini va kengligini
        o'zgartiradi. Mas'ul xodim faqat raqamlarni o'zgartiradi, ro'yxatlarga yangi qator qo'shadi va batafsil oynani tahrirlaydi.
        Ko'rsatkichga yangi ulanishni faqat administrator qo'shadi."""
        if user["role"] == "admin":
            return
        old = json.loads(conn.execute("SELECT blocks FROM board WHERE id=?", (board_id,)).fetchone()["blocks"])
        pool, new_inner = self.link_list(old), []
        for link in self.link_list(blocks, inner=new_inner):
            if link not in pool:
                raise ApiError(403, "Ko'rsatkichga ulanishni faqat administrator qo'sha oladi")
            pool.remove(link)
        # Batafsil oyna ichida: planshetdagi ko'rsatkichlarning o'z bo'laklariga ulanish mumkin (standart diagrammalar shunday)
        old_keys = all_keys(old)
        family = {r[0] for r in conn.execute(
            "SELECT DISTINCT b.key FROM row_value a JOIN row_value b ON b.indicator_id=a.indicator_id WHERE a.key IN (%s)"
            % ",".join("?" * len(old_keys)), sorted(old_keys))} | old_keys if old_keys else set()
        # ...va ochiq planshetlarda allaqachon ko'rsatilgan ko'rsatkichlarga (tayyor diagrammalar nusxasi shunday bo'ladi)
        for r in conn.execute("SELECT blocks FROM board WHERE archived=0 AND restricted=0"):
            family |= board_keys(json.loads(r["blocks"]))
        for link in new_inner:
            keys = board_keys([{"link": {"x": json.loads(link)[1]}}])
            if not keys <= family:
                raise ApiError(403, "Batafsil oynada faqat shu kartadagi ko'rsatkichlar va ularning bo'laklariga ulanish mumkin")
        if user["role"] == "prorector":
            return
        # Mas'ul xodim yangi bo'lim qo'sha oladi; o'zi qo'shgan bo'limni erkin tahrirlaydi va o'chiradi.
        # Boshqalar qo'shgan bo'limlarni o'chira olmaydi, joyini almashtirmaydi, ularda faqat raqam va yangi qator.
        mine = lambda b: b.get("owner") == user["id"]
        old_by = {b["uid"]: b for b in old if b.get("uid")}
        seen, order = set(), []
        for b in blocks:
            o = old_by.get(b.get("uid"))
            if o is None or o["uid"] in seen:
                if b.get("type") in ("head", "ref"):
                    raise ApiError(403, "Mas'ul xodim bunday bo'lim qo'sha olmaydi")
                b.pop("uid", None)
                b["owner"] = user["id"]  # yangi bo'lim: egasi shu xodim
                continue
            seen.add(o["uid"])
            if mine(o):
                b["owner"] = user["id"]
                continue
            bad = self.only_numbers_changed(o, b)
            if bad:
                raise ApiError(403, "Mas'ul xodim faqat raqamlarni o'zgartira va yangi qator qo'sha oladi: mavjud matnlar o'zgarmaydi")
            order.append(o["uid"])
        if any(o.get("uid") not in seen and not mine(o) for o in old):
            raise ApiError(403, "Mas'ul xodim faqat o'zi qo'shgan bo'limni o'chira oladi")
        if order != [o.get("uid") for o in old if not mine(o)]:
            raise ApiError(403, "Mas'ul xodim boshqalar qo'shgan bo'limlarning joyini almashtira olmaydi")

    def save_board(self, conn, user, board_id):
        self.require_board_editor(conn, user, board_id)
        data = self.body()
        blocks = data.get("blocks")
        if not isinstance(blocks, list) or not all(isinstance(b, dict) and isinstance(b.get("type"), str) for b in blocks):
            raise ApiError(400, "Bloklar noto'g'ri")
        blocks = self.keep_uids(conn, board_id, [self.compact_ref(b) for b in strip_est(blocks)])
        self.check_board_change(conn, user, board_id, blocks)
        title = str(data.get("title") or "").strip()[:120]
        if title and user["role"] == "admin":
            conn.execute("UPDATE board SET title=? WHERE id=?", (title, board_id))
        old = conn.execute("SELECT title,blocks FROM board WHERE id=?", (board_id,)).fetchone()
        before = translate.board_texts(json.loads(old["blocks"])) | {old["title"]}
        self.audit(conn, user, "board.save", f"#{board_id}")
        result = self.store_board(conn, user, board_id, json.dumps(blocks, ensure_ascii=False))
        try:
            # Faqat shu saqlashda yangi paydo bo'lgan matnlar tarjima qilinadi; mavjud ma'lumotlar tarjimasi tayyor.
            result["translated"] = auto_translate(conn, (translate.board_texts(blocks) | ({title} if title else set())) - before)
        except translate.TranslateError as e:
            result["translate_error"] = str(e)
        self.send_json(result)

    def restore_board(self, conn, user, board_id, version_id):
        self.require_board_editor(conn, user, board_id)
        version = conn.execute("SELECT blocks FROM board_version WHERE id=? AND board_id=?", (version_id, board_id)).fetchone()
        if not version:
            raise ApiError(404, "Versiya topilmadi")
        blocks = self.keep_uids(conn, board_id, json.loads(version["blocks"]))
        self.check_board_change(conn, user, board_id, blocks)
        self.audit(conn, user, "board.restore", f"#{board_id} versiya {version_id}")
        self.send_json(self.store_board(conn, user, board_id, json.dumps(blocks, ensure_ascii=False)))


class Server(ThreadingHTTPServer):
    """Windows'da SO_REUSEADDR bir portga ikkita serverni ulashga ruxsat beradi: so'rovlar tasodifan eski
    nusxaga tushadi. Shuning uchun port band bo'lsa ikkinchi nusxa ishga tushmaydi."""
    allow_reuse_address = os.name != "nt"
    daemon_threads = True

    def server_bind(self):
        if os.name == "nt" and hasattr(__import__("socket"), "SO_EXCLUSIVEADDRUSE"):
            import socket
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main():
    parser = argparse.ArgumentParser(description="Universitet statistika paneli")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    sub = parser.add_subparsers(dest="command")
    add = sub.add_parser("adduser", help="Foydalanuvchi qo'shish yoki parolini almashtirish")
    add.add_argument("login")
    add.add_argument("full_name")
    add.add_argument("role", choices=ROLES)
    add.add_argument("direction_id", nargs="?", type=int)
    args = parser.parse_args()
    init_db()
    if args.command == "adduser":
        password = getpass.getpass("Parol: ")
        problem = password_problem(password, args.login)
        if problem:
            sys.exit(problem)
        with db() as conn:
            add_user(conn, args.login, password, args.full_name, args.role, args.direction_id)
            audit_write(conn, "konsol", "local", "user.cli", f"{args.login} ({args.role})")
        return print("Saqlandi")
    if (DATA / "credentials.txt").exists():
        print("DIQQAT: data/credentials.txt faylida parollar ochiq turibdi. "
              "Parollarni saytda almashtiring va bu faylni o'chiring.")
    if args.host not in ("127.0.0.1", "localhost", "::1") and not SECURE_COOKIE:
        print("DIQQAT: sayt tarmoqqa HTTPS siz ochilmoqda. Nginx + STATS_SECURE=1 dan foydalaning.")
    try:
        httpd = Server((args.host, args.port), Handler)
    except OSError:
        sys.exit(f"XATO: {args.port}-port band. Sayt allaqachon ishlayapti: avval eski oynani yoping (Ctrl+C), keyin qayta ishga tushiring.")
    threading.Thread(target=backup_loop, daemon=True).start()
    if (CONFIG.get("open_data") or {}).get("openalex_id"):
        threading.Thread(target=open_loop, daemon=True).start()
    print(f"Sayt ishga tushdi: http://{args.host}:{args.port}")
    httpd.serve_forever()


if __name__ == "__main__":
    main()

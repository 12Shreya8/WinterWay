"""Local SQLite persistence, local auth, multi-vehicle profiles, activity feed, and India-first seed data."""

from __future__ import annotations

import hashlib
import json
import math
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "winterway.db"
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_DASHBOARD_WIDGETS = {
    "kpis": True,
    "planner_card": True,
    "activity_feed": True,
    "corridors": True,
    "active_vehicle": True,
}


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    actual_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        actual_salt.encode("utf-8"),
        120_000,
    ).hex()
    return digest, actual_salt


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_column(cur: sqlite3.Cursor, table: str, col: str, col_def: str) -> None:
    cols = {r[1] for r in cur.execute(f"PRAGMA table_info({table})").fetchall()}
    if col not in cols:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_def}")


def init_db() -> None:
    """Create tables, migrate new columns, and seed India-focused demo data."""
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS hazards (
            hazard_id TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            severity TEXT NOT NULL,
            location_name TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            description TEXT NOT NULL,
            image_url TEXT,
            corroborations INTEGER NOT NULL DEFAULT 1,
            comments_count INTEGER NOT NULL DEFAULT 0,
            verified INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS hazard_comments (
            comment_id TEXT PRIMARY KEY,
            hazard_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            comment_text TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS assessments (
            assessment_id TEXT PRIMARY KEY,
            travel_date TEXT NOT NULL,
            origin TEXT NOT NULL,
            destination TEXT NOT NULL,
            travel_mode TEXT NOT NULL,
            assessment_mode TEXT NOT NULL,
            risk_score INTEGER NOT NULL,
            risk_category TEXT NOT NULL,
            status TEXT NOT NULL,
            summary_json TEXT,
            created_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS vehicle_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            name TEXT NOT NULL,
            vehicle_type TEXT NOT NULL,
            fuel_transmission TEXT NOT NULL,
            tyre_type TEXT NOT NULL,
            tyre_condition INTEGER NOT NULL,
            winter_tyres INTEGER NOT NULL,
            abs_enabled INTEGER NOT NULL,
            traction_control INTEGER NOT NULL,
            awd_4wd INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS vehicles (
            vehicle_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            vehicle_type TEXT NOT NULL,
            fuel_transmission TEXT NOT NULL,
            tyre_type TEXT NOT NULL,
            tyre_condition INTEGER NOT NULL,
            winter_tyres INTEGER NOT NULL,
            abs_enabled INTEGER NOT NULL,
            traction_control INTEGER NOT NULL,
            awd_4wd INTEGER NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            notifications INTEGER NOT NULL,
            weather_alerts INTEGER NOT NULL,
            safety_recommendations INTEGER NOT NULL,
            default_mode TEXT NOT NULL,
            units TEXT NOT NULL,
            simulation_default INTEGER NOT NULL,
            dark_mode INTEGER NOT NULL DEFAULT 0,
            high_contrast INTEGER NOT NULL DEFAULT 0,
            large_text INTEGER NOT NULL DEFAULT 0,
            screen_reader_hints INTEGER NOT NULL DEFAULT 1,
            dashboard_widgets_json TEXT
        )
        """
    )

    _ensure_column(cur, "vehicles", "image_url", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "vehicles", "parts_json", "TEXT NOT NULL DEFAULT '{}'")
    _ensure_column(cur, "vehicle_profile", "image_url", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "vehicle_profile", "parts_json", "TEXT NOT NULL DEFAULT '{}'")

    _ensure_column(cur, "user_settings", "dark_mode", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "user_settings", "high_contrast", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "user_settings", "large_text", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "user_settings", "screen_reader_hints", "INTEGER NOT NULL DEFAULT 1")
    _ensure_column(cur, "user_settings", "dashboard_widgets_json", "TEXT")

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            user_id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS activity_feed (
            activity_id TEXT PRIMARY KEY,
            action_type TEXT NOT NULL,
            title TEXT NOT NULL,
            detail TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS support_tickets (
            ticket_id TEXT PRIMARY KEY,
            topic TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )

    now = int(time.time())

    # Remove any legacy dummy hazard/comment seeds so WinterWatch displays only real reports
    cur.execute("DELETE FROM hazards WHERE hazard_id LIKE 'hz-seed-%'")
    cur.execute("DELETE FROM hazard_comments WHERE comment_id LIKE 'hc-seed-%'")

    old_as = cur.execute("SELECT origin FROM assessments WHERE assessment_id = 'as-seed-1'").fetchone()
    if old_as and old_as[0] == "Montreal":
        cur.execute("DELETE FROM assessments WHERE assessment_id LIKE 'as-seed-%'")

    old_veh = cur.execute("SELECT name FROM vehicles WHERE vehicle_id = 'veh-seed-1'").fetchone()
    if old_veh and old_veh[0] == "My SUV":
        cur.execute("DELETE FROM vehicles WHERE vehicle_id IN ('veh-seed-1', 'veh-seed-2')")
        cur.execute("DELETE FROM vehicle_profile WHERE id = 1")

    # Seed India Journey History
    if cur.execute("SELECT COUNT(*) FROM assessments").fetchone()[0] == 0:
        seed_assessments = [
            ("as-seed-1", "Dec 18, 2026", "Delhi", "Shimla", "Car", "Combined", 64, "High", "Completed", json.dumps({"distance_km": 342}), now - 86400 * 3),
            ("as-seed-2", "Dec 12, 2026", "Delhi", "Agra", "Car", "Fog", 52, "High", "Completed", json.dumps({"distance_km": 233}), now - 86400 * 7),
            ("as-seed-3", "Dec 04, 2026", "Chandigarh", "Manali", "Car", "Snow", 71, "High", "Completed", json.dumps({"distance_km": 310}), now - 86400 * 14),
        ]
        cur.executemany(
            """
            INSERT INTO assessments (
                assessment_id, travel_date, origin, destination, travel_mode,
                assessment_mode, risk_score, risk_category, status, summary_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            seed_assessments,
        )

    # Seed active vehicle profile (India)
    if cur.execute("SELECT COUNT(*) FROM vehicle_profile").fetchone()[0] == 0:
        cur.execute(
            """
            INSERT INTO vehicle_profile (
                id, name, vehicle_type, fuel_transmission, tyre_type,
                tyre_condition, winter_tyres, abs_enabled, traction_control, awd_4wd
            ) VALUES (1, 'Tata Harrier XZ+ 4x4', 'SUV', 'Auto • Diesel', 'Winter', 95, 1, 1, 1, 1)
            """
        )

    if cur.execute("SELECT COUNT(*) FROM vehicles").fetchone()[0] == 0:
        cur_vp = dict(cur.execute("SELECT * FROM vehicle_profile WHERE id = 1").fetchone())
        cur.executemany(
            """
            INSERT INTO vehicles (
                vehicle_id, name, vehicle_type, fuel_transmission, tyre_type,
                tyre_condition, winter_tyres, abs_enabled, traction_control, awd_4wd, is_active, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    "veh-seed-1",
                    cur_vp["name"],
                    cur_vp["vehicle_type"],
                    cur_vp["fuel_transmission"],
                    cur_vp["tyre_type"],
                    cur_vp["tyre_condition"],
                    cur_vp["winter_tyres"],
                    cur_vp["abs_enabled"],
                    cur_vp["traction_control"],
                    cur_vp["awd_4wd"],
                    1,
                    now - 86400,
                ),
                (
                    "veh-seed-2",
                    "Maruti Suzuki Swift",
                    "Passenger Car",
                    "Manual • Petrol",
                    "All-Season",
                    74,
                    0,
                    1,
                    0,
                    0,
                    0,
                    now - 3600,
                ),
            ],
        )

    # Seed Settings
    if cur.execute("SELECT COUNT(*) FROM user_settings").fetchone()[0] == 0:
        cur.execute(
            """
            INSERT INTO user_settings (
                id, full_name, email, notifications, weather_alerts,
                safety_recommendations, default_mode, units, simulation_default,
                dark_mode, high_contrast, large_text, screen_reader_hints, dashboard_widgets_json
            ) VALUES (1, 'Rabiya Begum', 'rabiya@winterway.in', 1, 1, 1, 'Combined', 'metric', 0, 0, 0, 0, 1, ?)
            """,
            (json.dumps(DEFAULT_DASHBOARD_WIDGETS),),
        )
    else:
        cur.execute(
            "UPDATE user_settings SET dashboard_widgets_json = ? WHERE id = 1 AND dashboard_widgets_json IS NULL",
            (json.dumps(DEFAULT_DASHBOARD_WIDGETS),),
        )

    # Ensure seeded local demo accounts exist even on upgraded databases
    pw_hash, salt = _hash_password("winterway123")
    for uid, fname, uemail in (
        ("usr-seed-1", "Rabiya Begum", "rabiya@winterway.in"),
        ("usr-seed-2", "Rabiya Begum", "rabiya@example.com"),
    ):
        if not cur.execute("SELECT 1 FROM users WHERE email = ?", (uemail,)).fetchone():
            cur.execute(
                """
                INSERT OR IGNORE INTO users (user_id, full_name, email, password_hash, salt, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (f"{uid}-{uuid.uuid4().hex[:4]}" if cur.execute("SELECT 1 FROM users WHERE user_id = ?", (uid,)).fetchone() else uid, fname, uemail, pw_hash, salt, now),
            )

    # Seed initial system status activity entries
    if cur.execute("SELECT COUNT(*) FROM activity_feed").fetchone()[0] == 0:
        cur.executemany(
            """
            INSERT INTO activity_feed (activity_id, action_type, title, detail, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                ("act-seed-1", "system", "Live Telemetry Ready", "Open-Meteo, USGS, NASA EONET & OSRM Dijkstra feeds active.", now - 1600),
                ("act-seed-2", "system", "WinterWatch Community Active", "Submit verified local hazards with photo/GPS coordinates.", now - 1100),
                ("act-seed-3", "vehicle", "Garage Initialized", "Active vehicle profile ready for corridor compatibility checks.", now - 700),
            ],
        )

    conn.commit()
    conn.close()


# ---- Activity Feed ----

def log_activity(action_type: str, title: str, detail: str) -> dict[str, Any]:
    now = int(time.time())
    activity_id = f"act-{uuid.uuid4().hex[:10]}"
    conn = get_conn()
    conn.execute(
        "INSERT INTO activity_feed (activity_id, action_type, title, detail, created_at) VALUES (?, ?, ?, ?, ?)",
        (activity_id, action_type, title, detail, now),
    )
    conn.commit()
    conn.close()
    return {
        "activity_id": activity_id,
        "action_type": action_type,
        "title": title,
        "detail": detail,
        "created_at": now,
    }


def list_activity(limit: int = 15) -> list[dict[str, Any]]:
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM activity_feed ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
    ]
    conn.close()
    return rows


# ---- Local Auth ----

def register_user(full_name: str, email: str, password: str) -> dict[str, Any]:
    cleaned_email = email.strip().lower()
    if len(password) < 4:
        raise ValueError("Password must be at least 4 characters.")
    conn = get_conn()
    existing = conn.execute("SELECT user_id FROM users WHERE email = ?", (cleaned_email,)).fetchone()
    if existing:
        conn.close()
        raise ValueError("An account with this email already exists.")

    now = int(time.time())
    user_id = f"usr-{uuid.uuid4().hex[:10]}"
    pw_hash, salt = _hash_password(password)
    name_val = full_name.strip() or "WinterWay Driver"
    conn.execute(
        """
        INSERT INTO users (user_id, full_name, email, password_hash, salt, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (user_id, name_val, cleaned_email, pw_hash, salt, now),
    )
    token = secrets.token_urlsafe(32)
    conn.execute(
        "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (token, user_id, now, now + 86400 * 14),
    )
    conn.execute(
        "UPDATE user_settings SET full_name = ?, email = ? WHERE id = 1",
        (name_val, cleaned_email),
    )
    conn.commit()
    conn.close()
    log_activity("auth", "New Account Registered", f"{name_val} joined WinterWay India.")
    return {
        "token": token,
        "user": {"user_id": user_id, "full_name": name_val, "email": cleaned_email},
    }


def authenticate_user(email: str, password: str) -> dict[str, Any] | None:
    cleaned_email = email.strip().lower()
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (cleaned_email,)).fetchone()
    if not row:
        conn.close()
        return None

    candidate_hash, _ = _hash_password(password, row["salt"])
    if not secrets.compare_digest(candidate_hash, row["password_hash"]):
        conn.close()
        return None

    now = int(time.time())
    token = secrets.token_urlsafe(32)
    conn.execute(
        "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (token, row["user_id"], now, now + 86400 * 14),
    )
    conn.execute(
        "UPDATE user_settings SET full_name = ?, email = ? WHERE id = 1",
        (row["full_name"], row["email"]),
    )
    conn.commit()
    conn.close()
    log_activity("auth", "Driver Signed In", f"{row['full_name']} signed in locally.")
    return {
        "token": token,
        "user": {"user_id": row["user_id"], "full_name": row["full_name"], "email": row["email"]},
    }


def get_user_by_token(token: str) -> dict[str, Any] | None:
    if not token:
        return None
    now = int(time.time())
    conn = get_conn()
    row = conn.execute(
        """
        SELECT u.user_id, u.full_name, u.email
        FROM sessions s
        JOIN users u ON u.user_id = s.user_id
        WHERE s.token = ? AND s.expires_at > ?
        """,
        (token, now),
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def revoke_session(token: str) -> None:
    if not token:
        return
    conn = get_conn()
    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()
    conn.close()


# ---- Hazards, Deduplication & Comments ----

def list_active_hazards(
    min_lat: float | None = None,
    max_lat: float | None = None,
    min_lng: float | None = None,
    max_lng: float | None = None,
) -> list[dict[str, Any]]:
    now = int(time.time())
    conn = get_conn()
    query = "SELECT * FROM hazards WHERE expires_at > ?"
    params: list[Any] = [now]
    if None not in (min_lat, max_lat, min_lng, max_lng):
        query += " AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?"
        params.extend([min_lat, max_lat, min_lng, max_lng])
    query += " ORDER BY created_at DESC"
    rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    conn.close()
    for row in rows:
        row["verified"] = bool(row["verified"])
    return rows


def create_hazard(data: dict[str, Any]) -> dict[str, Any]:
    now = int(time.time())
    ttl_hours = int(data.get("ttl_hours", 12))
    lat = float(data["lat"])
    lng = float(data["lng"])
    category = data["category"]

    conn = get_conn()
    recent_same = conn.execute(
        "SELECT * FROM hazards WHERE category = ? AND expires_at > ? AND created_at > ?",
        (category, now, now - 3600),
    ).fetchall()
    for existing in recent_same:
        if _haversine_km(lat, lng, float(existing["lat"]), float(existing["lng"])) <= 2.0:
            new_corr = int(existing["corroborations"]) + 1
            verified = 1 if (new_corr >= 3 or existing["verified"]) else 0
            new_exp = max(int(existing["expires_at"]), now) + 6 * 3600
            conn.execute(
                "UPDATE hazards SET corroborations = ?, verified = ?, expires_at = ? WHERE hazard_id = ?",
                (new_corr, verified, new_exp, existing["hazard_id"]),
            )
            conn.commit()
            updated = dict(
                conn.execute("SELECT * FROM hazards WHERE hazard_id = ?", (existing["hazard_id"],)).fetchone()
            )
            conn.close()
            updated["verified"] = bool(updated["verified"])
            updated["duplicate_merged"] = True
            log_activity("hazard", f"Duplicate {category} Merged", f"Corroborated {updated['location_name']} ({new_corr} confirmations).")
            return updated

    hazard_id = f"hz-{uuid.uuid4().hex[:10]}"
    record = {
        "hazard_id": hazard_id,
        "category": category,
        "severity": data["severity"],
        "location_name": data["location_name"],
        "lat": lat,
        "lng": lng,
        "description": data["description"],
        "image_url": data.get("image_url"),
        "corroborations": 1,
        "comments_count": 0,
        "verified": False,
        "created_at": now,
        "expires_at": now + ttl_hours * 3600,
        "duplicate_merged": False,
    }
    conn.execute(
        """
        INSERT INTO hazards (
            hazard_id, category, severity, location_name, lat, lng,
            description, image_url, corroborations, comments_count,
            verified, created_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            record["hazard_id"],
            record["category"],
            record["severity"],
            record["location_name"],
            record["lat"],
            record["lng"],
            record["description"],
            record["image_url"],
            record["corroborations"],
            record["comments_count"],
            0,
            record["created_at"],
            record["expires_at"],
        ),
    )
    conn.commit()
    conn.close()
    log_activity("hazard", f"New {category} Reported", f"{record['severity']} risk at {record['location_name']}.")
    return record


def corroborate_hazard(hazard_id: str) -> dict[str, Any] | None:
    now = int(time.time())
    conn = get_conn()
    row = conn.execute("SELECT * FROM hazards WHERE hazard_id = ?", (hazard_id,)).fetchone()
    if not row:
        conn.close()
        return None
    new_count = int(row["corroborations"]) + 1
    verified = 1 if new_count >= 3 or row["verified"] else 0
    extended_exp = min(now + 86400 * 7, max(int(row["expires_at"]), now) + 6 * 3600)
    conn.execute(
        "UPDATE hazards SET corroborations = ?, verified = ?, expires_at = ? WHERE hazard_id = ?",
        (new_count, verified, extended_exp, hazard_id),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM hazards WHERE hazard_id = ?", (hazard_id,)).fetchone())
    conn.close()
    updated["verified"] = bool(updated["verified"])
    log_activity("hazard", f"Hazard Confirmed ({new_count})", f"{updated['category']} at {updated['location_name']}.")
    return updated


def list_hazard_comments(hazard_id: str) -> list[dict[str, Any]]:
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM hazard_comments WHERE hazard_id = ? ORDER BY created_at ASC",
            (hazard_id,),
        ).fetchall()
    ]
    conn.close()
    return rows


def add_hazard_comment(hazard_id: str, author_name: str, comment_text: str) -> dict[str, Any] | None:
    conn = get_conn()
    row = conn.execute("SELECT hazard_id, location_name FROM hazards WHERE hazard_id = ?", (hazard_id,)).fetchone()
    if not row:
        conn.close()
        return None
    now = int(time.time())
    comment_id = f"hc-{uuid.uuid4().hex[:10]}"
    author = author_name.strip() or "Driver"
    conn.execute(
        """
        INSERT INTO hazard_comments (comment_id, hazard_id, author_name, comment_text, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (comment_id, hazard_id, author, comment_text.strip(), now),
    )
    conn.execute(
        "UPDATE hazards SET comments_count = comments_count + 1 WHERE hazard_id = ?",
        (hazard_id,),
    )
    conn.commit()
    created = dict(conn.execute("SELECT * FROM hazard_comments WHERE comment_id = ?", (comment_id,)).fetchone())
    conn.close()
    log_activity("comment", f"Update Posted by {author}", f"Commented on {row['location_name']}.")
    return created


# ---- Assessments ----

def save_assessment(record: dict[str, Any]) -> dict[str, Any]:
    now = int(time.time())
    assessment_id = f"as-{uuid.uuid4().hex[:10]}"
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO assessments (
            assessment_id, travel_date, origin, destination, travel_mode,
            assessment_mode, risk_score, risk_category, status, summary_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            assessment_id,
            record["travel_date"],
            record["origin"],
            record["destination"],
            record["travel_mode"],
            record["assessment_mode"],
            int(record["risk_score"]),
            record["risk_category"],
            record.get("status", "Completed"),
            json.dumps(record.get("summary", {})),
            now,
        ),
    )
    conn.commit()
    conn.close()
    log_activity(
        "assessment",
        f"Journey Assessed: {record['origin']} -> {record['destination']}",
        f"{record['assessment_mode']} Risk: {record['risk_score']}/100 ({record['risk_category']}).",
    )
    return {"assessment_id": assessment_id, **record, "created_at": now}


def list_assessments(limit: int = 25) -> list[dict[str, Any]]:
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM assessments ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
    ]
    conn.close()
    return rows


# ---- Multi-Vehicle Profiles ----

DEFAULT_VEHICLE_PARTS = {
    "fog_lights": True,
    "snow_chains": False,
    "heated_defroster": True,
    "winter_wipers": True,
    "hill_descent_control": False,
    "ground_clearance_mm": 175,
    "battery_health": 88,
}


def _normalize_vehicle_row(row: dict[str, Any]) -> dict[str, Any]:
    for key in ("winter_tyres", "abs_enabled", "traction_control", "awd_4wd"):
        row[key] = bool(row[key])
    if "is_active" in row:
        row["is_active"] = bool(row["is_active"])
    row["image_url"] = row.get("image_url") or ""
    raw_parts = row.pop("parts_json", None)
    parsed_parts: dict[str, Any] = {}
    if isinstance(raw_parts, str) and raw_parts.strip():
        try:
            parsed_parts = json.loads(raw_parts)
        except Exception:
            parsed_parts = {}
    elif isinstance(row.get("parts"), dict):
        parsed_parts = row["parts"]
    row["parts"] = {**DEFAULT_VEHICLE_PARTS, **parsed_parts}
    return row


def list_vehicles() -> list[dict[str, Any]]:
    conn = get_conn()
    rows = [
        _normalize_vehicle_row(dict(r))
        for r in conn.execute("SELECT * FROM vehicles ORDER BY is_active DESC, created_at ASC").fetchall()
    ]
    conn.close()
    return rows


def get_vehicle_profile() -> dict[str, Any]:
    conn = get_conn()
    active = conn.execute("SELECT * FROM vehicles WHERE is_active = 1 LIMIT 1").fetchone()
    if active:
        row = _normalize_vehicle_row(dict(active))
        conn.close()
        return row
    row = dict(conn.execute("SELECT * FROM vehicle_profile WHERE id = 1").fetchone())
    conn.close()
    return _normalize_vehicle_row(row)


def update_vehicle_profile(payload: dict[str, Any], vehicle_id: str | None = None) -> dict[str, Any]:
    conn = get_conn()
    target_id = vehicle_id
    if not target_id:
        active = conn.execute("SELECT vehicle_id FROM vehicles WHERE is_active = 1 LIMIT 1").fetchone()
        target_id = active["vehicle_id"] if active else None

    image_url = str(payload.get("image_url") or "")
    parts = {**DEFAULT_VEHICLE_PARTS, **(payload.get("parts") or {})}
    parts_json = json.dumps(parts)

    if target_id:
        conn.execute(
            """
            UPDATE vehicles SET
                name = ?, vehicle_type = ?, fuel_transmission = ?, tyre_type = ?,
                tyre_condition = ?, winter_tyres = ?, abs_enabled = ?,
                traction_control = ?, awd_4wd = ?, image_url = ?, parts_json = ?
            WHERE vehicle_id = ?
            """,
            (
                payload["name"],
                payload["vehicle_type"],
                payload["fuel_transmission"],
                payload["tyre_type"],
                int(payload["tyre_condition"]),
                int(bool(payload["winter_tyres"])),
                int(bool(payload["abs_enabled"])),
                int(bool(payload["traction_control"])),
                int(bool(payload["awd_4wd"])),
                image_url,
                parts_json,
                target_id,
            ),
        )

    conn.execute(
        """
        UPDATE vehicle_profile SET
            name = ?, vehicle_type = ?, fuel_transmission = ?, tyre_type = ?,
            tyre_condition = ?, winter_tyres = ?, abs_enabled = ?,
            traction_control = ?, awd_4wd = ?, image_url = ?, parts_json = ?
        WHERE id = 1
        """,
        (
            payload["name"],
            payload["vehicle_type"],
            payload["fuel_transmission"],
            payload["tyre_type"],
            int(payload["tyre_condition"]),
            int(bool(payload["winter_tyres"])),
            int(bool(payload["abs_enabled"])),
            int(bool(payload["traction_control"])),
            int(bool(payload["awd_4wd"])),
            image_url,
            parts_json,
        ),
    )
    conn.commit()
    conn.close()
    log_activity("vehicle", f"Vehicle Updated: {payload['name']}", f"{payload['tyre_type']} tyres ({payload['tyre_condition']}%).")
    return get_vehicle_profile()


def update_vehicle_by_id(vehicle_id: str, payload: dict[str, Any]) -> dict[str, Any] | None:
    conn = get_conn()
    row = conn.execute("SELECT is_active FROM vehicles WHERE vehicle_id = ?", (vehicle_id,)).fetchone()
    if not row:
        conn.close()
        return None
    is_active = bool(row["is_active"])
    image_url = str(payload.get("image_url") or "")
    parts = {**DEFAULT_VEHICLE_PARTS, **(payload.get("parts") or {})}
    parts_json = json.dumps(parts)

    conn.execute(
        """
        UPDATE vehicles SET
            name = ?, vehicle_type = ?, fuel_transmission = ?, tyre_type = ?,
            tyre_condition = ?, winter_tyres = ?, abs_enabled = ?,
            traction_control = ?, awd_4wd = ?, image_url = ?, parts_json = ?
        WHERE vehicle_id = ?
        """,
        (
            payload["name"],
            payload["vehicle_type"],
            payload["fuel_transmission"],
            payload["tyre_type"],
            int(payload["tyre_condition"]),
            int(bool(payload["winter_tyres"])),
            int(bool(payload["abs_enabled"])),
            int(bool(payload["traction_control"])),
            int(bool(payload["awd_4wd"])),
            image_url,
            parts_json,
            vehicle_id,
        ),
    )
    if is_active:
        conn.execute(
            """
            UPDATE vehicle_profile SET
                name = ?, vehicle_type = ?, fuel_transmission = ?, tyre_type = ?,
                tyre_condition = ?, winter_tyres = ?, abs_enabled = ?,
                traction_control = ?, awd_4wd = ?, image_url = ?, parts_json = ?
            WHERE id = 1
            """,
            (
                payload["name"],
                payload["vehicle_type"],
                payload["fuel_transmission"],
                payload["tyre_type"],
                int(payload["tyre_condition"]),
                int(bool(payload["winter_tyres"])),
                int(bool(payload["abs_enabled"])),
                int(bool(payload["traction_control"])),
                int(bool(payload["awd_4wd"])),
                image_url,
                parts_json,
            ),
        )
    conn.commit()
    updated = _normalize_vehicle_row(
        dict(conn.execute("SELECT * FROM vehicles WHERE vehicle_id = ?", (vehicle_id,)).fetchone())
    )
    conn.close()
    log_activity("vehicle", f"Vehicle Updated: {payload['name']}", f"{payload['tyre_type']} tyres ({payload['tyre_condition']}%).")
    return updated


def create_vehicle(payload: dict[str, Any]) -> dict[str, Any]:
    now = int(time.time())
    vehicle_id = f"veh-{uuid.uuid4().hex[:8]}"
    image_url = str(payload.get("image_url") or "")
    parts = {**DEFAULT_VEHICLE_PARTS, **(payload.get("parts") or {})}
    parts_json = json.dumps(parts)
    conn = get_conn()
    conn.execute("UPDATE vehicles SET is_active = 0")
    conn.execute(
        """
        INSERT INTO vehicles (
            vehicle_id, name, vehicle_type, fuel_transmission, tyre_type,
            tyre_condition, winter_tyres, abs_enabled, traction_control, awd_4wd,
            image_url, parts_json, is_active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        """,
        (
            vehicle_id,
            payload["name"],
            payload["vehicle_type"],
            payload["fuel_transmission"],
            payload["tyre_type"],
            int(payload["tyre_condition"]),
            int(bool(payload["winter_tyres"])),
            int(bool(payload["abs_enabled"])),
            int(bool(payload["traction_control"])),
            int(bool(payload["awd_4wd"])),
            image_url,
            parts_json,
            now,
        ),
    )
    conn.commit()
    conn.close()
    return update_vehicle_profile(payload, vehicle_id=vehicle_id)


def activate_vehicle(vehicle_id: str) -> dict[str, Any] | None:
    conn = get_conn()
    row = conn.execute("SELECT * FROM vehicles WHERE vehicle_id = ?", (vehicle_id,)).fetchone()
    if not row:
        conn.close()
        return None
    conn.execute("UPDATE vehicles SET is_active = 0")
    conn.execute("UPDATE vehicles SET is_active = 1 WHERE vehicle_id = ?", (vehicle_id,))
    conn.commit()
    conn.close()
    return update_vehicle_profile(_normalize_vehicle_row(dict(row)), vehicle_id=vehicle_id)


def delete_vehicle(vehicle_id: str) -> bool:
    conn = get_conn()
    count = conn.execute("SELECT COUNT(*) FROM vehicles").fetchone()[0]
    if count <= 1:
        conn.close()
        return False
    row = conn.execute("SELECT is_active FROM vehicles WHERE vehicle_id = ?", (vehicle_id,)).fetchone()
    if not row:
        conn.close()
        return False
    conn.execute("DELETE FROM vehicles WHERE vehicle_id = ?", (vehicle_id,))
    if row["is_active"]:
        first = conn.execute("SELECT vehicle_id FROM vehicles LIMIT 1").fetchone()
        if first:
            conn.execute("UPDATE vehicles SET is_active = 1 WHERE vehicle_id = ?", (first["vehicle_id"],))
    conn.commit()
    conn.close()
    return True


# ---- Settings ----

def get_user_settings() -> dict[str, Any]:
    conn = get_conn()
    row = dict(conn.execute("SELECT * FROM user_settings WHERE id = 1").fetchone())
    conn.close()
    for key in (
        "notifications",
        "weather_alerts",
        "safety_recommendations",
        "simulation_default",
        "dark_mode",
        "high_contrast",
        "large_text",
        "screen_reader_hints",
    ):
        row[key] = bool(row.get(key, 0))
    raw_widgets = row.pop("dashboard_widgets_json", None)
    try:
        parsed = json.loads(raw_widgets) if raw_widgets else {}
    except Exception:
        parsed = {}
    row["dashboard_widgets"] = {**DEFAULT_DASHBOARD_WIDGETS, **parsed}
    return row


def update_user_settings(payload: dict[str, Any]) -> dict[str, Any]:
    widgets = payload.get("dashboard_widgets") or DEFAULT_DASHBOARD_WIDGETS
    conn = get_conn()
    conn.execute(
        """
        UPDATE user_settings SET
            full_name = ?, email = ?, notifications = ?, weather_alerts = ?,
            safety_recommendations = ?, default_mode = ?, units = ?, simulation_default = ?,
            dark_mode = ?, high_contrast = ?, large_text = ?, screen_reader_hints = ?,
            dashboard_widgets_json = ?
        WHERE id = 1
        """,
        (
            payload["full_name"],
            payload["email"],
            int(bool(payload["notifications"])),
            int(bool(payload["weather_alerts"])),
            int(bool(payload["safety_recommendations"])),
            payload["default_mode"],
            payload["units"],
            int(bool(payload["simulation_default"])),
            int(bool(payload.get("dark_mode", False))),
            int(bool(payload.get("high_contrast", False))),
            int(bool(payload.get("large_text", False))),
            int(bool(payload.get("screen_reader_hints", True))),
            json.dumps({**DEFAULT_DASHBOARD_WIDGETS, **widgets}),
        ),
    )
    conn.commit()
    conn.close()
    log_activity("settings", "Preferences Updated", f"Mode: {payload['default_mode']} • Units: {payload['units']}.")
    return get_user_settings()


def delete_hazard(hazard_id: str) -> bool:
    conn = get_conn()
    cur = conn.execute("DELETE FROM hazards WHERE hazard_id = ?", (hazard_id,))
    conn.execute("DELETE FROM hazard_comments WHERE hazard_id = ?", (hazard_id,))
    conn.commit()
    conn.close()
    return cur.rowcount > 0


def save_support_ticket(topic: str, message: str) -> dict[str, Any]:
    now = int(time.time())
    ticket_id = f"sup-{uuid.uuid4().hex[:10]}"
    conn = get_conn()
    conn.execute(
        "INSERT INTO support_tickets (ticket_id, topic, message, created_at) VALUES (?, ?, ?, ?)",
        (ticket_id, topic.strip(), message.strip(), now),
    )
    conn.commit()
    conn.close()
    log_activity("support", f"Support Ticket: {topic.strip()}", "Recorded in local support log.")
    return {"ticket_id": ticket_id, "topic": topic.strip(), "message": message.strip(), "created_at": now}


def list_support_tickets(limit: int = 10) -> list[dict[str, Any]]:
    conn = get_conn()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
    ]
    conn.close()
    return rows

"""Hybrid Random Forest + rule-based Winter Risk Assessment Engine."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from external_apis import haversine_km

MODEL_PATH = Path(__file__).resolve().parent.parent / "ml" / "winterway_rf.joblib"
_MODEL_BUNDLE: dict[str, Any] | None = None

SIMULATION_SCENARIOS = {
    "dense_fog_mountain": {
        "label": "Dense Fog Mountain Pass",
        "mode": "fog",
        "temp": 2.0,
        "feels_like": -1.0,
        "humidity": 96.0,
        "dew_point": 1.6,
        "vis_steps": [750, 260, 140, 95, 190, 580],
        "snow_steps": [0.0, 0.0, 0.2, 0.4, 0.0, 0.0],
        "wind": 14.0,
        "elev": 680.0,
    },
    "heavy_snow_ice": {
        "label": "Heavy Snow & Black Ice",
        "mode": "snow",
        "temp": -7.5,
        "feels_like": -12.0,
        "humidity": 88.0,
        "dew_point": -9.0,
        "vis_steps": [650, 520, 420, 360, 480, 620],
        "snow_steps": [1.5, 3.4, 5.2, 6.4, 4.1, 2.0],
        "wind": 28.0,
        "elev": 520.0,
    },
    "freezing_rain_bridge": {
        "label": "Freezing Rain Bridge Corridor",
        "mode": "combined",
        "temp": -1.5,
        "feels_like": -6.0,
        "humidity": 94.0,
        "dew_point": -2.0,
        "vis_steps": [800, 310, 220, 160, 260, 490],
        "snow_steps": [0.8, 1.8, 2.6, 3.4, 2.0, 1.0],
        "wind": 23.0,
        "elev": 340.0,
    },
}

CARGO_PRESETS = {
    "None": None,
    "Vaccines (2°C–8°C)": {"min_c": 2.0, "max_c": 8.0, "sensitivity": "Critical"},
    "Insulin (2°C–8°C)": {"min_c": 2.0, "max_c": 8.0, "sensitivity": "High"},
    "Dairy / Produce (0°C–4°C)": {"min_c": 0.0, "max_c": 4.0, "sensitivity": "Moderate"},
}


def _load_model() -> dict[str, Any] | None:
    global _MODEL_BUNDLE
    if _MODEL_BUNDLE is None and MODEL_PATH.exists():
        try:
            _MODEL_BUNDLE = joblib.load(MODEL_PATH)
        except Exception:
            _MODEL_BUNDLE = None
    return _MODEL_BUNDLE


def classify_weather_ml(weather: dict[str, Any]) -> str:
    """Predict hazard class via Random Forest with deterministic rule fallback."""
    bundle = _load_model()
    if bundle:
        try:
            features = bundle["features"]
            row = pd.DataFrame([{k: float(weather.get(k, 0.0)) for k in features}])
            return str(bundle["model"].predict(row)[0])
        except Exception:
            pass

    vis = float(weather.get("visibility_m", 5000))
    temp = float(weather.get("temperature_c", 5))
    snow = float(weather.get("snowfall_cm", 0))
    if vis < 400 and snow > 1.0:
        return "Multiple Adverse Conditions"
    if vis < 500:
        return "Reduced Visibility / Fog Risk"
    if snow >= 1.5:
        return "Snow Accumulation Risk"
    if temp <= 0.5:
        return "Potential Icing Conditions"
    return "Normal Conditions"


def score_to_tier(score: float) -> dict[str, str]:
    s = max(0, min(100, round(score)))
    if s <= 24:
        return {"category": "Low", "color": "#22C55E"}
    if s <= 49:
        return {"category": "Moderate", "color": "#EAB308"}
    if s <= 74:
        return {"category": "High", "color": "#F97316"}
    return {"category": "Severe", "color": "#EF4444"}


def compute_vehicle_risk(vehicle: dict[str, Any], weather: dict[str, Any], mode: str) -> tuple[float, str, str]:
    """Compute Vehicle Incompatibility Risk V (0-100) and compatibility status."""
    risk = 12.0
    temp = float(weather.get("temperature_c", 0.0))
    snow = float(weather.get("snowfall_cm", 0.0))
    vis = float(weather.get("visibility_m", 1000.0))

    tyre_type = str(vehicle.get("tyre_type", "All-Season")).lower()
    has_winter = bool(vehicle.get("winter_tyres", False)) or "winter" in tyre_type
    tyre_cond = int(vehicle.get("tyre_condition", 85))
    has_abs = bool(vehicle.get("abs_enabled", True))
    has_tc = bool(vehicle.get("traction_control", True))
    has_awd = bool(vehicle.get("awd_4wd", False))

    v_type = str(vehicle.get("vehicle_type", "Passenger Car")).lower()
    if not has_winter:
        risk += 34.0 if (snow > 0.5 or temp <= 2.0) else 12.0
    if "summer" in tyre_type:
        risk += 24.0 if temp <= 7.0 else 6.0
    if tyre_cond < 70:
        risk += (70 - tyre_cond) * 0.6
    if not has_abs:
        risk += 14.0
    if not has_tc:
        risk += 10.0
    if not has_awd and (snow >= 1.5 or (mode == "snow" and temp <= 1.0)):
        risk += 16.0
    if "two-wheeler" in v_type or "motorcycle" in v_type:
        risk += 28.0 if (temp <= 4.0 or snow > 0.2 or vis < 500) else 10.0
    elif "bus" in v_type or "truck" in v_type:
        if snow >= 1.0 or temp <= 0.5:
            risk += 12.0

    if vis < 300:
        risk += 12.0

    v_score = max(5.0, min(95.0, risk))
    if v_score <= 28:
        status = "Suitable"
        note = "Vehicle equipped with winter-ready tyres and stability systems."
    elif v_score <= 55:
        status = "Moderate"
        note = "Drive cautiously; check tyre tread and maintain safe following distance."
    else:
        status = "Limited"
        note = (
            "Recommended: fog lights, good tyres"
            if mode == "fog"
            else "Recommended: winter tyres & 4WD"
        )
    return round(v_score, 1), status, note


def compute_weather_risk(weather: dict[str, Any], mode: str) -> float:
    temp = float(weather.get("temperature_c", 2.0))
    vis = float(weather.get("visibility_m", 3000.0))
    hum = float(weather.get("humidity_pct", 70.0))
    dew = float(weather.get("dew_point_c", -2.0))
    snow = float(weather.get("snowfall_cm", 0.0))
    wind = float(weather.get("wind_speed_kmh", 12.0))

    fog_score = 0.0
    if vis < 150:
        fog_score += 75
    elif vis < 350:
        fog_score += 55
    elif vis < 1000:
        fog_score += 32
    elif vis < 2500:
        fog_score += 15
    if hum >= 90 and abs(temp - dew) <= 2.0:
        fog_score += 20

    snow_score = 0.0
    if temp <= -5:
        snow_score += 32
    elif temp <= 0.5:
        snow_score += 22
    elif temp <= 3.0:
        snow_score += 10
    snow_score += min(45.0, snow * 11.0)
    if wind >= 25:
        snow_score += min(20.0, (wind - 20) * 0.8)

    if mode == "fog":
        return min(100.0, max(10.0, fog_score * 0.8 + snow_score * 0.2))
    if mode == "snow":
        return min(100.0, max(10.0, snow_score * 0.8 + fog_score * 0.2))
    return min(100.0, max(10.0, 0.5 * fog_score + 0.5 * snow_score))


def simulated_weather_for_mode(
    mode: str, waypoint_idx: int, scenario: str | None = None
) -> dict[str, Any]:
    """Deterministic severe-weather presets matching named hackathon scenarios and Rabiyaa UI."""
    offsets = [-1, 0, 1, 2, 1, 0]
    delta = offsets[waypoint_idx % len(offsets)]

    if scenario and scenario in SIMULATION_SCENARIOS:
        sc = SIMULATION_SCENARIOS[scenario]
        return {
            "temperature_c": sc["temp"] + delta * 0.5,
            "feels_like_c": sc["feels_like"],
            "humidity_pct": sc["humidity"],
            "dew_point_c": sc["dew_point"],
            "visibility_m": float(sc["vis_steps"][waypoint_idx % len(sc["vis_steps"])]),
            "snowfall_cm": float(sc["snow_steps"][waypoint_idx % len(sc["snow_steps"])]),
            "precipitation_mm": 2.1 if sc["mode"] != "fog" else 0.3,
            "wind_speed_kmh": sc["wind"] + delta * 2.0,
            "elevation_m": sc["elev"] + delta * 90.0,
            "source": f"simulation:{scenario}",
        }

    if mode == "fog":
        return simulated_weather_for_mode(mode, waypoint_idx, "dense_fog_mountain")
    if mode == "snow":
        return simulated_weather_for_mode(mode, waypoint_idx, "heavy_snow_ice")
    return simulated_weather_for_mode(mode, waypoint_idx, "freezing_rain_bridge")


def _segment_advice(seg_score: int, wx: dict[str, Any], has_bridge: bool) -> str:
    vis = float(wx.get("visibility_m", 1000))
    temp = float(wx.get("temperature_c", 2))
    snow = float(wx.get("snowfall_cm", 0))
    if vis < 200:
        return "Dense fog (<200m): use low beams, reduce speed by 40%, avoid overtaking."
    if temp <= 0.5 and has_bridge:
        return "Bridge/overpass freezing corridor: watch for black ice and brake gently."
    if snow >= 2.5:
        return "Active snow accumulation: increase following distance to 6+ seconds."
    if seg_score >= 50:
        return "Elevated winter risk: maintain steady throttle and monitor WinterWatch alerts."
    return "Manageable winter conditions: proceed with standard seasonal precautions."


def build_predictive_alerts(
    waypoint_weather: list[dict[str, Any]],
    hazards: list[dict[str, Any]],
    blocking_hazards: list[dict[str, Any]],
    simulation: bool,
    mode: str,
) -> list[dict[str, Any]]:
    """Build dynamic deterioration alerts from hourly Open-Meteo forecasts and active hazards."""
    alerts: list[dict[str, Any]] = []

    for bh in blocking_hazards[:2]:
        alerts.append(
            {
                "title": f"Route Blocked: {bh['category']} near {bh['location_name']}",
                "detail": f"{bh['description']} ({bh['corroborations']} driver confirmations).",
                "level": "Severe",
                "type": "closure",
            }
        )

    if not simulation and waypoint_weather:
        hourly = waypoint_weather[len(waypoint_weather) // 2].get("hourly", [])
        if hourly:
            low_vis = [h for h in hourly[:18] if float(h.get("visibility_m", 5000)) < 500]
            if low_vis:
                t_label = low_vis[0]["time"].split("T")[-1]
                min_v = round(min(float(h["visibility_m"]) for h in low_vis))
                alerts.append(
                    {
                        "title": f"Visibility deterioration expected around {t_label}",
                        "detail": f"Open-Meteo hourly forecast indicates visibility dropping to {min_v} m.",
                        "level": "High" if min_v < 250 else "Moderate",
                        "type": "visibility",
                    }
                )
            snow_spikes = [h for h in hourly[:18] if float(h.get("snowfall_cm", 0)) >= 0.8]
            if snow_spikes:
                t_label = snow_spikes[0]["time"].split("T")[-1]
                peak_s = round(max(float(h["snowfall_cm"]) for h in snow_spikes), 1)
                alerts.append(
                    {
                        "title": f"Snowfall surge forecast starting {t_label}",
                        "detail": f"Peak hourly snowfall rate up to {peak_s} cm/hr along route corridor.",
                        "level": "High" if peak_s >= 2.0 else "Moderate",
                        "type": "snowfall",
                    }
                )
            freeze_windows = [
                h
                for h in hourly[:18]
                if float(h.get("temperature_c", 5)) <= 0.5 and float(h.get("humidity_pct", 0)) >= 82
            ]
            if freeze_windows:
                t_label = freeze_windows[0]["time"].split("T")[-1]
                min_t = round(min(float(h["temperature_c"]) for h in freeze_windows), 1)
                alerts.append(
                    {
                        "title": f"Freezing / black-ice window expected around {t_label}",
                        "detail": f"Temperatures dropping to {min_t}°C with high moisture on bridges and ramps.",
                        "level": "Moderate",
                        "type": "icing",
                    }
                )

    if not alerts:
        if simulation:
            if mode == "fog":
                alerts.append(
                    {
                        "title": "Dense fog corridor expected along river valley crossings",
                        "detail": "Visibility drops below 200 m in low-lying simulated segments.",
                        "level": "High",
                        "type": "visibility",
                    }
                )
            else:
                alerts.append(
                    {
                        "title": "Heavy snowfall & icy overpass window (next 6 hours)",
                        "detail": "Simulated winter corridor predicts accumulating snow and freezing bridge decks.",
                        "level": "High",
                        "type": "snowfall",
                    }
                )
        elif waypoint_weather:
            mid_wx = waypoint_weather[len(waypoint_weather) // 2]
            alerts.append(
                {
                    "title": f"Clear Corridor Outlook ({round(float(mid_wx.get('temperature_c', 0)), 1)}°C)",
                    "detail": f"Live Open-Meteo telemetry shows {round(float(mid_wx.get('visibility_m', 10000)))} m visibility and no active winter storm surge in the next 18 hours.",
                    "level": "Low",
                    "type": "advisory",
                }
            )

    for hz in hazards[:2]:
        if hz not in blocking_hazards:
            alerts.append(
                {
                    "title": f"WinterWatch: {hz['category']} at {hz['location_name']}",
                    "detail": hz["description"],
                    "level": hz["severity"],
                    "type": "community",
                }
            )

    return alerts[:6]


def assess_cold_chain(
    cargo_preset: str,
    insulation_type: str,
    segments: list[dict[str, Any]],
    duration_min: int,
    overall_score: int,
) -> dict[str, Any] | None:
    """Estimate thermal drift & spoilage risk for cold-chain cargo (Vaccines, Insulin, Dairy)."""
    spec = CARGO_PRESETS.get(cargo_preset)
    if not spec:
        return None

    avg_temp = sum(s["temperature_c"] for s in segments) / max(1, len(segments))
    min_vis = min(s["visibility_m"] for s in segments)

    # Fog/snow slowdown factor
    delay_factor = 1.0
    if min_vis < 200:
        delay_factor += 0.35
    elif min_vis < 500:
        delay_factor += 0.18
    if overall_score >= 60:
        delay_factor += 0.15
    est_delay_min = round(duration_min * (delay_factor - 1.0))

    insulation_mult = {
        "Active Reefer": 0.25,
        "Insulated Thermal Box": 0.55,
        "Standard Van": 1.0,
    }.get(insulation_type, 0.55)

    # Excursion risk when ambient is below cargo min_c or above cargo max_c
    excursion_deg = 0.0
    if avg_temp < spec["min_c"]:
        excursion_deg = spec["min_c"] - avg_temp
    elif avg_temp > spec["max_c"]:
        excursion_deg = avg_temp - spec["max_c"]

    spoilage_score = round(
        min(100.0, max(8.0, (excursion_deg * 9.0 + (est_delay_min / 6.0)) * insulation_mult))
    )
    tier = score_to_tier(spoilage_score)

    breach_risk = (
        f"Freeze excursion risk ({avg_temp:.1f}°C ambient vs {spec['min_c']}–{spec['max_c']}°C target)"
        if avg_temp < spec["min_c"]
        else f"Thermal safe band ({avg_temp:.1f}°C ambient)"
    )

    contingency = [
        f"Target cargo envelope: {spec['min_c']}°C to {spec['max_c']}°C ({cargo_preset}).",
        f"Estimated winter standstill/fog delay: +{est_delay_min} min.",
    ]
    if spoilage_score >= 50:
        contingency.append("Use phase-change thermal liners / active reefer pre-conditioning before dispatch.")
        contingency.append("Identify intermediate cold-storage hub along the corridor in case of highway standstill.")
    else:
        contingency.append("Current insulation maintains thermal buffer within acceptable safety margins.")

    return {
        "cargo_preset": cargo_preset,
        "insulation_type": insulation_type,
        "target_range": f"{spec['min_c']}°C – {spec['max_c']}°C",
        "spoilage_risk_score": spoilage_score,
        "spoilage_category": tier["category"],
        "estimated_delay_min": est_delay_min,
        "temp_breach_summary": breach_risk,
        "contingency_steps": contingency,
    }


def evaluate_departure_windows(
    route_coords: list[list[float]],
    waypoint_weather: list[dict[str, Any]],
    hazards: list[dict[str, Any]],
    vehicle: dict[str, Any],
    mode: str,
    simulation: bool,
    scenario: str | None = None,
    road_features: dict[str, Any] | None = None,
    historical: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Compare departure windows: Now (+0h), +4 hours, and +8 hours using hourly Open-Meteo data."""
    windows = []
    offsets = [0, 4, 8]
    for idx, hrs in enumerate(offsets):
        shifted_weather = []
        for wp in waypoint_weather:
            hourly = wp.get("hourly", [])
            if not simulation and hourly and hrs < len(hourly):
                h_pt = hourly[hrs]
                shifted_weather.append({**wp, **h_pt})
            else:
                # Deterministic progression for simulation mode (+4h eases or intensifies slightly)
                base_sim = simulated_weather_for_mode(mode, idx, scenario)
                if hrs == 4:
                    base_sim["visibility_m"] = round(base_sim["visibility_m"] * 1.35)
                    base_sim["snowfall_cm"] = round(max(0.0, base_sim["snowfall_cm"] * 0.7), 1)
                elif hrs == 8:
                    base_sim["visibility_m"] = round(base_sim["visibility_m"] * 2.1)
                    base_sim["snowfall_cm"] = round(max(0.0, base_sim["snowfall_cm"] * 0.35), 1)
                shifted_weather.append(base_sim)

        res = assess_route_full(
            route_coords=route_coords,
            waypoint_weather=shifted_weather,
            hazards=hazards,
            vehicle=vehicle,
            mode=mode,
            simulation=False if not simulation else False,  # evaluate shifted_weather directly
            scenario=scenario,
            road_features=road_features,
            historical=historical,
            include_windows=False,
        )
        rep = res["summary_weather"]
        windows.append(
            {
                "label": "Leave Now" if hrs == 0 else f"Delay +{hrs}h",
                "offset_hours": hrs,
                "risk_score": res["overall_risk_score"],
                "risk_category": res["risk_category"],
                "risk_color": res["risk_color"],
                "temperature_c": rep["temperature_c"],
                "visibility_m": rep["visibility_m"],
                "snowfall_cm": rep["snowfall_cm"],
                "recommended": False,
            }
        )

    best_idx = min(range(len(windows)), key=lambda i: windows[i]["risk_score"])
    windows[best_idx]["recommended"] = True
    return windows


def assess_route_full(
    route_coords: list[list[float]],
    waypoint_weather: list[dict[str, Any]],
    hazards: list[dict[str, Any]],
    vehicle: dict[str, Any],
    mode: str,
    simulation: bool,
    scenario: str | None = None,
    road_features: dict[str, Any] | None = None,
    historical: dict[str, Any] | None = None,
    include_windows: bool = True,
    departure_offset_minutes: int = 0,
) -> dict[str, Any]:
    """Produce segment-by-segment color-coded risk + weighted overall assessment + closure overrides."""
    mode = mode.lower()
    if mode not in ("fog", "snow", "combined"):
        mode = "combined"

    road_features = road_features or {"bridge_count": 2, "secondary_roads": 2, "unpaved_count": 0}
    historical = historical or {"freezing_ratio": 0.4}

    n_segments = max(4, min(6, len(waypoint_weather)))
    chunk = max(1, len(route_coords) // n_segments)
    segments: list[dict[str, Any]] = []

    w_scores: list[float] = []
    d_scores: list[float] = []
    v_scores: list[float] = []
    c_scores: list[float] = []
    ml_classes: list[str] = []
    blocking_hazards: list[dict[str, Any]] = []
    seen_blocking: set[str] = set()

    sev_weight = {"Low": 15.0, "Moderate": 35.0, "High": 60.0, "Severe": 85.0}
    bridge_bonus = min(14.0, float(road_features.get("bridge_count", 0)) * 2.2)
    secondary_bonus = min(10.0, float(road_features.get("secondary_roads", 0)) * 1.5)
    hist_bonus = min(12.0, float(historical.get("freezing_ratio", 0.3)) * 18.0)

    for i in range(n_segments):
        start_idx = i * chunk
        end_idx = len(route_coords) if i == n_segments - 1 else min(len(route_coords), (i + 1) * chunk + 1)
        seg_coords = route_coords[start_idx:end_idx]
        if len(seg_coords) < 2 and len(route_coords) >= 2:
            seg_coords = route_coords[-2:]

        mid_pt = seg_coords[len(seg_coords) // 2]
        if simulation:
            wx = simulated_weather_for_mode(mode, i, scenario)
            if departure_offset_minutes > 0:
                hrs = departure_offset_minutes / 60.0
                # Deterministic progression across hours (e.g. fog clearing or evening cooling)
                vis_factor = 1.0 + min(1.4, hrs * 0.14) if hrs <= 9 else 1.8
                snow_factor = max(0.3, 1.0 - hrs * 0.08)
                wx["visibility_m"] = round(wx["visibility_m"] * vis_factor)
                wx["snowfall_cm"] = round(max(0.0, wx["snowfall_cm"] * snow_factor), 1)
                wx["temperature_c"] = round(wx["temperature_c"] + (0.4 * min(4.0, hrs) if hrs <= 6 else -0.25 * (hrs - 6)), 1)
        else:
            base_wp = waypoint_weather[min(i, len(waypoint_weather) - 1)]
            hourly = base_wp.get("hourly", [])
            offset_idx = round(departure_offset_minutes / 60)
            if departure_offset_minutes > 0 and hourly and 0 < offset_idx < len(hourly):
                wx = {**base_wp, **hourly[offset_idx]}
            else:
                wx = base_wp

        w_val = compute_weather_risk(wx, mode)
        elev = float(wx.get("elevation_m", 150.0))
        d_val = min(
            95.0,
            14.0
            + (elev / 45.0)
            + bridge_bonus
            + secondary_bonus
            + hist_bonus
            + (8.0 if i in (2, 3) else 2.0),
        )
        v_val, _, _ = compute_vehicle_risk(vehicle, wx, mode)

        nearby_hazards = [
            hz
            for hz in hazards
            if haversine_km(mid_pt[0], mid_pt[1], float(hz["lat"]), float(hz["lng"])) <= 65.0
        ]
        # Severe Road Closure override check (within 12 km of any point on the segment polyline)
        for hz in hazards:
            is_closure = "closure" in hz["category"].lower()
            is_severe_verified = hz["severity"] == "Severe" and hz.get("verified")
            if not (is_closure or is_severe_verified):
                continue
            min_dist_km = min(
                (haversine_km(pt[0], pt[1], float(hz["lat"]), float(hz["lng"])) for pt in seg_coords),
                default=999.0,
            )
            if min_dist_km <= 12.0 and hz["hazard_id"] not in seen_blocking:
                seen_blocking.add(hz["hazard_id"])
                blocking_hazards.append(hz)

        if nearby_hazards:
            # Verified hazards carry slightly higher confidence weight than unverified ones
            weighted_h = [
                sev_weight.get(h["severity"], 40.0) * (1.08 if h.get("verified") else 0.92)
                for h in nearby_hazards
            ]
            c_val = min(95.0, max(weighted_h) + min(15.0, len(nearby_hazards) * 4.5))
        else:
            c_val = 20.0 if simulation else 12.0

        seg_score = round(min(100.0, 0.28 * w_val + 0.22 * d_val + 0.25 * v_val + 0.25 * c_val))
        tier = score_to_tier(seg_score)
        ml_label = classify_weather_ml(wx)
        has_bridge = road_features.get("bridge_count", 0) > 0 and i in (1, 2, 3)

        w_scores.append(w_val)
        d_scores.append(d_val)
        v_scores.append(v_val)
        c_scores.append(c_val)
        ml_classes.append(ml_label)

        segments.append(
            {
                "segment_index": i + 1,
                "coords": seg_coords,
                "risk_score": seg_score,
                "risk_category": tier["category"],
                "color": tier["color"],
                "ml_condition": ml_label,
                "temperature_c": round(float(wx["temperature_c"]), 1),
                "visibility_m": round(float(wx["visibility_m"])),
                "snowfall_cm": round(float(wx.get("snowfall_cm", 0.0)), 1),
                "wind_speed_kmh": round(float(wx.get("wind_speed_kmh", 0.0)), 1),
                "has_bridge": has_bridge,
                "advice": _segment_advice(seg_score, wx, has_bridge),
            }
        )

    avg_w = round(sum(w_scores) / len(w_scores), 1)
    avg_d = round(sum(d_scores) / len(d_scores), 1)
    avg_v = round(sum(v_scores) / len(v_scores), 1)
    avg_c = round(sum(c_scores) / len(c_scores), 1)

    mean_seg = sum(s["risk_score"] for s in segments) / len(segments)
    peak_seg = max(s["risk_score"] for s in segments)
    overall_score = round(min(100.0, 0.65 * mean_seg + 0.35 * peak_seg))

    route_blocked = any("closure" in bh["category"].lower() for bh in blocking_hazards)
    if route_blocked:
        overall_score = max(overall_score, 85)

    overall_tier = score_to_tier(overall_score)

    rep_wx = (
        simulated_weather_for_mode(mode, 2, scenario)
        if simulation
        else waypoint_weather[len(waypoint_weather) // 2]
    )
    _, compat_status, compat_note = compute_vehicle_risk(vehicle, rep_wx, mode)

    if simulation:
        confidence = "Medium"
        confidence_reason = (
            f"Simulated scenario ({SIMULATION_SCENARIOS.get(scenario or '', {}).get('label', mode.title())}) "
            f"+ Overpass road geometry"
        )
    elif all(w.get("source") == "open-meteo" for w in waypoint_weather):
        confidence = "High"
        confidence_reason = "Live Open-Meteo telemetry + Overpass road features + verified WinterWatch reports"
    else:
        confidence = "Medium"
        confidence_reason = "Based on forecast + cached weather fallback"

    recommendations = build_recommendations(mode, overall_score, rep_wx, vehicle, compat_status, route_blocked)
    predictive_alerts = build_predictive_alerts(waypoint_weather, hazards, blocking_hazards, simulation, mode)

    departure_windows = (
        evaluate_departure_windows(
            route_coords=route_coords,
            waypoint_weather=waypoint_weather,
            hazards=hazards,
            vehicle=vehicle,
            mode=mode,
            simulation=simulation,
            scenario=scenario,
            road_features=road_features,
            historical=historical,
        )
        if include_windows
        else []
    )

    return {
        "overall_risk_score": overall_score,
        "risk_category": overall_tier["category"],
        "risk_color": overall_tier["color"],
        "route_blocked": route_blocked,
        "blocking_hazards": blocking_hazards,
        "vehicle_compatibility": compat_status,
        "vehicle_note": compat_note,
        "data_confidence": confidence,
        "confidence_reason": confidence_reason,
        "road_features": road_features,
        "historical_summary": historical,
        "weighted_breakdown": {
            "weather_risk": round(avg_w),
            "route_risk": round(avg_d),
            "vehicle_risk": round(avg_v),
            "community_risk": round(avg_c),
            "weights": {"w1": 0.28, "w2": 0.22, "w3": 0.25, "w4": 0.25},
        },
        "summary_weather": {
            "temperature_c": round(float(rep_wx["temperature_c"]), 1),
            "feels_like_c": round(float(rep_wx.get("feels_like_c", rep_wx["temperature_c"] - 2)), 1),
            "visibility_m": round(float(rep_wx["visibility_m"])),
            "humidity_pct": round(float(rep_wx["humidity_pct"])),
            "snowfall_cm": round(float(rep_wx.get("snowfall_cm", 0.0)), 1),
            "wind_speed_kmh": round(float(rep_wx.get("wind_speed_kmh", 0.0)), 1),
            "ml_classification": ml_classes[len(ml_classes) // 2],
        },
        "segments": segments,
        "recommendations": recommendations,
        "predictive_alerts": predictive_alerts,
        "departure_windows": departure_windows,
        "snow_checklist": [
            {"label": "Check tyre condition & winter tread depth", "recommended": True},
            {"label": "Keep fuel tank above 50% capacity", "recommended": True},
            {"label": "Pack emergency kit, flashlight & extra warm clothing", "recommended": True},
            {"label": "Verify windshield washer fluid (freeze-resistant)", "recommended": True},
            {"label": "Charge phone & carry portable power bank", "recommended": True},
        ],
    }


def build_recommendations(
    mode: str,
    score: int,
    wx: dict[str, Any],
    vehicle: dict[str, Any],
    compat_status: str,
    route_blocked: bool = False,
) -> dict[str, Any]:
    tips: list[str] = []
    if route_blocked:
        tips.append("CRITICAL: Reported road closure on corridor — select an alternative route or delay travel.")

    if not vehicle.get("winter_tyres") or compat_status == "Limited":
        tips.append("Use winter tyres or chains for this route")
    else:
        tips.append("Winter tyres verified — maintain conservative braking margins")

    tips.append("Keep fuel tank above 50% in case of weather standstills")

    if float(wx.get("visibility_m", 1000)) < 400 or mode in ("fog", "combined"):
        tips.append("Drive slower in fog and use low-beam / fog lights")
    if float(wx.get("temperature_c", 5)) <= 0.5 or mode in ("snow", "combined"):
        tips.append("Watch for black ice on bridges, ramps, and shaded bends")

    tips.append("Check WinterWatch community alerts for road closures before departure")

    if route_blocked:
        banner = "ROUTE BLOCKED: Official/verified road closure reported along this route — detour recommended."
    elif float(wx.get("visibility_m", 1000)) < 200 or score >= 75:
        banner = "Avoid travel if visibility is below 100 m or consider delaying departure."
    elif score >= 50:
        banner = "High winter risk detected — reduce speed and monitor live alerts."
    else:
        banner = "Conditions manageable with standard winter driving precautions."

    return {"items": tips, "highlight_banner": banner}

"""Async external API clients for Nominatim, Dijkstra/OSRM, Open-Meteo (Weather, Archive, Flood),
USGS Earthquakes, NASA EONET, GDACS, Overpass POIs, and Wikipedia/NHTSA Vehicle Lookup."""

from __future__ import annotations

import asyncio
import datetime as dt
import math
import re
from typing import Any

import httpx

import routing_dijkstra

CITY_COORDS: dict[str, tuple[float, float]] = {
    "delhi": (28.6139, 77.2090),
    "new delhi": (28.6139, 77.2090),
    "shimla": (31.1048, 77.1734),
    "manali": (32.2432, 77.1892),
    "chandigarh": (30.7333, 76.7794),
    "dehradun": (30.3165, 78.0322),
    "mussoorie": (30.4598, 78.0644),
    "nainital": (29.3919, 79.4542),
    "srinagar": (34.0837, 74.7973),
    "leh": (34.1526, 77.5771),
    "gulmarg": (34.0484, 74.3805),
    "kullu": (31.9579, 77.1095),
    "dharamshala": (32.2190, 76.3234),
    "amritsar": (31.6340, 74.8723),
    "agra": (27.1767, 78.0081),
    "lucknow": (26.8467, 80.9462),
    "kanpur": (26.4499, 80.3319),
    "varanasi": (25.3176, 82.9739),
    "patna": (25.5941, 85.1376),
    "jaipur": (26.9124, 75.7873),
    "haridwar": (29.9457, 78.1642),
    "rishikesh": (30.0869, 78.2676),
    "gangtok": (27.3314, 88.6138),
    "darjeeling": (27.0410, 88.2663),
    "shillong": (25.5788, 91.8933),
    "guwahati": (26.1445, 91.7362),
    "mumbai": (19.0760, 72.8777),
    "pune": (18.5204, 73.8567),
    "bengaluru": (12.9716, 77.5946),
    "kolkata": (22.5726, 88.3639),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
}

WMO_CODE_MAP: dict[int, str] = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    56: "Freezing Drizzle",
    57: "Dense Freezing Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    66: "Light Freezing Rain",
    67: "Heavy Freezing Rain",
    71: "Light Snowfall",
    73: "Moderate Snowfall",
    75: "Heavy Snowfall",
    77: "Snow Grains",
    80: "Rain Showers",
    81: "Moderate Rain Showers",
    82: "Violent Rain Showers",
    85: "Light Snow Showers",
    86: "Heavy Snow Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Hail",
    99: "Severe Thunderstorm with Hail",
}


def wmo_code_to_condition(
    code: int | None,
    snowfall_cm: float = 0.0,
    visibility_m: float = 10000.0,
) -> str:
    if code is not None and int(code) in WMO_CODE_MAP:
        label = WMO_CODE_MAP[int(code)]
        if int(code) in (0, 1, 2, 3) and visibility_m < 500:
            return "Dense Fog" if visibility_m < 200 else "Fog / Mist"
        return label
    if snowfall_cm > 0.2:
        return "Snowfall"
    if visibility_m < 500:
        return "Fog"
    return "Clear / Partly Cloudy"


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


async def geocode_place(query: str) -> dict[str, Any]:
    """Resolve a city/address string or 'lat,lng' string to coordinates."""
    cleaned = query.strip()
    if "," in cleaned:
        parts = [p.strip() for p in cleaned.split(",")]
        if len(parts) == 2:
            try:
                lat_v, lng_v = float(parts[0]), float(parts[1])
                if -90 <= lat_v <= 90 and -180 <= lng_v <= 180:
                    return {"name": f"GPS ({lat_v:.3f}, {lng_v:.3f})", "lat": lat_v, "lng": lng_v, "source": "gps"}
            except ValueError:
                pass

    lower = cleaned.lower()
    if lower in CITY_COORDS:
        lat, lng = CITY_COORDS[lower]
        return {"name": cleaned, "lat": lat, "lng": lng, "source": "cache"}

    # Try exact Nominatim lookup first for full address precision
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "json", "limit": 1},
                headers={"User-Agent": "WinterWay/2.0 (safety-assistant)"},
            )
            if resp.status_code == 200:
                items = resp.json()
                if items:
                    return {
                        "name": cleaned,
                        "lat": float(items[0]["lat"]),
                        "lng": float(items[0]["lon"]),
                        "source": "nominatim",
                    }
    except Exception:
        pass

    for city, (lat, lng) in CITY_COORDS.items():
        if city in lower:
            return {"name": cleaned, "lat": lat, "lng": lng, "source": "cache"}

    return {"name": cleaned, "lat": 28.6139, "lng": 77.2090, "source": "fallback"}


def downsample_coords(coords: list[list[float]], count: int = 6) -> list[tuple[float, float]]:
    """Sample `count` evenly spaced [lat, lng] points from a polyline."""
    if not coords:
        return []
    if len(coords) <= count:
        return [(c[0], c[1]) for c in coords]
    indices = [round(i * (len(coords) - 1) / (count - 1)) for i in range(count)]
    return [(coords[idx][0], coords[idx][1]) for idx in indices]


async def fetch_dijkstra_routes(
    origin: tuple[float, float],
    dest: tuple[float, float],
    hazards: list[dict[str, Any]] | None = None,
    desired_count: int = 3,
) -> dict[str, Any]:
    """Compute real road-network routes via Dijkstra's algorithm (never straight lines)."""
    return await routing_dijkstra.find_dijkstra_routes(
        origin=origin,
        dest=dest,
        hazards=hazards,
        desired_count=desired_count,
    )


async def fetch_osrm_routes(
    origin: tuple[float, float], dest: tuple[float, float]
) -> list[dict[str, Any]]:
    """Backward-compatible wrapper returning real Dijkstra road-graph routes."""
    res = await fetch_dijkstra_routes(origin, dest, hazards=None, desired_count=3)
    return res["routes"]


def _parse_hourly_block(hourly: dict[str, Any], elevation: float) -> list[dict[str, Any]]:
    times = hourly.get("time", [])
    temps = hourly.get("temperature_2m", [])
    app = hourly.get("apparent_temperature", [])
    hums = hourly.get("relative_humidity_2m", [])
    dews = hourly.get("dew_point_2m", [])
    vis_list = hourly.get("visibility", [])
    snows = hourly.get("snowfall", [])
    precips = hourly.get("precipitation", [])
    winds = hourly.get("wind_speed_10m", [])
    codes = hourly.get("weather_code", [])

    out: list[dict[str, Any]] = []
    for i in range(min(36, len(times))):
        t = float(temps[i]) if i < len(temps) and temps[i] is not None else 0.0
        vis_v = float(vis_list[i]) if i < len(vis_list) and vis_list[i] is not None else 10000.0
        snow_v = float(snows[i]) if i < len(snows) and snows[i] is not None else 0.0
        code_v = int(codes[i]) if i < len(codes) and codes[i] is not None else None
        out.append(
            {
                "time": times[i],
                "temperature_c": t,
                "feels_like_c": float(app[i]) if i < len(app) and app[i] is not None else t,
                "humidity_pct": float(hums[i]) if i < len(hums) and hums[i] is not None else 60.0,
                "dew_point_c": float(dews[i]) if i < len(dews) and dews[i] is not None else t - 3.0,
                "visibility_m": vis_v,
                "snowfall_cm": snow_v,
                "precipitation_mm": float(precips[i]) if i < len(precips) and precips[i] is not None else 0.0,
                "wind_speed_kmh": float(winds[i]) if i < len(winds) and winds[i] is not None else 8.0,
                "weather_code": code_v,
                "condition": wmo_code_to_condition(code_v, snow_v, vis_v),
                "elevation_m": elevation,
            }
        )
    return out


async def fetch_point_weather(lat: float, lng: float) -> dict[str, Any]:
    """Fetch live weather, hourly forecast (next 36h), and 7-day forecast from Open-Meteo."""
    params = {
        "latitude": round(lat, 4),
        "longitude": round(lng, 4),
        "current": (
            "temperature_2m,apparent_temperature,relative_humidity_2m,"
            "dew_point_2m,precipitation,snowfall,wind_speed_10m,visibility,weather_code"
        ),
        "hourly": (
            "temperature_2m,apparent_temperature,relative_humidity_2m,"
            "dew_point_2m,visibility,snowfall,precipitation,wind_speed_10m,weather_code"
        ),
        "daily": "temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_sum,wind_speed_10m_max,weather_code",
        "forecast_days": 7,
        "timezone": "auto",
    }
    for attempt_timeout in (6.5, 9.5):
        try:
            async with httpx.AsyncClient(timeout=attempt_timeout) as client:
                resp = await client.get("https://api.open-meteo.com/v1/forecast", params=params)
                if resp.status_code == 200:
                    data = resp.json()
                    cur = data.get("current", {})
                    daily = data.get("daily", {})
                    elev = float(data.get("elevation", 120.0))
                    hourly_series = _parse_hourly_block(data.get("hourly", {}), elev)
                    temp_v = float(cur.get("temperature_2m", 0.0))
                    vis_v = float(cur.get("visibility", 10000.0))
                    snow_v = float(cur.get("snowfall", 0.0))
                    w_code = int(cur.get("weather_code", 0))
                    return {
                        "lat": lat,
                        "lng": lng,
                        "temperature_c": temp_v,
                        "feels_like_c": float(cur.get("apparent_temperature", temp_v)),
                        "humidity_pct": float(cur.get("relative_humidity_2m", 60.0)),
                        "dew_point_c": float(cur.get("dew_point_2m", temp_v - 3.0)),
                        "visibility_m": vis_v,
                        "snowfall_cm": snow_v,
                        "precipitation_mm": float(cur.get("precipitation", 0.0)),
                        "wind_speed_kmh": float(cur.get("wind_speed_10m", 8.0)),
                        "elevation_m": elev,
                        "weather_code": w_code,
                        "condition": wmo_code_to_condition(w_code, snow_v, vis_v),
                        "observed_at": cur.get("time"),
                        "timezone": data.get("timezone", "auto"),
                        "daily": daily,
                        "hourly": hourly_series,
                        "source": "open-meteo",
                    }
        except Exception:
            continue

    raise RuntimeError(f"Live Open-Meteo telemetry temporarily unreachable for ({lat:.4f}, {lng:.4f})")


async def fetch_route_weather(waypoints: list[tuple[float, float]]) -> list[dict[str, Any]]:
    tasks = [fetch_point_weather(lat, lng) for lat, lng in waypoints]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    valid: list[dict[str, Any]] = [r for r in results if isinstance(r, dict)]
    if valid:
        # If one waypoint timed out, reuse nearest valid live Open-Meteo waypoint rather than fake winter data
        out: list[dict[str, Any]] = []
        for idx, r in enumerate(results):
            if isinstance(r, dict):
                out.append(r)
            else:
                out.append({**valid[min(idx, len(valid) - 1)], "lat": waypoints[idx][0], "lng": waypoints[idx][1]})
        return out
    raise RuntimeError("Live Open-Meteo route weather feed unreachable.")


async def fetch_historical_corridor_summary(lat: float, lng: float) -> dict[str, Any]:
    """Query free Open-Meteo Historical Archive for recent 30-day freeze/snow frequency."""
    end_d = dt.date.today() - dt.timedelta(days=2)
    start_d = end_d - dt.timedelta(days=30)
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(
                "https://archive-api.open-meteo.com/v1/archive",
                params={
                    "latitude": round(lat, 4),
                    "longitude": round(lng, 4),
                    "start_date": start_d.isoformat(),
                    "end_date": end_d.isoformat(),
                    "daily": "temperature_2m_min,snowfall_sum",
                    "timezone": "auto",
                },
            )
            if resp.status_code == 200:
                daily = resp.json().get("daily", {})
                mins = [x for x in daily.get("temperature_2m_min", []) if x is not None]
                snows = [x for x in daily.get("snowfall_sum", []) if x is not None]
                if mins:
                    freezing_days = sum(1 for t in mins if t <= 0.0)
                    snow_days = sum(1 for s in snows if s >= 0.5)
                    return {
                        "days_sampled": len(mins),
                        "freezing_days": freezing_days,
                        "snow_days": snow_days,
                        "freezing_ratio": round(freezing_days / len(mins), 2),
                        "source": "open-meteo-archive",
                    }
    except Exception:
        pass

    return {
        "days_sampled": 0,
        "freezing_days": 0,
        "snow_days": 0,
        "freezing_ratio": 0.0,
        "source": "unavailable",
    }


async def fetch_route_road_features(waypoints: list[tuple[float, float]]) -> dict[str, Any]:
    """Query Overpass API near route midpoint for bridges, road class, and surfaces."""
    if not waypoints:
        return {"bridge_count": 0, "secondary_roads": 0, "unpaved_count": 0, "dominant_class": "highway", "source": "unavailable"}

    mid = waypoints[len(waypoints) // 2]
    query = f"""
    [out:json][timeout:6];
    (
      way["highway"]["bridge"="yes"](around:12000,{mid[0]},{mid[1]});
      way["highway"~"motorway|trunk|primary|secondary|tertiary"](around:5000,{mid[0]},{mid[1]});
    );
    out tags 40;
    """
    for endpoint in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                resp = await client.post(endpoint, data={"data": query})
                if resp.status_code == 200:
                    elements = resp.json().get("elements", [])
                    bridges = 0
                    secondary = 0
                    unpaved = 0
                    classes: dict[str, int] = {}
                    for el in elements:
                        tags = el.get("tags", {})
                        if tags.get("bridge") == "yes":
                            bridges += 1
                        hw = tags.get("highway", "")
                        if hw:
                            classes[hw] = classes.get(hw, 0) + 1
                        if hw in ("secondary", "tertiary", "unclassified"):
                            secondary += 1
                        if tags.get("surface") in ("gravel", "unpaved", "dirt", "compacted"):
                            unpaved += 1
                    dominant = max(classes.items(), key=lambda x: x[1])[0] if classes else "primary"
                    return {
                        "bridge_count": bridges,
                        "secondary_roads": secondary,
                        "unpaved_count": unpaved,
                        "dominant_class": dominant,
                        "source": "overpass",
                    }
        except Exception:
            continue

    return {
        "bridge_count": 0,
        "secondary_roads": 0,
        "unpaved_count": 0,
        "dominant_class": "highway",
        "source": "unavailable",
    }


async def fetch_natural_disasters(
    lat: float,
    lng: float,
    radius_km: int = 500,
    live_weather: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Fetch real-time and forecasted natural disaster data from USGS, NASA EONET, GDACS, and Open-Meteo Flood."""

    async def _usgs_earthquakes() -> list[dict[str, Any]]:
        try:
            async with httpx.AsyncClient(timeout=6.5) as client:
                resp = await client.get(
                    "https://earthquake.usgs.gov/fdsnws/event/1/query",
                    params={
                        "format": "geojson",
                        "latitude": round(lat, 4),
                        "longitude": round(lng, 4),
                        "maxradiuskm": radius_km,
                        "minmagnitude": 2.5,
                        "limit": 8,
                        "orderby": "time",
                    },
                )
                if resp.status_code == 200:
                    feats = resp.json().get("features", [])
                    out = []
                    for f in feats:
                        props = f.get("properties", {})
                        coords = (f.get("geometry") or {}).get("coordinates") or [lng, lat, 0]
                        ev_lng, ev_lat = float(coords[0]), float(coords[1])
                        mag = float(props.get("mag") or 0.0)
                        sev = "Severe" if mag >= 5.5 else ("High" if mag >= 4.5 else ("Moderate" if mag >= 3.5 else "Low"))
                        ts_ms = props.get("time") or 0
                        ev_time = dt.datetime.fromtimestamp(ts_ms / 1000.0, tz=dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
                        out.append(
                            {
                                "id": f"usgs-{f.get('id')}",
                                "category": "Earthquake",
                                "title": f"M{mag:.1f} Earthquake — {props.get('place') or 'Nearby Region'}",
                                "detail": f"Magnitude {mag:.1f} seismic event detected {round(haversine_km(lat, lng, ev_lat, ev_lng), 1)} km away at {ev_time}.",
                                "severity": sev,
                                "lat": ev_lat,
                                "lng": ev_lng,
                                "distance_km": round(haversine_km(lat, lng, ev_lat, ev_lng), 1),
                                "time": ev_time,
                                "status": "Observed (Live)",
                                "source": "USGS Earthquake Hazards",
                                "url": props.get("url"),
                            }
                        )
                    return out
        except Exception:
            pass
        return []

    async def _nasa_eonet() -> list[dict[str, Any]]:
        try:
            async with httpx.AsyncClient(timeout=7.0) as client:
                resp = await client.get(
                    "https://eonet.gsfc.nasa.gov/api/v3/events",
                    params={"status": "open", "limit": 60},
                )
                if resp.status_code == 200:
                    events = resp.json().get("events", [])
                    out = []
                    for ev in events:
                        geoms = ev.get("geometry") or []
                        if not geoms:
                            continue
                        g = geoms[-1]
                        coords = g.get("coordinates") or []
                        if len(coords) < 2 or not isinstance(coords[0], (int, float)):
                            continue
                        ev_lng, ev_lat = float(coords[0]), float(coords[1])
                        dist_km = round(haversine_km(lat, lng, ev_lat, ev_lng), 1)
                        if dist_km <= max(radius_km, 900):
                            cats = ", ".join(c.get("title", "Natural Event") for c in ev.get("categories", [])) or "Natural Event"
                            sev = "Severe" if any(k in cats.lower() for k in ("storm", "cyclone", "volcano", "flood")) else "High"
                            out.append(
                                {
                                    "id": f"eonet-{ev.get('id')}",
                                    "category": cats,
                                    "title": ev.get("title") or cats,
                                    "detail": f"Active NASA EONET {cats} event ({dist_km} km from selected area, updated {str(g.get('date', ''))[:10]}).",
                                    "severity": sev,
                                    "lat": ev_lat,
                                    "lng": ev_lng,
                                    "distance_km": dist_km,
                                    "time": str(g.get("date", ""))[:16].replace("T", " "),
                                    "status": "Active (Satellite)",
                                    "source": "NASA EONET v3",
                                    "url": ev.get("link"),
                                }
                            )
                    return sorted(out, key=lambda x: x["distance_km"])[:6]
        except Exception:
            pass
        return []

    async def _gdacs_events() -> list[dict[str, Any]]:
        try:
            async with httpx.AsyncClient(timeout=5.5) as client:
                resp = await client.get(
                    "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH",
                    params={"eventlist": "EQ,TC,FL,VO,DR,WF", "alertlevel": "Orange;Red"},
                    headers={"Accept": "application/json"},
                )
                if resp.status_code == 200:
                    feats = resp.json().get("features", [])
                    out = []
                    for f in feats:
                        props = f.get("properties", {})
                        coords = (f.get("geometry") or {}).get("coordinates") or []
                        if len(coords) < 2:
                            continue
                        ev_lng, ev_lat = float(coords[0]), float(coords[1])
                        dist_km = round(haversine_km(lat, lng, ev_lat, ev_lng), 1)
                        if dist_km <= max(radius_km, 1000):
                            level = str(props.get("alertlevel", "Orange"))
                            out.append(
                                {
                                    "id": f"gdacs-{props.get('eventid')}",
                                    "category": str(props.get("eventtype", "Disaster")),
                                    "title": props.get("name") or props.get("eventname") or "GDACS Alert",
                                    "detail": props.get("description") or f"GDACS {level} disaster alert {dist_km} km away.",
                                    "severity": "Severe" if level.lower() == "red" else "High",
                                    "lat": ev_lat,
                                    "lng": ev_lng,
                                    "distance_km": dist_km,
                                    "time": str(props.get("fromdate", ""))[:16],
                                    "status": "Active (GDACS)",
                                    "source": "GDACS",
                                    "url": props.get("url", {}).get("report") if isinstance(props.get("url"), dict) else None,
                                }
                            )
                    return out[:5]
        except Exception:
            pass
        return []

    async def _flood_forecast() -> dict[str, Any]:
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                resp = await client.get(
                    "https://flood-api.open-meteo.com/v1/flood",
                    params={
                        "latitude": round(lat, 4),
                        "longitude": round(lng, 4),
                        "daily": "river_discharge,river_discharge_max,river_discharge_mean",
                        "forecast_days": 7,
                    },
                )
                if resp.status_code == 200:
                    d = resp.json().get("daily", {})
                    vals = [float(x) for x in (d.get("river_discharge") or []) if x is not None]
                    means = [float(x) for x in (d.get("river_discharge_mean") or []) if x is not None]
                    if vals:
                        peak = max(vals)
                        baseline = max(1.0, sum(means) / len(means)) if means else max(1.0, sum(vals) / len(vals))
                        ratio = peak / baseline
                        risk = "Severe" if ratio >= 3.0 else ("High" if ratio >= 2.0 else ("Moderate" if ratio >= 1.4 else "Low"))
                        return {
                            "available": True,
                            "current_discharge_m3s": round(vals[0], 2),
                            "peak_7d_discharge_m3s": round(peak, 2),
                            "flood_risk": risk,
                            "ratio_to_mean": round(ratio, 2),
                            "source": "Open-Meteo GloFAS Flood API",
                        }
        except Exception:
            pass
        return {"available": False, "flood_risk": "Unknown", "source": "unavailable"}

    eqs, eonet, gdacs, flood = await asyncio.gather(
        _usgs_earthquakes(), _nasa_eonet(), _gdacs_events(), _flood_forecast()
    )

    events: list[dict[str, Any]] = []
    events.extend(eqs)
    events.extend(eonet)
    events.extend(gdacs)

    if flood.get("available") and flood.get("flood_risk") in ("Moderate", "High", "Severe"):
        events.append(
            {
                "id": "glofas-flood-forecast",
                "category": "Flood Forecast",
                "title": f"Elevated River Discharge ({flood['flood_risk']} Flood Risk)",
                "detail": f"GloFAS 7-day peak river discharge {flood['peak_7d_discharge_m3s']} m³/s ({flood['ratio_to_mean']}x baseline).",
                "severity": flood["flood_risk"],
                "lat": lat,
                "lng": lng,
                "distance_km": 0.0,
                "time": "Next 7 Days (Forecast)",
                "status": "Forecasted",
                "source": "Open-Meteo GloFAS",
                "url": None,
            }
        )

    # Analyze live + forecasted meteorological hazards from Open-Meteo
    if live_weather:
        hourly = live_weather.get("hourly") or []
        daily = live_weather.get("daily") or {}
        vis_now = float(live_weather.get("visibility_m", 10000))
        temp_now = float(live_weather.get("temperature_c", 10))
        snow_now = float(live_weather.get("snowfall_cm", 0))
        wind_now = float(live_weather.get("wind_speed_kmh", 0))
        precip_now = float(live_weather.get("precipitation_mm", 0))

        if vis_now < 400:
            events.append(
                {
                    "id": "wx-fog-now",
                    "category": "Dense Fog",
                    "title": f"Active Dense Fog ({round(vis_now)} m visibility)",
                    "detail": f"Current Open-Meteo telemetry reports {round(vis_now)} m visibility at {temp_now:.1f}°C.",
                    "severity": "Severe" if vis_now < 150 else "High",
                    "lat": lat,
                    "lng": lng,
                    "distance_km": 0.0,
                    "time": "Current (Live)",
                    "status": "Observed (Live)",
                    "source": "Open-Meteo",
                    "url": None,
                }
            )
        if snow_now >= 1.0 or (temp_now <= 0.0 and precip_now >= 0.3):
            events.append(
                {
                    "id": "wx-snow-ice-now",
                    "category": "Snow / Freezing Hazard",
                    "title": f"Active Snow / Freezing Surface ({temp_now:.1f}°C, {snow_now:.1f} cm snow)",
                    "detail": "Sub-freezing road temperatures and active winter precipitation detected.",
                    "severity": "Severe" if snow_now >= 3.0 else "High",
                    "lat": lat,
                    "lng": lng,
                    "distance_km": 0.0,
                    "time": "Current (Live)",
                    "status": "Observed (Live)",
                    "source": "Open-Meteo",
                    "url": None,
                }
            )
        if wind_now >= 45.0:
            events.append(
                {
                    "id": "wx-wind-now",
                    "category": "High Wind Advisory",
                    "title": f"Strong Winds ({round(wind_now)} km/h)",
                    "detail": "High crosswinds capable of blowing snow, dust, or debris across highways.",
                    "severity": "High" if wind_now >= 60 else "Moderate",
                    "lat": lat,
                    "lng": lng,
                    "distance_km": 0.0,
                    "time": "Current (Live)",
                    "status": "Observed (Live)",
                    "source": "Open-Meteo",
                    "url": None,
                }
            )

        # Upcoming 36-hour forecast hazards
        low_vis_fc = [h for h in hourly[:36] if float(h.get("visibility_m", 10000)) < 500]
        if low_vis_fc and vis_now >= 400:
            events.append(
                {
                    "id": "wx-fog-fc",
                    "category": "Forecasted Dense Fog",
                    "title": f"Fog Expected Around {low_vis_fc[0]['time'].replace('T', ' ')}",
                    "detail": f"Hourly Open-Meteo forecast indicates visibility dropping to {round(min(float(h['visibility_m']) for h in low_vis_fc))} m.",
                    "severity": "High" if min(float(h["visibility_m"]) for h in low_vis_fc) < 200 else "Moderate",
                    "lat": lat,
                    "lng": lng,
                    "distance_km": 0.0,
                    "time": low_vis_fc[0]["time"].replace("T", " "),
                    "status": "Forecasted (36h)",
                    "source": "Open-Meteo Forecast",
                    "url": None,
                }
            )

        freeze_fc = [h for h in hourly[:36] if float(h.get("temperature_2m", h.get("temperature_c", 10))) <= 0.0]
        if freeze_fc and temp_now > 0.0:
            events.append(
                {
                    "id": "wx-freeze-fc",
                    "category": "Frost / Freezing Forecast",
                    "title": f"Sub-Zero Drop Forecast ({min(float(h.get('temperature_c', 0)) for h in freeze_fc):.1f}°C)",
                    "detail": f"Freezing conditions forecast around {freeze_fc[0]['time'].replace('T', ' ')}.",
                    "severity": "Moderate",
                    "lat": lat,
                    "lng": lng,
                    "distance_km": 0.0,
                    "time": freeze_fc[0]["time"].replace("T", " "),
                    "status": "Forecasted (36h)",
                    "source": "Open-Meteo Forecast",
                    "url": None,
                }
            )

        daily_precips = [float(x) for x in (daily.get("precipitation_sum") or []) if x is not None]
        daily_times = daily.get("time") or []
        for idx, p_sum in enumerate(daily_precips):
            if p_sum >= 25.0 and idx < len(daily_times):
                events.append(
                    {
                        "id": f"wx-rain-fc-{idx}",
                        "category": "Heavy Precipitation Forecast",
                        "title": f"Heavy Rain / Storm Forecast on {daily_times[idx]} ({p_sum:.1f} mm)",
                        "detail": "7-day Open-Meteo outlook warns of heavy precipitation and flash-runoff risk.",
                        "severity": "High" if p_sum >= 50 else "Moderate",
                        "lat": lat,
                        "lng": lng,
                        "distance_km": 0.0,
                        "time": daily_times[idx],
                        "status": "Forecasted (7d)",
                        "source": "Open-Meteo 7-Day",
                        "url": None,
                    }
                )
                break

    events.sort(key=lambda e: (e["distance_km"], 0 if e["severity"] == "Severe" else 1))
    return {
        "events": events,
        "flood": flood,
        "sources_checked": ["USGS Earthquakes", "NASA EONET v3", "GDACS", "Open-Meteo GloFAS Flood", "Open-Meteo Forecast"],
    }


async def _nominatim_nearby(
    query_term: str,
    lat: float,
    lng: float,
    kind_label: str,
    allowed_classes: set[str],
    allowed_types: set[str],
    limit: int = 8,
) -> list[dict[str, Any]]:
    """Bounded Nominatim lookup strictly filtered by OSM class/type (never returns bus stops as hospitals)."""
    delta = 0.20
    viewbox = f"{lng - delta},{lat + delta},{lng + delta},{lat - delta}"
    try:
        async with httpx.AsyncClient(timeout=7.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={
                    "q": query_term,
                    "format": "json",
                    "limit": limit * 2,
                    "bounded": 1,
                    "viewbox": viewbox,
                    "addressdetails": 1,
                },
                headers={"User-Agent": "WinterWay/2.0 (safety-assistant)"},
            )
            if resp.status_code == 200:
                items = resp.json()
                seen: set[str] = set()
                results: list[dict[str, Any]] = []
                for it in items:
                    el_lat = it.get("lat")
                    el_lng = it.get("lon")
                    if el_lat is None or el_lng is None:
                        continue
                    osm_class = str(it.get("class") or "").lower()
                    osm_type = str(it.get("type") or "").lower()
                    if osm_type in ("bus_stop", "platform", "stop_position", "station", "halt"):
                        continue
                    if allowed_classes and osm_class not in allowed_classes:
                        continue
                    if allowed_types and osm_type not in allowed_types:
                        continue
                    raw_name = (it.get("name") or "").strip()
                    if not raw_name:
                        raw_name = (it.get("display_name") or "").split(",")[0].strip()
                    if not raw_name:
                        continue
                    key = raw_name.lower()
                    if key in seen:
                        continue
                    seen.add(key)
                    dist = round(haversine_km(lat, lng, float(el_lat), float(el_lng)), 1)
                    results.append(
                        {
                            "name": raw_name,
                            "type": osm_type.replace("_", " ").title() if osm_type else kind_label,
                            "category": kind_label,
                            "distance_km": dist,
                            "lat": float(el_lat),
                            "lng": float(el_lng),
                            "phone": "112" if kind_label == "Hospital" else "",
                            "source": "nominatim",
                        }
                    )
                if results:
                    return sorted(results, key=lambda x: x["distance_km"])[:limit]
    except Exception:
        pass
    return []


async def fetch_nearby_emergency(lat: float, lng: float, radius_m: int = 12000) -> list[dict[str, Any]]:
    """Query Overpass API & strictly filtered Nominatim for real hospitals & clinics (excludes bus stops)."""
    query = f"""
    [out:json][timeout:7];
    (
      node["amenity"~"^(hospital|clinic)$"]["name"](around:{radius_m},{lat},{lng});
      way["amenity"~"^(hospital|clinic)$"]["name"](around:{radius_m},{lat},{lng});
      node["healthcare"~"^(hospital|clinic)$"]["name"](around:{radius_m},{lat},{lng});
      way["healthcare"~"^(hospital|clinic)$"]["name"](around:{radius_m},{lat},{lng});
    );
    out center 12;
    """
    for endpoint in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        try:
            async with httpx.AsyncClient(timeout=7.0) as client:
                resp = await client.post(endpoint, data={"data": query})
                if resp.status_code == 200:
                    elements = resp.json().get("elements", [])
                    results = []
                    seen: set[str] = set()
                    for el in elements[:16]:
                        tags = el.get("tags", {})
                        if tags.get("highway") or tags.get("public_transport") or tags.get("railway"):
                            continue
                        el_lat = el.get("lat") or el.get("center", {}).get("lat")
                        el_lng = el.get("lon") or el.get("center", {}).get("lon")
                        name = (tags.get("name") or "").strip()
                        if el_lat is None or el_lng is None or not name:
                            continue
                        if name.lower() in seen:
                            continue
                        seen.add(name.lower())
                        dist = round(haversine_km(lat, lng, float(el_lat), float(el_lng)), 1)
                        fac_type = (tags.get("amenity") or tags.get("healthcare") or "hospital").replace("_", " ").title()
                        results.append(
                            {
                                "name": name,
                                "type": fac_type,
                                "category": "hospital",
                                "distance_km": dist,
                                "lat": float(el_lat),
                                "lng": float(el_lng),
                                "phone": tags.get("phone") or tags.get("contact:phone") or "112",
                                "source": "overpass",
                            }
                        )
                    if results:
                        return sorted(results, key=lambda x: x["distance_km"])[:8]
        except Exception:
            continue

    return await _nominatim_nearby(
        "hospital",
        lat,
        lng,
        "Hospital",
        allowed_classes={"amenity", "healthcare"},
        allowed_types={"hospital", "clinic", "doctors"},
        limit=8,
    )


async def fetch_nearby_fuel_hubs(lat: float, lng: float, radius_m: int = 12000) -> list[dict[str, Any]]:
    """Query Overpass API & Nominatim for real fuel stations and EV charging hubs."""
    query = f"""
    [out:json][timeout:6];
    (
      node["amenity"="fuel"]["name"](around:{radius_m},{lat},{lng});
      way["amenity"="fuel"]["name"](around:{radius_m},{lat},{lng});
      node["amenity"="charging_station"](around:{radius_m},{lat},{lng});
    );
    out center 12;
    """
    for endpoint in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        try:
            async with httpx.AsyncClient(timeout=6.5) as client:
                resp = await client.post(endpoint, data={"data": query})
                if resp.status_code == 200:
                    elements = resp.json().get("elements", [])
                    results = []
                    seen: set[str] = set()
                    for el in elements[:14]:
                        tags = el.get("tags", {})
                        el_lat = el.get("lat") or el.get("center", {}).get("lat")
                        el_lng = el.get("lon") or el.get("center", {}).get("lon")
                        if el_lat is None or el_lng is None:
                            continue
                        kind = (tags.get("amenity") or "fuel").replace("_", " ").title()
                        brand = (tags.get("brand") or "").strip()
                        name = (tags.get("name") or brand or kind).strip()
                        if name.lower() in seen:
                            continue
                        seen.add(name.lower())
                        results.append(
                            {
                                "name": name,
                                "type": kind,
                                "category": "fuel",
                                "distance_km": round(haversine_km(lat, lng, float(el_lat), float(el_lng)), 1),
                                "lat": float(el_lat),
                                "lng": float(el_lng),
                                "source": "overpass",
                            }
                        )
                    if results:
                        return sorted(results, key=lambda x: x["distance_km"])[:8]
        except Exception:
            continue

    return await _nominatim_nearby(
        "petrol pump fuel station",
        lat,
        lng,
        "Fuel Station",
        allowed_classes={"amenity"},
        allowed_types={"fuel", "charging_station"},
        limit=8,
    )


async def fetch_nearby_winter_safe_places(lat: float, lng: float, radius_m: int = 15000) -> list[dict[str, Any]]:
    """Query Overpass API for real winter safe havens: shelters, rest areas, lodges/hotels, police & fire stations."""
    query = f"""
    [out:json][timeout:7];
    (
      node["amenity"~"^(shelter|police|fire_station|community_centre|social_facility)$"]["name"](around:{radius_m},{lat},{lng});
      way["amenity"~"^(shelter|police|fire_station|community_centre|social_facility)$"]["name"](around:{radius_m},{lat},{lng});
      node["highway"~"^(rest_area|services)$"](around:{radius_m},{lat},{lng});
      node["tourism"~"^(hotel|motel|guest_house|hostel)$"]["name"](around:{radius_m},{lat},{lng});
      way["tourism"~"^(hotel|motel|guest_house|hostel)$"]["name"](around:{radius_m},{lat},{lng});
    );
    out center 16;
    """
    for endpoint in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        try:
            async with httpx.AsyncClient(timeout=7.0) as client:
                resp = await client.post(endpoint, data={"data": query})
                if resp.status_code == 200:
                    elements = resp.json().get("elements", [])
                    results = []
                    seen: set[str] = set()
                    for el in elements[:20]:
                        tags = el.get("tags", {})
                        el_lat = el.get("lat") or el.get("center", {}).get("lat")
                        el_lng = el.get("lon") or el.get("center", {}).get("lon")
                        if el_lat is None or el_lng is None:
                            continue
                        raw_kind = tags.get("amenity") or tags.get("tourism") or tags.get("highway") or "Safe Haven"
                        kind_title = raw_kind.replace("_", " ").title()
                        name = (tags.get("name") or f"Highway {kind_title}").strip()
                        if name.lower() in seen:
                            continue
                        seen.add(name.lower())
                        dist = round(haversine_km(lat, lng, float(el_lat), float(el_lng)), 1)
                        # Safety suitability weight: official shelters, police/fire, highway services, and lodges
                        priority = 1.0
                        if raw_kind in ("shelter", "rest_area", "services", "police", "fire_station"):
                            priority = 0.72
                        elif raw_kind in ("hotel", "motel", "guest_house"):
                            priority = 0.85
                        safety_score = max(1, round(100 - min(80, dist * 4.5 * priority)))
                        results.append(
                            {
                                "name": name,
                                "type": f"Safe Haven ({kind_title})",
                                "category": "safe_place",
                                "distance_km": dist,
                                "lat": float(el_lat),
                                "lng": float(el_lng),
                                "safety_score": safety_score,
                                "reason": f"Verified {kind_title.lower()} {dist} km from your position — heated indoor / emergency shelter option.",
                                "source": "overpass",
                            }
                        )
                    if results:
                        return sorted(results, key=lambda x: (-x["safety_score"], x["distance_km"]))[:8]
        except Exception:
            continue

    police_res, hotel_res = await asyncio.gather(
        _nominatim_nearby(
            "police station",
            lat,
            lng,
            "Safe Haven (Police)",
            allowed_classes={"amenity"},
            allowed_types={"police", "fire_station"},
            limit=4,
        ),
        _nominatim_nearby(
            "hotel",
            lat,
            lng,
            "Safe Haven (Hotel)",
            allowed_classes={"tourism", "amenity"},
            allowed_types={"hotel", "guest_house", "motel", "shelter"},
            limit=5,
        ),
    )
    combined = []
    for item in police_res + hotel_res:
        dist = float(item.get("distance_km", 5.0))
        combined.append(
            {
                **item,
                "category": "safe_place",
                "safety_score": max(1, round(100 - min(80, dist * 4.0))),
                "reason": f"Verified {item['type'].lower()} {dist} km away — safe indoor / emergency shelter option.",
            }
        )
    return sorted(combined, key=lambda x: (-x["safety_score"], x["distance_km"]))[:8]


async def fetch_nearby_safe_havens(lat: float, lng: float, radius_m: int = 12000) -> list[dict[str, Any]]:
    """Combined fuel hubs + winter safe places (backward-compatible helper)."""
    fuel, safe_places = await asyncio.gather(
        fetch_nearby_fuel_hubs(lat, lng, radius_m=radius_m),
        fetch_nearby_winter_safe_places(lat, lng, radius_m=radius_m),
    )
    combined = fuel + safe_places
    return sorted(combined, key=lambda x: x["distance_km"])[:10]


async def lookup_vehicle_from_web(query: str) -> dict[str, Any]:
    """Search Wikipedia + NHTSA vPIC for any vehicle (car, SUV, truck, bus, EV) and auto-configure winter specs."""
    cleaned = query.strip()
    if not cleaned:
        raise ValueError("Vehicle search query is required.")

    wiki_title = ""
    wiki_extract = ""
    wiki_image = ""
    wiki_url = ""
    search_titles: list[str] = []

    async with httpx.AsyncClient(timeout=8.0, headers={"User-Agent": "WinterWay/2.0 (vehicle-analyzer)"}) as client:
        # 1. Wikipedia search to resolve exact model article
        try:
            s_resp = await client.get(
                "https://en.wikipedia.org/w/api.php",
                params={
                    "action": "query",
                    "list": "search",
                    "srsearch": f"{cleaned} vehicle OR car OR truck OR bus OR SUV",
                    "format": "json",
                    "srlimit": 5,
                },
            )
            if s_resp.status_code == 200:
                hits = s_resp.json().get("query", {}).get("search", [])
                search_titles = [h["title"] for h in hits if h.get("title")]
        except Exception:
            pass

        candidates = search_titles[:3] or [cleaned]
        for title in candidates:
            try:
                sum_resp = await client.get(
                    f"https://en.wikipedia.org/api/rest_v1/page/summary/{title.replace(' ', '_')}"
                )
                if sum_resp.status_code == 200:
                    data = sum_resp.json()
                    extract = (data.get("extract") or "").strip()
                    lower_ex = extract.lower()
                    if any(
                        kw in lower_ex
                        for kw in (
                            "car",
                            "suv",
                            "vehicle",
                            "crossover",
                            "sedan",
                            "hatchback",
                            "truck",
                            "bus",
                            "pickup",
                            "van",
                            "mpv",
                            "motorcycle",
                            "automobile",
                            "manufactured",
                            "electric",
                            "chassis",
                        )
                    ):
                        wiki_title = data.get("title") or title
                        wiki_extract = extract
                        wiki_image = (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get("source") or ""
                        wiki_url = ((data.get("content_urls") or {}).get("desktop") or {}).get("page") or ""
                        break
            except Exception:
                continue

        # Also query NHTSA vPIC if make matches (great for global cars/trucks/buses/SUVs)
        nhtsa_models: list[str] = []
        first_word = cleaned.split()[0]
        try:
            n_resp = await client.get(
                f"https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/{first_word}",
                params={"format": "json"},
            )
            if n_resp.status_code == 200:
                results = n_resp.json().get("Results", [])
                q_low = cleaned.lower()
                nhtsa_models = [
                    r.get("Model_Name", "")
                    for r in results
                    if r.get("Model_Name") and (r["Model_Name"].lower() in q_low or any(tok in r["Model_Name"].lower() for tok in q_low.split()[1:]))
                ][:5]
        except Exception:
            pass

    text_blob = f"{cleaned} {wiki_title} {wiki_extract}".lower()

    # Classify vehicle type & what it is built for
    if any(k in text_blob for k in ("bus", "coach", "transit", "minibus")):
        v_type = "Bus / Transit"
        built_for = "Commercial Passenger Transit & Highway Corridors"
        default_tyre = "All-Season"
        default_fuel = "Manual • Diesel"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("semi", "lorry", "freight", "heavy truck", "commercial truck", "tractor unit", "tipper")):
        v_type = "Truck / Commercial"
        built_for = "Heavy Cargo Hauling & Long-Distance Freight"
        default_tyre = "All-Terrain"
        default_fuel = "Manual • Diesel"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("pickup", "hilux", "f-150", "ranger", "d-max", "tacoma", "gladiator")):
        v_type = "Pickup / 4x4"
        built_for = "Utility Hauling, Rough Terrain & High-Clearance Passes"
        default_tyre = "All-Terrain"
        default_fuel = "Auto • Diesel"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("suv", "crossover", "off-road", "4x4", "thar", "fortuner", "harrier", "safari", "scorpio", "defender", "wrangler", "land cruiser")):
        v_type = "SUV"
        built_for = "Mixed Highway, Mountain Passes & Light Off-Road Conditions"
        default_tyre = "All-Season"
        default_fuel = "Auto • Diesel" if "diesel" in text_blob else "Auto • Petrol"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("mpv", "minivan", "van", "innova", "ertiga", "carnival", "sprinter")):
        v_type = "Van / MPV"
        built_for = "Multi-Passenger Family & Highway Touring"
        default_tyre = "All-Season"
        default_fuel = "Auto • Diesel" if "diesel" in text_blob else "Auto • Petrol"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("hatchback", "swift", "alto", "i20", "baleno", "polo", "golf", "civic hatchback", "tiago")):
        v_type = "Hatchback"
        built_for = "Urban Commuting & Paved City/Highway Roads"
        default_tyre = "All-Season"
        default_fuel = "Manual • Petrol"
        abs_def, tc_def = True, False
    elif any(k in text_blob for k in ("sedan", "saloon", "city", "verna", "camry", "accord", "octavia", "model 3", "dzire")):
        v_type = "Sedan"
        built_for = "Paved Highway Cruising & Urban Comfort"
        default_tyre = "All-Season"
        default_fuel = "Auto • Petrol"
        abs_def, tc_def = True, True
    elif any(k in text_blob for k in ("motorcycle", "motorbike", "scooter", "bike", "royal enfield", "ducati")):
        v_type = "Two-Wheeler"
        built_for = "Dry/Clear Two-Wheel Commuting (Not Recommended for Ice/Snow)"
        default_tyre = "Summer"
        default_fuel = "Manual • Petrol"
        abs_def, tc_def = True, False
    else:
        v_type = "Passenger Car"
        built_for = "General Paved Road & Daily Passenger Travel"
        default_tyre = "All-Season"
        default_fuel = "Auto • Petrol"
        abs_def, tc_def = True, True

    # Powertrain detection
    if any(k in text_blob for k in ("battery electric", "electric vehicle", "bev", "ev ", "tesla", "nexon.ev", "ioniq", "leaf")):
        fuel_tx = "Electric (EV)"
    elif "hybrid" in text_blob:
        fuel_tx = "Hybrid"
    elif "diesel" in text_blob:
        fuel_tx = "Auto • Diesel" if ("automatic" in text_blob or "suv" in v_type.lower()) else "Manual • Diesel"
    else:
        fuel_tx = default_fuel

    # Drivetrain detection
    awd_detected = any(
        k in text_blob
        for k in ("4x4", "4wd", "awd", "all-wheel drive", "four-wheel drive", "quattro", "xdrive", "4matic", "symmetrical awd", "allgrip")
    )
    if v_type in ("Pickup / 4x4",) and "2wd" not in text_blob:
        awd_detected = True

    if any(k in text_blob for k in ("winter", "snow", "arctic", "3pmsf")):
        default_tyre = "Winter / Snow Tyres (3PMSF)"

    # Split manufacturer & model cleanly
    year_match = re.match(r"^(19\d\d|20[0-3]\d)\s+(.+)$", cleaned)
    year_str = year_match.group(1) if year_match else ""
    name_body = (year_match.group(2) if year_match else (wiki_title or cleaned)).strip()
    tokens = name_body.split()
    manufacturer = tokens[0] if tokens else cleaned
    model = " ".join(tokens[1:]) if len(tokens) > 1 else v_type

    winter_summary = (
        f"{v_type} configured for {built_for}. "
        + (
            "AWD/4WD traction aids snow & steep-pass climbs; verify 3PMSF winter tyres before sub-zero routes."
            if awd_detected
            else "2WD drivetrain — pair with healthy tread/winter tyres and carry snow chains on mountain grades."
        )
    )
    if v_type == "Two-Wheeler":
        winter_summary = "Two-wheeler detected: high black-ice and low-visibility crash vulnerability; avoid snow/ice corridors."
    elif v_type in ("Bus / Transit", "Truck / Commercial"):
        winter_summary = f"{v_type} heavy wheelbase requires extended braking margins, ABS/retarder checks, and snow chains on gradients."

    return {
        "query": cleaned,
        "matched_title": wiki_title or cleaned,
        "manufacturer": manufacturer,
        "model": model,
        "year": year_str,
        "vehicle_type": v_type,
        "fuel_transmission": fuel_tx,
        "tyre_type": default_tyre,
        "tyre_condition": 85,
        "winter_tyres": "winter" in default_tyre.lower(),
        "abs_enabled": abs_def,
        "traction_control": tc_def,
        "awd_4wd": awd_detected,
        "image_url": wiki_image,
        "built_for": built_for,
        "winter_summary": winter_summary,
        "web_extract": wiki_extract[:450] if wiki_extract else "Matched via NHTSA / Vehicle Classification Engine.",
        "source_url": wiki_url,
        "nhtsa_matches": nhtsa_models,
        "source": "wikipedia+nhtsa" if (wiki_extract and nhtsa_models) else ("wikipedia" if wiki_extract else ("nhtsa" if nhtsa_models else "heuristic")),
    }

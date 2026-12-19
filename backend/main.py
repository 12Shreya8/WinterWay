"""WinterWay local FastAPI application (pure local stack, zero AWS dependencies, zero API keys)."""

from __future__ import annotations

import asyncio
import datetime as dt
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Header, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import external_apis
import pdf_report
import risk_engine
import storage


@asynccontextmanager
async def lifespan(_app: FastAPI):
    storage.init_db()
    yield


app = FastAPI(title="WinterWay API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(storage.UPLOADS_DIR)), name="uploads")

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"
FRONTEND_ASSETS = FRONTEND_DIST / "assets"
if FRONTEND_ASSETS.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_ASSETS)), name="frontend-assets")

STATIC_INDEX = Path(__file__).resolve().parent / "static" / "index.html"


@app.get("/", include_in_schema=False)
def serve_web_app() -> FileResponse:
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index)
    return FileResponse(STATIC_INDEX)


class AuthRegisterRequest(BaseModel):
    full_name: str = Field(min_length=1)
    email: str = Field(min_length=3)
    password: str = Field(min_length=4)


class AuthLoginRequest(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=1)


class RouteAssessRequest(BaseModel):
    origin: str = Field(default="Delhi")
    destination: str = Field(default="Shimla")
    travel_date: str = Field(default="Dec 18, 2026")
    travel_mode: str = Field(default="Car")
    assessment_mode: str = Field(default="combined")
    simulation: bool = Field(default=False)
    scenario: str | None = Field(default=None)
    cargo_preset: str = Field(default="None")
    insulation_type: str = Field(default="Insulated Thermal Box")
    departure_offset_minutes: int = Field(default=0, ge=0, le=1440)
    save_history: bool = Field(default=False)
    vehicle_override: dict[str, Any] | None = None


class HazardCreateRequest(BaseModel):
    category: str
    severity: str
    location_name: str
    lat: float = 28.6139
    lng: float = 77.2090
    description: str
    image_url: str | None = None
    ttl_hours: int = 12


class HazardCommentRequest(BaseModel):
    author_name: str = Field(default="WinterWay Driver")
    comment_text: str = Field(min_length=1, max_length=500)


class VehicleProfileUpdate(BaseModel):
    name: str
    vehicle_type: str
    fuel_transmission: str = "Auto • Petrol"
    tyre_type: str
    tyre_condition: int = Field(ge=10, le=100)
    winter_tyres: bool
    abs_enabled: bool
    traction_control: bool
    awd_4wd: bool
    image_url: str = ""
    parts: dict[str, Any] = Field(default_factory=dict)


class UserSettingsUpdate(BaseModel):
    full_name: str
    email: str
    notifications: bool
    weather_alerts: bool
    safety_recommendations: bool
    default_mode: str
    units: str
    simulation_default: bool
    dark_mode: bool = False
    high_contrast: bool = False
    large_text: bool = False
    screen_reader_hints: bool = True
    dashboard_widgets: dict[str, bool] | None = None


class VehicleLookupRequest(BaseModel):
    query: str = Field(min_length=2, max_length=120)


class SupportTicketRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=3, max_length=2000)


@app.get("/api/health")
def health() -> dict[str, Any]:
    bundle = risk_engine._load_model()
    return {
        "status": "ok",
        "service": "WinterWay Local Backend",
        "ml_model_loaded": risk_engine.MODEL_PATH.exists(),
        "ml_samples": bundle.get("samples") if bundle else None,
        "ml_cv_accuracy": bundle.get("cv_accuracy") if bundle else None,
    }


# ---- Local Auth Endpoints ----

@app.post("/api/auth/register")
def auth_register(req: AuthRegisterRequest) -> dict[str, Any]:
    try:
        return storage.register_user(req.full_name, req.email, req.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/auth/login")
def auth_login(req: AuthLoginRequest) -> dict[str, Any]:
    res = storage.authenticate_user(req.email, req.password)
    if not res:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return res


@app.get("/api/auth/me")
def auth_me(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    token = (authorization or "").replace("Bearer ", "").strip()
    user = storage.get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return {"user": user}


@app.post("/api/auth/logout")
def auth_logout(authorization: str | None = Header(default=None)) -> dict[str, bool]:
    token = (authorization or "").replace("Bearer ", "").strip()
    storage.revoke_session(token)
    return {"ok": True}


# ---- Route Risk & Intelligence ----

@app.post("/api/assess-route")
async def assess_route(req: RouteAssessRequest) -> dict[str, Any]:
    origin_geo, dest_geo = await asyncio.gather(
        external_apis.geocode_place(req.origin),
        external_apis.geocode_place(req.destination),
    )
    active_hazards = storage.list_active_hazards()

    try:
        dijkstra_res = await external_apis.fetch_dijkstra_routes(
            (origin_geo["lat"], origin_geo["lng"]),
            (dest_geo["lat"], dest_geo["lng"]),
            hazards=active_hazards,
            desired_count=3,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    routes = dijkstra_res["routes"]
    primary = routes[0]
    waypoints = external_apis.downsample_coords(primary["coords"], count=6)
    mid_pt = waypoints[len(waypoints) // 2] if waypoints else (origin_geo["lat"], origin_geo["lng"])

    if req.simulation:
        waypoint_weather = [
            risk_engine.simulated_weather_for_mode(req.assessment_mode, i, req.scenario)
            for i in range(max(4, len(waypoints)))
        ]
        road_features, historical, safe_havens = await asyncio.gather(
            external_apis.fetch_route_road_features(waypoints),
            external_apis.fetch_historical_corridor_summary(mid_pt[0], mid_pt[1]),
            external_apis.fetch_nearby_safe_havens(mid_pt[0], mid_pt[1]),
        )
        origin_wx, dest_wx = await asyncio.gather(
            external_apis.fetch_point_weather(origin_geo["lat"], origin_geo["lng"]),
            external_apis.fetch_point_weather(dest_geo["lat"], dest_geo["lng"]),
        )
        disasters = {"events": [], "flood": {"available": False}, "sources_checked": []}
    else:
        try:
            origin_wx, dest_wx, waypoint_weather, road_features, historical, safe_havens = await asyncio.gather(
                external_apis.fetch_point_weather(origin_geo["lat"], origin_geo["lng"]),
                external_apis.fetch_point_weather(dest_geo["lat"], dest_geo["lng"]),
                external_apis.fetch_route_weather(waypoints),
                external_apis.fetch_route_road_features(waypoints),
                external_apis.fetch_historical_corridor_summary(mid_pt[0], mid_pt[1]),
                external_apis.fetch_nearby_safe_havens(mid_pt[0], mid_pt[1]),
            )
        except Exception as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        disasters = await external_apis.fetch_natural_disasters(
            mid_pt[0], mid_pt[1], radius_km=350, live_weather=waypoint_weather[len(waypoint_weather) // 2]
        )

    vehicle = req.vehicle_override or storage.get_vehicle_profile()

    assessment = risk_engine.assess_route_full(
        route_coords=primary["coords"],
        waypoint_weather=waypoint_weather,
        hazards=active_hazards,
        vehicle=vehicle,
        mode=req.assessment_mode,
        simulation=req.simulation,
        scenario=req.scenario,
        road_features=road_features,
        historical=historical,
        include_windows=True,
        departure_offset_minutes=req.departure_offset_minutes,
    )

    # Real risk scoring for Dijkstra Primary, Alternate B, and Bypass C corridors
    alt_labels = [
        "Primary Route (Dijkstra)",
        "Route B (Alternate Dijkstra Corridor)",
        "Route C (Bypass Dijkstra Corridor)",
    ]
    alt_routes = [
        {
            "label": alt_labels[0],
            "distance_km": primary["distance_km"],
            "duration_min": primary["duration_min"],
            "risk_score": assessment["overall_risk_score"],
            "risk_category": assessment["risk_category"],
            "route_blocked": assessment["route_blocked"],
            "coords": primary["coords"],
        }
    ]
    for idx, alt_r in enumerate(routes[1:3], start=1):
        alt_wp = external_apis.downsample_coords(alt_r["coords"], count=6)
        if req.simulation:
            alt_wx = [
                risk_engine.simulated_weather_for_mode(req.assessment_mode, i + idx, req.scenario)
                for i in range(max(4, len(alt_wp)))
            ]
            alt_road = {
                **road_features,
                "bridge_count": max(0, int(road_features.get("bridge_count", 2)) - idx),
                "secondary_roads": max(0, int(road_features.get("secondary_roads", 2)) - (idx - 1)),
            }
        else:
            alt_wx, alt_road = await asyncio.gather(
                external_apis.fetch_route_weather(alt_wp),
                external_apis.fetch_route_road_features(alt_wp),
            )
        alt_assess = risk_engine.assess_route_full(
            route_coords=alt_r["coords"],
            waypoint_weather=alt_wx,
            hazards=active_hazards,
            vehicle=vehicle,
            mode=req.assessment_mode,
            simulation=req.simulation,
            scenario=req.scenario,
            road_features=alt_road,
            historical=historical,
            include_windows=False,
        )
        alt_routes.append(
            {
                "label": alt_labels[idx] if idx < len(alt_labels) else f"Route {idx + 1}",
                "distance_km": alt_r["distance_km"],
                "duration_min": alt_r["duration_min"],
                "risk_score": alt_assess["overall_risk_score"],
                "risk_category": alt_assess["risk_category"],
                "route_blocked": alt_assess["route_blocked"],
                "coords": alt_r["coords"],
            }
        )

    cold_chain = risk_engine.assess_cold_chain(
        cargo_preset=req.cargo_preset,
        insulation_type=req.insulation_type,
        segments=assessment["segments"],
        duration_min=primary["duration_min"],
        overall_score=assessment["overall_risk_score"],
    )

    if req.save_history:
        storage.save_assessment(
            {
                "travel_date": req.travel_date,
                "origin": origin_geo["name"],
                "destination": dest_geo["name"],
                "travel_mode": req.travel_mode,
                "assessment_mode": req.assessment_mode.title(),
                "risk_score": assessment["overall_risk_score"],
                "risk_category": assessment["risk_category"],
                "status": "Blocked" if assessment["route_blocked"] else "Completed",
                "summary": {"distance_km": primary["distance_km"]},
            }
        )

    return {
        "origin": origin_geo,
        "destination": dest_geo,
        "travel_date": req.travel_date,
        "travel_mode": req.travel_mode,
        "assessment_mode": req.assessment_mode,
        "departure_offset_minutes": req.departure_offset_minutes,
        "simulation": req.simulation,
        "scenario": req.scenario,
        "distance_km": primary["distance_km"],
        "duration_min": primary["duration_min"],
        "routing_algorithm": dijkstra_res["routing_algorithm"],
        "graph_stats": dijkstra_res["graph_stats"],
        "natural_disasters": disasters,
        "vehicle_used": vehicle,
        "hazards_near_route": active_hazards[:8],
        "alternatives": alt_routes,
        "safe_havens": safe_havens,
        "cold_chain": cold_chain,
        "origin_weather": {
            "name": origin_geo["name"],
            "lat": origin_geo["lat"],
            "lng": origin_geo["lng"],
            "temperature_c": round(float(origin_wx["temperature_c"]), 1),
            "feels_like_c": round(float(origin_wx["feels_like_c"]), 1),
            "visibility_m": round(float(origin_wx["visibility_m"])),
            "humidity_pct": round(float(origin_wx["humidity_pct"])),
            "wind_speed_kmh": round(float(origin_wx["wind_speed_kmh"]), 1),
            "snowfall_cm": round(float(origin_wx.get("snowfall_cm", 0.0)), 1),
            "source": origin_wx.get("source", "open-meteo"),
        },
        "destination_weather": {
            "name": dest_geo["name"],
            "lat": dest_geo["lat"],
            "lng": dest_geo["lng"],
            "temperature_c": round(float(dest_wx["temperature_c"]), 1),
            "feels_like_c": round(float(dest_wx["feels_like_c"]), 1),
            "visibility_m": round(float(dest_wx["visibility_m"])),
            "humidity_pct": round(float(dest_wx["humidity_pct"])),
            "wind_speed_kmh": round(float(dest_wx["wind_speed_kmh"]), 1),
            "snowfall_cm": round(float(dest_wx.get("snowfall_cm", 0.0)), 1),
            "source": dest_wx.get("source", "open-meteo"),
        },
        **assessment,
    }


@app.post("/api/export-report")
def export_report(assessment: dict[str, Any]) -> Response:
    pdf_bytes = pdf_report.generate_trip_safety_pdf(assessment)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="WinterWay_Safety_Report.pdf"'},
    )


# ---- WinterWatch Hazards & Comments ----

@app.get("/api/hazards")
def get_hazards(
    min_lat: float | None = None,
    max_lat: float | None = None,
    min_lng: float | None = None,
    max_lng: float | None = None,
) -> dict[str, Any]:
    items = storage.list_active_hazards(min_lat, max_lat, min_lng, max_lng)
    return {"count": len(items), "hazards": items}


@app.post("/api/hazards")
def post_hazard(req: HazardCreateRequest) -> dict[str, Any]:
    created = storage.create_hazard(req.model_dump())
    return {
        "hazard": created,
        "duplicate_merged": bool(created.get("duplicate_merged", False)),
    }


@app.post("/api/hazards/{hazard_id}/corroborate")
def corroborate(hazard_id: str) -> dict[str, Any]:
    updated = storage.corroborate_hazard(hazard_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Hazard not found")
    return {"hazard": updated}


@app.get("/api/hazards/{hazard_id}/comments")
def get_comments(hazard_id: str) -> dict[str, Any]:
    return {"comments": storage.list_hazard_comments(hazard_id)}


@app.post("/api/hazards/{hazard_id}/comments")
def post_comment(hazard_id: str, req: HazardCommentRequest) -> dict[str, Any]:
    created = storage.add_hazard_comment(hazard_id, req.author_name, req.comment_text)
    if not created:
        raise HTTPException(status_code=404, detail="Hazard not found")
    return {"comment": created}


@app.post("/api/uploads")
async def upload_media(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "hazard.jpg").suffix.lower() or ".jpg"
    if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".mov"}:
        suffix = ".jpg"
    filename = f"{uuid.uuid4().hex[:12]}{suffix}"
    dest = storage.UPLOADS_DIR / filename
    content = await file.read()
    dest.write_bytes(content)
    return {"filename": filename, "image_url": f"/uploads/{filename}", "size_bytes": len(content)}


# ---- Weather & Emergency ----

@app.get("/api/weather")
async def get_weather(
    lat: float = 28.6139,
    lng: float = 77.2090,
    simulation: bool = False,
    query: str | None = None,
) -> dict[str, Any]:
    resolved_loc: dict[str, Any] | None = None
    if query and query.strip() and query.strip().lower() != "no location selected":
        resolved_loc = await external_apis.geocode_place(query.strip())
        lat = float(resolved_loc["lat"])
        lng = float(resolved_loc["lng"])
    if simulation:
        forecast = [
            {"day": "Tue", "min_c": -4, "max_c": -1, "condition": "Light Snow"},
            {"day": "Wed", "min_c": -5, "max_c": -2, "condition": "Snow"},
            {"day": "Thu", "min_c": -6, "max_c": -3, "condition": "Heavy Snow"},
            {"day": "Fri", "min_c": -7, "max_c": -4, "condition": "Freezing"},
            {"day": "Sat", "min_c": -4, "max_c": -1, "condition": "Cloudy"},
            {"day": "Sun", "min_c": -3, "max_c": 0, "condition": "Fog"},
            {"day": "Mon", "min_c": -4, "max_c": -1, "condition": "Light Snow"},
        ]
        return {
            "location": resolved_loc or {"name": f"{lat:.3f}, {lng:.3f}", "lat": lat, "lng": lng},
            "current": {
                "temperature_c": -1.0,
                "feels_like_c": -6.0,
                "condition": "Light Snow",
                "visibility_m": 300,
                "humidity_pct": 88,
                "wind_speed_kmh": 24,
                "dew_point_c": -2.5,
            },
            "forecast": forecast,
            "source": "simulation_demo",
        }

    try:
        wx = await external_apis.fetch_point_weather(lat, lng)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    daily = wx.get("daily", {})
    dates = daily.get("time", [])
    maxs = daily.get("temperature_2m_max", [])
    mins = daily.get("temperature_2m_min", [])
    snows = daily.get("snowfall_sum", [])
    w_codes = daily.get("weather_code", [])
    forecast = []
    for idx in range(min(7, len(dates))):
        try:
            day_label = dt.date.fromisoformat(dates[idx]).strftime("%a")
        except Exception:
            day_label = dates[idx]
        snow_val = float(snows[idx]) if idx < len(snows) and snows[idx] is not None else 0.0
        code_val = int(w_codes[idx]) if idx < len(w_codes) and w_codes[idx] is not None else None
        cond = external_apis.wmo_code_to_condition(code_val, snowfall_cm=snow_val, visibility_m=10000.0)
        forecast.append(
            {
                "day": day_label,
                "date": dates[idx],
                "min_c": round(float(mins[idx]), 1) if idx < len(mins) and mins[idx] is not None else round(wx["temperature_c"], 1),
                "max_c": round(float(maxs[idx]), 1) if idx < len(maxs) and maxs[idx] is not None else round(wx["temperature_c"], 1),
                "condition": cond,
            }
        )

    return {
        "location": resolved_loc or {"name": f"{lat:.3f}, {lng:.3f}", "lat": lat, "lng": lng},
        "current": {
            "temperature_c": round(wx["temperature_c"], 1),
            "feels_like_c": round(wx["feels_like_c"], 1),
            "condition": wx.get("condition") or external_apis.wmo_code_to_condition(wx.get("weather_code"), wx["snowfall_cm"], wx["visibility_m"]),
            "visibility_m": round(wx["visibility_m"]),
            "humidity_pct": round(wx["humidity_pct"]),
            "wind_speed_kmh": round(wx["wind_speed_kmh"], 1),
            "dew_point_c": round(wx["dew_point_c"], 1),
            "snowfall_cm": round(wx.get("snowfall_cm", 0.0), 1),
            "precipitation_mm": round(wx.get("precipitation_mm", 0.0), 1),
            "observed_at": wx.get("observed_at"),
        },
        "forecast": forecast,
        "hourly": wx.get("hourly", [])[:24],
        "source": wx["source"],
    }


@app.get("/api/disasters")
async def get_disasters(
    lat: float = 28.6139,
    lng: float = 77.2090,
    query: str | None = None,
    radius_km: int = 500,
) -> dict[str, Any]:
    resolved_loc: dict[str, Any] | None = None
    if query and query.strip() and query.strip().lower() != "no location selected":
        resolved_loc = await external_apis.geocode_place(query.strip())
        lat = float(resolved_loc["lat"])
        lng = float(resolved_loc["lng"])
    live_wx: dict[str, Any] | None = None
    try:
        live_wx = await external_apis.fetch_point_weather(lat, lng)
    except Exception:
        live_wx = None
    disasters = await external_apis.fetch_natural_disasters(lat, lng, radius_km=radius_km, live_weather=live_wx)
    return {
        "location": resolved_loc or {"name": f"{lat:.3f}, {lng:.3f}", "lat": lat, "lng": lng},
        **disasters,
    }


@app.get("/api/geocode")
async def geocode_endpoint(query: str) -> dict[str, Any]:
    return await external_apis.geocode_place(query)


@app.get("/api/emergency")
async def get_emergency(
    lat: float = 28.6139,
    lng: float = 77.2090,
    query: str | None = None,
) -> dict[str, Any]:
    resolved_loc: dict[str, Any] | None = None
    if query and query.strip() and query.strip().lower() != "no location selected":
        resolved_loc = await external_apis.geocode_place(query.strip())
        lat = float(resolved_loc["lat"])
        lng = float(resolved_loc["lng"])
    hospitals, fuel_hubs, safe_places = await asyncio.gather(
        external_apis.fetch_nearby_emergency(lat, lng),
        external_apis.fetch_nearby_fuel_hubs(lat, lng),
        external_apis.fetch_nearby_winter_safe_places(lat, lng),
    )
    safe_havens = sorted(fuel_hubs + safe_places, key=lambda x: x["distance_km"])
    recommended_safe = safe_places[0] if safe_places else (hospitals[0] if hospitals else (fuel_hubs[0] if fuel_hubs else None))
    return {
        "location": resolved_loc or {"name": f"{lat:.3f}, {lng:.3f}", "lat": lat, "lng": lng},
        "emergency_number": "112",
        "ambulance_number": "108",
        "road_assistance": "1033 (NHAI Highway Helpline)",
        "police_number": "100",
        "fire_number": "101",
        "disaster_helpline": "1078 (NDMA)",
        "nearest_hospital": hospitals[0] if hospitals else None,
        "recommended_safe_place": recommended_safe,
        "hospitals": hospitals,
        "fuel_hubs": fuel_hubs,
        "safe_places": safe_places,
        "centers": hospitals,
        "safe_havens": safe_havens,
    }


@app.get("/api/emergency/route")
async def get_emergency_dijkstra_route(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
) -> dict[str, Any]:
    active_hazards = storage.list_active_hazards()
    try:
        res = await external_apis.fetch_dijkstra_routes(
            (origin_lat, origin_lng),
            (dest_lat, dest_lng),
            hazards=active_hazards,
            desired_count=1,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "route": res["routes"][0],
        "routing_algorithm": res["routing_algorithm"],
        "graph_stats": res["graph_stats"],
    }


@app.get("/api/activity")
def get_activity(limit: int = 15) -> dict[str, Any]:
    return {"activities": storage.list_activity(limit=limit)}


# ---- Assessments, Vehicles & Settings ----

@app.get("/api/assessments")
def get_assessments() -> dict[str, Any]:
    items = storage.list_assessments()
    avg_risk = round(sum(i["risk_score"] for i in items) / len(items)) if items else 0
    return {"assessments": items, "average_risk": avg_risk}


@app.get("/api/vehicle")
def get_vehicle() -> dict[str, Any]:
    return {"vehicle": storage.get_vehicle_profile()}


@app.put("/api/vehicle")
def put_vehicle(req: VehicleProfileUpdate) -> dict[str, Any]:
    return {"vehicle": storage.update_vehicle_profile(req.model_dump())}


@app.get("/api/vehicles")
def get_vehicles() -> dict[str, Any]:
    return {"vehicles": storage.list_vehicles()}


@app.post("/api/vehicles")
def post_vehicle(req: VehicleProfileUpdate) -> dict[str, Any]:
    created = storage.create_vehicle(req.model_dump())
    return {"vehicle": created, "vehicles": storage.list_vehicles()}


@app.put("/api/vehicles/{vehicle_id}")
def put_vehicle_by_id(vehicle_id: str, req: VehicleProfileUpdate) -> dict[str, Any]:
    updated = storage.update_vehicle_by_id(vehicle_id, req.model_dump())
    if not updated:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return {"vehicle": updated, "vehicles": storage.list_vehicles()}


@app.put("/api/vehicles/{vehicle_id}/activate")
def activate_vehicle_endpoint(vehicle_id: str) -> dict[str, Any]:
    active = storage.activate_vehicle(vehicle_id)
    if not active:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return {"vehicle": active, "vehicles": storage.list_vehicles()}


@app.delete("/api/vehicles/{vehicle_id}")
def delete_vehicle_endpoint(vehicle_id: str) -> dict[str, Any]:
    ok = storage.delete_vehicle(vehicle_id)
    if not ok:
        raise HTTPException(status_code=400, detail="Cannot delete last or missing vehicle")
    return {"vehicle": storage.get_vehicle_profile(), "vehicles": storage.list_vehicles()}


@app.post("/api/vehicles/lookup")
async def lookup_vehicle_endpoint(req: VehicleLookupRequest) -> dict[str, Any]:
    try:
        return await external_apis.lookup_vehicle_from_web(req.query)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.delete("/api/hazards/{hazard_id}")
def delete_hazard_endpoint(hazard_id: str) -> dict[str, bool]:
    ok = storage.delete_hazard(hazard_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Hazard not found")
    return {"ok": True}


@app.get("/api/support")
def get_support_tickets() -> dict[str, Any]:
    return {"tickets": storage.list_support_tickets()}


@app.post("/api/support")
def post_support_ticket(req: SupportTicketRequest) -> dict[str, Any]:
    return {"ticket": storage.save_support_ticket(req.topic, req.message)}


@app.get("/api/settings")
def get_settings() -> dict[str, Any]:
    return {"settings": storage.get_user_settings()}


@app.put("/api/settings")
def put_settings(req: UserSettingsUpdate) -> dict[str, Any]:
    return {"settings": storage.update_user_settings(req.model_dump())}


@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa_fallback(full_path: str) -> FileResponse:
    if full_path.startswith(("api/", "uploads/", "assets/")):
        raise HTTPException(status_code=404, detail="Not found")
    if FRONTEND_DIST.exists():
        candidate = (FRONTEND_DIST / full_path).resolve()
        if full_path and candidate.is_file() and FRONTEND_DIST.resolve() in candidate.parents:
            return FileResponse(candidate)
        dist_index = FRONTEND_DIST / "index.html"
        if dist_index.exists():
            return FileResponse(dist_index)
    return FileResponse(STATIC_INDEX)

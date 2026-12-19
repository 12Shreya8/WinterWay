"""Comprehensive API & risk engine test suite for WinterWay local stack."""

from pathlib import Path
import sys

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main  # noqa: E402
import storage  # noqa: E402


@pytest.fixture()
def client(tmp_path, monkeypatch):
    test_db = tmp_path / "test_winterway.db"
    test_uploads = tmp_path / "uploads"
    test_uploads.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(storage, "DB_PATH", test_db)
    monkeypatch.setattr(storage, "UPLOADS_DIR", test_uploads)
    storage.init_db()
    with TestClient(main.app) as c:
        yield c


def test_health_and_seeded_vehicle(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["ml_model_loaded"] is True

    v = client.get("/api/vehicle").json()["vehicle"]
    assert v["vehicle_type"] == "SUV"
    vehicles = client.get("/api/vehicles").json()["vehicles"]
    assert len(vehicles) >= 2


def test_local_auth_register_login_and_session(client):
    # Seeded India user login
    login_res = client.post(
        "/api/auth/login",
        json={"email": "rabiya@winterway.in", "password": "winterway123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["token"]
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200

    # Wrong password rejected
    bad_res = client.post(
        "/api/auth/login",
        json={"email": "rabiya@winterway.in", "password": "wrongpassword"},
    )
    assert bad_res.status_code == 401

    # Register new user
    reg_res = client.post(
        "/api/auth/register",
        json={"full_name": "Alex Driver", "email": "alex@winterway.local", "password": "secret123"},
    )
    assert reg_res.status_code == 200
    new_token = reg_res.json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "alex@winterway.local"

    # Logout revokes session
    assert client.post("/api/auth/logout", headers={"Authorization": f"Bearer {new_token}"}).status_code == 200
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 401


def test_multi_vehicle_switch_and_risk_update(client):
    # Create poor winter vehicle (Summer tyres, low tread, no 4WD)
    create_res = client.post(
        "/api/vehicles",
        json={
            "name": "Summer Coupe",
            "vehicle_type": "Passenger Car",
            "fuel_transmission": "Manual • Petrol",
            "tyre_type": "Summer",
            "tyre_condition": 45,
            "winter_tyres": False,
            "abs_enabled": False,
            "traction_control": False,
            "awd_4wd": False,
        },
    )
    assert create_res.status_code == 200
    poor_id = create_res.json()["vehicle"]["vehicle_id"]

    poor_assess = client.post(
        "/api/assess-route",
        json={
            "origin": "Delhi",
            "destination": "Shimla",
            "assessment_mode": "snow",
            "simulation": True,
            "scenario": "heavy_snow_ice",
        },
    ).json()

    # Switch back to Winter-ready SUV
    assert client.put("/api/vehicles/veh-seed-1/activate").status_code == 200
    good_assess = client.post(
        "/api/assess-route",
        json={
            "origin": "Delhi",
            "destination": "Shimla",
            "assessment_mode": "snow",
            "simulation": True,
            "scenario": "heavy_snow_ice",
        },
    ).json()

    assert poor_assess["overall_risk_score"] > good_assess["overall_risk_score"]

    # Edit specific vehicle by ID (without necessarily activating it)
    edit_res = client.put(
        f"/api/vehicles/{poor_id}",
        json={
            "name": "Updated Summer Coupe",
            "vehicle_type": "Passenger Car",
            "fuel_transmission": "Manual • Petrol",
            "tyre_type": "All-Season",
            "tyre_condition": 80,
            "winter_tyres": False,
            "abs_enabled": True,
            "traction_control": True,
            "awd_4wd": False,
        },
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["vehicle"]["name"] == "Updated Summer Coupe"
    assert client.delete(f"/api/vehicles/{poor_id}").status_code == 200


def test_assess_route_scenarios_cold_chain_windows_and_pdf(client):
    res = client.post(
        "/api/assess-route",
        json={
            "origin": "Delhi",
            "destination": "Shimla",
            "assessment_mode": "combined",
            "simulation": True,
            "scenario": "freezing_rain_bridge",
            "cargo_preset": "Vaccines (2°C–8°C)",
            "insulation_type": "Insulated Thermal Box",
            "departure_offset_minutes": 140,
            "save_history": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["departure_offset_minutes"] == 140

    assert len(data["segments"]) >= 4
    assert all("advice" in s for s in data["segments"])
    assert len(data["alternatives"]) == 3
    assert len(data["departure_windows"]) == 3
    assert any(w["recommended"] for w in data["departure_windows"])
    assert len(data["predictive_alerts"]) >= 1
    assert data["road_features"] is not None
    assert "origin_weather" in data
    assert "destination_weather" in data
    assert data["origin_weather"]["lat"] != 0
    assert data["destination_weather"]["lat"] != 0
    assert data["cold_chain"]["cargo_preset"] == "Vaccines (2°C–8°C)"

    # Export PDF Report
    pdf_res = client.post("/api/export-report", json=data)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-1.4")


def test_hazards_dedup_verification_comments_and_route_blocking(client):
    # Create a Road Closure right on Delhi-Shimla corridor (Delhi origin stretch)
    c1 = client.post(
        "/api/hazards",
        json={
            "category": "Road Closure",
            "severity": "Severe",
            "location_name": "NH-44 Delhi Border Closure Test",
            "lat": 28.6139,
            "lng": 77.2090,
            "description": "Multi-vehicle closure blocking northbound lanes.",
        },
    )
    assert c1.status_code == 200
    assert c1.json()["duplicate_merged"] is False
    hz = c1.json()["hazard"]
    hid = hz["hazard_id"]
    orig_exp = hz["expires_at"]

    # Duplicate report within 2 km merges instead of duplicating
    c_dup = client.post(
        "/api/hazards",
        json={
            "category": "Road Closure",
            "severity": "Severe",
            "location_name": "NH-44 Delhi Border Closure Duplicate",
            "lat": 28.6160,
            "lng": 77.2110,
            "description": "Same closure confirmed.",
        },
    )
    assert c_dup.status_code == 200
    assert c_dup.json()["duplicate_merged"] is True
    assert c_dup.json()["hazard"]["corroborations"] == 2

    # 3rd confirmation promotes verified=True and extends expires_at
    corr = client.post(f"/api/hazards/{hid}/corroborate")
    assert corr.status_code == 200
    assert corr.json()["hazard"]["corroborations"] == 3
    assert corr.json()["hazard"]["verified"] is True
    assert corr.json()["hazard"]["expires_at"] > orig_exp

    # Comments endpoint
    cm = client.post(
        f"/api/hazards/{hid}/comments",
        json={"author_name": "Tester", "comment_text": "Detour open via Eastern Peripheral Expressway."},
    )
    assert cm.status_code == 200
    cm_list = client.get(f"/api/hazards/{hid}/comments").json()["comments"]
    assert len(cm_list) == 1
    assert cm_list[0]["comment_text"] == "Detour open via Eastern Peripheral Expressway."

    # Verify Road Closure triggers route_blocked override
    assess = client.post(
        "/api/assess-route",
        json={"origin": "Delhi", "destination": "Shimla", "simulation": True},
    ).json()
    assert assess["route_blocked"] is True
    assert assess["overall_risk_score"] >= 85


def test_settings_accessibility_activity_and_india_emergency(client):
    upd = client.put(
        "/api/settings",
        json={
            "full_name": "Rabiya Begum",
            "email": "rabiya@winterway.in",
            "notifications": True,
            "weather_alerts": True,
            "safety_recommendations": True,
            "default_mode": "Snow",
            "units": "imperial",
            "simulation_default": False,
            "dark_mode": True,
            "high_contrast": True,
            "large_text": True,
            "screen_reader_hints": True,
            "dashboard_widgets": {
                "kpis": True,
                "planner_card": True,
                "activity_feed": True,
                "corridors": False,
                "active_vehicle": True,
            },
        },
    )
    assert upd.status_code == 200
    s = upd.json()["settings"]
    assert s["units"] == "imperial"
    assert s["default_mode"] == "Snow"
    assert s["dark_mode"] is True
    assert s["high_contrast"] is True
    assert s["large_text"] is True
    assert s["dashboard_widgets"]["corridors"] is False

    em = client.get("/api/emergency?lat=28.6139&lng=77.2090")
    assert em.status_code == 200
    assert em.json()["emergency_number"] == "112"
    assert em.json()["ambulance_number"] == "108"
    assert isinstance(em.json()["centers"], list)
    assert isinstance(em.json()["safe_havens"], list)

    act = client.get("/api/activity")
    assert act.status_code == 200
    assert len(act.json()["activities"]) >= 3

    # Query-based geocoding for weather & emergency + SPA fallback
    wx_q = client.get("/api/weather?query=Shimla&simulation=true")
    assert wx_q.status_code == 200
    assert wx_q.json()["location"]["name"] == "Shimla"

    em_q = client.get("/api/emergency?query=Shimla")
    assert em_q.status_code == 200
    assert em_q.json()["location"]["name"] == "Shimla"

    spa = client.get("/dashboard")
    assert spa.status_code == 200
    assert "text/html" in spa.headers["content-type"]


def test_dijkstra_disasters_vehicle_lookup_and_emergency_facilities(client):
    # 1. Live Delhi weather should NOT return simulation_demo or freezing snow
    wx_live = client.get("/api/weather?query=Delhi&simulation=false")
    assert wx_live.status_code == 200
    wx_body = wx_live.json()
    assert wx_body["source"] == "open-meteo"
    assert len(wx_body["forecast"]) >= 5

    # 2. Natural disasters endpoint (USGS + NASA EONET + GDACS + GloFAS Flood)
    dis = client.get("/api/disasters?query=Delhi")
    assert dis.status_code == 200
    dis_body = dis.json()
    assert "events" in dis_body
    assert "flood" in dis_body
    assert len(dis_body["sources_checked"]) >= 4

    # 3. Vehicle web auto-lookup (SUV + Commercial Bus)
    v_suv = client.post("/api/vehicles/lookup", json={"query": "Tata Harrier"})
    assert v_suv.status_code == 200
    assert v_suv.json()["vehicle_type"] == "SUV"
    assert v_suv.json()["built_for"]

    v_bus = client.post("/api/vehicles/lookup", json={"query": "Volvo 9400 bus"})
    assert v_bus.status_code == 200
    assert v_bus.json()["vehicle_type"] == "Bus / Transit"

    # 4. Dijkstra routing returns 3 real road paths (never straight lines)
    assess = client.post(
        "/api/assess-route",
        json={"origin": "Delhi", "destination": "Shimla", "assessment_mode": "combined", "simulation": False},
    )
    assert assess.status_code == 200
    a_body = assess.json()
    assert a_body["routing_algorithm"] == "dijkstra"
    assert a_body["graph_stats"]["vertices"] > 10
    assert len(a_body["alternatives"]) == 3
    for alt in a_body["alternatives"]:
        assert len(alt["coords"]) > 100

    # 5. Emergency facilities exclude bus stops & include fuel_hubs, safe_places, and Dijkstra route
    em = client.get("/api/emergency?query=Delhi").json()
    assert all("bus stop" not in c.get("type", "").lower() for c in em["hospitals"])
    assert isinstance(em["fuel_hubs"], list)
    assert isinstance(em["safe_places"], list)
    target = em["recommended_safe_place"] or (em["hospitals"][0] if em["hospitals"] else None)
    if target:
        er = client.get(
            f"/api/emergency/route?origin_lat=28.6139&origin_lng=77.2090&dest_lat={target['lat']}&dest_lng={target['lng']}"
        )
        assert er.status_code == 200
        assert er.json()["routing_algorithm"] == "dijkstra"
        assert len(er.json()["route"]["coords"]) >= 2

    # 6. Support ticket persistence
    sup = client.post("/api/support", json={"topic": "Test Feedback", "message": "Checking SQLite persistence."})
    assert sup.status_code == 200
    sup_list = client.get("/api/support").json()["tickets"]
    assert any(t["topic"] == "Test Feedback" for t in sup_list)

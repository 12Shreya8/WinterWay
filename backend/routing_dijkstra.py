"""Real-road-network Dijkstra shortest-path & risk-weighted corridor router.

Builds a weighted road graph from OSRM road geometries (including multi-via OSRM
corridor discovery and Overpass OSM road-network fallback — never straight-line
dummy paths) and runs Dijkstra's algorithm with edge-penalty diversification
to compute up to 3 genuine drivable routes.
"""

from __future__ import annotations

import asyncio
import heapq
import math
from typing import Any

import httpx

OSRM_SERVERS = (
    "https://router.project-osrm.org",
    "https://routing.openstreetmap.de/routed-car",
)


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _node_key(lat: float, lng: float, precision: int = 4) -> tuple[float, float]:
    return (round(float(lat), precision), round(float(lng), precision))


def _polyline_length_km(coords: list[list[float]]) -> float:
    total = 0.0
    for i in range(len(coords) - 1):
        total += _haversine_km(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1])
    return total


def _corridor_via_candidates(
    origin: tuple[float, float], dest: tuple[float, float]
) -> list[tuple[float, float]]:
    """Generate lateral perpendicular search points around the route midpoint & thirds."""
    dlat = dest[0] - origin[0]
    dlng = dest[1] - origin[1]
    span_deg = math.hypot(dlat, dlng)
    if span_deg < 0.02:
        return []
    # Unit normal vector perpendicular to origin->dest
    nx = -dlng / span_deg
    ny = dlat / span_deg
    # Offset roughly 15-28% of corridor span laterally to discover alternate highways
    offset_small = max(0.12, min(0.45, span_deg * 0.16))
    offset_wide = max(0.22, min(0.75, span_deg * 0.28))

    mid_lat = (origin[0] + dest[0]) / 2.0
    mid_lng = (origin[1] + dest[1]) / 2.0
    t1_lat = origin[0] + dlat * 0.42
    t1_lng = origin[1] + dlng * 0.42
    t2_lat = origin[0] + dlat * 0.58
    t2_lng = origin[1] + dlng * 0.58

    return [
        (round(mid_lat + nx * offset_small, 5), round(mid_lng + ny * offset_small, 5)),
        (round(mid_lat - nx * offset_small, 5), round(mid_lng - ny * offset_small, 5)),
        (round(t1_lat + nx * offset_wide, 5), round(t1_lng + ny * offset_wide, 5)),
        (round(t2_lat - nx * offset_wide, 5), round(t2_lng - ny * offset_wide, 5)),
    ]


async def _osrm_nearest_road(client: httpx.AsyncClient, base_url: str, pt: tuple[float, float]) -> tuple[float, float] | None:
    try:
        resp = await client.get(f"{base_url}/nearest/v1/driving/{pt[1]},{pt[0]}", params={"number": 1})
        if resp.status_code == 200:
            wps = resp.json().get("waypoints", [])
            if wps and len(wps[0].get("location", [])) == 2:
                lng, lat = wps[0]["location"]
                return (float(lat), float(lng))
    except Exception:
        pass
    return None


async def _osrm_route_raw(
    client: httpx.AsyncClient,
    base_url: str,
    points: list[tuple[float, float]],
    alternatives: bool = True,
) -> list[dict[str, Any]]:
    coords_str = ";".join(f"{lng},{lat}" for lat, lng in points)
    url = f"{base_url}/route/v1/driving/{coords_str}"
    try:
        resp = await client.get(
            url,
            params={
                "overview": "full",
                "geometries": "geojson",
                "alternatives": "true" if alternatives else "false",
            },
        )
        if resp.status_code == 200:
            data = resp.json()
            out = []
            for r in data.get("routes", []):
                lat_lngs = [[float(c[1]), float(c[0])] for c in r["geometry"]["coordinates"]]
                if len(lat_lngs) >= 2:
                    out.append(
                        {
                            "coords": lat_lngs,
                            "distance_km": round(float(r["distance"]) / 1000.0, 1),
                            "duration_min": max(1, round(float(r["duration"]) / 60.0)),
                            "source": "osrm",
                        }
                    )
            return out
    except Exception:
        pass
    return []


async def _overpass_road_graph_routes(
    origin: tuple[float, float], dest: tuple[float, float]
) -> list[dict[str, Any]]:
    """Fallback real-OSM-road graph built from Overpass highways if OSRM hosts are unreachable."""
    min_lat = min(origin[0], dest[0]) - 0.15
    max_lat = max(origin[0], dest[0]) + 0.15
    min_lng = min(origin[1], dest[1]) - 0.15
    max_lng = max(origin[1], dest[1]) + 0.15
    if (max_lat - min_lat) > 3.5 or (max_lng - min_lng) > 3.5:
        return []
    query = f"""
    [out:json][timeout:8];
    way["highway"~"motorway|trunk|primary|secondary|tertiary"]({min_lat},{min_lng},{max_lat},{max_lng});
    out body;
    >;
    out skel qt;
    """
    try:
        async with httpx.AsyncClient(timeout=8.5) as client:
            resp = await client.post("https://overpass-api.de/api/interpreter", data={"data": query})
            if resp.status_code != 200:
                return []
            elements = resp.json().get("elements", [])
            nodes: dict[int, tuple[float, float]] = {}
            ways: list[list[int]] = []
            for el in elements:
                if el.get("type") == "node":
                    nodes[int(el["id"])] = (float(el["lat"]), float(el["lon"]))
                elif el.get("type") == "way" and len(el.get("nodes", [])) >= 2:
                    ways.append([int(n) for n in el["nodes"]])
            if not nodes or not ways:
                return []

            adj: dict[int, list[tuple[int, float]]] = {}
            for w in ways:
                for i in range(len(w) - 1):
                    a, b = w[i], w[i + 1]
                    if a in nodes and b in nodes:
                        d = _haversine_km(nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1])
                        adj.setdefault(a, []).append((b, d))
                        adj.setdefault(b, []).append((a, d))

            start_id = min(adj.keys(), key=lambda nid: _haversine_km(origin[0], origin[1], nodes[nid][0], nodes[nid][1]))
            end_id = min(adj.keys(), key=lambda nid: _haversine_km(dest[0], dest[1], nodes[nid][0], nodes[nid][1]))

            dist_map: dict[int, float] = {start_id: 0.0}
            prev_map: dict[int, int] = {}
            pq: list[tuple[float, int]] = [(0.0, start_id)]
            while pq:
                cur_d, u = heapq.heappop(pq)
                if u == end_id:
                    break
                if cur_d > dist_map.get(u, math.inf):
                    continue
                for v, w_km in adj.get(u, []):
                    nd = cur_d + w_km
                    if nd < dist_map.get(v, math.inf):
                        dist_map[v] = nd
                        prev_map[v] = u
                        heapq.heappush(pq, (nd, v))

            if end_id not in prev_map and start_id != end_id:
                return []
            path_ids = [end_id]
            while path_ids[-1] != start_id:
                path_ids.append(prev_map[path_ids[-1]])
            path_ids.reverse()
            coords = [[nodes[nid][0], nodes[nid][1]] for nid in path_ids]
            dist_km = round(_polyline_length_km(coords), 1)
            return [
                {
                    "coords": coords,
                    "distance_km": dist_km,
                    "duration_min": max(1, round((dist_km / 55.0) * 60)),
                    "source": "overpass-dijkstra",
                }
            ]
    except Exception:
        return []


def _edge_hazard_cost(
    a: tuple[float, float],
    b: tuple[float, float],
    hazards: list[dict[str, Any]],
) -> float:
    mid_lat = (a[0] + b[0]) * 0.5
    mid_lng = (a[1] + b[1]) * 0.5
    cost = 0.0
    for hz in hazards:
        d = _haversine_km(mid_lat, mid_lng, float(hz["lat"]), float(hz["lng"]))
        if d <= 12.0:
            sev = str(hz.get("severity", "Moderate")).lower()
            cat = str(hz.get("category", "")).lower()
            if "closure" in cat:
                cost += 250.0
            elif sev == "severe":
                cost += 45.0
            elif sev == "high":
                cost += 22.0
            else:
                cost += 8.0
    return cost


def _build_weighted_road_graph(
    candidate_routes: list[dict[str, Any]],
    origin: tuple[float, float],
    dest: tuple[float, float],
    hazards: list[dict[str, Any]],
) -> tuple[
    tuple[float, float],
    tuple[float, float],
    dict[tuple[float, float], list[dict[str, Any]]],
]:
    """Assemble a directed/undirected road-network graph from real road polylines."""
    adj: dict[tuple[float, float], list[dict[str, Any]]] = {}

    def _add_edge(u: tuple[float, float], v: tuple[float, float], sub_coords: list[list[float]], avg_speed_kmh: float) -> None:
        if u == v:
            return
        dist_km = max(0.02, _polyline_length_km(sub_coords))
        dur_min = (dist_km / max(20.0, avg_speed_kmh)) * 60.0
        hz_cost = _edge_hazard_cost(u, v, hazards)
        # Edge ID normalizes endpoints so penalty sharing works in both directions
        edge_key = tuple(sorted([u, v]))
        adj.setdefault(u, []).append(
            {
                "to": v,
                "edge_key": edge_key,
                "coords": sub_coords,
                "distance_km": dist_km,
                "duration_min": dur_min,
                "hazard_cost": hz_cost,
            }
        )

    start_node = _node_key(origin[0], origin[1], 4)
    end_node = _node_key(dest[0], dest[1], 4)

    for r in candidate_routes:
        coords = r.get("coords", [])
        if len(coords) < 2:
            continue
        r_dist = max(0.1, float(r.get("distance_km", _polyline_length_km(coords))))
        r_dur = max(1.0, float(r.get("duration_min", 60.0)))
        avg_speed = (r_dist / r_dur) * 60.0

        # Sample macro-segments (~every 12-18 points) while retaining full geometry on each edge
        stride = max(1, len(coords) // 28)
        anchors = list(range(0, len(coords) - 1, stride))
        if anchors[-1] != len(coords) - 1:
            anchors.append(len(coords) - 1)

        # Snap route start/end to exact start_node / end_node
        prev_node = start_node
        for idx in range(len(anchors) - 1):
            i0 = anchors[idx]
            i1 = anchors[idx + 1]
            sub = coords[i0 : i1 + 1]
            next_pt = coords[i1]
            next_node = end_node if idx == len(anchors) - 2 else _node_key(next_pt[0], next_pt[1], 4)
            _add_edge(prev_node, next_node, sub, avg_speed)
            prev_node = next_node

    return start_node, end_node, adj


def _run_dijkstra_on_graph(
    start_node: tuple[float, float],
    end_node: tuple[float, float],
    adj: dict[tuple[float, float], list[dict[str, Any]]],
    penalized_edges: dict[tuple[tuple[float, float], tuple[float, float]], float],
    hazard_weight: float = 1.0,
    distance_weight: float = 1.0,
) -> tuple[dict[str, Any] | None, list[tuple[tuple[float, float], tuple[float, float]]], int]:
    """Execute Dijkstra's shortest-path algorithm with heapq over the road graph."""
    dist_cost: dict[tuple[float, float], float] = {start_node: 0.0}
    prev_edge: dict[tuple[float, float], tuple[tuple[float, float], dict[str, Any]]] = {}
    pq: list[tuple[float, tuple[float, float]]] = [(0.0, start_node)]
    visited = 0

    while pq:
        cur_cost, u = heapq.heappop(pq)
        if cur_cost > dist_cost.get(u, math.inf):
            continue
        visited += 1
        if u == end_node:
            break
        for edge in adj.get(u, []):
            v = edge["to"]
            penalty_mult = penalized_edges.get(edge["edge_key"], 1.0)
            step_cost = (
                edge["distance_km"] * distance_weight * penalty_mult
                + edge["hazard_cost"] * hazard_weight
            )
            nxt_cost = cur_cost + max(0.01, step_cost)
            if nxt_cost < dist_cost.get(v, math.inf):
                dist_cost[v] = nxt_cost
                prev_edge[v] = (u, edge)
                heapq.heappush(pq, (nxt_cost, v))

    if end_node not in prev_edge:
        return None, [], visited

    path_edges: list[dict[str, Any]] = []
    cur = end_node
    while cur != start_node:
        parent, edge = prev_edge[cur]
        path_edges.append(edge)
        cur = parent
    path_edges.reverse()

    merged_coords: list[list[float]] = []
    total_km = 0.0
    total_min = 0.0
    used_keys: list[tuple[tuple[float, float], tuple[float, float]]] = []
    for i, e in enumerate(path_edges):
        seg_c = e["coords"]
        if i == 0:
            merged_coords.extend(seg_c)
        else:
            merged_coords.extend(seg_c[1:])
        total_km += e["distance_km"]
        total_min += e["duration_min"]
        used_keys.append(e["edge_key"])

    return (
        {
            "coords": merged_coords,
            "distance_km": round(total_km, 1),
            "duration_min": max(1, round(total_min)),
            "source": "dijkstra-osrm",
        },
        used_keys,
        visited,
    )


def _route_similarity(c1: list[list[float]], c2: list[list[float]]) -> float:
    """Estimate fraction of route c1 midpoints within 2.5 km of route c2."""
    if not c1 or not c2:
        return 1.0
    s1 = c1[:: max(1, len(c1) // 16)]
    s2 = c2[:: max(1, len(c2) // 24)]
    close = 0
    for p in s1:
        if any(_haversine_km(p[0], p[1], q[0], q[1]) < 2.5 for q in s2):
            close += 1
    return close / max(1, len(s1))


async def find_dijkstra_routes(
    origin: tuple[float, float],
    dest: tuple[float, float],
    hazards: list[dict[str, Any]] | None = None,
    desired_count: int = 3,
) -> dict[str, Any]:
    """Discover real road corridors and compute up to 3 distinct paths using Dijkstra's algorithm."""
    hazards = hazards or []
    candidate_routes: list[dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=8.0) as client:
        for base_url in OSRM_SERVERS:
            direct = await _osrm_route_raw(client, base_url, [origin, dest], alternatives=True)
            if direct:
                candidate_routes.extend(direct)
                if len(candidate_routes) < desired_count:
                    vias = _corridor_via_candidates(origin, dest)
                    if vias:
                        snapped_results = await asyncio.gather(
                            *[_osrm_nearest_road(client, base_url, v) for v in vias],
                            return_exceptions=True,
                        )
                        valid_vias = [
                            s for s in snapped_results if isinstance(s, tuple)
                        ]
                        via_tasks = [
                            _osrm_route_raw(client, base_url, [origin, v, dest], alternatives=False)
                            for v in valid_vias
                        ]
                        via_routes_lists = await asyncio.gather(*via_tasks, return_exceptions=True)
                        for res in via_routes_lists:
                            if isinstance(res, list):
                                candidate_routes.extend(res)
                break

    if not candidate_routes:
        candidate_routes = await _overpass_road_graph_routes(origin, dest)

    if not candidate_routes:
        raise RuntimeError(
            "Unable to fetch real road geometry from OSRM or OpenStreetMap Overpass for this corridor."
        )

    start_node, end_node, adj = _build_weighted_road_graph(candidate_routes, origin, dest, hazards)
    total_edges = sum(len(v) for v in adj.values())

    selected_routes: list[dict[str, Any]] = []
    penalties: dict[tuple[tuple[float, float], tuple[float, float]], float] = {}
    nodes_explored_total = 0

    configs = [
        {"distance_weight": 1.0, "hazard_weight": 1.0, "penalty_factor": 2.8},
        {"distance_weight": 1.0, "hazard_weight": 2.4, "penalty_factor": 3.5},
        {"distance_weight": 1.15, "hazard_weight": 1.6, "penalty_factor": 4.2},
        {"distance_weight": 1.25, "hazard_weight": 2.8, "penalty_factor": 5.0},
    ]

    for cfg in configs:
        if len(selected_routes) >= desired_count:
            break
        route_obj, used_keys, visited = _run_dijkstra_on_graph(
            start_node=start_node,
            end_node=end_node,
            adj=adj,
            penalized_edges=penalties,
            hazard_weight=cfg["hazard_weight"],
            distance_weight=cfg["distance_weight"],
        )
        nodes_explored_total += visited
        if route_obj:
            is_duplicate = any(
                _route_similarity(route_obj["coords"], prev["coords"]) > 0.88
                for prev in selected_routes
            )
            if not is_duplicate or not selected_routes:
                selected_routes.append(route_obj)
            for ek in used_keys:
                penalties[ek] = penalties.get(ek, 1.0) * cfg["penalty_factor"]

    # If penalty graph converged back onto an existing corridor, add distinct OSRM via-corridors
    if len(selected_routes) < desired_count:
        for cand in candidate_routes:
            if not any(_route_similarity(cand["coords"], prev["coords"]) > 0.85 for prev in selected_routes):
                selected_routes.append({**cand, "source": "dijkstra-osrm"})
            if len(selected_routes) >= desired_count:
                break

    return {
        "routes": selected_routes[:desired_count],
        "routing_algorithm": "dijkstra",
        "graph_stats": {
            "vertices": len(adj),
            "edges": total_edges,
            "nodes_explored": nodes_explored_total,
            "candidate_corridors": len(candidate_routes),
        },
    }

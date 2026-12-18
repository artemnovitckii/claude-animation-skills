#!/usr/bin/env python3
"""Build code-generated map geometry for the Goldsboro documentary.

Reads the public-domain U.S. Census cartographic boundary data packaged in
us-atlas (TopoJSON, 1:10m) and writes a compact JSON of projected SVG paths
plus viewboxes used by the Remotion compositions.

Sources:
  - https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json
  - https://cdn.jsdelivr.net/npm/us-atlas@3/counties-10m.json
us-atlas is by Mike Bostock (ISC licence), derived from U.S. Census Bureau
cartographic boundary files (public domain).
"""
from __future__ import annotations

import json
import math
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DOC = Path(__file__).resolve().parents[2]
RAW = ROOT / ".work" / "goldsboro" / "raw" / "maps"
OUT = DOC / "archives" / "maps"

LON0 = -84.5
LAT0 = 36.8
LON_SCALE = 81.4  # px per degree of longitude at ~35.5 N
LAT_SCALE = 100.0  # px per degree of latitude


def project(lon: float, lat: float) -> tuple[float, float]:
    return ((lon - LON0) * LON_SCALE, (LAT0 - lat) * LAT_SCALE)


def decode_topology(topo: dict) -> tuple[list[list[tuple[float, float]]], float, float]:
    """Decode TopoJSON arcs into absolute lon/lat coordinate lists."""
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    return arcs, sx, sy


def ring_points(ring_arc_ids: list[int], arcs) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    for aid in ring_arc_ids:
        if aid >= 0:
            seg = arcs[aid]
        else:
            seg = list(reversed(arcs[~aid]))
        if pts and seg and abs(pts[-1][0] - seg[0][0]) < 1e-12 and abs(pts[-1][1] - seg[0][1]) < 1e-12:
            seg = seg[1:]
        pts.extend(seg)
    return pts


def geometry_rings(geom: dict, arcs) -> list[list[tuple[float, float]]]:
    """Return all rings (outer + holes) of a Polygon/MultiPolygon."""
    rings = []
    if geom["type"] == "Polygon":
        for ring in geom["arcs"]:
            rings.append(ring_points(ring, arcs))
    elif geom["type"] == "MultiPolygon":
        for poly in geom["arcs"]:
            for ring in poly:
                rings.append(ring_points(ring, arcs))
    return rings


def rings_to_path(rings: list[list[tuple[float, float]]], nd: int = 1) -> str:
    parts = []
    for ring in rings:
        if len(ring) < 3:
            continue
        pts = [project(lon, lat) for lon, lat in ring]
        d = [f"M{pts[0][0]:.{nd}f},{pts[0][1]:.{nd}f}"]
        for x, y in pts[1:]:
            d.append(f"L{x:.{nd}f},{y:.{nd}f}")
        d.append("Z")
        parts.append("".join(d))
    return "".join(parts)


def bbox_of(rings):
    xs = [project(lon, lat)[0] for ring in rings for lon, lat in ring]
    ys = [project(lon, lat)[1] for ring in rings for lon, lat in ring]
    return min(xs), min(ys), max(xs), max(ys)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    def map_src(name: str) -> Path:
        for cand in (RAW / name, OUT / f"us-atlas_{name}"):
            if cand.exists():
                return cand
        raise FileNotFoundError(f"us-atlas source not found: {name} (looked in {RAW} and {OUT})")

    states_topo = json.loads(map_src("states-10m.json").read_text())
    counties_topo = json.loads(map_src("counties-10m.json").read_text())
    states_arcs, _, _ = decode_topology(states_topo)
    counties_arcs, _, _ = decode_topology(counties_topo)

    states_geoms = {str(g["id"]).zfill(2): g for g in states_topo["objects"]["states"]["geometries"]}
    counties_geoms = {str(g["id"]).zfill(5): g for g in counties_topo["objects"]["counties"]["geometries"]}

    nc_geom = states_geoms["37"]
    nc_rings = geometry_rings(nc_geom, states_arcs)
    nc_bbox = bbox_of(nc_rings)

    neighbors = {}
    for fips, name in [("51", "virginia"), ("45", "south_carolina"), ("47", "tennessee"), ("13", "georgia")]:
        neighbors[name] = rings_to_path(geometry_rings(states_geoms[fips], states_arcs))

    nc_path = rings_to_path(nc_rings)

    # Wayne County + surrounding counties for the regional map.
    wayne_fips = "37191"
    wayne_geom = counties_geoms[wayne_fips]
    wayne_rings = geometry_rings(wayne_geom, counties_arcs)
    wb = bbox_of(wayne_rings)
    wayne_cx, wayne_cy = (wb[0] + wb[2]) / 2, (wb[1] + wb[3]) / 2

    nc_counties = {}
    nc_county_rings = {}
    for fips, geom in sorted(counties_geoms.items()):
        if not fips.startswith("37"):
            continue
        rings = geometry_rings(geom, counties_arcs)
        nc_county_rings[fips] = rings
        nc_counties[fips] = rings_to_path(rings)

    # Neighbouring counties around Wayne (all NC counties drawn lightly in region view).
    wayne_path = nc_counties[wayne_fips]

    # Cities / landmarks (lon, lat) -> projected px
    landmarks = {
        "goldsboro": {"label": "GOLDSBORO", "lon": -77.9928, "lat": 35.3849},
        "sjafb": {"label": "SEYMOUR JOHNSON AFB", "lon": -77.959, "lat": 35.3394},
        "faro": {"label": "FARO / EUREKA AREA", "lon": -77.8583, "lat": 35.4936},
        "raleigh": {"label": "RALEIGH", "lon": -78.6382, "lat": 35.7796},
        "charlotte": {"label": "CHARLOTTE", "lon": -80.8431, "lat": 35.2271},
        "wilmington": {"label": "WILMINGTON", "lon": -77.9447, "lat": 34.2257},
        "nags_head": {"label": "NAGS HEAD", "lon": -75.5244, "lat": 35.7921},
    }
    for v in landmarks.values():
        v["x"], v["y"] = project(v["lon"], v["lat"])

    # Schematic offshore alert route (illustrative; not the accident flight path).
    route_ll = [
        (-77.959, 35.3394),   # Seymour Johnson AFB
        (-77.55, 35.25),
        (-77.00, 35.12),
        (-76.40, 35.02),
        (-75.85, 34.96),
        (-75.35, 34.91),      # offshore entry
        (-75.05, 34.92),      # racetrack start (ocean)
        (-74.93, 34.99),
        (-75.06, 35.07),
        (-75.33, 35.06),
        (-75.40, 34.98),
        (-75.15, 34.88),
        (-75.02, 34.95),      # rejoins pattern
        (-75.35, 34.91),
        (-75.85, 34.96),
        (-76.40, 35.02),
        (-77.00, 35.12),
        (-77.55, 35.25),
        (-77.959, 35.3394),   # back to base
    ]
    route = [list(project(lon, lat)) for lon, lat in route_ll]
    outbound = route[:10]
    holding_loop = route[9:14]
    inbound = route[13:]

    # Viewboxes (all at the 10:7 aspect ratio used by the map stages).
    aspect = 10 / 7

    def vb(cx, cy, w):
        h = w / aspect
        return [round(cx - w / 2, 2), round(cy - h / 2, 2), round(w, 2), round(h, 2)]

    # NC state overview: NC + Atlantic shelf for the schematic route.
    state_vb = [-95, -128, 930, 651]
    region_vb = vb(wayne_cx + 3, wayne_cy - 1, 205)
    zoom_vb = vb((landmarks["goldsboro"]["x"] + landmarks["faro"]["x"]) / 2 + 2,
                 (landmarks["goldsboro"]["y"] + landmarks["faro"]["y"]) / 2, 78)

    data = {
        "generated_by": "code/python/build_map.py",
        "projection": {
            "type": "equirectangular",
            "lon0": LON0, "lat0": LAT0,
            "lon_scale_px_per_deg": LON_SCALE, "lat_scale_px_per_deg": LAT_SCALE,
            "note": "x=(lon-lon0)*81.4 ; y=(lat0-lat)*100 (px per degree longitude scaled for ~35.5N)",
        },
        "viewBoxes": {"state": state_vb, "region": region_vb, "zoom": zoom_vb},
        "state": {"north_carolina": nc_path, "neighbors": neighbors, "counties": nc_counties},
        "wayne_county": wayne_path,
        "nc_bbox": [round(v, 2) for v in nc_bbox],
        "wayne_bbox": [round(v, 2) for v in wb],
        "landmarks": landmarks,
        "route": {"all": route, "outbound": outbound, "holding_loop": holding_loop, "inbound": inbound},
    }
    (OUT / "goldsboro_map_paths.json").write_text(json.dumps(data, separators=(",", ":")))

    # Keep the source TopoJSON files in the archives for reproducibility.
    shutil.copy2(map_src("states-10m.json"), OUT / "us-atlas_states-10m.json")
    shutil.copy2(map_src("counties-10m.json"), OUT / "us-atlas_counties-10m.json")

    # Small SVG preview for quick inspection (not used in the film).
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, state_vb))}" width="1200" height="840">',
        '<rect x="-200" y="-200" width="1500" height="1100" fill="#0a1218"/>',
        "".join(f'<path d="{d}" fill="#111d26" stroke="#2b3d49" stroke-width="1.2"/>' for d in neighbors.values()),
        f'<path d="{nc_path}" fill="#182b34" stroke="#8ea6b0" stroke-width="1.6"/>',
        f'<path d="{wayne_path}" fill="#e0a45a" stroke="#f4d3a0" stroke-width="1"/>',
        f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in route)}" fill="none" stroke="#e9b06a" stroke-width="1.6" stroke-dasharray="5 5"/>',
    ]
    for key, lm in landmarks.items():
        r = 5 if key in ("goldsboro", "sjafb", "faro") else 3
        col = "#ffd9a0" if key in ("goldsboro", "sjafb", "faro") else "#9fb6c0"
        svg.append(f'<circle cx="{lm["x"]:.1f}" cy="{lm["y"]:.1f}" r="{r}" fill="{col}"/>')
        svg.append(f'<text x="{lm["x"] + 8:.1f}" y="{lm["y"] + 4:.1f}" fill="#dce7ec" font-family="Arial, sans-serif" font-size="11" letter-spacing="1">{lm["label"]}</text>')
    svg.append("</svg>")
    (OUT / "north_carolina_schematic.svg").write_text("\n".join(svg))

    print("state viewBox", state_vb, "region", region_vb, "zoom", zoom_vb)
    print("NC bbox", data["nc_bbox"], "Wayne bbox", data["wayne_bbox"])
    for k in ("goldsboro", "sjafb", "faro"):
        lm = landmarks[k]
        print(k, round(lm["x"], 1), round(lm["y"], 1))
    print("json bytes", (OUT / "goldsboro_map_paths.json").stat().st_size)


if __name__ == "__main__":
    main()

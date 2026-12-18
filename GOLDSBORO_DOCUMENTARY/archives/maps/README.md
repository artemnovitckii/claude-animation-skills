# archives/maps/ — map data and generated geometry

| File | Description |
|---|---|
| `us-atlas_states-10m.json` | us-atlas states-10m TopoJSON (Mike Bostock; ISC). Underlying boundaries: U.S. Census Bureau (public domain). |
| `us-atlas_counties-10m.json` | us-atlas counties-10m TopoJSON (same licences). |
| `goldsboro_map_paths.json` | Project-generated geometry consumed by the Remotion map component (`src/generated/maps.json` and `public/data/` are copies). Includes state outline, neighbours, NC counties, Wayne County polygon, landmark coordinates, illustrative alert-route polyline and camera viewBoxes. |
| `north_carolina_schematic.svg` | Standalone render of the North Carolina outline and Wayne County highlight for inspection. |

## Projection and camera boxes

- Equirectangular projection defined in `code/python/build_map.py`: `x = (lon + 84.5) × 81.4`, `y = (36.8 − lat) × 100.0` (longitude scaled for ~35.4° N). This is a schematic, not a survey projection.
- ViewBoxes: state `[-95, -128, 930, 651]`, region `[425.13, 70.04, 205, 143.5]`, zoom `[498.16, 108.77, 78, 54.6]`.
- Landmarks used on screen: Goldsboro (35.3849, −77.9928), Seymour Johnson AFB (35.3394, −77.9590), Faro (35.4936, −77.8583 — approximate crash area, not a surveyed point).
- The alert route in Scene 2 is an **illustrative simplification** (outbound, offshore patrol loop, return); it is not the reconstructed flight path.

## Rebuilding

```
python3 code/python/build_map.py
```

Reads the us-atlas JSON files from this folder (or the research working copies) and rewrites `goldsboro_map_paths.json`, the SVG and the Remotion copies. All maps are labelled on screen as schematic, approximate and not to scale.

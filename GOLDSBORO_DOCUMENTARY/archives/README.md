# archives/ — raw historical material

Originals and derived reference files kept for provenance. What appears on screen and its exact treatment is listed in `../credits/asset_licences.csv`; source citations are in `../research/historical_sources.md`.

```
archives/
├── photographs/    archival photos (USAF 1961 Goldsboro, B-52G, LoC FSA/OWI 1939, modern site photos) + SCDR 81-61 figures + modern CC photos
├── footage/        full USAF "B-52 Annual Report 1960" film (webm, 640×480) + clips/ derived clips used in Scenes 1–4
├── documents/      Sandia SCDR 81-61 and SCDR 101-61 (PDF), NARA memo JPEGs, rendered_pages/ PNGs used on screen
└── maps/           us-atlas TopoJSON sources, generated map geometry (goldsboro_map_paths.json), north_carolina_schematic.svg
```

Notes:

- Filenames preserve the original research identifiers. `sandia_scdr_81-61_1961.pdf` was originally saved as `sandia_scdr_8-81_2021.pdf` because the National Security Archive's catalog title misreads the report number; the cover reads **SCDR 81-61**.
- The Eureka memorial marker photograph (RJHaas, Commons) could not be downloaded: the server returned an HTML error page instead of an image. It was not retained, not used, and is recorded as "not retained" in `research/historical_sources.md` for research transparency.
- Modern photographs (`easement_faro_2025_cc0_pithon314.jpg`, `crash_site_faro_2022_cc_by_sa_darwinpatrick.jpg`) are archived for research context only and do not appear in the film.
- Audio source recordings (Freesound CC0 MP3s) are kept separately under `audio/sound_effects/sources/` rather than duplicated here.
- Remotion loads only the streamlined copies in `code/remotion/public/` (the photos, document pages and footage clips used on screen, plus fonts, grain and final mix). The unused research photos and rendered pages stay here only.

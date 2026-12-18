#!/usr/bin/env python3
"""Copy researched raw assets into the deliverable tree + Remotion public/.

Keeps originals under archives/ with clear names and puts only what the
Remotion project loads (files named in src/**/staticFile) in code/remotion/public/.
"""
from __future__ import annotations

import shutil
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
DOC = Path(__file__).resolve().parents[2]
RAW = ROOT / ".work" / "goldsboro" / "raw"    # research downloads (not shipped); edits since then live in archives/
PREV = ROOT / ".work" / "goldsboro" / "previews"
PUB = DOC / "code" / "remotion" / "public"


def cp(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
    print(f"copied {src.name} -> {dst.relative_to(DOC)} ({dst.stat().st_size // 1024} KB)")


def main() -> None:
    for sub in ["archives/photographs", "archives/footage/clips", "archives/documents/rendered_pages",
                "archives/documents/figures", "archives/maps", "audio/sound_effects/sources",
                "code/remotion/public/photos", "code/remotion/public/docs", "code/remotion/public/footage",
                "code/remotion/public/fonts", "code/remotion/public/textures", "code/remotion/public/audio"]:
        (DOC / sub).mkdir(parents=True, exist_ok=True)

    photos = {
        "b52g_in_flight_20.jpg": "b52g_in_flight_usaf_01.jpg",
        "b52g_in_flight_21.jpg": "b52g_in_flight_usaf_02.jpg",
        "b52g_griffiss_22.jpg": "b52g_griffiss_parked_usaf.jpg",
        "b52g_in_flight_20.jpg__alt": None,
        "goldsboro_weapon1_color.jpg": "goldsboro_weapon1_color_usaf_1961.jpg",
        "goldsboro_weapon1_bw.jpg": "goldsboro_weapon1_bw_usaf_1961.jpg",
        "goldsboro_mk39_closeup.jpg": "goldsboro_weapon1_closeup_usaf_1961.jpg",
        "goldsboro_buried_recovery.jpg": "goldsboro_buried_recovery_usaf_1961.jpg",
        "mc772_weapon2.jpg": "mc772_switch_weapon2_aec_1961.jpg",
        "mk39_weapon1_trajectory.jpg": "sandia_fig4_weapon1_trajectory_1961.jpg",
        "mk39_weapon2_trajectory.jpg": "sandia_fig6_weapon2_trajectory_1961.jpg",
        "mk39_normal_trajectory.jpg": "sandia_fig2_normal_trajectory_1961.jpg",
        "easement_2025.jpg": "easement_faro_2025_cc0_pithon314.jpg",
        "crash_site_2022.jpg": "crash_site_faro_2022_cc_by_sa_darwinpatrick.jpg",
        "marker_eureka.jpg": "eureka_marker_cc_by_sa_rjhaas.jpg",
        "mc772_switch.jpg": "mc772_switch_sandia_2010.jpg",
    }
    for src_name, dst_name in photos.items():
        if dst_name is None:
            continue
        cp(RAW / "photos" / src_name, DOC / "archives" / "photographs" / dst_name)
    cp(RAW / "docs" / "loc_wake_hay_1939_v.jpg", DOC / "archives" / "photographs" / "loc_wake_county_hay_1939.jpg")
    cp(PREV / "docs" / "render" / "sandia81_p01.png", DOC / "archives" / "documents" / "rendered_pages" / "sandia_scdr_81-61_p01_cover.png")
    cp(PREV / "docs" / "render" / "sandia81_p04.png", DOC / "archives" / "documents" / "rendered_pages" / "sandia_scdr_81-61_p04_summary.png")
    cp(PREV / "docs" / "render" / "sandia81_p10.png", DOC / "archives" / "documents" / "rendered_pages" / "sandia_scdr_81-61_p10_analysis.png")
    cp(PREV / "docs" / "render" / "sandia81_p13.png", DOC / "archives" / "documents" / "rendered_pages" / "sandia_scdr_81-61_p13_mc772.png")

    cp(RAW / "docs" / "sandia_scdr_8-81_2021.pdf", DOC / "archives" / "documents" / "sandia_scdr_81-61_1961.pdf")
    cp(RAW / "docs" / "sandia_scdr_101-61_2021.pdf", DOC / "archives" / "documents" / "sandia_scdr_101-61_1961.pdf")
    cp(RAW / "docs" / "nara_NARA_Goldsboro-Nuclear-Accident-1.jpg", DOC / "archives" / "documents" / "nara_parker_jones_memo_page1_1969.jpg")
    cp(RAW / "docs" / "nara_NARA_Goldsboro-Nuclear-Accident-2.jpg", DOC / "archives" / "documents" / "nara_parker_jones_memo_page2_1969.jpg")

    # Footage: full archival source film + derived clips
    cp(RAW / "film" / "commons_b52_480p.webm", DOC / "archives" / "footage" / "B52_Annual_Report_1960_USAF_640x480.webm")
    for clip in ["clip_clouds.mp4", "clip_profile.mp4", "clip_headon.mp4", "clip_bank.mp4"]:
        cp(RAW / "film" / "clips" / clip, DOC / "archives" / "footage" / "clips" / clip)
        cp(RAW / "film" / "clips" / clip, PUB / "footage" / clip)

    # Public copies: photos
    pub_photos = {
        "b52g_in_flight_usaf_01.jpg": "b52g_in_flight_01.jpg",
        "b52g_in_flight_usaf_02.jpg": "b52g_in_flight_02.jpg",
        "goldsboro_weapon1_color_usaf_1961.jpg": "weapon1_color.jpg",
        "goldsboro_weapon1_bw_usaf_1961.jpg": "weapon1_bw.jpg",
        "goldsboro_weapon1_closeup_usaf_1961.jpg": "weapon1_closeup.jpg",
        "goldsboro_buried_recovery_usaf_1961.jpg": "buried_recovery.jpg",
        "loc_wake_county_hay_1939.jpg": "loc_wake_hay_1939.jpg",
    }
    for src, dst in pub_photos.items():
        cp(DOC / "archives" / "photographs" / src, PUB / "photos" / dst)

    # Public copies: documents
    pub_docs = {
        "rendered_pages/sandia_scdr_81-61_p10_analysis.png": "sandia_p10_analysis.png",
        "rendered_pages/sandia_scdr_81-61_p13_mc772.png": "sandia_p13_mc772.png",
    }
    for src, dst in pub_docs.items():
        cp(DOC / "archives" / "documents" / src, PUB / "docs" / dst)
    cp(DOC / "archives" / "documents" / "nara_parker_jones_memo_page2_1969.jpg", PUB / "docs" / "nara_memo_2.jpg")

    # Freesound CC0 sources
    fs_map = {
        "476694": "RobertMThomas", "552160": "quantumriver", "210220": "ERR0", "565140": "SamsterBirdies",
        "770200": "deep_", "451952": "kyles", "392486": "gpag1", "383068": "Kinoton", "449127": "HarpyHarpHarp",
        "652588": "VishwaJay", "189446": "qubodup", "534856": "m_cel", "728515": "doudar41", "740999": "Mafon2",
    }
    for sid, author in fs_map.items():
        src = RAW / "audio" / f"freesound_{sid}_{author}.mp3"
        cp(src, DOC / "audio" / "sound_effects" / "sources" / f"freesound_{sid}_{author}.mp3")

    # Fonts (OFL)
    fonts = ["inter-500-normal.woff2", "inter-600-normal.woff2", "inter-700-normal.woff2",
             "inter-tight-latin-700-normal.woff2", "inter-tight-latin-800-normal.woff2",
             "jetbrains-mono-latin-500-normal.woff2", "poppins-latin-500-normal.woff2", "poppins-latin-600-normal.woff2"]
    for f in fonts:
        cp(ROOT / "kit" / "fonts" / f, PUB / "fonts" / f)
    for lic in ["OFL-inter.txt", "OFL-intertight.txt", "OFL-jetbrainsmono.txt", "OFL-poppins.txt"]:
        cp(ROOT / "kit" / "fonts" / lic, DOC / "code" / "remotion" / "public" / "fonts" / lic)

    # Film grain overlay (procedurally generated, original)
    rng = np.random.default_rng(1961)
    h, w = 1920, 1080
    # blend fine grain with very soft low-frequency mottling
    fine = rng.normal(0, 1, (h, w)).astype(np.float32)
    coarse = rng.normal(0, 1, (h // 8, w // 8)).astype(np.float32)
    coarse = np.array(Image.fromarray(((coarse - coarse.min()) / (coarse.max() - coarse.min()) * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0 - 0.5
    g = np.clip(128 + fine * 26 + coarse * 14, 0, 255).astype(np.uint8)
    Image.fromarray(np.stack([g, g, g], axis=-1)).save(PUB / "textures" / "grain.png", optimize=True)
    print("grain.png written", (PUB / "textures" / "grain.png").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()

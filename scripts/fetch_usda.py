"""Download the latest official USDA FoodData Central JSON archives (CC0-1.0).

Fetches:
  1. Latest Foundation Foods JSON archive (auto-discovered from fdc.nal.usda.gov)
  2. SR Legacy 2018-04 JSON archive (canonical final release)

Usage:
  python scripts/fetch_usda.py [--force]
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
FDC_DOWNLOAD_PAGE = "https://fdc.nal.usda.gov/download-datasets"
FDC_BASE = "https://fdc.nal.usda.gov"
SR_LEGACY_PATH = "/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip"


def discover_latest_foundation_url() -> tuple[str, str]:
    req = urllib.request.Request(
        FDC_DOWNLOAD_PAGE,
        headers={"User-Agent": "wholefood-nutri-pipeline/1.0 (+https://github.com/wholefood-nutri)"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        html = resp.read().decode("utf-8", errors="ignore")
    matches = sorted(
        set(re.findall(r"/fdc-datasets/FoodData_Central_foundation_food_json_(\d{4}-\d{2}-\d{2})\.zip", html))
    )
    if not matches:
        raise RuntimeError("Could not discover Foundation Foods JSON URL from USDA FDC page.")
    latest_date = matches[-1]
    url = f"{FDC_BASE}/fdc-datasets/FoodData_Central_foundation_food_json_{latest_date}.zip"
    return url, latest_date


def download_file(url: str, dest: Path, force: bool = False) -> None:
    if dest.exists() and dest.stat().st_size > 100_000 and not force:
        print(f"[skip] {dest.name} already exists ({dest.stat().st_size:,} bytes)")
        return
    print(f"[download] {url} -> {dest}")
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "wholefood-nutri-pipeline/1.0 (+https://github.com/wholefood-nutri)"},
    )
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(req, timeout=180) as resp, open(tmp, "wb") as out:
        while True:
            chunk = resp.read(1 << 16)
            if not chunk:
                break
            out.write(chunk)
    tmp.replace(dest)
    print(f"[ok] {dest.name} ({dest.stat().st_size:,} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Download USDA FoodData Central JSON datasets.")
    parser.add_argument("--force", action="store_true", help="Re-download even if files already exist.")
    parser.add_argument("--foundation-date", help="Pin a specific Foundation Foods release date (YYYY-MM-DD).")
    args = parser.parse_args()

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if args.foundation_date:
        ff_date = args.foundation_date
        ff_url = f"{FDC_BASE}/fdc-datasets/FoodData_Central_foundation_food_json_{ff_date}.zip"
    else:
        ff_url, ff_date = discover_latest_foundation_url()

    ff_dest = RAW_DIR / f"foundation_{ff_date}.zip"
    sr_dest = RAW_DIR / "sr_legacy_2018-04.zip"

    download_file(ff_url, ff_dest, force=args.force)
    download_file(f"{FDC_BASE}{SR_LEGACY_PATH}", sr_dest, force=args.force)

    manifest = {
        "foundation": {"release": ff_date, "file": ff_dest.name, "url": ff_url, "license": "CC0-1.0"},
        "sr_legacy": {
            "release": "2018-04",
            "file": sr_dest.name,
            "url": f"{FDC_BASE}{SR_LEGACY_PATH}",
            "license": "CC0-1.0",
        },
    }
    (RAW_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("[done] Updated data/raw/manifest.json")


if __name__ == "__main__":
    main()

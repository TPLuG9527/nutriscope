"""Download official USDA FoodData Central JSON archives (Foundation Foods latest + SR Legacy 2018-04)."""
from __future__ import annotations

import argparse, json, re, urllib.request
from pathlib import Path

RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"
FDC_BASE = "https://fdc.nal.usda.gov"
SR_PATH = "/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip"
UA = {"User-Agent": "nutriscope-data-pipeline/1.0 (+https://github.com/TPLuG9527/nutriscope)"}


def _discover_latest_foundation() -> tuple[str, str]:
    with urllib.request.urlopen(urllib.request.Request(f"{FDC_BASE}/download-datasets", headers=UA), timeout=30) as resp:
        html = resp.read().decode("utf-8", errors="ignore")
    dates = sorted(set(re.findall(r"/fdc-datasets/FoodData_Central_foundation_food_json_(\d{4}-\d{2}-\d{2})\.zip", html)))
    if not dates:
        raise RuntimeError("Could not discover Foundation Foods JSON URL.")
    return f"{FDC_BASE}/fdc-datasets/FoodData_Central_foundation_food_json_{dates[-1]}.zip", dates[-1]


def _download(url: str, dest: Path, force: bool = False) -> None:
    if dest.exists() and dest.stat().st_size > 100_000 and not force:
        print(f"[skip] {dest.name} ({dest.stat().st_size:,} B)")
        return
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as resp, open(tmp, "wb") as out:
        while chunk := resp.read(1 << 16):
            out.write(chunk)
    tmp.replace(dest)
    print(f"[ok] {dest.name} ({dest.stat().st_size:,} B)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--foundation-date")
    args = ap.parse_args()
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    ff_url, ff_date = (f"{FDC_BASE}/fdc-datasets/FoodData_Central_foundation_food_json_{args.foundation_date}.zip", args.foundation_date) if args.foundation_date else _discover_latest_foundation()
    ff_dest, sr_dest = RAW_DIR / f"foundation_{ff_date}.zip", RAW_DIR / "sr_legacy_2018-04.zip"
    _download(ff_url, ff_dest, args.force)
    _download(f"{FDC_BASE}{SR_PATH}", sr_dest, args.force)
    manifest = {
        "foundation": {"release": ff_date, "file": ff_dest.name, "url": ff_url, "license": "CC0-1.0"},
        "sr_legacy": {"release": "2018-04", "file": sr_dest.name, "url": f"{FDC_BASE}{SR_PATH}", "license": "CC0-1.0"},
    }
    (RAW_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf-8")
    print("[done] Updated data/raw/manifest.json")


if __name__ == "__main__":
    main()

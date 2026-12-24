"""Fetch, validate, and optimize open-licensed real food photos (240x240 progressive JPEG)."""
from __future__ import annotations

import argparse, html, io, json, re, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTO_CAT_PATH, MANIFEST_PATH, GAPS_PATH = ROOT / "data/photo-catalog.json", ROOT / "data/photo-manifest.json", ROOT / "data/photo-gaps.json"
OUT_DIR, CACHE_DIR = ROOT / "apps/client/public/real-foods", ROOT / "data/raw/photo-cache"
USER_AGENT = "NutriScopeBot/1.0 (https://github.com/TPLuG9527/nutriscope; open-source nutrition DB)"
BAD_NAME_RE = re.compile(
    r"\b(map|diagram|structure|molecule|formula|distribution|range|logo|icon|flag|stamp|chart|graph|"
    r"drawing|illustration|sketch|painting|botanical|herbarium|coat_of_arms|emblem|blank|taxonomy|"
    r"anatomy|skeleton|microscope|x-ray|chemical|nutrition_facts|nutrition_label|barcode|packaging|"
    r"supermarket_aisle|farm_field|plantation|wiki|commons|svg|disambig|silhouette|vector|cartoon|"
    r"clipart|infographic|cladogram|phylogen|histolog|spore|pollen|chromosome|karyotype|specimen|"
    r"museum|poster|advert|coin|banknote|statue|memorial|sculpture|engraving|woodcut|lithograph|"
    r"pressed|crop_field|greenhouse|orchard|vineyard|rice_paddy)\b|tree_in_|flower_of_|^flower_|leaves_of_|cell_|field_of_",
    re.I,
)
GOOD_HINT_RE = re.compile(r"(raw|fresh|cooked|boiled|sliced|diced|whole|bowl|plate|dish|food|fruit|vegetable|seed|nut|bean|grain|flour|powder|oil|meat|steak|fillet|fish|shrimp|crab|egg|milk|cheese|yogurt|tofu|mushroom|fungus|tea|coffee|cocoa|matcha|spice|herb|market|harvest|edible|close[-_ ]?up|cross[-_ ]?section|halved|peeled|dried|roasted|steamed|grilled|kitchen)", re.I)
ALLOWED_MIMES, MIN_DIM, THUMB_SIZE, OUT_SIZE, JPEG_QUALITY = {"image/jpeg", "image/png", "image/webp"}, 260, 500, 240, 82
_lock, _last_ts = threading.Lock(), 0.0
_strip_html = lambda t: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", t or ""))).strip()


def http_get(url: str, timeout: int = 25, retries: int = 3, min_gap: float = 0.08) -> bytes:
    global _last_ts
    err: Exception | None = None
    for i in range(retries):
        with _lock:
            if (w := min_gap - (time.monotonic() - _last_ts)) > 0: time.sleep(w)
            _last_ts = time.monotonic()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": USER_AGENT}), timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            err = e
            if e.code not in (429, 500, 502, 503, 504): raise
            ra = e.headers.get("Retry-After")
            time.sleep(min(float(ra) if ra and ra.isdigit() else 1.5 * (i + 1), 12.0))
        except Exception as e:
            err = e; time.sleep(1.0 * (i + 1))
    raise RuntimeError(f"GET failed ({retries}x): {url}: {err}")


def api_json(base: str, params: dict[str, Any]) -> dict[str, Any]:
    return json.loads(http_get(f"{base}?{urllib.parse.urlencode({**params, 'format': 'json'})}", retries=4, min_gap=0.12).decode("utf-8"))


def is_good_title(title: str, desc: str = "") -> bool:
    return not title.lower().endswith((".svg", ".pdf", ".gif", ".tif", ".tiff", ".ogv", ".webm", ".djvu")) and not BAD_NAME_RE.search(f"{title} {desc}")


def score_candidate(title: str, w: int, h: int, mime: str, desc: str) -> float:
    if mime not in ALLOWED_MIMES or not is_good_title(title, desc) or w < MIN_DIM or h < MIN_DIM: return -100.0
    ratio = w / max(h, 1)
    if not (0.42 <= ratio <= 2.4): return -15.0
    return (10.0 + (4.0 if mime == "image/jpeg" else 0) + (5.0 if 0.68 <= ratio <= 1.55 else 2.0 if 0.55 <= ratio <= 1.85 else 0)
            + (3.0 if min(w, h) >= 600 else 0) + (4.0 if GOOD_HINT_RE.search(f"{title} {desc}") else 0))


def parse_ii(page: dict[str, Any] | None) -> dict[str, Any] | None:
    if not page or not (l := page.get("imageinfo")): return None
    ii, meta = l[0], l[0].get("extmetadata") or {}
    return {
        "file_title": page.get("title", ""), "thumb_url": ii.get("thumburl") or ii.get("url"),
        "page_url": ii.get("descriptionurl", ""), "orig_w": int(ii.get("width") or 0), "orig_h": int(ii.get("height") or 0),
        "mime": ii.get("mime", ""), "desc": _strip_html((meta.get("ImageDescription") or {}).get("value"))[:200],
        "author": _strip_html((meta.get("Artist") or {}).get("value"))[:120],
        "license": _strip_html((meta.get("LicenseShortName") or {}).get("value"))[:80] or "CC/PD (Wikimedia)",
    }


def batch_wiki_pageimages(lang: str, titles: dict[str, str]) -> dict[str, dict[str, Any]]:
    base = f"https://{lang}.wikipedia.org/w/api.php"
    keys = [k for k, t in titles.items() if t]
    k2ft: dict[str, str] = {}
    for i in range(0, len(keys), 25):
        chunk = keys[i : i + 25]
        try:
            q = api_json(base, {"action": "query", "redirects": "1", "titles": "|".join(dict.fromkeys(titles[k] for k in chunk)),
                                "prop": "pageimages", "piprop": "name|thumbnail", "pithumbsize": str(THUMB_SIZE)}).get("query") or {}
        except Exception as e:
            print(f"[warn] {lang}.wiki batch {i}: {e}"); continue
        nm, rm = {n["from"]: n["to"] for n in q.get("normalized", [])}, {r["from"]: r["to"] for r in q.get("redirects", [])}
        pages = {p["title"]: p for p in (q.get("pages") or {}).values() if "missing" not in p}
        for k in chunk:
            t = nm.get(rm.get(nm.get(titles[k], titles[k]), nm.get(titles[k], titles[k])), rm.get(nm.get(titles[k], titles[k]), nm.get(titles[k], titles[k])))
            if (p := pages.get(t)) and p.get("pageimage") and is_good_title(fn := f"File:{p['pageimage']}"):
                k2ft[k] = fn

    results: dict[str, dict[str, Any]] = {}
    work = list(k2ft)
    for api_base in ("https://commons.wikimedia.org/w/api.php", base):
        if not work: break
        nxt: list[str] = []
        for i in range(0, len(work), 25):
            chunk = work[i : i + 25]
            try:
                q = api_json(api_base, {"action": "query", "titles": "|".join(dict.fromkeys(k2ft[k] for k in chunk)),
                                        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": str(THUMB_SIZE)}).get("query") or {}
            except Exception as e:
                print(f"[warn] imageinfo {api_base}: {e}"); continue
            nm = {n["from"]: n["to"] for n in q.get("normalized", [])}
            by_t = {p["title"]: p for p in (q.get("pages") or {}).values()}
            for k in chunk:
                ft = nm.get(k2ft[k], k2ft[k])
                info = parse_ii(by_t.get(ft) or by_t.get(ft.replace("_", " ")))
                if info and info["thumb_url"] and (sc := score_candidate(info["file_title"], info["orig_w"], info["orig_h"], info["mime"], info["desc"])) > 0:
                    results[k] = {**info, "source": f"wikipedia_{lang}", "score": sc}
                else:
                    nxt.append(k)
        work = nxt
    return results


def search_commons(item: dict[str, Any]) -> dict[str, Any] | None:
    best, best_sc = None, 0.0
    for q in dict.fromkeys(s.strip() for s in (item.get("commons_query") or "", item.get("wiki_en") or "") if s.strip()):
        try:
            pages = ((api_json("https://commons.wikimedia.org/w/api.php", {
                "action": "query", "generator": "search", "gsrnamespace": "6", "gsrlimit": "8",
                "gsrsearch": f"{q} filetype:bitmap", "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": str(THUMB_SIZE),
            }).get("query") or {}).get("pages") or {}).values()
        except Exception:
            continue
        for p in pages:
            if (info := parse_ii(p)) and info["thumb_url"] and (sc := score_candidate(info["file_title"], info["orig_w"], info["orig_h"], info["mime"], info["desc"])) > best_sc:
                best_sc, best = sc, {**info, "source": "wikimedia_commons", "score": sc}
        if best and best_sc >= 18.0: break
    return best


def save_jpeg(raw: bytes, dest: Path) -> tuple[bool, str, int]:
    try:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
    except Exception as e:
        return False, f"decode_error:{e}", 0
    rgb = Image.alpha_composite(Image.new("RGBA", im.size, (246, 244, 239, 255)), im.convert("RGBA")).convert("RGB") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    arr = np.asarray(rgb, dtype=np.float32)
    if float(arr.std()) < 18.0: return False, "flat_image", 0
    if float(((arr[:, :, 0] > 246) & (arr[:, :, 1] > 246) & (arr[:, :, 2] > 246)).mean()) > 0.88: return False, "mostly_white", 0
    buf = io.BytesIO()
    ImageOps.fit(rgb, (OUT_SIZE, OUT_SIZE), method=Image.Resampling.LANCZOS).save(buf, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    data = buf.getvalue(); dest.write_bytes(data)
    return True, "ok", len(data)


def download_photo(pk: str, info: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    try:
        ok, reason, nb = save_jpeg(http_get(info["thumb_url"], retries=3, min_gap=0.06), OUT_DIR / f"{pk}.jpg")
        if not ok: return pk, {**info, "status": "missing", "reason": reason, "bytes": 0, "file": None}
        return pk, {"file": f"real-foods/{pk}.jpg", "status": "low_res" if min(info["orig_w"], info["orig_h"]) < 360 else "ok",
                    "source": info["source"], "file_title": info["file_title"], "page_url": info["page_url"],
                    "author": info["author"], "license": info["license"], "orig_w": info["orig_w"], "orig_h": info["orig_h"], "bytes": nb}
    except Exception as e:
        return pk, {"file": None, "status": "missing", "reason": str(e)[:120], "bytes": 0, "source": info.get("source")}


def render_contact_sheet(keys_with_labels: list[tuple[str, str]], out_path: Path, cols: int = 7, title: str = "") -> None:
    cw, ch, pad, hh = 160, 188, 12, 44 if title else 12
    rows = (len(keys_with_labels) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cw + (cols + 1) * pad, hh + rows * (ch + pad) + pad), (247, 245, 240))
    draw = ImageDraw.Draw(canvas)
    try: font, tfont, sm = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 14), ImageFont.truetype(r"C:\Windows\Fonts\msyhbd.ttc", 20), ImageFont.load_default()
    except Exception: font = tfont = sm = ImageFont.load_default()
    if title: draw.text((pad, 10), title, fill=(24, 62, 44), font=tfont)
    for idx, (pk, label) in enumerate(keys_with_labels):
        r, c = divmod(idx, cols); x, y = pad + c * (cw + pad), hh + r * (ch + pad)
        draw.rounded_rectangle([x, y, x + cw, y + ch], radius=10, fill=(255, 255, 255), outline=(218, 224, 218), width=1)
        jpg = OUT_DIR / f"{pk}.jpg"
        if jpg.exists(): canvas.paste(Image.open(jpg).convert("RGB").resize((cw - 16, cw - 16), Image.Resampling.LANCZOS), (x + 8, y + 8))
        else: draw.rectangle([x + 8, y + 8, x + cw - 8, y + cw - 8], fill=(238, 232, 224)); draw.text((x + 36, y + 66), "MISSING", fill=(168, 72, 52), font=font)
        draw.text((x + 8, y + cw - 4), label[:10], fill=(32, 44, 38), font=font)
        draw.text((x + 8, y + cw + 15), pk[:18], fill=(108, 120, 114), font=sm)
    canvas.save(out_path, format="PNG", optimize=True)
    print(f"[sheet] Saved {out_path} ({len(keys_with_labels)} items)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--contact-sheets-dir", type=Path); ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--force", action="store_true"); ap.add_argument("--workers", type=int, default=5)
    args = ap.parse_args()
    OUT_DIR.mkdir(parents=True, exist_ok=True); CACHE_DIR.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(PHOTO_CAT_PATH.read_text("utf-8"))["items"][: args.limit or None]
    by_key = {x["photo_key"]: x for x in catalog}
    existing = json.loads(MANIFEST_PATH.read_text("utf-8")).get("items", {}) if MANIFEST_PATH.exists() and not args.force else {}
    todo = [k for k in by_key if args.force or not ((OUT_DIR / f"{k}.jpg").exists() and existing.get(k, {}).get("status") in ("ok", "low_res"))]
    new_res: dict[str, dict[str, Any]] = {}

    def dl_batch(label: str, cands: dict[str, dict[str, Any]]) -> None:
        if not cands: return
        with ThreadPoolExecutor(max_workers=args.workers) as ex:
            for i, fut in enumerate(as_completed({ex.submit(download_photo, k, info): k for k, info in cands.items()}), 1):
                k, res = fut.result(); new_res[k] = res
                if i % 40 == 0 or i == len(cands): print(f"  [{label}] {i}/{len(cands)}", flush=True)

    if todo:
        dl_batch("wiki_en", batch_wiki_pageimages("en", {k: by_key[k]["wiki_en"] for k in todo}))
        rem = [k for k in todo if new_res.get(k, {}).get("status") not in ("ok", "low_res")]
        if rem:
            zh = batch_wiki_pageimages("zh", {k: by_key[k]["wiki_zh"] for k in rem})
            dl_batch("wiki_zh", {k: v for k, v in zh.items() if v["file_title"] != new_res.get(k, {}).get("file_title")})
            rem = [k for k in todo if new_res.get(k, {}).get("status") not in ("ok", "low_res")]
        if rem:
            with ThreadPoolExecutor(max_workers=6) as ex:
                fn = lambda k: download_photo(k, h) if (h := search_commons(by_key[k])) else (k, {"file": None, "status": "missing", "reason": "no_commons_match", "bytes": 0, "source": None})
                for fut in as_completed([ex.submit(fn, k) for k in rem]):
                    k, res = fut.result(); new_res[k] = res
        for k in todo:
            existing[k] = new_res.get(k, {"file": None, "status": "missing", "reason": "no_commons_match", "bytes": 0, "source": None})

    items = {k: existing[k] for k in sorted(by_key) if k in existing}
    ok_c, low_c, miss_c = (sum(v.get("status") == s for v in items.values()) for s in ("ok", "low_res", "missing"))
    ts = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    MANIFEST_PATH.write_text(json.dumps({"generated_at": ts, "total_keys": len(by_key), "fetched_count": ok_c + low_c, "ok_count": ok_c,
                                         "low_res_count": low_c, "gap_count": low_c + miss_c, "total_bytes": sum(int(v.get("bytes") or 0) for v in items.values()), "items": items}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    gaps = sorted([{"photo_key": k, "label_zh": by_key[k]["label_zh"], "wiki_en": by_key[k]["wiki_en"], "wiki_zh": by_key[k]["wiki_zh"],
                    "food_count": by_key[k]["food_count"], "sample_ids": by_key[k]["sample_ids"], "status": v.get("status"),
                    "reason": v.get("reason") or ""} for k, v in items.items() if v.get("status") != "ok"], key=lambda r: (-r["food_count"], r["photo_key"]))
    GAPS_PATH.write_text(json.dumps({"generated_at": ts, "gap_count": len(gaps), "items": gaps}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"[done] {ok_c} ok + {low_c} low_res / {len(by_key)} | missing={miss_c}")
    if args.contact_sheets_dir:
        args.contact_sheets_dir.mkdir(parents=True, exist_ok=True)
        all_k = sorted(by_key); step = max(1, len(all_k) // 63)
        render_contact_sheet([(k, by_key[k]["label_zh"]) for k in all_k[::step][:63]], args.contact_sheets_dir / "photo-audit-sample-grid.png", cols=9, title="NutriScope 63-Item Sample Grid")


if __name__ == "__main__":
    main()

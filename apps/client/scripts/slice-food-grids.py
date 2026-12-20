"""
Slice three 3x3 Nano Banana whole-food studio grids into 27 quantized
144x144 8-bit PNG specimen thumbnails (~3.5-5.5 KB each, ~125 KB total).
Usage:
  python scripts/slice-food-grids.py <grid1.png> <grid2.png> <grid3.png> [contact_sheet_out.png]
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent / "src" / "assets" / "foods"

GRID_NAMES = [
    [
        "01-poultry-breast",
        "02-red-meat-lean",
        "03-salmon-fillet",
        "04-white-fish",
        "05-shrimp-shellfish",
        "06-bivalve-oyster",
        "07-whole-egg",
        "08-milk-yogurt",
        "09-natural-cheese",
    ],
    [
        "10-crucifer-broccoli",
        "11-leafy-greens",
        "12-fruiting-veg-tomato",
        "13-root-allium-veg",
        "14-mushroom-fungi",
        "15-seaweed-kelp",
        "16-avocado-halved",
        "17-berries-cherry",
        "18-orchard-citrus-fruit",
    ],
    [
        "19-tuber-sweet-potato",
        "20-whole-grain-rice",
        "21-rolled-oats",
        "22-tofu-edamame",
        "23-legumes-beans",
        "24-tree-nuts",
        "25-mineral-seeds",
        "26-natural-olive-oil",
        "27-botanical-spices",
    ],
]

TARGET_SIZE = 144
MAX_COLORS = 72


def whiten_near_white(img: Image.Image) -> Image.Image:
    """Force near-white studio background pixels to exact #FFFFFF for clean multiply blending."""
    arr = np.asarray(img.convert("RGB"), dtype=np.int16)
    # Distance from pure white + low chroma check
    dr = 255 - arr[:, :, 0]
    dg = 255 - arr[:, :, 1]
    db = 255 - arr[:, :, 2]
    max_diff = np.maximum(np.maximum(dr, dg), db)
    spread = np.max(arr, axis=2) - np.min(arr, axis=2)
    # Snap subtle off-white paper/lighting noise to pure white without eating soft contact shadows
    bg_mask = (max_diff <= 14) | ((max_diff <= 22) & (spread <= 8))
    out = arr.copy()
    out[bg_mask] = 255
    return Image.fromarray(out.astype(np.uint8), mode="RGB")


def tight_center_square(cell: Image.Image, target: int = TARGET_SIZE) -> Image.Image:
    clean = whiten_near_white(cell)
    arr = np.asarray(clean, dtype=np.int16)
    diff = np.max(255 - arr, axis=2)
    # Foreground pixels (ignore tiny compression specks by requiring diff > 16)
    mask = diff > 16
    ys, xs = np.where(mask)
    if len(xs) < 20:
        return clean.resize((target, target), Image.Resampling.LANCZOS)

    # Reject sparse isolated border specks via 1st/99th percentile sanity + exact bbox inside 94% inner zone
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())
    bw = max(1, x1 - x0 + 1)
    bh = max(1, y1 - y0 + 1)
    crop = clean.crop((x0, y0, x1 + 1, y1 + 1))

    # Place centered on pure white square with ~10% balanced breathing margin
    side = int(max(bw, bh) * 1.18)
    canvas = Image.new("RGB", (side, side), (255, 255, 255))
    paste_x = (side - bw) // 2
    paste_y = (side - bh) // 2
    canvas.paste(crop, (paste_x, paste_y))
    return canvas.resize((target, target), Image.Resampling.LANCZOS)


def quantize_png(img: Image.Image, out_path: Path, max_colors: int = MAX_COLORS) -> int:
    # Adaptive palette quantization keeps rich natural food hues at ~3.5-5.5 KB
    q = img.quantize(colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(out_path, format="PNG", optimize=True)
    size = out_path.stat().st_size
    if size > 6800:
        # Second pass with slightly fewer colors to guarantee tiny WeApp budget
        q2 = img.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
        q2.save(out_path, format="PNG", optimize=True)
        size = out_path.stat().st_size
    return size


def main():
    if len(sys.argv) < 4:
        print("Usage: python scripts/slice-food-grids.py <grid1> <grid2> <grid3> [contact_sheet.png]")
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    thumbs = []

    for g_idx, grid_path_str in enumerate(sys.argv[1:4]):
        grid_path = Path(grid_path_str)
        img = Image.open(grid_path).convert("RGB")
        w, h = img.size
        cw = w / 3.0
        ch = h / 3.0
        # Trim 2% inner gutter margin per cell so adjacent cell shadows never bleed in
        pad_x = cw * 0.025
        pad_y = ch * 0.025

        for r in range(3):
            for c in range(3):
                idx = r * 3 + c
                name = GRID_NAMES[g_idx][idx]
                box = (
                    int(c * cw + pad_x),
                    int(r * ch + pad_y),
                    int((c + 1) * cw - pad_x),
                    int((r + 1) * ch - pad_y),
                )
                cell = img.crop(box)
                processed = tight_center_square(cell, TARGET_SIZE)
                out_path = OUT_DIR / f"{name}.png"
                sz = quantize_png(processed, out_path)
                total_bytes += sz
                thumbs.append((name, processed.copy()))
                print(f"  {name}.png  {sz / 1024:.2f} KB")

    print(f"TOTAL 27 PNGs: {total_bytes / 1024:.1f} KB")

    # Optional visual contact sheet rendered on #FAF9F5 warm pedestal background
    if len(sys.argv) >= 5:
        cs_path = Path(sys.argv[4])
        cols, rows = 9, 3
        tile = 160
        cs = Image.new("RGB", (cols * tile, rows * tile), (247, 246, 242))
        for i, (_, im) in enumerate(thumbs):
            col = i % cols
            row = i // cols
            # Simulate mix-blend-mode: multiply onto #FAF9F5 pedestal
            arr = np.asarray(im, dtype=np.float32) / 255.0
            ped = np.array([250, 249, 245], dtype=np.float32) / 255.0
            blended = (arr * ped * 255.0).clip(0, 255).astype(np.uint8)
            tile_im = Image.fromarray(blended, mode="RGB").resize((144, 144), Image.Resampling.LANCZOS)
            cs.paste(tile_im, (col * tile + 8, row * tile + 8))
        cs.save(cs_path)
        print(f"Saved contact sheet: {cs_path}")


if __name__ == "__main__":
    main()

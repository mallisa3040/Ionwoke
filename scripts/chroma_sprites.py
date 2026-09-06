#!/usr/bin/env python3
"""Flood-fill magenta chroma-key from image edges, despill, trim."""
from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

RAW = Path("/workspace/artifacts/imagine_images")
OUT = Path("/workspace/public/sprites")

JOBS = [
    ("62df9bf0-d56a-4cf9-b70f-07c381a2aa1a.jpg", "player.png", False),
    ("d967ceb9-d564-4879-9751-7e607a2d81cd.jpg", "enemy-scout.png", False),
    ("0659c8c0-0ac3-4249-9e5b-4d1b7637d69f.jpg", "enemy-fighter.png", False),
    ("8f1b3325-296a-44a8-8056-d1be4e9817ef.jpg", "enemy-bomber.png", False),
    ("23ac0814-3052-4550-a524-62159009a4f8.jpg", "bolt-player.png", False),
    ("192944f9-ce29-42d8-a50d-d03e75e14664.jpg", "bolt-enemy.png", False),
    ("65fc84c2-67ec-42d6-a46e-24d646648fb0.jpg", "pickup-spread.png", False),
    ("5f06ec88-03eb-48c0-a002-8ac6a8e083cb.jpg", "pickup-shield.png", False),
    ("12cadbb7-516d-4f75-a5aa-8b77cba034fc.jpg", "pickup-speed.png", False),
    ("a33bbfdd-9356-4adf-aabe-e80a6509c36a.jpg", "muzzle.png", True),
    ("e9134d9a-4d90-4181-9d59-65eecd7ca038.jpg", "explosion.png", True),
]


def magenta_score(r: np.ndarray, g: np.ndarray, b: np.ndarray) -> np.ndarray:
    # Distance to #FF00FF plus magenta hue gate (JPEG-safe).
    dist = np.sqrt((r.astype(np.float32) - 255) ** 2 + g.astype(np.float32) ** 2 + (b.astype(np.float32) - 255) ** 2)
    mx = np.maximum(np.maximum(r, g), b).astype(np.float32)
    mn = np.minimum(np.minimum(r, g), b).astype(np.float32)
    sat = np.where(mx > 8, (mx - mn) / mx, 0)
    rb = (r.astype(np.float32) + b.astype(np.float32)) / 2
    mag_dom = (rb > g.astype(np.float32) + 18) & (r > 90) & (b > 90)
    return (dist < 110) | ((sat > 0.28) & mag_dom & (dist < 220))


def chroma(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    h, w = arr.shape[:2]
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    is_m = magenta_score(r, g, b)

    visited = np.zeros((h, w), dtype=bool)
    mask = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        q.append((0, x))
        q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0))
        q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or visited[y, x]:
            continue
        visited[y, x] = True
        if not is_m[y, x]:
            continue
        mask[y, x] = True
        q.append((y - 1, x))
        q.append((y + 1, x))
        q.append((y, x - 1))
        q.append((y, x + 1))

    alpha = np.where(mask, 0, 255).astype(np.uint8)

    # Despill leftover magenta fringe on kept pixels.
    keep = ~mask
    rf = r.astype(np.float32)
    gf = g.astype(np.float32)
    bf = b.astype(np.float32)
    spill = keep & (rf + bf > gf * 2.05) & (rf > 80) & (bf > 80)
    gf = np.where(spill, np.minimum(255, gf + 28), gf)
    rf = np.where(spill, rf * 0.92, rf)
    bf = np.where(spill, bf * 0.92, bf)
    # Soften a 1px ring
    from scipy import ndimage  # may not exist

    arr[:, :, 0] = np.clip(rf, 0, 255).astype(np.uint8)
    arr[:, :, 1] = np.clip(gf, 0, 255).astype(np.uint8)
    arr[:, :, 2] = np.clip(bf, 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha
    return Image.fromarray(arr, "RGBA")


def chroma_no_scipy(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    h, w = arr.shape[:2]
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    is_m = magenta_score(r, g, b)

    visited = np.zeros((h, w), dtype=bool)
    mask = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        q.append((0, x))
        q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0))
        q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or visited[y, x]:
            continue
        visited[y, x] = True
        if not is_m[y, x]:
            continue
        mask[y, x] = True
        q.append((y - 1, x))
        q.append((y + 1, x))
        q.append((y, x - 1))
        q.append((y, x + 1))

    alpha = np.where(mask, 0, 255).astype(np.uint8)
    keep = ~mask
    rf = r.astype(np.float32)
    gf = g.astype(np.float32)
    bf = b.astype(np.float32)
    spill = keep & (rf + bf > gf * 2.05) & (rf > 80) & (bf > 80)
    gf = np.where(spill, np.minimum(255, gf + 32), gf)
    rf = np.where(spill, rf * 0.9, rf)
    bf = np.where(spill, bf * 0.9, bf)
    arr[:, :, 0] = np.clip(rf, 0, 255).astype(np.uint8)
    arr[:, :, 1] = np.clip(gf, 0, 255).astype(np.uint8)
    arr[:, :, 2] = np.clip(bf, 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha
    return Image.fromarray(arr, "RGBA")


def trim(im: Image.Image, pad: int = 8) -> Image.Image:
    arr = np.array(im)
    a = arr[:, :, 3]
    ys, xs = np.where(a > 12)
    if len(xs) == 0:
        return im
    x0, x1 = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + 1 + pad)
    return Image.fromarray(arr[y0:y1, x0:x1], "RGBA")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for src, name, is_sheet in JOBS:
        path = RAW / src
        im = chroma_no_scipy(path)
        if not is_sheet:
            im = trim(im, pad=10)
        dest = OUT / name
        im.save(dest, "PNG")
        print(f"wrote {dest} {im.size}")


if __name__ == "__main__":
    main()

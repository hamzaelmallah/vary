"""Cut placeholder product photos out of the brand reference boards.

Run from the project root:  python3 scripts/crop-reference-images.py
Output goes to public/products/<slug>/*.jpg. Replace these with real photos later.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "brand"
OUT = ROOT / "public" / "products"

# (reference number, (left, top, right, bottom))
CROPS = {
    "training-tee-black-silver": {
        "front": (1, (30, 118, 372, 566)),
        "back": (1, (378, 118, 712, 566)),
        "detail-1": (1, (8, 574, 232, 796)),
        "detail-2": (1, (236, 574, 426, 796)),
        "detail-3": (1, (430, 574, 646, 796)),
    },
    "training-shirt-black-silver": {
        "front": (14, (0, 245, 312, 700)),
        "back": (14, (0, 700, 312, 1125)),
        "detail-1": (14, (0, 1130, 312, 1452)),
        "detail-2": (13, (296, 125, 458, 455)),
    },
    "training-track-jacket-black-silver": {
        "front": (20, (0, 168, 218, 608)),
        "back": (17, (0, 175, 212, 700)),
        "detail-1": (20, (0, 612, 204, 815)),
    },
    "training-track-pant-black-silver": {
        "front": (20, (600, 168, 812, 608)),
        "back": (17, (598, 175, 800, 700)),
        "detail-1": (20, (606, 612, 812, 815)),
    },
    "future-motion-training-shirt-midnight": {
        "front": (12, (28, 108, 428, 588)),
        "back": (12, (418, 108, 732, 588)),
        "detail-1": (12, (8, 592, 236, 812)),
        "detail-2": (12, (240, 592, 450, 812)),
        "detail-3": (12, (452, 592, 668, 812)),
    },
    "future-motion-half-zip-hoodie-midnight": {
        "front": (11, (18, 108, 300, 566)),
        "back": (11, (452, 108, 708, 566)),
        "side": (11, (292, 108, 462, 566)),
        "detail-1": (11, (8, 574, 226, 804)),
        "detail-2": (11, (230, 574, 442, 804)),
        "detail-3": (11, (446, 574, 662, 804)),
    },
    "future-motion-wide-leg-pant-midnight": {
        "front": (10, (0, 188, 290, 800)),
        "back": (10, (145, 800, 290, 1245)),
        "side": (10, (0, 800, 145, 1245)),
        "detail-1": (10, (0, 1248, 290, 1560)),
    },
    "drop-01-marble-hoodie-olive": {
        "front": (6, (0, 228, 342, 640)),
        "back": (6, (0, 640, 342, 1082)),
        "detail-1": (7, (0, 640, 347, 1060)),
    },
    "drop-01-wide-leg-pant-olive-marble": {
        "front": (6, (0, 1078, 342, 1545)),
        "back": (7, (0, 1060, 347, 1525)),
    },
    "storm-hoodie-indigo": {
        "front": (8, (0, 205, 347, 640)),
        "back": (8, (0, 640, 347, 1080)),
        "detail-1": (9, (0, 1255, 332, 1560)),
    },
    "storm-wide-leg-pant-indigo": {
        "front": (8, (0, 1078, 347, 1505)),
        "back": (9, (0, 610, 332, 1245)),
    },
    "star-cap-black": {
        "front": (4, (278, 198, 472, 342)),
        "back": (3, (0, 1372, 170, 1560)),
    },
    "star-beanie-black": {
        "front": (4, (284, 358, 466, 520)),
    },
    "crossbody-bag-black": {
        "front": (4, (276, 520, 472, 792)),
        "back": (3, (166, 1372, 336, 1560)),
    },
}

# Editorial images for homepage sections.
EDITORIAL = {
    "hero-model-front": (15, (110, 110, 410, 787)),
    "hero-model-back": (15, (410, 110, 712, 787)),
    "hero-navy-front": (16, (130, 140, 440, 798)),
    "hero-navy-back": (16, (420, 140, 730, 798)),
    "set-training": (20, (0, 168, 812, 608)),
    "set-training-banner": (18, (680, 0, 1560, 288)),
    "fabric-mesh": (1, (236, 574, 426, 796)),
    "fabric-panel": (12, (452, 592, 668, 812)),
    "fabric-logo": (11, (230, 574, 442, 804)),
    "fabric-storm": (9, (0, 1255, 332, 1560)),
    "drop-01-board": (6, (0, 0, 342, 1558)),
    "drop-02-board": (8, (0, 0, 347, 1559)),
    "drop-00-board": (4, (0, 0, 479, 1559)),
    "collab-board": (5, (0, 0, 312, 1560)),
}


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(path, "JPEG", quality=88, optimize=True, progressive=True)


def main() -> None:
    cache: dict[int, Image.Image] = {}

    def ref(n: int) -> Image.Image:
        if n not in cache:
            cache[n] = Image.open(SRC / f"ref-{n:02d}.jpg")
        return cache[n]

    for slug, shots in CROPS.items():
        for name, (n, box) in shots.items():
            save(ref(n).crop(box), OUT / slug / f"{name}.jpg")
    for name, (n, box) in EDITORIAL.items():
        save(ref(n).crop(box), ROOT / "public" / "editorial" / f"{name}.jpg")
    print("done")


if __name__ == "__main__":
    main()

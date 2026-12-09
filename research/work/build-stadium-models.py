"""Build procedural stadium arrivals on top of the extracted OpenStreetMap footprint.

Usage (from `research`): python3 work/build-stadium-models.py \
    stadium-review-20 stadium-profile-batch-20 work/stadium-pins-batch-20.json

The extracted footprint from the recorded OpenFreeMap snapshot supplies the
ground plate and its extent. The three seating bands, roof ring and masts are
authored here with approximate heights chosen for this revision; no verified
exterior reference supplied their proportions, and they are not evidence of
the buildings' massing. Every added part is tagged `procedural: true` so an
evidence review can separate map-derived geometry from modelling.
"""
import json
import math
import sys
from pathlib import Path

BASE, OUT, PINS = sys.argv[1], sys.argv[2], sys.argv[3]
root = Path(__file__).resolve().parents[1]
src = root / "work" / "pilot-revisions" / BASE
dst = root / "work" / "pilot-revisions" / OUT
dst.mkdir(parents=True, exist_ok=True)

# height of the tallest part, metres, and the mast ring for each stadium
PROFILE = {
    "Incheon Munhak Stadium": {"top": 34, "masts": 0, "roof": 0xbec9d4, "accent": 0x8fa3b8},
    "Nelson Mandela Bay Stadium": {"top": 36, "masts": 8, "roof": 0xe9eef4, "accent": 0xffffff},
    "Sultan Ibrahim Stadium": {"top": 33, "masts": 12, "roof": 0xd9c39a, "accent": 0xc9a86a},
}


def segment(inner_a, inner_b, outer_a, outer_b, a0, a1, bottom, top, color, procedural=True):
    def pt(ax, bx, angle):
        return [round(math.cos(angle) * ax, 2), round(math.sin(angle) * bx, 2)]
    ring = [
        pt(outer_a, outer_b, a0), pt(outer_a, outer_b, a1),
        pt(inner_a, inner_b, a1), pt(inner_a, inner_b, a0),
    ]
    part = {"ring": ring, "minHeight": bottom, "height": top, "color": color}
    if procedural:
        part["procedural"] = True
    return part


def ellipse(a, b, n=28, bottom=0.0, top=1.0, color=0x000000, procedural=True):
    ring = [[round(math.cos(i / n * 2 * math.pi) * a, 2), round(math.sin(i / n * 2 * math.pi) * b, 2)] for i in range(n)]
    part = {"ring": ring, "minHeight": bottom, "height": top, "color": color}
    if procedural:
        part["procedural"] = True
    return part


def masts(a, b, count, top, color):
    parts = []
    if not count:
        return parts
    for i in range(count):
        ang = i / count * 2 * math.pi + math.pi / count
        cx, cz = math.cos(ang) * a * 0.99, math.sin(ang) * b * 0.99
        w = max(2.0, min(a, b) * 0.025)
        parts.append({
            "ring": [[round(cx - w, 2), round(cz - w, 2)], [round(cx + w, 2), round(cz - w, 2)],
                     [round(cx + w, 2), round(cz + w, 2)], [round(cx - w, 2), round(cz + w, 2)]],
            "minHeight": 22, "height": top, "color": color, "procedural": True,
        })
    return parts


written = []
for pin in json.loads((root / PINS).read_text()):
    base_path = src / f"{pin['rank']}.json"
    if not base_path.is_file():
        print(f"{pin['rank']} skipped: no extracted footprint")
        continue
    data = json.loads(base_path.read_text())
    footprint = data.get("model")
    if not footprint or not footprint.get("parts"):
        print(f"{pin['rank']} skipped: extraction returned no geometry")
        continue
    ground = footprint["parts"][0]
    xs = [p[0] for p in ground["ring"]]
    zs = [p[1] for p in ground["ring"]]
    a = max(1.0, (max(xs) - min(xs)) / 2)
    b = max(1.0, (max(zs) - min(zs)) / 2)
    prof = PROFILE.get(pin["landmark"], {"top": 32, "masts": 0, "roof": 0xd0d6dc, "accent": 0xaab4be})

    parts = [{"ring": ground["ring"], "minHeight": 0, "height": 2.5, "color": 0x39424c}]
    parts.append(ellipse(a * 0.60, b * 0.60, 28, 0.0, 0.8, 0x2f6b3a))
    n = 8
    for i in range(n):
        a0, a1 = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi
        parts.append(segment(a * 0.62, b * 0.62, a * 0.94, b * 0.94, a0, a1, 2.5, 13, 0x8f959c))
        parts.append(segment(a * 0.66, b * 0.66, a * 0.99, b * 0.99, a0, a1, 13, 22, 0x767c84))
        parts.append(segment(a * 0.72, b * 0.72, a * 1.0, b * 1.0, a0, a1, 22, prof["top"], prof["roof"]))
    parts.extend(masts(a, b, prof["masts"], prof["top"] + 8, prof["accent"]))

    model = {
        "label": pin["landmark"],
        "source": "OpenStreetMap footprint (recorded OpenFreeMap snapshot) + procedural bowl",
        "wikidata": pin.get("map_id"),
        "framing": "skyline",
        "parts": parts,
    }
    city = data.get("city", pin)
    store = dict(data)
    store["city"] = city
    store["model"] = model
    store["status"] = "Procedural bowl on extracted footprint; identity unverified"
    store["detail"] = "footprint from " + BASE + "; bowl/roof/masts procedural"
    (dst / f"{pin['rank']}.json").write_text(json.dumps(store, indent=2))
    written.append(f"{pin['rank']} {pin['landmark']}: {len(parts)} parts, extent {round(2*a)}x{round(2*b)} m, top {prof['top']} m")

print("\n".join(written))
print(f"wrote {len(written)} models to {dst}")

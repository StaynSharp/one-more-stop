"""Build form-appropriate procedural arrivals on top of the extracted OSM plate.

Usage (from `research`): python3 work/build-landmark-profile-models.py landmark-batch-21 landmark-batch-21b landmark-profile-batch-21

Only part[0] (the ground plate) comes from the recorded OpenFreeMap snapshot. Everything above it
is authored from the landmark's known *form* (dome, gabled hall, upturned roof, tiered bowl, obelisk)
with approximate proportions chosen for this revision; no measured drawing was used. Each authored
part carries `procedural: true` so evidence review can separate the two.
"""
import json
import math
import sys
from pathlib import Path

OUT = sys.argv[-1]
SOURCES = sys.argv[1:-1]
root = Path(__file__).resolve().parents[1]
dst = root / "work" / "pilot-revisions" / OUT
dst.mkdir(parents=True, exist_ok=True)

# form -> (style, wall height m, roof height m, mast count, accent colour)
FORM = {
    "Religious building": ("dome", 12, 22, 2, 0xd9d2c2),
    "Museum": ("gable", 14, 20, 0, 0xc9ccd1),
    "Arena": ("bowl", 16, 30, 0, 0xdfe4ea),
    "Monument": ("obelisk", 6, 38, 0, 0xe8e6df),
    "Palace": ("upturned", 12, 24, 0, 0xccb98d),
    "Needs classification": ("gable", 12, 18, 0, 0xc9ccd1),
}
STONE, ROOF, ACCENT, PITCH = 0x9aa0a6, 0xb9c0c8, 0xd8d2c2, 0x2f6b3a


def box(cx, cz, a, b, bottom, top, color, form=None):
    part = {"ring": [[round(cx - a, 2), round(cz - b, 2)], [round(cx + a, 2), round(cz - b, 2)],
                     [round(cx + a, 2), round(cz + b, 2)], [round(cx - a, 2), round(cz + b, 2)]],
            "minHeight": bottom, "height": top, "color": color, "procedural": True}
    if form:
        part["form"] = form
    return part


def ellipse(a, b, n=24, bottom=0, top=1, color=STONE):
    ring = [[round(math.cos(i / n * 2 * math.pi) * a, 2), round(math.sin(i / n * 2 * math.pi) * b, 2)] for i in range(n)]
    return {"ring": ring, "minHeight": bottom, "height": top, "color": color, "procedural": True}


def segment(ia, ib, oa, ob, a0, a1, bottom, top, color):
    def pt(x, y, ang):
        return [round(math.cos(ang) * x, 2), round(math.sin(ang) * y, 2)]
    return {"ring": [pt(oa, ob, a0), pt(oa, ob, a1), pt(ia, ib, a1), pt(ia, ib, a0)],
            "minHeight": bottom, "height": top, "color": color, "procedural": True}


written = []
for source in SOURCES:
    directory = root / "work" / "pilot-revisions" / source
    for path in sorted(directory.glob("*.json")):
        data = json.loads(path.read_text())
        model = data.get("model")
        if not model or not model.get("parts"):
            continue
        ground = model["parts"][0]
        xs = [p[0] for p in ground["ring"]]
        zs = [p[1] for p in ground["ring"]]
        a = max(1.0, (max(xs) - min(xs)) / 2)
        b = max(1.0, (max(zs) - min(zs)) / 2)
        style, wall, roof, masts, accent = FORM.get(data["city"].get("form", ""), ("gable", 12, 18, 0, ACCENT))

        parts = [{"ring": ground["ring"], "minHeight": 0, "height": 2.5, "color": 0x39424c}]
        if style == "dome":
            parts.append(box(0, 0, a * 0.62, b * 0.62, 2.5, wall, STONE))
            parts.append(box(0, 0, a * 0.45, b * 0.45, wall, wall + 3, STONE))
            parts.append(box(0, 0, a * 0.5, b * 0.5, wall + 3, roof, 0xb9c8bb, form="roundDome"))
            parts.append(box(0, 0, b * 0.05, b * 0.05, roof, roof + 6, ACCENT))
        elif style == "upturned":
            parts.append(box(0, 0, a * 0.66, b * 0.66, 2.5, wall, STONE))
            parts.append(box(0, 0, a * 0.78, b * 0.78, wall, roof, 0x7a5f4a, form="upturnedRoof"))
            parts.append(box(0, 0, a * 0.3, b * 0.3, roof, roof + 5, 0x6d5443, form="upturnedRoof"))
        elif style == "obelisk":
            parts.append(box(0, 0, a * 0.55, b * 0.55, 2.5, wall, STONE))
            parts.append(box(0, 0, a * 0.18, b * 0.18, wall, roof, accent, form="pyramid"))
        elif style == "bowl":
            parts.append(ellipse(a * 0.55, b * 0.55, 24, 0, 0.6, PITCH))
            n = 8
            for i in range(n):
                a0, a1 = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi
                parts.append(segment(a * 0.6, b * 0.6, a * 0.92, b * 0.92, a0, a1, 2.5, wall, STONE))
                parts.append(segment(a * 0.7, b * 0.7, a * 0.99, b * 0.99, a0, a1, wall, roof, ROOF))
        else:  # gable / flat museum hall
            parts.append(box(0, 0, a * 0.7, b * 0.7, 2.5, wall, STONE))
            parts.append(box(0, 0, a * 0.75, b * 0.75, wall, roof, ROOF, form="gable"))
            parts.append(box(0, 0, a * 0.2, b * 0.2, roof, roof + 8, ACCENT))

        for i in range(masts):
            ang = (i + 0.5) / max(1, masts) * 2 * math.pi
            parts.append(box(math.cos(ang) * a * 0.9, math.sin(ang) * b * 0.9,
                             max(1.5, a * 0.03), max(1.5, b * 0.03), 2.5, roof + 10, accent))

        store = dict(data)
        store["model"] = {"label": data["city"]["landmark"], "source": "OpenStreetMap plate + procedural " + style,
                          "wikidata": data["city"].get("map_id"), "framing": "skyline", "parts": parts[:48]}
        store["status"] = "Procedural " + style + " on extracted plate; identity unverified"
        (dst / path.name).write_text(json.dumps(store, indent=2, ensure_ascii=False))
        written.append(f"{data['city']['rank']} {data['city']['landmark'][:34]}: {style}, {len(parts[:48])} parts, plate {round(2*a)}x{round(2*b)} m")

print("\n".join(written))
print(f"wrote {len(written)} models to {dst}")

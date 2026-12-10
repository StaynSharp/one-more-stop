# Batch 21 — nineteen landmark arrivals (identity unverified)

December 10, 2026. Batch 20 covered three stadiums. Wei asked for 10–20 landmarks, so this batch runs
a wider slice of the queue through the same pipeline and records exactly what each step can and
cannot support.

## Yield

Thirty destinations were attempted across two pin files (`work/landmark-pins-batch-21.json`,
`work/landmark-pins-batch-21b.json`); thirty had a catalog landmark with an entity pin and no prior
revision.

- **19 produced extraction geometry** at the 3 m review threshold.
- **11 produced none**: ranks 22 (Dhaka), 26 (Dongguan), 28 (Hefei), 33 (Foshan), 46 (Wuzhong),
  48 (Tehran), 49 (Yantai), 52 (Suzhou) and all three bridges tried (47 Qingdao, 77 Kolkata,
  100 Shantou). A bridge deck is not a building polygon, so the building-footprint extractor cannot
  see it. Recorded as `No suitable geometry`, no model written.

## The plate problem

Every one of the 19 extracted models is a **plate about 5 m tall**: the snapshot has the polygon but
no usable height, so the geometry alone renders as a flat slab. That is the honest baseline, and it
was captured as such (`landmark-batch-21`, `landmark-batch-21b`).

A revision therefore adds authored massing above the plate, chosen by the landmark's known *form*:
`dome` for mosques and cathedrals, `upturned` for East Asian temples and palaces, `gable` for
museum halls, `bowl` for the two stadiums, `obelisk` for the mausoleum. Heights and masts are
approximate and deliberately conservative; no measured drawing or official dimension was used. Each
authored part carries `procedural: true`; only `parts[0]` is map-derived.

| Variant | Files | Parts per model | Tallest part | Provenance |
| --- | --- | --- | --- | --- |
| baseline-extraction | 19 stills + 19 clips | 1–2 | 5 m | 100% OpenStreetMap plate |
| profile-revision | 19 stills + 19 clips | 3–18 | 30–48 m | 1 map-derived part + authored massing |

`capture-manifest.csv` lists every file with SHA-256, dimensions (390 × 664), duration (6.00 s),
part count, provenance split and repo status. All 38 files are tracked and none is byte-identical to
another within its variant.

## Blind screen

Two rounds were staged separately, each shuffled with its own seed and its own key file:

- baseline round: `../landmark-blind-batch-21-key.csv`, 19 scenes of the plate-only renders;
- revision round: `../landmark-blind-batch-21v2-key.csv`, 19 scenes of the authored renders.

Reviewer type: alternate model reviewer, one isolated session per packet, images only, "unknown"
allowed. This is an experimental screen, not human calibration.

**Baseline round (plate-only), 19 scenes: 19 unknown, 0 exact, 0 partial.** The reviewers, with
82–88 confidence, described cabins, pines and "a featureless mountain" and named no structure at all
— the three scenes that came closest still said "too smooth and generic to name". Raw answers:
`blind-baseline-answers.csv`.

**Revision round (authored massing), 19 scenes: 19 unknown, 0 exact, 0 partial.**
Confidence spread 5–92. Unlike the baseline, the reviewers now *see* structures: a "domed,
towered church-like block", "a circular stadium-like ring", "an octagonal snow-covered basin",
"a sage-green shallow dome with one flat-topped slab tower", "an obelisk-like spire on a squat
plinth", "a domed industrial block with twin chimneys". Every one of those is described as generic
and matched to no real place. Raw answers: `blind-revision-answers.csv`.

| Round | Exact | Partial | Unknown | What the reviewer perceived |
| --- | --- | --- | --- | --- |
| baseline (plate only) | 0 | 0 | 19 | nothing man-made; "cabins, pines, a featureless mountain" |
| revision (authored massing) | 0 | 0 | 19 | domes, a ring, an obelisk, a basin — all unnamed |

So authored massing moved the renders from *invisible* to *visible but anonymous*. That is a real
change in what the picture contains and no change at all in recognition, which is what the goal
actually requires.

## What this batch does and does not establish

- It establishes that 19 queue rows now have a captured, explicitly-provisional arrival, and that 11
  others cannot be served from this snapshot by footprint extraction at all.
- It does **not** establish identity. Each row keeps the catalog entity pin; no sitting/venue check
  was done in this batch beyond what batch 21.2 recorded for the stadiums.
- It does **not** establish recognition. Whatever the blind rounds say, a hit would not lift the
  identity hold and a miss does not close the row permanently.

Next: run 21.2-style identity passes for whichever of these nineteen Wei wants kept, and record the
blind outcome in the catalog queue only through the normal decision path.

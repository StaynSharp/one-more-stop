# Batch 21.1 — evidence audit of batch 20 stadium captures

December 10, 2026. One verification pass, no rerenders. Base `codex/stadium-batch-20` at `8165342`.
All files below are under `research/outputs/landmark-pilot/`.

## What is actually on the branch

| Rank | Destination | Profile parts | Site-plan parts | Map-derived | Authored | Tallest part | Footprint : height |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 131 | Incheon (experiment) | 26 | 26 | 1 | 25 | 34 m | 255 : 34 ≈ 7.5 : 1 |
| 526 | Gqeberha | 34 | 34 | 1 | 33 | 44 m | 259 : 44 ≈ 5.9 : 1 |
| 994 | Iskandar Puteri | 38 | 38 | 1 | 37 | 41 m | 139 : 41 ≈ 3.4 : 1 |

Every rendered ground ring is byte-equal to the ring in
`work/pilot-revisions/stadium-review-20/<rank>.json`, i.e. the plate is the copied OpenStreetMap
footprint, not a redrawn outline. Everything above the plate is authored. Both framings of a rank
share the same model; only `framing` differs (`skyline` vs `site-plan`).

## Captures and integrity

`capture-manifest.csv` carries rank, variant, role, path, SHA-256, MD5, pixel size, duration and
repo status for all 20 files. Summary:

- All 12 revision stills are 390 × 664; all 12 revision clips are 6.00 s. All are tracked.
- The three null-control stills are one file (`2308deed750f…`, MD5 `3d70d822262c…`) and the three
  null-control clips are one file (`29e8c7f7f9bc…`, MD5 `db080306257199…`). They are **local-only,
  untracked**, so a clean checkout cannot reproduce the control. A read-only copy is retained here
  as [null-control.png](null-control.png) and [null-control.mp4](null-control.mp4); all three ranks
  in the manifest point at that single control.
- Pin inputs: `work/stadium-pins-batch-20.json` (three ranks) is **local-only**;
  `work/stadium-pins-batch-20-venue-verified.json` (two ranks) is tracked.

## Inspection at phone size

- 526 `skyline`: the ring sits mid-frame at roughly a third of the width, behind the cabins.
- 994 `skyline`: the ring spans about two thirds of the frame width and a fifth of its height,
  fully inside the frame; no black frame, no missing geometry, no clipping.
- 131 `skyline`: the ring is present but flattest of the three (7.5 : 1) and reads least.
- `site-plan` variants raise the camera and expose the pitch, but the roofline then merges with the
  background hillside.

No render failure was observed in any of the twelve clips.

## Discrepancies and gaps

1. The control render is untracked and identical for all three ranks; it is a null model, not a
   per-site map baseline. The batch-20 evidence table now says this, and the copies here make it
   checkable.
2. `stadium-review-20/131.json` carries no extraction diagnostics, so the 6 m versus 3 m comparison
   that exists for 526 and 994 cannot be made for Incheon.
3. Because the pin input and the control are untracked, **batch 20 is not reproducible from a clean
   checkout**. Only the revision models and captures are.

Stopping here: one verification pass, nothing re-rendered, nothing merged, Incheon stays
experiment-only.

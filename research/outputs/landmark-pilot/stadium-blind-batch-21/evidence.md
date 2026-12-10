# Batch 21.3 — blind screen of the saved skyline stills

December 10, 2026. One blind pass, no hints, no retries, no new renders.

## Packet

Three stills from `stadium-profile-batch-20` (526, 994) and the shared null control, shuffled with a
fixed seed and copied to `scene-1.png`, `scene-2.png`, `scene-3.png`. Incheon and both `site-plan`
experiments were excluded. The binding is in `../stadium-blind-batch-21-key.csv` by SHA-256 of the
still and of its clip; the reviewer never saw the key, the file names, or this repository.

Reviewer type: **alternate model reviewer** (fresh isolated agent session, images only, instructed to
answer "unknown" when unrecognised). This is an experimental screen — not human calibration and not
catalog acceptance.

## Raw answers, recorded before unblinding

| Scene | Answer key | Landmark | Destination | Confidence | Outcome |
| --- | --- | --- | --- | --- | --- |
| scene-1 | 526 Gqeberha | unknown | unknown | 92 | unknown |
| scene-2 | 994 Iskandar Puteri | unknown | unknown | 90 | unknown |
| scene-3 | null control | unknown | unknown | 96 | unknown |

Cues quoted by the reviewer: scene-1 "generic low-poly circular arena … no bowl, roof, arch,
floodlights or signage"; scene-2 "stylised oval bowl … reads as a fictional game prop, not a
recognisable skyline"; scene-3 "only snow-covered pine forest … no built structure or skyline at all".

## Reading

- Exact landmark: 0 of 2. Partial: 0. Destination: 0 of 2. Three-for-three `unknown`.
- The control behaved as a control: no structure perceived, so the packet was not leaking cues.
- The reviewer withholds recognition at 90–92 confidence on the two modelled scenes, which agrees
  with the engineer inspection in batch 20 and with the width-to-height ratios (259:44 ≈ 5.9:1,
  139:41 ≈ 3.4:1).

No merit is granted by a hit and none is taken away by a miss: this pass neither lifts the identity
hold nor replaces human acceptance. Per the batch 21 stop rule, the stadium line stays closed on
this evidence; a verified exterior cue or a Wei-selected replacement is the only ground for
reopening.

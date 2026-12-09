# Stadium phone arrivals, batch 20

December 10, 2026. Nelson Mandela Bay Stadium and Sultan Ibrahim Stadium, with Incheon Munhak
Stadium retained as an experiment. Each 390 × 664 clip is six seconds at two frames per second.

Provenance is split. Only the ground plate of each model comes from the recorded OpenFreeMap
snapshot `20261115_080022`, © OpenStreetMap contributors, ODbL. The seating bands, roof ring and
masts are authored here with approximate heights chosen for this revision; no verified exterior
reference supplied their proportions. They are not evidence of the buildings' massing.

| Destination | Shared fallback | Procedural revision and observed limit |
| --- | --- | --- |
| Gqeberha | One snowy-village clip, identical for every site in this batch: [526](../map-extraction-stadiums-batch-20/526.mp4) | Three seating bands (2.5–13, 13–22, 22–36 m), roof ring and eight masts on the extracted 259 m footprint; 34 parts, tallest part 44 m, width-to-height 1:5.9. [Clip](526.mp4) |
| Iskandar Puteri | Same clip ([994](../map-extraction-stadiums-batch-20/994.mp4), byte-identical) | Three seating bands, roof ring and twelve masts on the extracted 139 m footprint; 38 parts, tallest part 41 m, ratio 1:3.4. [Clip](994.mp4) |
| Incheon (experiment) | Same clip ([131](../map-extraction-stadiums-batch-20/131.mp4), byte-identical) | Same generator on the extracted 255 m footprint; 26 parts, tallest part 34 m, ratio 1:7.5. [Clip](131.mp4) |

The three fallback files are one render: md5 `db080306257199eabae26571b597b268` for the clips and
`3d70d822262c142c54919d03cf9a5b98` for the stills. They are a null model, not a per-site map
baseline.

Extraction at the 3 m review threshold returned geometry in 0.937, 0.506 and 0.491 seconds. For
Gqeberha and Iskandar Puteri the queue already listed two usable parts at the default 6 m threshold
while the extraction still produced zero parts; at 3 m those same two parts become geometry, so the
change is a lower height filter rather than a new feature count. Incheon's earlier run carries no
recorded diagnostics, so the same comparison cannot be made for it.

Both framings of the Gqeberha model were captured: `skyline` (linked above) and
[elevated `site-plan`](../stadium-siteplan-batch-20/526.mp4), retained as an experiment. The
elevated view exposes the pitch and the roof ring but loses the roofline against the hillside.

Engineer inspection at phone size, not a blind screen: the structure reads as an anonymous open-air
arena or rink. Perimeter posts are visible; the seating bands do not separate, and nothing in the
silhouette distinguishes one site from another. The ratios above are width to tallest part, and they
explain why: at 1:3.4 to 1:7.5 the bowl necessarily compresses into a low ring.

Capture spans measured from file timestamps, six artefacts each: 19.904 seconds (`skyline`) and
19.464 seconds (`site-plan`).

Stopping decision: pause stadium rerenders under the two-revision rule. Both recorded destinations
stay unresolved with the shared snowy-village fallback and remain eligible for human calibration.
Reopen when a verified exterior reference supplies a cue that survives 1:3.4 to 1:7.5 — for example
the Nelson Mandela Bay petal roof and mast ring as one silhouette — or when a different landmark is
selected for Gqeberha or Iskandar Puteri.

## Why these captures are not in the catalog queue

`work/build-landmark-queue.py` refuses a revision whose map ID has no identity decision. No entry
for Q181445, Q48727156 or Q138554 exists in `work/landmark-identity-decisions.json`; Q181445 and
Q48727156 are carried only as `catalog_map_id` and were never adjudicated. The capture record is
kept as `revisions.pending-identity.csv`. Add the decisions, then re-run `record-map-captures.py`
and the queue build.

Incheon is excluded from that record on identity grounds: the batch pin resolved to Q138554 while
the catalog names Q489490 for the same destination, so the extracted 255 m footprint may belong to
the surrounding sports complex rather than the named stadium. Its capture stays in this directory as
an experiment only.

Blind screening and human acceptance are still pending for these captures.

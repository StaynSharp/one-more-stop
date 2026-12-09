# Stadium phone arrivals, batch 20

December 10, 2026. Incheon Munhak Stadium, Nelson Mandela Bay Stadium and Sultan Ibrahim Stadium.
Each 390 × 664 clip is six seconds at two frames per second. Footprint geometry comes from the
recorded OpenFreeMap snapshot `20261115_080022`, © OpenStreetMap contributors, ODbL. The bowl,
roof ring and masts are procedural, authored for this revision; they are not evidence of the
buildings' actual massing.

Identity here rests on the Wikidata entity pins in `work/stadium-pins-batch-20.json`
(Q138554, Q181445, Q48727156). The interior of each site has not been independently verified, so
every row stays identity-unverified regardless of how the render reads.

| Destination | Map baseline | Revision and observed limit |
| --- | --- | --- |
| Incheon | No usable geometry at the default 6 m threshold. [Fallback](../map-extraction-stadiums-batch-20/131.mp4) | Two-tier bowl on the extracted 251 × 260 m footprint, 26 parts, skyline framing. [Clip](131.mp4) |
| Gqeberha | No usable geometry at the default threshold. [Fallback](../map-extraction-stadiums-batch-20/526.mp4) | Two-tier bowl, roof ring and eight masts on a 211 × 260 m footprint, 34 parts. [Clip](526.mp4) |
| Iskandar Puteri | No usable geometry at the default threshold. [Fallback](../map-extraction-stadiums-batch-20/994.mp4) | Two-tier bowl, roof ring and twelve masts on a 137 × 163 m footprint, 38 parts. [Clip](994.mp4) |

Extraction at the 3 m review threshold returned geometry in 0.937, 0.506 and 0.491 seconds. The
diagnostics show why the default pass was empty: the stadium is mapped as low building polygons of
about 5 m, so the tower-height filter rejects it. Each footprint is 137–260 m across against a
modelled 33–36 m top, a height-to-width ratio near 1:7.

A second framing was captured for the same models with `site-plan` instead of `skyline`
([Gqeberha, elevated view](../stadium-siteplan-batch-20/526.mp4), retained as an experiment). The
elevated view exposes the pitch and the roof ring but loses the roofline against the hillside.

Engineer inspection of both framings at phone size: the structure reads as an anonymous open-air
arena or rink. The perimeter posts are visible; seating tiers are not separable, and nothing in the
silhouette distinguishes these three sites from an invented bowl. That matches the earlier
finding that pitch-floor and roof-band cues compress at phone scale. No blind screen was run for
this batch, so this is a modelling observation, not a recognition result.

Capture spans measured from file timestamps are a lower bound only: 19.464 seconds for the six
artefacts of the elevated pass. Elapsed time for the skyline pass is not usable because the
recording and the CSV write share the directory.

Stopping decision: pause stadium rerenders under the two-revision rule. The three destinations stay
unresolved with the snowy-village fallback and remain eligible for human calibration. Reopen when a
verified exterior reference supports a distinctive cue that survives the 1:7 height ratio — for
example the Nelson Mandela Bay petal roof and mast ring as one silhouette — or when a different
landmark is selected for Incheon, Gqeberha or Iskandar Puteri.

Blind screening and human acceptance are still pending for these captures.

## Why these captures are not in the catalog queue

`work/build-landmark-queue.py` refused the revision: the map IDs Q138554, Q181445 and Q48727156
are not in any identity record for these three destinations, and the queue will not accept a
landmark ID that no decision has approved. The capture record is therefore kept as
`revisions.pending-identity.csv`. The gate is behaving as designed; the missing step is an identity
decision, and the Wikidata API was unreachable from this host when this batch was built, so the
pins in `work/stadium-pins-batch-20.json` remain unverified inputs rather than decisions. Add the
three decisions, then re-run `record-map-captures.py` and the queue build.

# Batch 21.2 — identity and reopening evidence (526, 994, 131)

December 10, 2026. One source pass per rank. No new tile sweep, no decisions written, no models
generated, nothing re-rendered.

Sources used, both read in this pass:
- <https://en.wikipedia.org/wiki/Nelson_Mandela_Bay_Stadium>
- <https://en.wikipedia.org/wiki/Sultan_Ibrahim_Stadium>
- <https://en.wikipedia.org/wiki/Incheon_Munhak_Stadium>

A Wikipedia article is a secondary, attributable reference for venue facts and description, not an
independent geometry source. No site plan, aerial photo with attribution, or official dimension
drawing was obtained, so **every rank below ends `unresolved`**.

| Rank | Destination | Entity / feature | Venue ↔ destination | Saved ring vs any attributable extents | Cue visible at arrival angle | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 526 | Gqeberha | Q181445, Nelson Mandela Bay Stadium | Consistent: the article places it at 70 Prince Alfred Road, North End, Gqeberha, owner the metro municipality, 42,486 seats (2010) / 46,000 (soccer and rugby), opened 2009–2010 | No attributable site plan or dimension drawing; the 259 m ring cannot be checked against a published footprint | The defining cue is a roof of white "petals" ("The Protea"), building about 40 m high. **The saved model has no petal roof** — a flat cap on a tiered ring plus eight masts. The cue is absent, not merely small | unresolved |
| 994 | Iskandar Puteri | Q48727156, Sultan Ibrahim Stadium | Consistent: the article places it in Iskandar Puteri, Johor, owner Johor Darul Ta'zim, 40,000 seats, opened 22 February 2020 | Same gap: no attributable extents for the 139 m ring | The accessible article yielded no usable exterior cue in this pass; the model's twelve masts are unsourced | unresolved |
| 131 | Incheon (experiment) | Pin Q138554 vs catalog Q489490 | Conflict stands. The catalog row names Q489490 ("Incheon Munhak Stadium" per the queue) at 37.4371, 126.6933; the batch pin was Q138554 at 37.434984, 126.690699 — roughly 250 m apart inside the same sports-complex block. The encyclopaedia article for the football ground lists Incheon Metropolitan City as owner, 49,084 seats, opened 25 February 2002, on the same complex | The saved 255 m ring is long enough to be the football ground, the baseball park, or their shared concourse; nothing in this pass discriminates them | Not assessed: the venue itself is undecided | unresolved |

## Recommendations (for Wei, not decisions)

- 526 — Retaining the venue is defensible; retaining *this model* is not. The one cue a viewer could
  plausibly read at phone size is the petal roof, and the saved model deliberately omits it. If 526
  is retained, the next proposal should be a reference-backed petal silhouette, not a wider or
  taller ring. Counterevidence: at 259:44 ≈ 5.9:1 even a correct petal roof may compress into a
  fringe; the batch 21.3 blind screen returned `unknown` at 92 confidence.
- 994 — No supported cue from this pass. Either obtain an attributable design reference for the
  roof/canopy before any reopening, or replace the landmark. Do not rerender on the current model.
- 131 — Wei must decide which venue is intended before any geometry work. Until then the 255 m ring
  and its captures stay experiment-only; the catalog row keeps its own ID.

Stop reached: one source pass per rank, all three unresolved, no identity decision written and no
queue change made.

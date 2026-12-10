# One More Stop — Hermes task queue 21

Base: `codex/stadium-batch-20` at `b4de9f8`. Follow the root `HANDOFF.md`. Run one numbered batch at a time; return its evidence or its stated stop outcome without waiting for clarification. Work in local review outputs; leave existing captures, catalog decisions, human approvals and the runtime registry unchanged. No merge, deployment or publication. Keep answer keys and raw reviewer responses private.

## Batch 20 disposition

Accept the 3 m extraction as review-only geometry and the phone captures as procedural experiments. Only the ground ring and its horizontal extent came from the recorded OpenFreeMap snapshot `20261115_080022` (© OpenStreetMap contributors, ODbL); the plate's 2.5 m height and the bowl, pitch, roof ring and masts were authored. The shared snowy village remains the fallback and is a null control, not map geometry. The profile and elevated framing work stops here: no third stadium render on this evidence. A verified exterior cue or a Wei-selected replacement is grounds to propose reopening, not permission to render.

Do not count any scene as recognized, identity-approved, human-approved or catalog-ready. The engineer's phone inspection is not a blind verdict. Incheon remains experiment-only. Keep `stadium-profile-batch-20/revisions.pending-identity.csv` as the pending record. The original pin input and the linked fallback captures exist in the current worktree but are not tracked on the reviewed branch; do not call the batch reproducible from a clean checkout.

## Hermes batches

### 21.1 — Verify and recover the existing evidence (526, 994, 131)

- **Do:** Audit the saved extraction JSON, profile/site-plan models and captures against the branch and local files. Inspect the existing stills and complete clips at phone size; note framing, labels and render failures. Verify the existing null-control files against the MD5s in batch 20 and calculate SHA-256 for each still/clip used. Record the exact available input for the two venue pins and mark the original three-pin input as local-only or missing. Check that each rendered ground ring matches the selected extracted ring; distinguish copied coordinates from authored height. Use consistent span-to-height notation (e.g. 259:44 ≈ 5.9:1, not 1:5.9).
- **Acceptance evidence:** `stadium-evidence-check-batch-21/evidence.md` and `capture-manifest.csv`, with rank, variant, path, SHA-256, phone dimensions/duration, tracked/local-only/missing status, snapshot and attribution, copied versus authored geometry, and any discrepancies. If the original control is present and matches, retain one read-only copy in the local batch output and point all three ranks to it. Label 131 experiment-only throughout.
- **Stop:** One verification pass. If bytes are unavailable or differ, record the gap; do not silently replace or rerender the original. Preserve the snowy-village fallback in the app regardless of evidence-file availability.

### 21.2 — Prepare identity and reopening evidence for Wei (526, 994, 131)

- **Do:** For 526 and 994, compare the exact extracted ring with an attributable site plan, aerial or mapped feature; separately verify the venue's relationship to the destination and district. Check an official venue/operator or architect exterior source for one silhouette cue visible from the actual arrival angle. For 131, compare the documented extents of Q138554 and Q489490 against the saved 255 m ring, distinguishing stadium, complex and other structures. Use saved geometry, not another tile sweep.
- **Acceptance evidence:** `stadium-identity-batch-21/evidence.md`, one row per rank with entity and feature IDs if available, coordinates, source links and attribution, annotated ring/site comparison or explicit gap, and a recommendation with counterevidence. For 526 and 994 include the cue and why it could survive phone framing, or `no supported cue`. A venue pin or matching size alone does not identify the ring.
- **Stop:** One source pass per rank: seek one authoritative venue/design source and one independently attributable geometry reference. If either is inadequate or conflicts, record `unresolved`. Do not write decisions, substitute venues, generate models or rerender.

### 21.3 — Blind-screen the saved skyline captures (526, 994; shared null control)

- **Do:** After 21.1, locally stage three randomized, unlabeled phone stills: the existing skyline stills for 526 and 994 and one verified snowy-village still. Keep a separate private key binding each still and clip by SHA-256. Exclude Incheon and the site-plan experiments. If an independent blind reviewer is available in the approved private workflow, give them only the numbered images and ask for landmark, destination and confidence, including `unknown`. Record the raw answers before unblinding.
- **Acceptance evidence:** `stadium-blind-batch-21/evidence.md` with scene IDs, reviewer type, exact/partial/miss/unknown for landmark and destination, and control outcome. If no blind reviewer is available, the deliverable is the staged packet plus `not run`; if a required image cannot be verified, return `packet blocked` and name the missing evidence. This is an experimental screen, not human calibration or catalog acceptance.
- **Stop:** One blind pass; no hints, retries, synthetic votes, publication or new renders. Even an exact hit does not lift the identity hold or replace human acceptance.

### 21.4 — Check queue ingestion after explicit decisions (526, 994; 131 exclusion check)

- **Do:** Only if Wei's explicit decision for 526 or 994 is present in `research/work/landmark-identity-decisions.json`, use a disposable checkout with that decision and the matching saved capture to run `record-map-captures.py` followed by `build-landmark-queue.py` for the decided, retained ranks. Feed the recorder only the applicable subset of the two-row `stadium-pins-batch-20-venue-verified.json`. Keep 131 and any undecided or rejected rank out of the input. Inspect queue output for correct identity, provenance, capture paths and pending recognition/approval.
- **Acceptance evidence:** `stadium-queue-check-batch-21/evidence.md` with decision references, commands, relevant row diffs and any validation errors. If no qualifying decision is present, record `waiting for Wei` and leave the queue untouched.
- **Stop:** One scratch rebuild; stop on refusal or unexpected changes. Do not weaken the identity gate or copy the scratch catalog or approval changes back.

## Wei-only decisions

| Rank | Decision reserved for Wei |
| --- | --- |
| 526 — Gqeberha | Retain Nelson Mandela Bay Stadium (Q181445), select a replacement or defer. If retained, adjudicate whether the saved extraction actually depicts the stadium; the venue pin alone is not enough. |
| 994 — Iskandar Puteri | Retain Sultan Ibrahim Stadium (Q48727156), select a replacement or defer. If retained, adjudicate the extracted feature separately from the venue pin. |
| 131 — Incheon | Resolve the Q138554 pin versus Q489490 catalog conflict: confirm the intended venue and which feature belongs to it, select a replacement or defer. Until then, keep the 255 m geometry and its captures experiment-only. |

Wei decides whether any source-backed cue or replacement warrants a new batch and whether any genuine human recognition evidence warrants approval. Until then, preserve the fallback and leave production unchanged.

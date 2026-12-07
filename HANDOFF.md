# One More Stop agent handoff

The app is a mobile-first Christmas card built in Three.js. Start with [SPEC.md](SPEC.md) for the sender and recipient flows. The user’s visual benchmarks were Starry Night Rider and Burberry Kisses. Preserve the original snowy houses, chimney smoke, Santa, fireplace, and greeting reveal. Keep the runtime scenes procedural and lightweight.

## Branch and release

This branch applies local scene, music, and landmark review changes on top of GitHub main at `da0783d`, including its short-link quota safeguards. Production at https://xmas.staynsharp.com/ is managed by Cloudflare Workers Builds from main. This handoff branch is for review. Its Worker approval registry starts empty. The arrival falls back to the snowy village for unapproved destinations. Check the live deployment separately before making production claims.

- `app.js` orchestrates sender and recipient flows.
- `flight.js` renders the cabin, village, and procedural landmark geometry. `globe.js` and `route.js` drive the flight.
- `greeting.js` supports encrypted short links and the legacy fragment format. `functions/api/gifts.js` enforces storage and request quotas.
- `music.js` synthesizes Jingle Bells, cues, and fireplace audio.
- `worker.js` requires the approval registry for public landmark requests regardless of client revision. `functions/api/landmark.js` also provides the map extraction logic used in local research.

Run `node --test` and `node scripts/build.mjs` from the repository root. The build copies an explicit static asset list into `dist`. Review artifacts live outside that list.

## Landmark objective and evidence

Track all 1,000 audited destinations through approval or an evidence-backed unresolved status. Verify the landmark and district against sources, retain the map identifier and attribution, and capture the actual arrival with labels hidden before recognition review. Compare equivalent phone shots, record the source, extraction time and failure mode, and keep prior captures for regressions. Terra is a blind screening signal. Human acceptance remains pending and model approval also requires verified identity and reliable rendering.

The current queue contains 178 rendered destinations on hold, 386 needing alternative geometry or procedural modeling, 419 awaiting feature coordinates, seven with proposed exteriors to verify, and ten awaiting selection. The latest OpenFreeMap sweep exhausted its queued pins for the recorded snapshot. Tile geometry often lost the defining silhouette even at documented pins. The lower height threshold recovered shapes in three experiments that Terra could not identify. Reference-driven shapes and camera placement helped Taipei 101, Burj Khalifa, and Griffith Observatory. Some shared sites require distinct district recognition checks.

- [Catalog queue](research/outputs/landmark-pilot/catalog-queue.csv) gives each destination’s state, source, revisions and next action.
- [Review findings](research/outputs/landmark-pilot/resolution.md) explain key before-and-after results.
- [Blind form v9](research/outputs/landmark-pilot/calibration-review-v9.html) has 25 anonymous scenes. Serve the form with its sibling image folder and share only those review files with reviewers. Keep the answer key separate. Earlier form versions are retained in directory-based form.
- `research/work/pilot-revisions` contains the source models and extraction records. The Anıtkabir v4 staircase capture is included as an experiment without a recorded blind verdict. The queue still points to the recorded v3 review.

## Reproduce the review

From the repository root, install local review dependencies with `npm --prefix research install --no-save --no-package-lock playwright`, then `cd research` and run `npx playwright install chromium`. Capture also requires FFmpeg on PATH. Run these from `research`:

```sh
python3 work/build-landmark-queue.py
node work/capture-pilot.cjs griffith-v2 work/griffith-capture-batch.json
python3 work/score-landmark-calibration.py /path/to/reviewer-export.json --output /path/to/scored.csv
```

Capture into a new revision when changing a model already sent for review. To rerender the example without replacing issued evidence, copy the corresponding model into a new revision directory first and use that name in the capture command. The extraction tool uses Node 22.15 or later and a recorded OpenFreeMap snapshot URL. Treat a timeout as a retrieval failure. Check source licenses and attribution before adding any derived geometry to the approved registry.

## Next work

Collect blind human responses for v9 and score them against the exact captures. Resolve ambiguous names and group matches before approval. In parallel, use architectural references to rebuild high-value misses by form and use verified pins for new sourcing. Verify desktop framing, physical iPhone audio, and preview gift-storage isolation before any release that relies on those surfaces.

# One More Stop

A mobile-first Christmas greeting with a procedural Three.js winter village, fireplace, globe flight, and gift reveal. See the [V1 spec](SPEC.md) for the full sender and recipient journey.

## Run locally

From this directory, start a static HTTP server.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. To share greetings across devices, host this directory over HTTPS and create greetings from that address. The link is self-contained and grants access to the card to anyone who receives it.

Three.js r187 is vendored with its license. The scenes use code-generated geometry, textures, and sound. **Suggest my city** requires a Cloudflare Pages deployment with the bundled Pages Function. The manual city controls work on a static host. The signed card requires no account or backend.

## Production

The public greeting is served at https://xmas.staynsharp.com/ by the Cloudflare Worker `one-more-stop`. The Worker serves the static build and the opt-in approximate city suggestion at `GET /api/location`.

Push to `main` to run the GitHub Actions deployment. The workflow checks the JavaScript, assembles `dist/`, deploys with Wrangler, and checks the live page. It uses the repository secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_ACCOUNT_ID`. For rollback, use the Worker deployment history to promote the last known-good version, then revert the source change on `main`.

## Geography

The flight draws Natural Earth 1:110m coastlines from `assets/natural-earth-land.js` onto a runtime texture. City search uses a processed snapshot of the GeoNames `cities500` and `admin1CodesASCII` extracts under CC BY 4.0. To refresh the index, download those two files from https://download.geonames.org/export/dump/ and run `python3 scripts/import-cities.py cities500.zip admin1CodesASCII.txt cities-data`, then build as usual. The Worker searches the index and sends only matching cities to the browser.

The Worker derives landmark geometry on demand from OpenFreeMap vector tiles (OpenMapTiles and OpenStreetMap data). The browser generates the landmark meshes and displays map credit during the shot. When there is no usable geometry or the map provider cannot be reached in time, the named snowy village arrival plays.

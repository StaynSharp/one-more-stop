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

# One More Stop · December 2026 handoff

Updated December 8, 2026. Describes the handoff branch. The live site may run a different revision. See [agent handoff](HANDOFF.md) for the research workflow and open decisions.

[Open One More Stop](https://xmas.staynsharp.com/) · [Source repository](https://github.com/StaynSharp/one-more-stop)

## Product

One More Stop is a Christmas greeting for someone you miss. The sender writes a personal card by the fireplace. Santa carries it through the northern lights and delivers it down a chimney. The recipient can watch the journey or go straight to opening the parcel. The same link works on mobile and desktop, with no account required.

## Sender journey

| Stage | Experience |
|---|---|
| Snowy village | Santa and his reindeer pass over lit houses. **Write your card** begins the approach to the cabin. Sound can be started with **Tap for sound**. |
| By the fire | The camera settles into a sofa view beside the fireplace and Christmas tree. Select the woodpile to toss a log onto the fire. Select the card to open stationery over the scene. The recipient name and message are required. Drawing a signature is optional. |
| Choose the flight cities | Rovaniemi, Finnish Lapland is the default departure. Search for another departure or destination using the city name and optionally a region or country. **Suggest my city** uses the approximate location of the sender’s connection when requested. A match supplies coordinates. A custom city label can still appear in the greeting. Both location fields have a path forward when the city lookup returns no match. |
| Ride with Santa | The guided flight starts automatically. New greetings route through the aurora and keep that waypoint even when the sender skips to the rooftop. When a destination has no coordinates, Santa takes a scenic flight. |
| The final approach | Santa flies over the snowy village and drops the parcel down the chimney automatically. The sender can continue directly to sharing. |
| Wrapped with love | The unique greeting URL is visible and selectable. **Share greeting** opens the system share sheet where supported. **Copy link** copies the same URL, with manual selection as a fallback. The sender can preview or edit the greeting. **Share a public postcard** shares or downloads a separate PNG with generic copy and no personal greeting details. |

## Recipient journey

1. Opening a greeting normally starts the flight automatically. Santa follows the saved route, with nearby city labels, a gold trail, and estimated distance where available. The viewer can switch between kilometres and miles or choose **Skip to the gift**.
2. The arrival reads **Above [city]** when a destination is set. An approved landmark can appear in the skyline behind the snowy houses, chimney smoke, and sleigh. Santa then drops the parcel and the camera returns to the room.
3. Select **Unwrap** on the parcel. The letter opens, the message appears in handwritten-style type, and the saved signature is drawn one stroke at a time. **Make one for someone** starts a new greeting. **Replay the flight** from an opened letter returns to that letter when the globe flight ends.
4. With reduced motion enabled, opening the link starts at the parcel and the full letter appears immediately on unwrapping. Sound starts on interaction, including the explicit sound control. The option to mute remains available.

## Landmarks and geographic coverage

- **Globe.** Natural Earth 1:110m coastlines replace the original hand-drawn outlines. Three.js uses those outlines to draw the nighttime texture at runtime. The coastline module adds about 21 KB gzip and loads with the globe.
- **City search.** The Worker searches a GeoNames snapshot of more than 237,000 named places and returns matching names, regions, countries, and coordinates. The full city index stays off the browser’s initial download.
- **Landmarks.** The public Worker serves models from the approved registry. The registry is empty pending visual acceptance. Candidate map geometry is available to the local review workflow.
- **Fallback.** The named snowy village plays for destinations without an approved model, including destinations in older greetings. The recipient can still unwrap the parcel.

## Compatibility and link behavior

Three.js renders the scenes with procedural models and textures. Web Audio synthesizes a music-box arrangement of “Jingle Bells”, effects, and fireplace crackle. Desktop uses a wider scene and a side-by-side layout on the sharing and recipient screens. Writing, city selection, sharing, and unwrapping use native interface controls for mouse, touch, and keyboard.

Short links store an AES-GCM encrypted greeting through the Worker and carry its decryption key in the URL fragment. Legacy links and the fallback when short-link creation fails carry the full greeting in the fragment. Anyone with the link can read the greeting. The recipient is never asked to share their location. Older links use their saved route or fall back to a direct flight when coordinates are available. Sharing a public postcard exposes none of the greeting fields.

## Release checks

| Scenario | Expected result |
|---|---|
| Create on desktop and open on mobile | The visible share URL opens the same letter and signature. |
| Skip the sender flight | A recipient with motion enabled can still see the aurora on a new greeting. |
| Open an older Guangzhou link or a Hong Kong link without a landmark ID | The named snowy village appears and the parcel opens normally while the registry is empty. |
| Open a city with missing data, or skip the recipient flight | The named village or direct gift path allows the recipient to open the letter. |
| Open with reduced motion | The page starts at the parcel and displays the full message on unwrapping. |

Desktop and phone-sized browser flows have been tested. Physical iPhone audio output and broad landmark recognition across the full city index remain unverified.

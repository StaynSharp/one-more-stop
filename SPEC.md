# One More Stop · Mobile V1

Make a Christmas greeting for someone you miss. Santa carries the card from your chosen city to their rooftop. The flight is the sender’s game and the recipient’s replay.

## Sender journey

1. **Send a little Christmas.** A procedural Santa and two reindeer cross a snowy village. Smoke rises from the chimney. The visitor can start the synthesized music and choose **Write your card**.
2. **By the fire.** A five-second exterior approach pans toward the cabin and dissolves into a seated perspective. The room has a fireplace, stockings, a lit tree, and heavy snow beyond the window. Tap the woodpile to toss a log onto the fire. Tap the card on the lap to lift the stationery into a modal over the room. A finger-drawn signature is optional.
3. **Choose the flight cities.** The default is Rovaniemi, Finnish Lapland. The sender can choose a different city or request an approximate city suggestion where the host supports it. A listed departure and destination give the flight real coordinates. Custom city names can appear on the greeting. With an unspecified or unmapped city, the sender can take a scenic flight or skip ahead.
4. **Ride with Santa.** A guided flight begins automatically. The sender can bank toward the aurora once near the beginning, or skip to the rooftop. The camera follows Santa and the reindeer above a curved nighttime Earth with mapped cities and a gold flight trail. The recipient replays the chosen route, including the aurora if the sender passed through it.
5. **The final approach.** Santa circles the snowy village and automatically drops the parcel down the chimney. The sender can skip straight to sharing.
6. **Wrapped with love.** Send the greeting link through the system share sheet or copy it. A separate public PNG captures the wrapped parcel scene with generic copy. It contains no message, recipient name, signature, city, or flight path. File sharing uses the native share sheet when supported, with a download fallback.

## Recipient journey

The link plays the delivery immediately. The saved route counts up the distance in kilometres or miles and continues over the snowy village and finishes with the rooftop drop before settling on the parcel. **Skip to the gift** goes straight to the parcel. Reduced-motion recipients start at the parcel. Tapping the parcel lifts the lid, reveals the letter, reveals the message in handwritten type, and redraws the sender’s signature one stroke at a time. Reduced-motion mode reveals the complete letter immediately. **Make one for someone** begins a new greeting.

## Distance, sharing, and rendering

- The flight records rounded city coordinates along the flown route and keeps up to 60 points using route simplification. Replay interpolates between these points and estimates distance along the saved route. Taking over or skipping joins the current position to the destination by the shortest surface path. Older links use a direct route when their cities have coordinates.
- Recipient location is chosen by the sender and is optional. The recipient link does not request geolocation. The optional sender-city lookup is initiated by the sender.
- Links use a URL fragment. Anyone who gets the link can read its contents. Send it to the intended recipient and use the generic postcard for public sharing.
- Three.js renders the scenes, including a hand-authored stylized globe and textures drawn in code. Web Audio generates the score and fireplace crackle. Native controls handle typing, accessibility, and device sharing. The app runs without third-party assets or service requests during the standard journey.

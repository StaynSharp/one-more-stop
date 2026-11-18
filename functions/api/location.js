// Optional Cloudflare Pages endpoint. The UI calls it only after a user gesture.
export function onRequestGet({ request }) {
  const { city, country, latitude, longitude } = request.cf || {};
  const lat = Number(latitude), lon = Number(longitude);
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  if (!city || latitude == null || longitude == null || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return new Response('{}', { status: 404, headers });
  }
  const label = [city, country].filter(Boolean).join(', ');
  return new Response(JSON.stringify({ label, lat, lon }), { headers });
}

import { distance } from './greeting.js';

const radians = Math.PI / 180;
export const wrap = angle => ((angle + 180) % 360 + 360) % 360 - 180;
export const hasCoordinates = place => Number.isFinite(place?.lat) && Number.isFinite(place?.lon);

export function bearing(from, to) {
  const a = from.lat * radians, b = to.lat * radians;
  const delta = wrap(to.lon - from.lon) * radians;
  return Math.atan2(Math.sin(delta) * Math.cos(b),
    Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta)) / radians;
}

export function advance(point, heading, km) {
  const lat = point.lat * radians, lon = point.lon * radians;
  const arc = km / 6371.0088, angle = heading * radians;
  const nextLat = Math.asin(Math.max(-1, Math.min(1,
    Math.sin(lat) * Math.cos(arc) + Math.cos(lat) * Math.sin(arc) * Math.cos(angle))));
  const nextLon = lon + Math.atan2(Math.sin(angle) * Math.sin(arc) * Math.cos(lat),
    Math.cos(arc) - Math.sin(lat) * Math.sin(nextLat));
  return { lat: nextLat / radians, lon: wrap(nextLon / radians) };
}

export function record(points, place) {
  const point = { lat: Math.round(place.lat * 100) / 100, lon: Math.round(place.lon * 100) / 100 };
  if (points.length && distance(points.at(-1), point) < .5) return;
  points.push(point);
  if (points.length > 60) {
    let index = 1, smallest = Infinity;
    for (let i = 1; i < points.length - 1; i++) {
      const [a,b,c] = [points[i-1],points[i],points[i+1]];
      const deviation = distance(a,b)+distance(b,c)-distance(a,c);
      if (deviation < smallest) { smallest = deviation; index = i; }
    }
    points.splice(index,1);
  }
}

export function encodeRoute(points) {
  return points.map(({lat,lon}) => [Math.round(lat * 100),Math.round(lon * 100)].join(',')).join(';');
}

export function decodeRoute(value) {
  if (typeof value !== 'string' || value.length > 780) return [];
  const pairs = value.split(';');
  if (pairs.length > 60) return [];
  const points = [];
  for (const pair of pairs) {
    if (!/^-?\d{1,5},-?\d{1,5}$/.test(pair)) return [];
    const [lat,lon] = pair.split(',').map(Number);
    if (Math.abs(lat) > 9000 || Math.abs(lon) > 18000) return [];
    points.push({ lat: lat / 100, lon: lon / 100 });
  }
  return points;
}

export function makeTrack(points) {
  let length = 0;
  const legs = [];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1], to = points[i];
    const km = distance(from,to);
    if (km < .01) continue;
    legs.push({ from, to, km, start:length, heading:bearing(from,to) });
    length += km;
  }
  return {
    length,
    at(km) {
      const leg = legs.find(item => km <= item.start + item.km) || legs.at(-1);
      if (!leg) return { point:points[0], heading:0 };
      const traveled = Math.max(0,Math.min(leg.km,km - leg.start));
      const point = traveled >= leg.km ? leg.to : advance(leg.from,leg.heading,traveled);
      const heading = traveled >= leg.km ? wrap(bearing(leg.to,leg.from)+180) : bearing(point,leg.to);
      return { point, heading };
    }
  };
}

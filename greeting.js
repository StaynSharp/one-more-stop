export const LAPLAND = { label: 'Rovaniemi, Finnish Lapland', lat: 66.5039, lon: 25.7294 };
const cityRows = [
  ['Shanghai, China',31.23,121.47],['Beijing, China',39.90,116.41],['Shenzhen, China',22.54,114.06],
  ['Guangzhou, China',23.13,113.26],['Hangzhou, China',30.27,120.16],['Chengdu, China',30.57,104.07],
  ['Hong Kong',22.32,114.17],['Taipei, Taiwan',25.03,121.57],['Tokyo, Japan',35.68,139.69],
  ['Osaka, Japan',34.69,135.50],['Seoul, South Korea',37.57,126.98],['Singapore',1.35,103.82],
  ['Bangkok, Thailand',13.76,100.50],['Kuala Lumpur, Malaysia',3.14,101.69],['Manila, Philippines',14.60,120.98],
  ['Jakarta, Indonesia',-6.21,106.85],['Delhi, India',28.61,77.21],['Mumbai, India',19.08,72.88],
  ['Dubai, UAE',25.20,55.27],['London, UK',51.51,-0.13],['Manchester, UK',53.48,-2.24],
  ['Dublin, Ireland',53.35,-6.26],['Paris, France',48.86,2.35],['Amsterdam, Netherlands',52.37,4.90],
  ['Berlin, Germany',52.52,13.40],['Munich, Germany',48.14,11.58],['Zurich, Switzerland',47.38,8.54],
  ['Vienna, Austria',48.21,16.37],['Rome, Italy',41.90,12.50],['Madrid, Spain',40.42,-3.70],
  ['Barcelona, Spain',41.39,2.17],['Lisbon, Portugal',38.72,-9.14],['Stockholm, Sweden',59.33,18.07],
  ['Oslo, Norway',59.91,10.75],['Copenhagen, Denmark',55.68,12.57],['Helsinki, Finland',60.17,24.94],
  ['New York, USA',40.71,-74.01],['Boston, USA',42.36,-71.06],['Washington, DC, USA',38.91,-77.04],
  ['Chicago, USA',41.88,-87.63],['Seattle, USA',47.61,-122.33],['San Francisco, USA',37.77,-122.42],
  ['Los Angeles, USA',34.05,-118.24],['Austin, USA',30.27,-97.74],['Miami, USA',25.76,-80.19],
  ['Vancouver, Canada',49.28,-123.12],['Toronto, Canada',43.65,-79.38],['Montreal, Canada',45.50,-73.57],
  ['Mexico City, Mexico',19.43,-99.13],['São Paulo, Brazil',-23.55,-46.63],['Buenos Aires, Argentina',-34.60,-58.38],
  ['Sydney, Australia',-33.87,151.21],['Melbourne, Australia',-37.81,144.96],['Auckland, New Zealand',-36.85,174.76],
  ['Cape Town, South Africa',-33.92,18.42], ['Nairobi, Kenya',-1.29,36.82]
];
export const cities = [LAPLAND, ...cityRows.map(([label,lat,lon]) => ({label,lat,lon}))];
export const cityName = place => place?.label.split(',')[0] || '';
export const findCities = query => cities.filter(city => normalize(city.label).includes(normalize(query))).slice(0, 5);
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
export const exactCity = text => cities.find(city => normalize(city.label) === normalize(text)) ||
  cities.find(city => normalize(cityName(city)) === normalize(text));

export function distance(from, to) {
  if (![from?.lat, from?.lon, to?.lat, to?.lon].every(Number.isFinite)) return null;
  const rad = Math.PI / 180;
  const h = Math.sin((to.lat - from.lat) * rad / 2) ** 2
    + Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lon - from.lon) * rad / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cleanPlace(place) {
  if (typeof place?.label !== 'string' || !place.label.trim() || place.label.length > 80) return null;
  const result = { label: place.label.trim() };
  if (Number.isFinite(place.lat) && Math.abs(place.lat) <= 90 &&
      Number.isFinite(place.lon) && Math.abs(place.lon) <= 180) {
    result.lat = place.lat;
    result.lon = place.lon;
    if (Number.isSafeInteger(place.id) && place.id > 0) result.id = place.id;
  }
  return result;
}

export const landmarkId = value => typeof value === 'string' && /^osm\/-?\d{1,7}\/-?\d{1,7}$/.test(value) ? value : undefined;

export function makeLink(card, base = location.href) {
  const url = new URL(base);
  url.searchParams.delete('g');
  url.hash = 'gift=' + encodeURIComponent(JSON.stringify({...card,id:crypto.randomUUID?.() || undefined}));
  return url.href;
}

export function readLink(hash) {
  if (!hash.startsWith('#gift=')) return null;
  if (hash.length > 16000) throw new Error('Invalid greeting');
  const card = JSON.parse(decodeURIComponent(hash.slice(6)));
  if (card?.v !== 1 || typeof card.to !== 'string' || !card.to.trim() || card.to.length > 48 ||
      typeof card.note !== 'string' || !card.note.trim() || card.note.length > 500) throw new Error('Invalid greeting');
  const ink = Array.isArray(card.ink) ? card.ink.slice(0, 8).filter(stroke =>
    Array.isArray(stroke) && stroke.length > 0 && stroke.length <= 108 && stroke.length % 2 === 0 &&
    stroke.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) : [];
  return {
    v:1, to: card.to.trim(), note: card.note.trim(), ink,
    from: cleanPlace(card.from) || LAPLAND, destination: cleanPlace(card.destination),
    route: typeof card.route === 'string' && card.route.length <= 780 ? card.route : '',
    landmark: landmarkId(card.landmark),
    bank: ['wide', 'smooth', 'quick'].includes(card.bank) ? card.bank : 'smooth'
  };
}


function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

function decodeBase64Url(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid greeting link');
  const binary = atob(value.replaceAll('-','+').replaceAll('_','/'));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

export async function makeShortLink(card, base = location.href) {
  if (!crypto.subtle) throw new Error('Secure greeting sharing unavailable');
  // Validate the same card structure accepted by the existing long link reader.
  const normalized = readLink('#gift=' + encodeURIComponent(JSON.stringify(card)));
  const key = await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new TextEncoder().encode(JSON.stringify(normalized));
  const data = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
  const result = await fetch('/api/gifts', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({v:1,iv:base64Url(iv),data:base64Url(new Uint8Array(data))})
  });
  if (!result.ok) throw new Error('Unable to save greeting');
  const {id} = await result.json();
  if (!/^[A-Za-z0-9_-]{22}$/.test(id)) throw new Error('Invalid greeting link');
  const rawKey = await crypto.subtle.exportKey('raw',key);
  const url = new URL(base);
  url.search = '';
  url.searchParams.set('g',id);
  url.hash = 'k=' + base64Url(new Uint8Array(rawKey));
  return url.href;
}

export async function readShortLink(url = location.href) {
  const address = new URL(url);
  const id = address.searchParams.get('g');
  if (!id) return null;
  const keyText = address.hash.startsWith('#k=') ? address.hash.slice(3) : '';
  if (!/^[A-Za-z0-9_-]{22}$/.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(keyText)) {
    throw new Error('Invalid greeting link');
  }
  const response = await fetch('/api/gifts/' + id, {cache:'no-store'});
  if (!response.ok) throw new Error('Greeting unavailable');
  const payload = await response.json();
  if (payload?.v !== 1 || typeof payload.iv !== 'string' || typeof payload.data !== 'string' ||
      payload.iv.length !== 16 || payload.data.length > 24000) throw new Error('Invalid greeting');
  const key = await crypto.subtle.importKey('raw',decodeBase64Url(keyText),{name:'AES-GCM'},false,['decrypt']);
  const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:decodeBase64Url(payload.iv)},key,decodeBase64Url(payload.data));
  return readLink('#gift=' + encodeURIComponent(new TextDecoder().decode(plaintext)));
}

export function inkPath(ink, width, height) {
  return ink.map(stroke => {
    const points = [];
    for (let i = 0; i < stroke.length; i += 2) points.push(
      (stroke[i] / 255 * width).toFixed(1) + ',' + (stroke[i+1] / 255 * height).toFixed(1));
    if (points.length === 1) points.push(points[0]);
    return 'M' + points.join('L');
  }).join(' ');
}

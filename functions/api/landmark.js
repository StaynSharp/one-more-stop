import { knownLandmark } from './landmark-profiles.js';
import { approvedLandmark } from './approved-landmarks.js';
import catalog from './landmark-catalog.json';

// OpenFreeMap serves OpenMapTiles vector data. Read only the two layers needed
// for this shot so none of the map data or decoding code ships to the browser.
const tileOrigin = 'https://tiles.openfreemap.org';
const cityRadius = 6500;
const metersPerDegree = 111195;
const maxTileBytes = 2_500_000;
const maxMercatorLat = 85.05112878;
const userAgent = {'User-Agent':'OneMoreStop/1.0 (https://xmas.staynsharp.com)'};

function fields(bytes, visit) {
  let cursor = 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  function varint() {
    let value = 0;
    for (let shift = 0; shift < 64 && cursor < bytes.length; shift += 7) {
      const octet = bytes[cursor++];
      value += (octet & 127) * 2 ** shift;
      if (!(octet & 128)) return value;
    }
    throw new Error('Invalid tile integer');
  }
  while (cursor < bytes.length) {
    const tag = varint();
    const type = tag % 8;
    const field = Math.floor(tag / 8);
    if (type === 0) visit(field, varint());
    else if (type === 2) {
      const length = varint();
      if (length > bytes.length - cursor) throw new Error('Invalid tile field length');
      visit(field, bytes.subarray(cursor, cursor + length));
      cursor += length;
    } else if (type === 5) {
      visit(field, view.getFloat32(cursor, true));
      cursor += 4;
    } else if (type === 1) {
      visit(field, view.getFloat64(cursor, true));
      cursor += 8;
    } else throw new Error('Unsupported tile field');
  }
}

const decoder = new TextDecoder();
const numberOr = (value, fallback) => Number.isFinite(value) ? value : fallback;

function packed(bytes) {
  const values = [];
  let value = 0, factor = 1;
  for (const next of bytes || []) {
    value += (next & 127) * factor;
    if (next & 128) factor *= 128;
    else { values.push(value); value = 0; factor = 1; }
  }
  return values;
}

function tileFeatures(bytes, name) {
  const result = [];
  fields(bytes, (field, layerBytes) => {
    if (field !== 3) return;
    let layerName = '', extent = 4096;
    const features = [], keys = [], values = [];
    fields(layerBytes, (tag, value) => {
      if (tag === 1) layerName = decoder.decode(value);
      if (tag === 2) features.push(value);
      if (tag === 3) keys.push(value);
      if (tag === 4) values.push(value);
      if (tag === 5) extent = value;
    });
    if (layerName !== name || !extent) return;
    const strings = keys.map(key => decoder.decode(key));
    const data = values.map(value => {
      let property;
      fields(value, (tag, item) => {
        if (tag === 1) property = decoder.decode(item);
        else if (tag === 6) property = item % 2 ? -(item + 1) / 2 : item / 2;
        else property = item;
      });
      return property;
    });
    for (const feature of features) {
      let type = 0, tags, commands;
      fields(feature, (tag, value) => {
        if (tag === 2) tags = value;
        if (tag === 3) type = value;
        if (tag === 4) commands = value;
      });
      if ((name === 'building' ? 3 : 1) !== type || !commands) continue;
      const properties = Object.create(null), pairs = packed(tags);
      for (let i = 0; i + 1 < pairs.length; i += 2) properties[strings[pairs[i]]] = data[pairs[i+1]];
      result.push({extent, properties, commands});
    }
  });
  return result;
}

function geometry(bytes) {
  const values = packed(bytes), rings = [];
  let x = 0, y = 0, ring;
  for (let i = 0; i < values.length;) {
    const header = values[i++];
    const command = header % 8, count = Math.floor(header / 8);
    if (command === 7) continue;
    if ((command !== 1 && command !== 2) || count * 2 > values.length - i) break;
    for (let j = 0; j < count; j++) {
      const dx = values[i++], dy = values[i++];
      x += dx % 2 ? -(dx + 1) / 2 : dx / 2;
      y += dy % 2 ? -(dy + 1) / 2 : dy / 2;
      if (command === 1) { ring = []; rings.push(ring); }
      ring?.push([x,y]);
    }
  }
  return rings;
}

function tilePoint(lat, lon, zoom) {
  const scale = 2 ** zoom;
  const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * scale;
  return [(lon + 180) / 360 * scale, y];
}

function worldPoint(x, y, zoom) {
  const scale = 2 ** zoom;
  return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / scale))) * 180 / Math.PI,
    ((x / scale * 360) % 360 + 360) % 360 - 180];
}

function localPoint(lat, lon, centerLat, centerLon) {
  const deltaLon = ((lon - centerLon + 540) % 360) - 180;
  return [deltaLon * Math.cos(centerLat * Math.PI / 180) * metersPerDegree, (centerLat - lat) * metersPerDegree];
}

const range = (lat, lon, centerLat, centerLon) => Math.hypot(...localPoint(lat, lon, centerLat, centerLon));

function neighbors([x,y], zoom, count) {
  const width = 2 ** zoom;
  const tiles = [];
  for (let dy = -1; dy <= 1; dy++) {
    const ty = Math.floor(y) + dy;
    if (ty < 0 || ty >= width) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const tx = Math.floor(x) + dx;
      tiles.push({x: (tx + width) % width, y:ty, zoom,
        distance:Math.hypot(Math.max(tx-x, x-tx-1, 0), Math.max(ty-y, y-ty-1, 0))});
    }
  }
  const nearest = tiles.sort((a,b) => a.distance - b.distance).slice(0,count);
  return nearest;
}

let tilePattern, patternExpiry = 0;
async function getTilePattern() {
  if (Date.now() < patternExpiry) return tilePattern;
  const response = await fetch(tileOrigin + '/planet', {signal:AbortSignal.timeout(4000),headers:userAgent});
  if (!response.ok) throw new Error('The tile catalog is unavailable');
  const pattern = (await response.json())?.tiles?.[0];
  if (typeof pattern !== 'string' ||
      !/^https:\/\/tiles\.openfreemap\.org\/planet\/[a-zA-Z0-9_]+\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(pattern)) {
    throw new Error('Unexpected tile path');
  }
  patternExpiry = Date.now() + 3600000;
  return tilePattern = pattern;
}

async function loadLayers(pattern, tiles, layer, signal, requestTiles = new Map()) {
  const results = await Promise.allSettled(tiles.map(async tile => {
    const url = pattern.replace('{z}',tile.zoom).replace('{x}',tile.x).replace('{y}',tile.y);
    const cacheKey = `${layer}:${url}`;
    if (!requestTiles.has(cacheKey)) requestTiles.set(cacheKey,fetchLayer(url,tile,layer,signal));
    return requestTiles.get(cacheKey);
  }));
  return results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
}

async function fetchLayer(url,tile,layer,signal) {
    const response = await fetch(url,{signal,headers:userAgent});
    if (response.status === 204) return [];
    if (!response.ok) throw new Error(`Map tile returned HTTP ${response.status}`);
    if (!response.body) throw new Error("Map tile response has no body");
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxTileBytes) {
        await reader.cancel();
        throw new Error("Map tile exceeds size limit");
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.length; }
    return tileFeatures(bytes,layer).map(feature => ({...feature,tile}));
}

const landmarkTypes = new Map([
  ['tower',14], ['castle',14], ['palace',13], ['monument',13], ['cathedral',12],
  ['opera_house',12], ['fort',11], ['city_gate',11], ['memorial',9], ['museum',8],
  ['attraction',7], ['theatre',6], ['place_of_worship',6], ['townhall',5],
  ['viewpoint',4], ['artwork',3]
]);

function pickLandmarks(pois, lat, lon) {
  const candidates = new Map();
  for (const feature of pois) {
    const {properties,extent,tile} = feature;
    const category = Math.max(landmarkTypes.get(properties.class) || 0, landmarkTypes.get(properties.subclass) || 0);
    const label = properties['name:en'] || properties.name_en || properties.name;
    if (!category || typeof label !== 'string' || label.length < 3) continue;
    const point = geometry(feature.commands)[0]?.[0];
    if (!point) continue;
    const [poiLat,poiLon] = worldPoint(tile.x+point[0]/extent,tile.y+point[1]/extent,tile.zoom);
    const distance = range(poiLat,poiLon,lat,lon);
    if (distance > cityRadius) continue;
    const name = label.trim().slice(0,100);
    if (/\b(ruins|former|commemorative|plaque|statue|column|obelisk|fragment|tree|ginkgo)\b|樹木|銀杏|イチョウ/i.test(name)) continue;
    const distinctive = /\b(cathedral|opera house|palace|castle|basilica)\b/i.test(name);
    if (!distinctive && category < 7) continue;
    if (category >= 9 && !distinctive && properties.class === 'historic' && !properties['name:en']) continue;
    const score = category + (distinctive ? 7 : 0) - Math.min(5,numberOr(properties.rank,10)*.08) - distance / 2100;
    const key = `${Math.round(poiLat*10000)}/${Math.round(poiLon*10000)}`;
    const previous = candidates.get(key);
    if (name && (!previous || score > previous.score)) candidates.set(key,{lat:poiLat,lon:poiLon,label:name,score});
  }
  return Array.from(candidates.values()).sort((a,b) => b.score - a.score);
}

function footprintArea(ring) {
  return ring.reduce((sum, [x,z],index) => {
    const [nx,nz] = ring[(index+1)%ring.length];
    return sum + x*nz-z*nx;
  },0) / 2;
}

function buildingParts(features, lat, lon) {
  const parts = [];
  const projected = tilePoint(lat,lon,14);
  const meter = Math.cos(lat*Math.PI/180)*metersPerDegree*360 / 2 ** 14;
  for (const {properties,extent,tile,commands} of features) {
    if (properties.hide_3d) continue;
    const height = numberOr(properties.render_height,0);
    const minHeight = numberOr(properties.render_min_height,0);
    if (height < 2 || height > 1100 || minHeight < 0 || minHeight >= height) continue;
    for (const contour of geometry(commands)) {
      if (contour.length < 3 || footprintArea(contour) < 1) continue;
      const [anchorX,anchorY] = projected;
      const points = contour.map(([x,y]) =>
        [(tile.x+x/extent-anchorX)*meter,(tile.y+y/extent-anchorY)*meter]);
      // Keep polygons near the POI and avoid splitting overly large tile-edge shapes.
      const closest = points.reduce((distance,[x,z],i) => {
        const [px,pz] = points[(i + points.length - 1) % points.length];
        const dx=x-px, dz=z-pz;
        const lengthSquared=dx*dx+dz*dz;
        const t=lengthSquared ? Math.max(0,Math.min(1,-(px*dx+pz*dz)/lengthSquared)) : 0;
        return Math.min(distance,Math.hypot(px+t*dx,pz+t*dz));
      },Infinity);
      const farthest = Math.max(...points.map(point => Math.hypot(...point)));
      const ringsEnclosePoi = points.reduce((inside,[x,z],i) => {
        const [px,pz] = points[(i + points.length - 1) % points.length];
        return (z > 0) !== (pz > 0) && 0 < (px - x) * -z / (pz - z) + x ? !inside : inside;
      },false);
      if ((!ringsEnclosePoi && closest > 70) || farthest > 400) continue;
      const step = Math.ceil(points.length / 48);
      const ring = points.filter((_,i) => i % step === 0)
        .map(point => point.map(coordinate => Math.round(coordinate * 10) / 10));
      const area = Math.abs(footprintArea(ring));
      if (ring.length < 3 || area < 3) continue;
      const score = (ringsEnclosePoi ? 100 : 0) + height*.24 + Math.log(area)*3 - closest;
      parts.push({ring,height,minHeight,score,closest,ringsEnclosePoi});
    }
  }
  return parts.sort((a,b) => b.score-a.score);
}

const idPattern = /^osm\/(-?\d{1,7})\/(-?\d{1,7})$/;
function readId(id, lat, lon) {
  const match = idPattern.exec(id);
  if (!match) return;
  const [poiLat,poiLon] = match.slice(1).map(value=>Number(value)/10000);
  if (Math.abs(poiLat) > maxMercatorLat || Math.abs(poiLon) > 180 || range(poiLat,poiLon,lat,lon) > cityRadius) return;
  return {lat:poiLat,lon:poiLon};
}

async function wikipediaLandmarks(lat, lon, pinned) {
  const center = pinned || {lat,lon};
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action:'query', generator:'geosearch', ggscoord:`${center.lat}|${center.lon}`,
    ggsradius:pinned ? '220' : String(cityRadius), ggslimit:pinned ? '20' : '125',
    prop:'coordinates|description|pageviews', pvipdays:'7', format:'json', formatversion:'2'
  });
  const response = await fetch(url,{
    signal:AbortSignal.timeout(3500),
    headers:userAgent
  });
  if (!response.ok) return [];
  const pages = (await response.json())?.query?.pages || [];
  const sites = [];
  for (const page of pages) {
    const coordinate = page.coordinates?.[0];
    if (!coordinate || typeof page.title !== 'string') continue;
    const description = page.description || '';
    if (/\b(column|obelisk|statue|plaque|tree|ginkgo)\b|樹木|銀杏|イチョウ/i.test(page.title)) continue;
    const distance = range(coordinate.lat,coordinate.lon,center.lat,center.lon);
    const views = Object.values(page.pageviews || {}).reduce((sum,value)=>sum+(Number(value)||0),0);
    if (!/\b(tower|cathedral|palace|castle|museum|theatre|opera house|building|monument|basilica|fortress|church|library|city hall|temple|mosque|synagogue|shrine|arena)\b/i.test(description) ||
        /\b(former|demolished|ruined|attack|planned|architect|company)\b/i.test(description) ||
        distance > (pinned ? 22 : cityRadius)) continue;
    const score = Math.log1p(views)*3 - distance / 1800;
    sites.push({label:page.title.slice(0,100),lat:coordinate.lat,lon:coordinate.lon,score});
  }
  return sites.sort((a,b)=>b.score-a.score);
}

export async function modelAt(pattern, landmark, signal, pinnedId, requestTiles, diagnostics, minimumHeightOverride) {
  const buildingTiles = neighbors(tilePoint(landmark.lat,landmark.lon,14),14,1);
  const buildings = await loadLayers(pattern,buildingTiles,'building',signal,requestTiles);
  const usable = buildingParts(buildings,landmark.lat,landmark.lon);
  const minHeight = minimumHeightOverride ?? (/\btower\b/i.test(landmark.label) ? 19 : 6);
  const primary = usable.find(part => part.height >= minHeight && (part.ringsEnclosePoi || part.closest < 16));
  if (diagnostics) Object.assign(diagnostics,{
    buildingFeatures:buildings.length,
    usableParts:usable.length,
    minimumHeight:minHeight,
    nearPinParts:usable.filter(part => part.ringsEnclosePoi || part.closest < 16).length
  });
  if (!primary) return null;
  const bounds = ring => ring.reduce(([xmin,zmin,xmax,zmax],[x,z]) =>
    [Math.min(xmin,x),Math.min(zmin,z),Math.max(xmax,x),Math.max(zmax,z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const [xmin,zmin,xmax,zmax] = bounds(primary.ring);
  const parts = [primary,...usable.filter(part => {
    if (part === primary || part.height <= primary.height*.2) return false;
    if (part.ringsEnclosePoi) return true;
    const [x1,z1,x2,z2] = bounds(part.ring);
    if (x2 < xmin || x1 > xmax || z2 < zmin || z1 > zmax) return false;
    return part.minHeight > 0 || part.ring.some(([x,z]) => primary.ring.some(([px,pz])=>Math.hypot(x-px,z-pz)<1.1));
  })].slice(0,8).map(({ring,height,minHeight})=>({ring,height,minHeight}));
  const id = pinnedId || `osm/${Math.round(landmark.lat*10000)}/${Math.round(landmark.lon*10000)}`;
  return {label:landmark.label,parts,source:'OpenStreetMap',id};
}

async function discover(lat, lon, pinned, pinnedId) {
  const [pattern, wiki] = await Promise.all([
    getTilePattern(), wikipediaLandmarks(lat,lon,pinned).catch(()=>[])
  ]);
  const signal = AbortSignal.timeout(2300);
  const requestTiles = new Map();
  const render = item => modelAt(pattern,pinned ? {...item,...pinned} : item,signal,pinnedId,requestTiles);
  const preferred = (await Promise.all(wiki.slice(0,3).map(render))).find(Boolean);
  if (preferred) return preferred;
  const search = pinned || {lat,lon};
  const poiTiles = neighbors(tilePoint(search.lat,search.lon,14),14,pinned ? 1 : 3);
  const poiFeatures = await loadLayers(pattern,poiTiles,'poi',AbortSignal.timeout(1600));
  const candidates = pickLandmarks(poiFeatures,lat,lon);
  const top = pinned ? candidates.filter(item=>range(item.lat,item.lon,pinned.lat,pinned.lon)<25) : candidates;
  const fallbackSignal = AbortSignal.timeout(1600);
  const alternatives = await Promise.all(top.slice(0,3).map(
    item => modelAt(pattern,pinned ? {...item,...pinned} : item,fallbackSignal,pinnedId,requestTiles)
  ));
  return alternatives.find(Boolean) || null;
}

const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
export async function onRequestGet({request, waitUntil}) {
  const params = new URL(request.url).searchParams;
  const latText = params.get('lat'), lonText = params.get('lon'), id = params.get('id');
  if (!latText?.trim() || !lonText?.trim()) return new Response('null',{status:400,headers});
  const lat = Number(latText), lon = Number(lonText);
  if (!Number.isFinite(lat) || Math.abs(lat) > maxMercatorLat || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    return new Response('null',{status:400,headers});
  }
  if (params.get('rev') === '4') {
    const destinationId = params.get('destinationId');
    if (destinationId !== null && !/^[1-9]\d{0,14}$/.test(destinationId)) return new Response('null',{status:400,headers});
    const model = approvedLandmark(lat,lon,id,destinationId);
    return Response.json(model,{headers});
  }
  const profile = knownLandmark(lat,lon,id);
  if (profile) return Response.json(profile,{headers:{'Cache-Control':'public, max-age=3600'}});
  const selected = catalog.find(([cityLat,cityLon]) => range(cityLat,cityLon,lat,lon) < 1000);
  const pinned = id ? readId(id,lat,lon) : undefined;
  if (id && !pinned) return new Response('null',{status:400,headers});
  // Bucket adjacent requests so repeat greetings toward one city use one cached result.
  const centerLat = Number(lat.toFixed(3)), centerLon = Number(lon.toFixed(3));
  const cacheUrl = new URL(request.url);
  cacheUrl.pathname = '/api/landmark-cache-v4';
  cacheUrl.search = new URLSearchParams({lat:centerLat,lon:centerLon,id:id || ''}).toString();
  const cache = globalThis.caches?.default;
  try {
    const cached = await cache?.match(cacheUrl.href);
    if (cached) return cached;
  } catch { /* The map is still usable without cache access. */ }
  try {
    // Derive search coordinates from the tile center so cache hits are deterministic.
    let landmark;
    if (selected && !pinned) {
      const [, , label, landmarkLat, landmarkLon] = selected;
      const pattern = await getTilePattern();
      landmark = await modelAt(pattern,{label,lat:landmarkLat,lon:landmarkLon},AbortSignal.timeout(3500),null,new Map());
      if (!landmark) console.warn(JSON.stringify({event:'landmark_unavailable',reason:'catalog_geometry_unavailable',cityLat:centerLat,cityLon:centerLon}));
    } else {
      landmark = await discover(centerLat,centerLon,pinned,id) ||
        (pinned ? await discover(centerLat,centerLon,undefined,null) : null);
      if (!landmark) console.warn(JSON.stringify({event:'landmark_unavailable',reason:'discovery_empty',cityLat:centerLat,cityLon:centerLon}));
    }
    const response = Response.json(landmark,{headers:{'Cache-Control':landmark?'public, max-age=604800':'public, max-age=900'}});
    if (cache && waitUntil) waitUntil(cache.put(cacheUrl.href,response.clone()).catch(()=>{}));
    return response;
  } catch (error) {
    console.error(JSON.stringify({event:'landmark_unavailable',reason:'lookup_error',name:error?.name || 'Error',cityLat:centerLat,cityLon:centerLon}));
    return new Response('null',{headers});
  }
}

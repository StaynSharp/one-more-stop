const countries = new Intl.DisplayNames(['en'], {type:'region'});
const normalize = text => text.trim().toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

const countryAliases = {GB:'uk',US:'usa',AE:'uae'};

function shard(name) {
  const prefix = Array.from(name).slice(0,2);
  const key = prefix.reduce((value, char) => (value * 31 + char.codePointAt(0)) % 128, 0);
  return key.toString(16).padStart(2, '0');
}

export async function getCities(request, assets) {
  const query = new URL(request.url).searchParams.get('q') || '';
  const [name, qualifier] = normalize(query).split(',', 2).map(part => part.trim());
  if (Array.from(name).length < 2 || query.length > 80) return Response.json([]);
  const url = new URL(`/cities-data/${shard(name)}.json`, request.url);
  const response = await assets.fetch(new Request(url));
  if (!response.ok) return Response.json([], {status:503});
  const matches = [];
  for (const [id, city, region, countryCode, lat, lon, aliases] of await response.json()) {
    if (!aliases.some(alias => alias.startsWith(name))) continue;
    const country = countries.of(countryCode);
    if (qualifier && !normalize(`${region} ${country} ${countryCode} ${countryAliases[countryCode] || ''}`).includes(qualifier)) continue;
    const qualified = [city,region === city ? '' : region,country].filter(Boolean).join(', ');
    const label = qualified.length <= 80 ? qualified : [city,countryCode].join(', ').slice(0,80);
    const place = {id, label, lat, lon};
    matches.push({place, exact:aliases.includes(name)});
  }
  matches.sort((a,b) => Number(b.exact)-Number(a.exact));
  return Response.json(matches.slice(0,8).map(match => match.place), {
    headers:{'Cache-Control':'public, max-age=3600'}
  });
}

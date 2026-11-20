const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const ENCRYPTED = /^[A-Za-z0-9_-]+$/;
const LIMIT = 24000;
const responseHeaders = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};

function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

export class GiftStore {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch(request) {
    if (request.method === 'POST') {
      const payload = await request.text();
      await this.storage.put('gift', payload);
      return new Response(null, {status: 201, headers: responseHeaders});
    }
    if (request.method === 'GET') {
      const payload = await this.storage.get('gift');
      if (!payload) return new Response('Greeting not found', {status: 404, headers: responseHeaders});
      return new Response(payload, {headers: {...responseHeaders, 'Content-Type': 'application/json'}});
    }
    return new Response('Method not allowed', {status: 405, headers: responseHeaders});
  }
}

export async function gifts(request, env) {
  if (!env.GIFTS) return new Response('Greeting storage unavailable', {status: 503, headers: responseHeaders});
  const url = new URL(request.url);
  if (request.method === 'POST' && url.pathname === '/api/gifts') {
    if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) {
      return new Response('Invalid origin', {status: 403, headers: responseHeaders});
    }
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
      return new Response('Expected JSON', {status: 415, headers: responseHeaders});
    }
    const size = Number(request.headers.get('Content-Length'));
    if (size > LIMIT) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
    const body = await request.text();
    if (body.length > LIMIT) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
    let value;
    try { value = JSON.parse(body); } catch { return new Response('Invalid greeting', {status: 400, headers: responseHeaders}); }
    if (!value || value.v !== 1 || typeof value.iv !== 'string' || value.iv.length !== 16 ||
        typeof value.data !== 'string' || value.data.length < 24 || !ENCRYPTED.test(value.iv) || !ENCRYPTED.test(value.data)) {
      return new Response('Invalid encrypted greeting', {status: 400, headers: responseHeaders});
    }
    const id = randomId();
    const stub = env.GIFTS.get(env.GIFTS.idFromName(id));
    const stored = await stub.fetch('https://gift.internal/', {method: 'POST', body: JSON.stringify({v: 1, iv: value.iv, data: value.data})});
    if (!stored.ok) return new Response('Could not save greeting', {status: 503, headers: responseHeaders});
    return Response.json({id}, {status: 201, headers: responseHeaders});
  }

  const match = /^\/api\/gifts\/([A-Za-z0-9_-]+)$/.exec(url.pathname);
  if (request.method === 'GET' && match && TOKEN.test(match[1])) {
    return env.GIFTS.get(env.GIFTS.idFromName(match[1])).fetch('https://gift.internal/');
  }
  return new Response('Not found', {status: 404, headers: responseHeaders});
}

const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const ENCRYPTED = /^[A-Za-z0-9_-]+$/;
const LIMIT = 24000;
const ADMISSION_OBJECT = 'gift-create-budget-v1';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const GIFTS_PER_CLIENT_MINUTE = 12;
const GIFTS_PER_MINUTE = 120;
const GIFTS_PER_DAY = 2_000;
const GIFT_COUNT_BUDGET = 100_000;
const GIFT_BYTE_BUDGET = 512 * 1024 * 1024;
const responseHeaders = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};

function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

async function readGreeting(request) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > LIMIT) {
        await reader.cancel().catch(() => {});
        return null;
      }
      body += decoder.decode(chunk.value, {stream: true});
    }
    return body + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function tryLater(retryAfterMs) {
  return new Response('Too many greetings. Try again later.', {
    status: 429,
    headers: {...responseHeaders, 'Retry-After': String(Math.max(1, Math.ceil(retryAfterMs / 1000)))}
  });
}

export class GiftStore {
  constructor(state) {
    this.storage = state.storage;
    this.clientWindow = 0;
    this.clientAttempts = new Map();
  }

  async admit(request) {
    const bytes = Number(request.headers.get('X-Gift-Bytes'));
    if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > LIMIT) {
      return new Response('Invalid greeting size', {status: 400, headers: responseHeaders});
    }
    const now = Date.now();
    const minute = Math.floor(now / MINUTE);
    if (minute > this.clientWindow) {
      this.clientWindow = minute;
      this.clientAttempts.clear();
    }
    const client = request.headers.get('X-Gift-Client') || 'unknown';
    const seen = this.clientAttempts.get(client) ?? 0;
    if (seen >= GIFTS_PER_CLIENT_MINUTE || (seen === 0 && this.clientAttempts.size >= GIFTS_PER_MINUTE)) {
      return tryLater((this.clientWindow + 1) * MINUTE - now);
    }
    this.clientAttempts.set(client, seen + 1);

    return this.storage.transaction(async txn => {
      const budget = await txn.get('admission-budget') ?? {
        minute: 0, minuteCount: 0, day: 0, dayCount: 0, totalCount: 0, totalBytes: 0
      };
      const currentTime = Date.now();
      const minuteSlot = Math.max(budget.minute, Math.floor(currentTime / MINUTE));
      const daySlot = Math.max(budget.day, Math.floor(currentTime / DAY));
      const minuteCount = minuteSlot === budget.minute ? budget.minuteCount : 0;
      const dayCount = daySlot === budget.day ? budget.dayCount : 0;

      if (budget.totalCount >= GIFT_COUNT_BUDGET || budget.totalBytes + bytes > GIFT_BYTE_BUDGET) {
        return new Response('Short greeting storage is at capacity', {status: 503, headers: responseHeaders});
      }
      if (dayCount >= GIFTS_PER_DAY) return tryLater((daySlot + 1) * DAY - currentTime);
      if (minuteCount >= GIFTS_PER_MINUTE) return tryLater((minuteSlot + 1) * MINUTE - currentTime);

      // Charge before dispatching to a different object. A failed response
      // cannot prove that the remote object's write did not commit.
      await txn.put('admission-budget', {
        minute: minuteSlot, minuteCount: minuteCount + 1,
        day: daySlot, dayCount: dayCount + 1,
        totalCount: budget.totalCount + 1, totalBytes: budget.totalBytes + bytes
      });
      return new Response(null, {status: 204, headers: responseHeaders});
    });
  }

  async fetch(request) {
    if (request.method === 'POST') {
      if (new URL(request.url).pathname === '/admit') return this.admit(request);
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
    const body = await readGreeting(request);
    if (body === null) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
    let value;
    try { value = JSON.parse(body); } catch { return new Response('Invalid greeting', {status: 400, headers: responseHeaders}); }
    if (!value || value.v !== 1 || typeof value.iv !== 'string' || value.iv.length !== 16 ||
        typeof value.data !== 'string' || value.data.length < 24 || !ENCRYPTED.test(value.iv) || !ENCRYPTED.test(value.data)) {
      return new Response('Invalid encrypted greeting', {status: 400, headers: responseHeaders});
    }
    const id = randomId();
    const stub = env.GIFTS.get(env.GIFTS.idFromName(id));
    const payload = JSON.stringify({v: 1, iv: value.iv, data: value.data});
    const admission = env.GIFTS.get(env.GIFTS.idFromName(ADMISSION_OBJECT));
    try {
      const allowed = await admission.fetch('https://gift.internal/admit', {
        method: 'POST',
        headers: {
          'X-Gift-Bytes': String(payload.length),
          'X-Gift-Client': request.headers.get('CF-Connecting-IP') || 'unknown'
        }
      });
      if (allowed.status === 429 || allowed.status === 503) return allowed;
      if (allowed.status === 204) {
        const stored = await stub.fetch('https://gift.internal/', {method: 'POST', body: payload});
        if (stored.ok) return Response.json({id}, {status: 201, headers: responseHeaders});
      }
    } catch {
      // Leave uncertain reservations charged and let the client use a full link.
    }
    return new Response('Could not save greeting', {status: 503, headers: responseHeaders});
  }

  const match = /^\/api\/gifts\/([A-Za-z0-9_-]+)$/.exec(url.pathname);
  if (request.method === 'GET' && match && TOKEN.test(match[1])) {
    return env.GIFTS.get(env.GIFTS.idFromName(match[1])).fetch('https://gift.internal/');
  }
  return new Response('Not found', {status: 404, headers: responseHeaders});
}

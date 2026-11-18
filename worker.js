import { onRequestGet } from './functions/api/location.js';
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/location') return onRequestGet({request});
    return env.ASSETS.fetch(request);
  }
};

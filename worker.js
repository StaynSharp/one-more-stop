import { onRequestGet } from './functions/api/location.js';
import { getCities } from './functions/api/cities.js';
import { onRequestGet as getLandmark } from './functions/api/landmark.js';

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET') {
      if (url.pathname === '/api/location') return onRequestGet({request});
      if (url.pathname === '/api/cities') return getCities(request,env.ASSETS);
      if (url.pathname === '/api/landmark') return getLandmark({request,waitUntil:ctx.waitUntil.bind(ctx)});
    }
    return env.ASSETS.fetch(request);
  }
};

import { onRequestGet } from './functions/api/location.js';
import { getCities } from './functions/api/cities.js';
import { onRequestGet as getLandmark } from './functions/api/landmark.js';
import { gifts, GiftStore } from './functions/api/gifts.js';

export { GiftStore };

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/gifts' || url.pathname.startsWith('/api/gifts/')) return gifts(request,env);
    if (request.method === 'GET') {
      if (url.pathname === '/api/location') return onRequestGet({request});
      if (url.pathname === '/api/cities') return getCities(request,env.ASSETS);
      if (url.pathname === '/api/landmark') {
        url.searchParams.set('rev','4');
        return getLandmark({request:new Request(url,request)});
      }
    }
    return env.ASSETS.fetch(request);
  }
};

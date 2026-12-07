import { cities, LAPLAND, cityName, findCities, exactCity, cleanPlace, distance, makeLink, readLink, makeShortLink, readShortLink, inkPath, landmarkId } from './greeting.js';
import { advance, bearing, decodeRoute, encodeRoute, makeTrack, hasCoordinates } from './route.js';
import { unlockAudio, playCue, playAmbience, toggleMuted, isMuted } from './music.js';

const app = document.querySelector('#app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const shell = (title, back = 'Back') => `<header class="header"><button class="text" data-back type="button">‹ ${back}</button><span class="wordmark">${title}</span></header>`;
let draft = { to:'',note:'',ink:[],from:LAPLAND,destination:null };
let teardown = () => {};
let clearScenery = () => {};
let unit = 'km';
let soundWanted = false;

function show(markup) {
  teardown();
  clearScenery();
  clearScenery = teardown = () => {};
  app.innerHTML = markup;
  window.scrollTo(0,0);
}
const $ = selector => app.querySelector(selector);
const on = (selector, action) => $(selector).addEventListener('click', action);
const label = (selector, value) => { $(selector).textContent = value; };

function mountScenery(host, variant, ink = []) {
  let stopped = false, scenery, frame;
  let started;
  const previousScenery = clearScenery;
  const dispose = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    scenery?.dispose();
  };
  clearScenery = () => { previousScenery(); dispose(); };
  import('./flight.js').then(({createFlight,createRoom}) => {
    if (stopped) return;
    scenery = variant === 'cover' ? createFlight(host,[]) : createRoom(host,ink,variant);
    if (!scenery) { host.dataset.unavailable = 'true'; host.dispatchEvent(new Event('scenery-unavailable')); return; }
    function draw(now) {
      if (stopped) return;
      started ??= now;
      scenery.draw(now,{approach:host.classList.contains('approach'),elapsed:(now-started)/1000});
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
    host.scenery = scenery;
    host.dispatchEvent(new Event('scenery-ready'));
  }).catch(() => { host.dataset.unavailable = 'true'; host.dispatchEvent(new Event('scenery-unavailable')); });
  return dispose;
}


function home(invalid = false) {
  show(`<section class="screen hero">
    <div class="art" aria-hidden="true"></div>
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="bottom">
      <p class="eyebrow">A CHRISTMAS EVE DELIVERY</p>
      <h1>Send a little Christmas</h1>
      <p class="lead">Write to someone you miss. Santa will carry your card to their rooftop.</p>
      ${invalid ? '<p class="lead" role="status">This greeting link couldn’t be opened.</p>' : ''}
      <button class="button" id="make">Write your card</button>
    </div>
  </section>`);
  mountScenery($('.art'),'cover');
  bindSound('night');
  on('#make', () => { if (!isMuted()) unlockAudio(); compose(true); });
}

function mountCity(input, choices, initial, signal) {
  let selected = initial, timer, search;
  input.value = initial?.label || '';
  function close() {
    clearTimeout(timer);
    search?.abort();
    choices.replaceChildren();
  }
  signal.addEventListener('abort',close,{once:true});
  function set(place) {
    selected = place;
    input.value = place?.label || '';
    close();
  }
  function append(city) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = city.label;
    button.addEventListener('click', () => { set(city); input.focus(); });
    choices.append(button);
  }
  input.addEventListener('input', () => {
    selected = null;
    close();
    const query = input.value.trim();
    if (!query) return;
    const local = findCities(query);
    local.forEach(append);
    if (Array.from(query).length < 2) return;
    timer = setTimeout(async () => {
      const current = new AbortController();
      search = current;
      try {
        const response = await fetch('./api/cities?q='+encodeURIComponent(query),{signal:current.signal});
        if (!response.ok) return;
        const matches = await response.json();
        if (!Array.isArray(matches) || current.signal.aborted || selected || input.value.trim() !== query) return;
        const catalogCities = matches.map(cleanPlace).filter(city => city && hasCoordinates(city));
        choices.replaceChildren();
        local.filter(place => !catalogCities.some(city => distance(place,city)<3 && cityName(place)===cityName(city))).forEach(append);
        catalogCities.forEach(append);
      } catch { /* Built-in cities and a custom city label remain available. */ }
    },240);
  });
  return { set, read: () => selected || exactCity(input.value) || cleanPlace({label:input.value}) };
}

function mountSignature(canvas, ink) {
  const ctx = canvas.getContext('2d');
  let active = null, pointer = null;
  function paint() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineWidth = 4;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#74372b';
    ctx.stroke(new Path2D(inkPath(ink,canvas.width,canvas.height)));
  }
  function mark(event) {
    if (!active || active.length >= 108) return;
    const rect = canvas.getBoundingClientRect();
    const clamp = fraction => Math.round(Math.max(0,Math.min(1,fraction))*255);
    const x = clamp((event.clientX-rect.left)/rect.width);
    const y = clamp((event.clientY-rect.top)/rect.height);
    if (Math.abs(x-active.at(-2)) + Math.abs(y-active.at(-1)) < 3) return;
    active.push(x,y);
    paint();
  }
  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || ink.length >= 8 || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    active = [];
    ink.push(active);
    mark(event);
  });
  canvas.addEventListener('pointermove',event => { if (event.pointerId === pointer) mark(event); });
  function end(event) {
    if (event.pointerId !== pointer) return;
    mark(event);
    pointer = active = null;
  }
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('lostpointercapture',end);
  paint();
  return () => { ink.length = 0; active = pointer = null; paint(); };
}

function compose(enter = false) {
  show(`<section class="screen hearth-screen">
    ${shell('By the fire')}
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="form-art" aria-hidden="true"></div>
    ${enter && !reduced.matches ? '<div class="approach"><button class="text scene-sound" type="button">Skip opening</button></div>' : ''}
    <button id="log" class="scene-object" type="button" aria-label="Put a log on the fire"><span>Firewood</span></button>
    <div class="hearth-actions"><button id="write" class="text" type="button">Pick up the card</button></div>
    <dialog class="stationery" aria-labelledby="card-heading">
    <form class="composer">
      <button id="close-card" class="text" type="button" aria-label="Put the card down">×</button>
      <h1 id="card-heading" tabindex="-1" autofocus>Dear…</h1>
      <div class="fields">
        <label>To <input id="to" required maxlength="48" placeholder="Your friend’s name"></label>
        <label>Your message <textarea id="note" required maxlength="500" rows="3" placeholder="I’m thinking of you this Christmas…"></textarea></label>
      </div>
      <details><summary>Sign the tag <small>· optional</small></summary>
        <div class="details-body">
          <canvas class="signature" aria-label="Optional signature drawing area" width="400" height="116"></canvas>
          <div class="field-actions"><button type="button" class="text" id="clear-ink">Clear drawing</button></div>
        </div>
      </details>
      <details><summary>Choose the flight cities <small>· optional</small></summary>
        <div class="details-body">
          <label>From <input id="from" autocomplete="off" maxlength="80" placeholder="Rovaniemi, Finnish Lapland"></label>
          <div id="from-matches" class="suggestions"></div>
          <div class="field-actions"><button type="button" id="locate" class="text">Suggest my city</button><button type="button" id="lapland" class="text">Use Lapland</button></div>
          <p id="lookup" class="status" aria-live="polite"></p>
          <label>To city <input id="destination" autocomplete="off" maxlength="80" placeholder="Search or enter a city"></label>
          <div id="to-matches" class="suggestions"></div>
          <p class="hint">Choose a matching city to map the flight. A custom city name can also appear on the parcel.</p>
        </div>
      </details>
      <p class="data-credit">City search data by <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a></p>
      <button class="button" type="submit">Wrap the card</button>
    </form>
    </dialog>
  </section>`);
  mountScenery($('.form-art'),'composer',draft.ink);
  const approach = $('.approach');
  if (approach) {
    const stopApproach = mountScenery(approach,'cover');
    const roomControls = [...$('.hearth-screen').children].filter(child => child !== approach);
    roomControls.forEach(child => { child.inert = true; });
    const finishApproach = () => {
      const focused = approach.contains(document.activeElement);
      stopApproach();
      approach.remove();
      roomControls.forEach(child => { child.inert = false; });
      if (focused) $('#write').focus({preventScroll:true});
    };
    approach.addEventListener('scenery-ready', () => { approach.classList.add('playing'); }, {once:true});
    approach.addEventListener('animationend', finishApproach, {once:true});
    approach.querySelector('button').addEventListener('click',finishApproach);
    approach.addEventListener('scenery-unavailable',finishApproach,{once:true});
  }
  let logs = 0;
  bindSound('hearth',enter);
  const dialog = $('.stationery');
  on('#write', () => dialog.showModal());
  on('#close-card', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  if (!enter) dialog.showModal();
  on('#log', () => {
    $('.form-art').scenery?.addLog(++logs);
    playCue('log');
  });
  $('.form-art').addEventListener('room-objects', ({detail}) => {
    for (const [id, point] of Object.entries(detail)) {
      const button = $('#'+id);
      button.style.left = `${point.x * 100}%`;
      button.style.top = `${point.y * 100}%`;
      button.dataset.placed = '';
    }
  });
  $('#to').value = draft.to;
  $('#note').value = draft.note;
  const controller = new AbortController();
  const from = mountCity($('#from'),$('#from-matches'),draft.from,controller.signal);
  const destination = mountCity($('#destination'),$('#to-matches'),draft.destination,controller.signal);
  const clear = mountSignature($('.signature'),draft.ink);
  const stopSound = teardown;
  teardown = () => { stopSound(); controller.abort(); };
  on('#clear-ink',clear);
  on('#lapland',() => { from.set(LAPLAND); label('#lookup',''); });
  on('#locate', async () => {
    const button = $('#locate');
    const input = $('#from');
    const original = input.value;
    button.disabled = true;
    label('#lookup','Looking for your approximate city…');
    const lookup = new AbortController();
    const abortLookup = () => lookup.abort();
    controller.signal.addEventListener('abort',abortLookup,{once:true});
    const timer = setTimeout(abortLookup,4000);
    try {
      const response = await fetch('./api/location', {signal:lookup.signal});
      if (!response.ok) throw new Error('No city');
      const place = cleanPlace(await response.json());
      if (!place || !button.isConnected) return;
      if (input.value === original) {
        from.set(place);
        label('#lookup','Check this suggestion before you send.');
      } else label('#lookup','Your city entry was kept.');
    } catch {
      if (button.isConnected) label('#lookup','City suggestion is unavailable. Enter your city or use Lapland.');
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener('abort',abortLookup);
      button.disabled = false;
    }
  });
  on('[data-back]', () => { remember(); home(); });
  function remember() {
    draft.to = $('#to').value.trim();
    draft.note = $('#note').value.trim();
    draft.from = from.read() || LAPLAND;
    draft.destination = destination.read();
  }
  $('form').addEventListener('submit', event => {
    event.preventDefault();
    remember();
    for (const [key, description] of [['to','Enter a name.'],['note','Write a message.']]) {
      const input = $('#'+key);
      input.setCustomValidity(draft[key] ? '' : description);
      if (!input.reportValidity()) return;
    }
    flight({v:1,...draft}, false);
  });
  for (const key of ['to','note']) $('#'+key).addEventListener('input',event => event.target.setCustomValidity(''));
}

function formatKm(km) {
  if (km === null) return null;
  const value = Math.round(unit === 'km' ? km : km * .621371);
  return '≈ ' + new Intl.NumberFormat().format(value) + ' ' + unit;
}

function metric(card) {
  const points = decodeRoute(card.route);
  return formatKm(points.length > 1 ? makeTrack(points).length : distance(card.from,card.destination));
}

function bindSound(kind,start = false) {
  let stop = () => {}, playing = false;
  function sync() {
    label('#sound',playing ? 'Mute sound' : 'Tap for sound');
    $('#sound').setAttribute('aria-pressed',String(playing));
  }
  function begin() {
    if (isMuted()) toggleMuted();
    playing = true;
    soundWanted = true;
    stop = playAmbience(kind);
    sync();
  }
  on('#sound', () => {
    if (!playing) { unlockAudio(); begin(); }
    else { stop(); toggleMuted(); soundWanted = false; playing = false; sync(); }
  });
  if (start && !isMuted()) begin();
  else sync();
  const previous = teardown;
  teardown = () => { previous(); stop(); };
}

function share(card) {
  show(`<section class="screen delivery">
    <div class="delivery-scene art" aria-hidden="true"></div>
    <div class="bottom">
      <p class="eyebrow">CHRISTMAS DELIVERY</p>
      <h1>Wrapped with love</h1>
      <p class="lead">Anyone with this link can open the greeting.</p>
      <div class="stack">
        <button class="button" id="share">Share greeting</button>
        <button class="button secondary" id="postcard">Share a public postcard</button>
        <div class="share-actions"><button class="text" id="copy">Copy link</button><button class="text" id="preview">Preview greeting</button><button class="text" id="edit">Edit</button></div>
      </div>
      <label class="link-label">Your greeting link<input class="share-field" id="link" readonly aria-label="Greeting link"></label>
      <p class="status" id="share-status" role="status"></p>
    </div>
  </section>`);
  const art = $('.art');
  let publicFile;
  art.addEventListener('scenery-ready',async () => {
    try {
      const blob = await art.scenery.postcard();
      if (blob) publicFile = new File([blob],'one-more-stop-postcard.png',{type:'image/png'});
    } catch { /* The share button can retry the export. */ }
  },{once:true});
  mountScenery(art,'wrapped');
  let url = makeLink(card);
  const linkField = $('#link');
  linkField.value = url;
  label('#share-status','Preparing your short link…');
  $('#share').disabled = true;
  $('#copy').disabled = true;
  makeShortLink(card).then(shortUrl => {
    if (!linkField.isConnected) return;
    url = shortUrl;
    linkField.value = url;
    $('#share').disabled = false;
    $('#copy').disabled = false;
    label('#share-status','Your link is ready.');
  }).catch(() => {
    if (linkField.isConnected) {
      $('#share').disabled = false;
      $('#copy').disabled = false;
      label('#share-status','Short link unavailable. Your full link is ready.');
    }
  });
  $('#link').addEventListener('focus',event => event.target.select());
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      label('#share-status','Link copied.');
    } catch {
      const field = $('#link');
      field.hidden = false;
      field.focus();
      field.select();
      label('#share-status','Select and copy this link.');
    }
  }
  on('#copy',copy);
  on('#share',async () => {
    const data = {url};
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try { await navigator.share(data); return; } catch (error) { if (error.name === 'AbortError') return; }
    }
    await copy();
  });
  on('#postcard',async () => {
    try {
      const data = publicFile && {files:[publicFile],title:'Send a little Christmas'};
      if (data && navigator.share && navigator.canShare?.(data)) {
        try { await navigator.share(data); return; } catch (error) { if (error.name === 'AbortError') return; }
      }
      const postcard = publicFile || await art.scenery?.postcard?.();
      if (!postcard) throw new Error('Postcard unavailable');
      const url = URL.createObjectURL(postcard);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'one-more-stop-postcard.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),10000);
      label('#share-status','Public postcard saved. The card and signature stay on your greeting link.');
    } catch { label('#share-status','The postcard is unavailable on this device.'); }
  });
  on('#preview',() => beginDelivery(card,true));
  on('#edit',compose);
}

function receive(card, opened = false, preview = false, alreadyRead = false) {
  show(`<section class="screen delivery mailbox">
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="delivery-scene art" aria-hidden="true"></div>
    ${opened ? '' : '<button class="parcel-hit" id="open" aria-label="Unwrap the gift"></button>'}
    <div class="bottom">
      ${opened ? `<article class="letter"><p class="eyebrow" id="tag-name"></p><h2 tabindex="-1">Merry Christmas</h2><p id="note-body" aria-hidden="true"></p><p class="visually-hidden" id="accessible-note"></p>${card.ink.length ? '<svg class="signed-tag" viewBox="0 0 120 50" aria-label="Hand-drawn signature" role="img"><path pathLength="1" fill="none" stroke="#74372b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</article>` : '<p class="eyebrow">A CHRISTMAS DELIVERY</p><h1 id="tag-name"></h1><p class="lead">Tap the parcel to unwrap your card.</p>'}
      ${metric(card) ? '<div class="metric"><span id="distance"></span><button type="button" class="text" id="unit"></button></div>' : ''}
      <div class="stack">
        ${opened ? '<button class="button" id="reply">Make one for someone</button>' : ''}
        <button class="${opened ? 'text' : 'button secondary'}" id="watch">${opened ? 'Replay the flight' : 'Watch the flight'}</button>
        ${preview ? '<button class="text" id="back-share">Back to sharing</button>' : ''}
      </div>
    </div>
  </section>`);
  mountScenery($('.art'),opened ? 'opened' : 'wrapped',card.ink);
  bindSound('hearth',soundWanted);
  label('#tag-name','For ' + card.to);
  if (metric(card)) {
    function render() {
      label('#distance',metric(card) + ' traveled');
      label('#unit',unit === 'km' ? 'Show mi' : 'Show km');
    }
    render();
    on('#unit',() => { unit = unit === 'km' ? 'mi' : 'km'; render(); });
  }
  if (opened) {
    label('#accessible-note',card.note);
    const placeholder = $('.signed-tag path');
    const strokes = card.ink.map(stroke => {
      const line = placeholder.cloneNode();
      line.setAttribute('d',inkPath([stroke],114,44));
      placeholder.before(line);
      return line;
    });
    placeholder?.remove();
    const letter = $('.letter');
    const chars = Array.from(card.note);
    let frame, revealed = false;
    function reveal() {
      cancelAnimationFrame(frame);
      label('#note-body',card.note);
      strokes.forEach((line,i) => {
        line.style.strokeDashoffset = '0';
        if (!revealed && !reduced.matches && !alreadyRead) line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:220,delay:i*230,fill:'backwards'});
      });
      revealed = true;
    }
    if (reduced.matches || alreadyRead) reveal();
    else {
      strokes.forEach(line => { line.style.strokeDasharray='1'; line.style.strokeDashoffset='1'; });
      const start = performance.now();
      const speed = Math.max(16,chars.length/4.2);
      function write(now) {
        const count = Math.floor(Math.max(0,now-start-430)/1000*speed);
        if (count >= chars.length) reveal();
        else { label('#note-body',chars.slice(0,count).join('')); frame = requestAnimationFrame(write); }
      }
      frame = requestAnimationFrame(write);
      letter.addEventListener('click',reveal,{once:true});
    }
    const stopSound = teardown;
    teardown = () => { cancelAnimationFrame(frame); stopSound(); };
    on('#reply', () => {
      history.replaceState(null,'',location.pathname + location.search);
      draft = { to:'',note:'',ink:[],from:LAPLAND,destination:null };
      compose(true);
    });
  } else {
    const hotspot = $('#open');
    hotspot.innerHTML = '<span>Unwrap</span>';
    on('#open',() => {
      if (!isMuted()) { unlockAudio(); soundWanted = true; }
      const stop = playCue('open');
      receive(card,true,preview);
      const previous = teardown;
      teardown = () => { previous(); stop(); };
      $('.letter h2').focus({preventScroll:true});
    });
    $('.art').addEventListener('parcel-position', event => {
      hotspot.style.left = `${event.detail.x * 100}%`;
      hotspot.style.top = `${event.detail.y * 100}%`;
    });
  }
  on('#watch',() => flight(card,true,preview,opened));
  if (preview) on('#back-share',() => share(card));
}

function closestCity(point, endpoints) {
  let nearest = null, range = 220;
  for (const city of [...cities,...endpoints.filter(Boolean)]) {
    const km = distance(point,city);
    if (km !== null && km < range) { nearest = city; range = km; }
  }
  return nearest;
}

function requestLandmark(card) {
  const destination = card.destination;
  if (!hasCoordinates(destination) || reduced.matches) return null;
  const query = new URLSearchParams({
    lat:destination.lat.toFixed(4),lon:destination.lon.toFixed(4),rev:'4'
  });
  if (card.landmark) query.set('id',card.landmark);
  if (destination.id) query.set('destinationId',destination.id);
  const pending = {value:null};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),18000);
  pending.response = fetch('./api/landmark?'+query,{signal:controller.signal})
    .then(response => response.ok ? response.json() : null)
    .then(result => {
      if (typeof result?.label === 'string' && Array.isArray(result.parts) && result.parts.length) pending.value=result;
    })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
  return pending;
}

function beginDelivery(card, preview = false) {
  if (reduced.matches) receive(card,false,preview);
  else flight(card,true,preview);
}

function flight(card, viewer, preview = false, opened = false) {
  const from = hasCoordinates(card.from) ? card.from : LAPLAND;
  const destination = hasCoordinates(card.from) && hasCoordinates(card.destination) ? card.destination : null;
  const saved = decodeRoute(card.route);
  const end = destination || advance(from,110,1800);
  const directTrack = makeTrack([from,end]);
  const midpoint = directTrack.at(directTrack.length*.48);
  const aurora = advance(midpoint.point,midpoint.heading-90,Math.min(950,Math.max(85,directTrack.length*.16)));
  const planned = [from,aurora,end];
  const replay = makeTrack(viewer ? (saved.length > 1 ? saved : [from,end]) : planned);
  const scenic = !destination && saved.length < 2;
  show(`<section class="screen globe-screen">
    <header class="header">${viewer ? '<span></span>' : '<button class="text" id="leave">‹ Back</button>'}<button class="text" id="sound">Play music</button></header>
    <div class="route-copy"><p class="eyebrow" id="route-sub"></p><h1 id="route-title"></h1><p id="flyover"></p></div>
    <div class="globe-art" aria-hidden="true"></div>
    <div class="flight-console">
      ${scenic ? '' : '<div class="distance-console"><div><strong id="odometer">0 km</strong><small>traveled</small></div><div><strong id="remaining"></strong><small>to destination</small></div><button id="unit" class="text">Show mi</button></div>'}
      <p class="hint" id="guidance" aria-live="polite"></p>
      <div class="stack">
      <button class="text" id="skip">${viewer ? (opened ? 'Back to the card' : 'Skip to the gift') : 'Skip to the rooftop'}</button></div>
    </div>
  </section>`);
  label('#route-title',viewer ? `For ${card.to}` : (destination ? cityName(destination) : 'Christmas Eve flight'));
  label('#route-sub',viewer ? (destination ? `${cityName(from)} → ${cityName(destination)}` : `A Christmas delivery from ${cityName(from)}`) : `Departing from ${cityName(from)}`);
  bindSound('flight',!viewer || soundWanted);
  const landmark = viewer && opened ? null : requestLandmark(card);
  const stopSound = teardown;
  let point = from, heading = bearing(from,end), total = 0, last = null, frame, engine;
  let cancelled = false, sampleTime = 0, trace = [from], replayPause = reduced.matches ? 0 : 1.65;
  const phase = viewer ? 'replay' : 'auto';
  let replayKm = 0;
  let flyover = '';
  function update() {
    const nearby = closestCity(point, [from, destination]);
    const next = nearby ? `Over ${cityName(nearby)}` : '';
    if (flyover !== next) { label('#flyover',next); flyover = next; }
    if (scenic) return;
    label('#odometer',formatKm(total));
    label('#remaining',formatKm(viewer ? Math.max(0,replay.length-total) : distance(point,end)));
    label('#unit',unit === 'km' ? 'Show mi' : 'Show km');
  }
  function land() {
    if (viewer) {
      receive(card,opened,preview,opened);
      $(opened ? '.letter h2' : '#open').focus({preventScroll:true});
      return;
    }
    rooftop({...card,route:encodeRoute(planned)},false,false,landmark);
  }
  let glowing = false;
  if (!viewer) label('#guidance','Santa is taking the scenic route');
  if (!scenic) on('#unit',() => { unit = unit === 'km' ? 'mi' : 'km'; update(); });
  if (!viewer) on('#leave',() => compose());
  on('#skip',land);
  update();
  let ready = false;
  import('./globe.js').then(({createGlobe}) => {
    if (cancelled) return;
    engine = createGlobe($('.globe-art'),from,destination);
    if (!engine) $('.globe-art').dataset.unavailable = 'true';
  }).catch(() => { if (!cancelled) $('.globe-art').dataset.unavailable = 'true'; }).finally(() => { ready = true; });
  function tick(now) {
    const dt = Math.min(.06,(now-(last ?? now))/1000);
    last = now;
    if (!ready) { frame = requestAnimationFrame(tick); return; }
    sampleTime += dt;
    if (replayPause > 0) {
      replayPause -= dt;
    } else if (phase === 'auto' || phase === 'replay') {
      const speed = replay.length/(reduced.matches ? 3.6 : viewer ? 7.8 : 10);
      replayKm = Math.min(replay.length,replayKm+speed*dt);
      const next = replay.at(replayKm);
      if (next.point) {
        if (viewer) total = replayKm;
        else total += distance(point,next.point);
        ({ point,heading } = next);
      }
      if (replayKm >= replay.length) {
        if (viewer && !opened) { rooftop(card,true,preview,landmark); return; }
        land(); return;
      }
    }
    if (sampleTime >= .24 && replayPause <= 0) {
      sampleTime = 0;
      trace = [...trace,point];
      update();
    }
    const nearLights = distance(point,aurora)<Math.min(500,Math.max(55,directTrack.length*.075));
    if(nearLights!==glowing){
      glowing=nearLights;
      $('.globe-screen').classList.toggle('under-aurora',glowing);
      label('#guidance',glowing ? 'Under the northern lights' : '');
      if(glowing && soundWanted) playCue('open');
    }
    engine?.draw(point,heading,now,phase,0,trace);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  teardown = () => { cancelled = true; cancelAnimationFrame(frame); engine?.dispose(); stopSound(); };
}

function rooftop(card, viewer = false, preview = false, landmark = null) {
  if (reduced.matches) { if(viewer) receive(card,false,preview); else share(card); return; }
  let village = !reduced.matches;
  show(`<section class="screen roof-screen${village ? ' village-pass' : ''}">
    <div class="art" aria-hidden="true"></div>
    <div class="bottom"><p class="eyebrow" id="roof-stage"></p><h1 id="roof-title"></h1><p class="lead" id="roof-line"></p>
    <button id="skip" class="text">${viewer ? 'Skip to gift' : 'Go to sharing'}</button>
    <p id="map-credit" class="data-credit" hidden>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a></p></div>
  </section>`);
  const place = card.destination ? cityName(card.destination) : '';
  label('#roof-title',place ? 'Above ' + place : 'One more stop');
  const host = $('.art');
  let done = false, active = false, start, renderer, frame, timer, stop = () => {};
  function finish() {
    if (viewer) {
      receive(card,false,preview);
      $('#open').focus({preventScroll:true});
    } else share({...card,landmark:landmarkId(landmark?.value?.id)});
  }
  function setStage() {
    label('#roof-stage',village ? 'THE FINAL APPROACH' : 'AT THE ROOFTOP');
    label('#roof-line',village ? 'Follow Santa through the snow.' :
      viewer ? 'Your card has arrived.' : 'Send the parcel down the chimney.');
  }
  function drop() {
    if (active) return;
    active = true;
    start = performance.now();
    if (soundWanted) stop = playCue('open');
    if (reduced.matches) renderer?.draw(start,{ roof:true,dropped:true,elapsed:1.25 });
    timer = setTimeout(finish,reduced.matches ? 0 : 1700);
  }
  function reachRoof() {
    village = false;
    start = performance.now();
    $('.roof-screen').classList.remove('village-pass');
    $('#map-credit').hidden=true;
    setStage();
    timer = setTimeout(drop,950);
  }
  setStage();
  on('#skip',finish);
  import('./flight.js').then(async ({createFlight}) => {
    if (landmark && !landmark.value) {
      let deadline;
      await Promise.race([landmark.response,new Promise(resolve => { deadline=setTimeout(resolve,2500); })]);
      clearTimeout(deadline);
    }
    if (done) return;
    function showLandmark(model) {
      if (done || !village || !model) return;
      const replacement = createFlight(host,card.ink,model);
      if (!replacement) return;
      renderer?.dispose();
      renderer = replacement;
      label('#roof-line',model.label);
      $('#map-credit').hidden=model.source!=='OpenStreetMap';
    }
    if (landmark?.value) showLandmark(landmark.value);
    else {
      renderer = createFlight(host,card.ink,null);
      landmark?.response.then(() => showLandmark(landmark.value));
    }
  }).catch(() => {}).finally(() => {
    if (done) return;
    if (!renderer && village) reachRoof();
    function draw(now) {
      start ??= now;
      let elapsed = (now-start)/1000;
      if (village && (elapsed >= 6 || reduced.matches)) { reachRoof(); elapsed = 0; }
      renderer?.draw(now,{ village, roof:!village, dropped:active, elapsed });
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
  });
  teardown = () => { done = true; clearTimeout(timer); cancelAnimationFrame(frame); stop(); renderer?.dispose(); };
}

let routeVersion = 0;
async function route() {
  const version = ++routeVersion;
  try {
    const card = new URL(location.href).searchParams.has('g')
      ? await readShortLink(location.href)
      : readLink(location.hash);
    if (version !== routeVersion) return;
    if (card) beginDelivery(card);
    else home();
  } catch {
    if (version === routeVersion) home(true);
  }
}
window.addEventListener('hashchange',route);
route();

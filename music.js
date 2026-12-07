let audio, bus, muted = false;

export function toggleMuted() {
  muted = !muted;
  if (bus) bus.gain.value = muted ? 0 : .24;
  return muted;
}
export const isMuted = () => muted;

function tone(note, time, length, volume, type = 'sine') {
  const source = audio.createOscillator();
  const envelope = audio.createGain();
  source.frequency.value = 440 * 2 ** ((note - 69) / 12);
  source.type = type;
  envelope.gain.setValueAtTime(.0001, time);
  envelope.gain.exponentialRampToValueAtTime(volume, time + .035);
  envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
  source.connect(envelope).connect(bus);
  source.start(time);
  source.stop(time + length + .01);
  return source;
}

function getAudio() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  audio ??= new Audio();
  if (!bus) {
    bus = audio.createGain();
    bus.gain.value = muted ? 0 : .24;
    bus.connect(audio.destination);
  }
  return audio;
}

export function unlockAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const context = getAudio();
    if (context.state === 'running') return;
    context.resume().catch(() => {});
    const pulse = context.createBufferSource();
    pulse.buffer = context.createBuffer(1,1,context.sampleRate);
    pulse.connect(context.destination);
    pulse.start();
  } catch { /* Sound controls remain available for another attempt. */ }
}

export function playCue(kind) {
  if (muted) return () => {};
  try {
    getAudio();
    const notes = kind === 'bank'
      ? [[0,55],[.25,62],[.55,69],[.8,74],[1.2,76],[1.6,81],[2.35,79],[3.1,74],[4,71],[4.75,67]]
      : [[0,62],[.38,67],[.8,71],[1.3,74]];
    const nodes = notes.flatMap(([offset, note]) => {
      const start = audio.currentTime + offset;
      return [tone(note,start,1.7,.23), tone(note+12,start,.7,.09,'triangle'),
        ...(kind === 'bank' ? [tone(note-24,start,2.3,.12)] : [])];
    });
    return () => nodes.forEach(node => { try { node.stop(); } catch {} });
  } catch { return () => {}; }
}

export function playAmbience(kind) {
  const intro = playCue(kind === 'flight' ? 'bank' : 'room');
  if (!audio) return intro;
  const active = new Set();
  // Jingle Bells chorus, played as a gentle music-box arrangement in C major.
  const melody = [
    [64,.5],[64,.5],[64,1], [64,.5],[64,.5],[64,1],
    [64,.5],[67,.5],[60,.75],[62,.25],[64,2],
    [65,.5],[65,.5],[65,.75],[65,.25],[65,.5],[64,.5],[64,.5],[64,.25],[64,.25],
    [64,.5],[62,.5],[62,.5],[64,.5],[62,1],[67,1],
    [64,.5],[64,.5],[64,1], [64,.5],[64,.5],[64,1],
    [64,.5],[67,.5],[60,.75],[62,.25],[64,2],
    [65,.5],[65,.5],[65,.75],[65,.25],[65,.5],[64,.5],[64,.5],[64,.25],[64,.25],
    [67,.5],[67,.5],[65,.5],[62,.5],[60,2]
  ];
  const beat = .44;
  let noteIndex = 0, next = audio.currentTime + 1.5;
  function add(node) {
    active.add(node);
    node.addEventListener('ended',() => active.delete(node),{once:true});
  }
  function schedule() {
    if (audio.state !== 'running') return;
    next = Math.max(next,audio.currentTime+.06);
    while (next <= audio.currentTime+1.4) {
      const [note,duration] = melody[noteIndex];
      const length = Math.max(.18,duration*beat*.92);
      const volume = kind === 'hearth' ? .07 : .10;
      add(tone(note,next,length,volume,'sine'));
      add(tone(note+12,next,Math.min(length,.8),volume*.24,'triangle'));
      if ([0,3,6,11,16,24,28,31,34,39,44,52].includes(noteIndex)) {
        add(tone(note-24,next,Math.min(2.6,duration*beat+1.2),volume*.48));
      }
      noteIndex = (noteIndex+1)%melody.length;
      next += duration*beat;
    }
  }
  let fire, stopped = false;
  function crackle() {
    if (stopped) return;
    if (audio.state === 'running') {
      const source = audio.createBufferSource();
      const buffer = audio.createBuffer(1,Math.floor(audio.sampleRate*.20),audio.sampleRate);
      const data = buffer.getChannelData(0);
      const interval = audio.sampleRate;
      const pops = Array.from({length:2+Math.floor(Math.random()*4)},()=>[
        Math.random()*.15,.09+Math.random()*.62,.002+Math.random()*.010
      ]);
      let low = 0;
      for (let i=0;i<data.length;i++) {
        const noise=Math.random()*2-1, time=i/interval;
        low=.95*low+.05*noise;
        let envelope=.11*Math.sin(Math.PI*time/.20);
        for(const [at,volume,decay] of pops){
          if(time>=at) envelope+=volume*Math.exp(-(time-at)/decay);
        }
        data[i]=noise*envelope+low*.11;
      }
      source.buffer=buffer;
      const filter=audio.createBiquadFilter();
      filter.type='lowpass'; filter.frequency.value=2400+Math.random()*2400;
      const gain=audio.createGain(); gain.gain.value=.22;
      source.connect(filter).connect(gain).connect(bus);
      add(source); source.start();
    }
    fire=setTimeout(crackle,170+Math.random()*500);
  }
  const music = setInterval(schedule,800);
  if (kind==='hearth') fire=setTimeout(crackle,80);
  return () => {
    stopped=true; intro(); clearInterval(music); clearTimeout(fire);
    active.forEach(node => { try { node.stop(); } catch {} });
  };
}

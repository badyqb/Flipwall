const SOUNDS = [
  ['soft', 'Soft', 'The real board, turned down'],
  ['softer', 'Softer', 'Sharp clicks smoothed down'],
  ['verysoft', 'Very soft', 'Quieter, with a gentler top end'],
  ['nextroom', 'Next room', 'The softest, with a little echo'],
  ['off', 'Off', 'No sound'],
];
const CHOICES = {
  mode: [['live', 'Live'], ['gallery', 'Gallery']],
  dim: [['day', 'Day'], ['evening', 'Evening'], ['night', 'Night']],
  style: [['classic', 'Classic'], ['airport', 'Airport'], ['pitch', 'Pitch'], ['dots', 'Dots'], ['bricks', 'Bricks']],
  bricks: [['toybox', 'Toy box'], ['pastel', 'Pastel'], ['mono', 'Mono'], ['red', 'All red']],
  cycle: [[9, '9 s'], [15, '15 s'], [30, '30 s'], [60, '1 min']],
  theme: [['black', 'Black'], ['solari', 'Amber'], ['white', 'White']],
  cols: [[16, 'Large'], [22, 'Medium'], [28, 'Small']],
  depth: [['flat', 'Flat'], ['soft', 'Soft'], ['deep', 'Deep']],
  space: [['tight', 'Tight'], ['normal', 'Normal'], ['wide', 'Wide']],
  pad: [['none', 'None'], ['medium', 'Medium'], ['large', 'Large']],
  align: [['left', 'Left'], ['centre', 'Centre']],
  ground: [['normal', 'Soft black'], ['black', 'Pure black']],
};
// The board as it was first made, one tap away
const ORIGINAL = { style: 'classic', theme: 'black', cols: 22, depth: 'flat', space: 'normal', pad: 'medium', align: 'left', ground: 'normal' };

// What the board can print: capitals, plain quotes, no repeated spaces. Line breaks stay
const tidy = text => text.toUpperCase().replace(/[‘’`]/g, "'").replace(/[“”"]/g, '').replace(/[–—]/g, '-').replace(/…/g, '...')
  .split('\n').map(line => line.trim().replace(/\s+/g, ' ')).join('\n').trim();

// Break a message into board lines, at its own line breaks and between words
function wrap(text, cols) {
  return text.split('\n').flatMap(part => {
    const lines = [''];
    for (let word of part.split(/\s+/)) {
      const last = lines[lines.length - 1];
      if (last && last.length + 1 + word.length <= cols) { lines[lines.length - 1] += ' ' + word; continue; }
      if (last) lines.push('');
      while (word.length > cols) { lines[lines.length - 1] = word.slice(0, cols); word = word.slice(cols); lines.push(''); }
      lines[lines.length - 1] = word;
    }
    return lines;
  });
}

// Fill a board with whole messages, with a gap around any that takes more than one line
function page(list, from, { cols, align }, rows = 6) {
  let lines = [], count = 0, long = false;
  while (count < list.length) {
    const more = wrap(list[(from + count) % list.length], cols).slice(0, rows), gap = lines.length && (long || more.length > 1) ? [''] : [];
    if (lines.length + gap.length + more.length > rows) break;
    lines = [...lines, ...gap, ...more];
    long = more.length > 1;
    count++;
  }
  if (align === 'centre') lines = lines.map(line => ' '.repeat(Math.floor((cols - line.length) / 2)) + line);
  // A short list sits in the middle, and starts one message later next time
  lines = [...Array(Math.floor((rows - lines.length) / 2)).fill(''), ...lines];
  return { lines, next: list.length ? (from + (count === list.length ? 1 : count)) % list.length : 0 };
}

// Colour choices show what they look like: the wall, with the letter colours on it
const swatch = (wall, ...inks) => `<i class="swatch" style="background:${wall}">${inks.map(c => `<i style="background:${c}"></i>`).join('')}</i>`;
const stripes = colours => `<i class="swatch" style="background:linear-gradient(90deg,${colours.map((c, i) => `${c} ${i * 100 / colours.length}% ${(i + 1) * 100 / colours.length}%`).join()})"></i>`;
function showChoices(config, set) {
  const { style } = config;
  const label = (key, v, html) => { document.querySelectorAll(`#${key} button`).forEach(b => { if (b.dataset.v === v && b.innerHTML !== html) b.innerHTML = html; }); };
  const names = ['Black', 'Amber', 'White'];
  const looks = style === 'bricks' ? [['#0a0a0b', '#ff2f2a'], ['#ffc400', '#0757cf'], ['#fff2cc', '#0f9a35']]
    : [['#141414', '#ffffff'], ['#141414', '#ffb81c'], ['#ffffff', '#141414']];
  ['black', 'solari', 'white'].forEach((v, i) => label('theme', v, swatch(...looks[i]) + names[i]));
  for (const [v, name] of CHOICES.bricks) label('bricks', v, stripes(BRICK_SETS[v][1].slice(0, 5)) + name);
  set('bricks', style === 'bricks');
  // Gallery has its own timing, and Live is never dimmed
  set('dim', config.mode === 'gallery');
  set('cycle', config.mode !== 'gallery');
  set('ground', style === 'classic' || style === 'airport');
  label('ground', 'normal', config.theme === 'white' ? 'White' : 'Soft black');
}

const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5 5L19 7"/></svg>';

// The demo page holds both screens and keeps the settings itself, so nothing is saved or shared
const DEMO = location.hash.startsWith('#demo') && parent !== window;

const load = () => { if (DEMO) return null; try { return JSON.parse(localStorage.getItem('sf-config')); } catch { return null; } };
const store = config => { if (DEMO) return; try { localStorage.setItem('sf-config', JSON.stringify(config)); } catch {} };

const post = change => DEMO ? Promise.resolve(parent.postMessage({ change }, '*')) : fetch('/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change), keepalive: true })
  .then(r => { if (!r.ok) throw new Error(r.status); });

// Live connection, with polling as a fallback for browsers or networks that block it
function connect(role, onMessage, onState = () => {}) {
  if (DEMO) {
    addEventListener('message', e => { if (e.source === parent) onMessage(e.data); });
    onState(true);
    parent.postMessage({ ready: true }, '*');
    return;
  }
  let ws, lastSeen = 0, retry = 500;
  const poll = () => fetch('/config').then(r => r.json()).then(config => onMessage({ config })).catch(() => {});
  const open = () => {
    try { ws = new WebSocket(location.origin.replace('http', 'ws') + '/live?role=' + role); } catch { return; }
    ws.onopen = () => { lastSeen = Date.now(); retry = 500; ws.send('ping'); onState(true); };
    ws.onmessage = e => { lastSeen = Date.now(); if (e.data !== 'pong') onMessage(JSON.parse(e.data)); };
    ws.onclose = () => { onState(false); setTimeout(open, retry); retry = Math.min(retry * 2, 15000); };
  };
  open();
  setInterval(() => {
    if (ws && ws.readyState === 1) {
      if (Date.now() - lastSeen > 65000) ws.close(); else ws.send('ping');
    }
  }, 25000);
  setInterval(() => { if (!ws || ws.readyState !== 1) poll(); }, 5000);
}

function player() {
  let ac, current;
  const buffers = {};
  const context = () => {
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ac = new (window.AudioContext || window.webkitAudioContext)();
    }
    return ac;
  };
  const get = id => buffers[id] = buffers[id] || fetch('sounds/' + id + '.mp3').then(r => r.arrayBuffer())
    .then(data => new Promise((ok, no) => context().decodeAudioData(data, ok, no))).catch(e => { delete buffers[id]; throw e; });
  const stop = () => {
    if (!current) return;
    current.gain.gain.setTargetAtTime(0, ac.currentTime, 0.03);
    current.src.stop(ac.currentTime + 0.2);
    current = null;
  };
  let wanted = 0;
  return {
    get, stop: () => { wanted++; stop(); },
    ready: () => context().state === 'running',
    unlock: () => context().resume(),
    async play(id, seconds) {
      const mine = ++wanted;
      stop();
      if (id === 'off') return;
      const buffer = await get(id);
      if (mine !== wanted || ac.state !== 'running') return;
      const src = ac.createBufferSource(), gain = ac.createGain();
      src.buffer = buffer;
      src.connect(gain); gain.connect(ac.destination);
      src.start();
      if (seconds && seconds < buffer.duration) {
        gain.gain.setValueAtTime(1, ac.currentTime + Math.max(0, seconds - 0.25));
        gain.gain.linearRampToValueAtTime(0, ac.currentTime + seconds + 0.1);
        src.stop(ac.currentTime + seconds + 0.15);
      }
      current = { src, gain };
      src.onended = () => { if (current && current.src === src) current = null; };
    },
  };
}

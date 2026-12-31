import { DurableObject } from 'cloudflare:workers';

const DEFAULTS = { style: 'classic', mode: 'live', dim: 'day', theme: 'black', cols: 22, depth: 'flat', space: 'normal', pad: 'medium', align: 'left', ground: 'normal', bricks: 'toybox', cycle: 30, sound: 'verysoft', cats: null, custom: [], library: {}, messages: ['HAVE A GREAT DAY', 'STAY CURIOUS', 'MAKE IT HAPPEN'] };
const ALLOWED = {
  style: ['classic', 'airport', 'pitch', 'dots', 'bricks'],
  mode: ['live', 'gallery'],
  dim: ['day', 'evening', 'night'],
  theme: ['black', 'solari', 'white'],
  cols: [16, 22, 28],
  depth: ['flat', 'soft', 'deep'],
  space: ['tight', 'normal', 'wide'],
  pad: ['none', 'medium', 'large'],
  align: ['left', 'centre'],
  ground: ['normal', 'black'],
  bricks: ['toybox', 'pastel', 'mono', 'red'],
  cycle: [9, 15, 30, 60],
  sound: ['soft', 'softer', 'verysoft', 'nextroom', 'off'],
};
// Themes whose messages can be edited. Only edited ones are saved
const THEMES = ['health', 'psle', 'ramadan', 'family'];
const OLD_SOUNDS = { normal: 'softer', ambient: 'verysoft' };

const texts = list => list.filter(m => typeof m === 'string').map(m => m.toUpperCase().trim().slice(0, 140)).filter(Boolean).slice(0, 300);

function merge(current, change) {
  const next = { ...current };
  for (const key in ALLOWED) {
    const value = key === 'sound' ? OLD_SOUNDS[change.sound] || change.sound : change[key];
    if (ALLOWED[key].includes(value)) next[key] = value;
  }
  if (Array.isArray(change.cats)) next.cats = change.cats.filter(c => typeof c === 'string').slice(0, 10);
  if (change.library && typeof change.library === 'object') {
    next.library = {};
    for (const theme of THEMES) if (Array.isArray(change.library[theme])) next.library[theme] = texts(change.library[theme]);
  }
  if (Array.isArray(change.custom)) next.custom = texts(change.custom);
  if (Array.isArray(change.messages) && texts(change.messages).length) next.messages = texts(change.messages);
  return next;
}

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('config');
      this.config = saved && { ...DEFAULTS, ...saved };
      if (!this.config) {
        this.config = DEFAULTS;
        await ctx.storage.put('config', this.config);
      }
    });
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      const role = new URL(request.url).searchParams.get('role') === 'tv' ? 'tv' : 'phone';
      // TV pages without "auto" are from before they could update themselves
      const old = role === 'tv' && !new URL(request.url).searchParams.has('auto');
      this.ctx.acceptWebSocket(server, old ? [role, 'old'] : [role]);
      server.send(JSON.stringify({ config: this.config, ...this.tvState() }));
      if (role === 'tv') this.broadcast(this.tvState(), 'phone');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (request.method === 'POST') {
      const change = await request.json().catch(() => null);
      if (!change || typeof change !== 'object') return new Response('Bad request', { status: 400 });
      // Shown once on the TV, never saved
      if (typeof change.show === 'string') {
        const [show] = texts([change.show]);
        if (show) this.broadcast({ show }, 'tv');
        return Response.json({ tvs: this.tvState().tvs });
      }
      this.config = merge(this.config, change);
      await this.ctx.storage.put('config', this.config);
      this.broadcast({ config: this.config });
    }
    return Response.json(this.config, { headers: { 'Cache-Control': 'no-store' } });
  }

  // A TV that loses power never closes its socket, so only count ones that pinged recently
  tvState(closing) {
    const open = this.ctx.getWebSockets('tv').filter(ws => {
      if (ws === closing) return false;
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      return !ping || Date.now() - ping < 70000;
    });
    return { tvs: open.length, old: open.filter(ws => this.ctx.getTags(ws).includes('old')).length };
  }

  broadcast(message, role) {
    const text = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets(role)) try { ws.send(text); } catch {}
  }

  webSocketClose(ws) {
    if (this.ctx.getTags(ws).includes('tv')) this.broadcast(this.tvState(ws), 'phone');
  }
}

export default {
  fetch(request, env) {
    const { pathname, origin } = new URL(request.url);
    if (pathname === '/config' || pathname === '/live') {
      return env.BOARD.get(env.BOARD.idFromName('home'), { locationHint: 'apac' }).fetch(request);
    }
    if (pathname === '/remote') return Response.redirect(origin + '/', 302);
    return new Response('Not found', { status: 404 });
  },
};

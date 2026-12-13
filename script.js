/* ==========================================================================
   Vidora — app logic
   Routes: #/  #/shorts[/id]  #/subscriptions  #/library[/history|later|liked]
           #/watch/:id  #/results/:query  #/channel/:id
   Data is stored in this browser only (localStorage + IndexedDB).
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const DAY = 864e5;
  const body = document.body, root = document.documentElement;

  const ICONS = {
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    shorts: '<rect x="6.5" y="2.5" width="11" height="19" rx="3.5"/><path d="M10.5 9l4 3-4 3z"/>',
    subs: '<path d="M6 4h12M8 1.5h8"/><rect x="3" y="7" width="18" height="14" rx="2.5"/><path d="M10 11.5l4 2.5-4 2.5z"/>',
    library: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    like: '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2l-1 6a3 3 0 0 1-3 3H7"/>',
    share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/>',
    save: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    create: '<rect x="2.5" y="6" width="14" height="12" rx="2.5"/><path d="M16.5 10.5l5-3v9l-5-3M9.5 9v6M6.5 12h6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a9.6 9.6 0 0 0 4.3-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    device: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    'play-f': '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>',
    'pause-f': '<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>',
    volume: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    exitfs: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    replay: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
  };
  const icon = (name, cls = '') => {
    const filled = name.endsWith('-f');
    return `<svg class="ic ${filled ? 'filled' : ''} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  };
  $$('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const x = localStorage.getItem('vidora:' + k); return x == null ? d : JSON.parse(x); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('vidora:' + k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem('vidora:' + k); } catch { /* ignore */ } }
  };

  /* ---------- formatting ---------- */
  const fmtViews = n => {
    if (n === 1) return '1 view';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + 'M views';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace('.0', '') + 'K views';
    return n + ' views';
  };
  const fmtCount = n => {
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.0', '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace('.0', '') + 'K';
    return String(n);
  };
  const fmtTime = s => {
    if (!isFinite(s) || s < 0) return '0:00';
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
  };
  const fmtSize = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function timeAgo(ts) {
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return 'Just now';
    const m = s / 60; if (m < 60) return plural(Math.floor(m), 'minute') + ' ago';
    const h = m / 60; if (h < 24) return plural(Math.floor(h), 'hour') + ' ago';
    const d = h / 24; if (d < 7) return plural(Math.floor(d), 'day') + ' ago';
    if (d < 30) return plural(Math.floor(d / 7), 'week') + ' ago';
    if (d < 365) return plural(Math.floor(d / 30), 'month') + ' ago';
    return plural(Math.floor(d / 365), 'year') + ' ago';
  }

  /* ---------- theme ---------- */
  const mqLight = window.matchMedia('(prefers-color-scheme: light)');
  let themePref = store.get('theme', 'dark');
  const resolveTheme = () => (themePref === 'system' ? (mqLight.matches ? 'light' : 'dark') : themePref);
  function applyTheme() {
    const t = resolveTheme();
    root.dataset.theme = t;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0e0e12' : '#f8f8fc';
    const dark = t === 'dark';
    const tb = $('#themeBtn');
    tb.innerHTML = icon(dark ? 'sun' : 'moon');
    tb.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    tb.title = dark ? 'Light theme' : 'Dark theme';
    const st = $('#sideTheme');
    if (st) st.innerHTML = icon(dark ? 'sun' : 'moon') + `<span>${dark ? 'Light theme' : 'Dark theme'}</span>`;
    $$('[data-theme-set]').forEach(b => b.classList.toggle('on', b.dataset.themeSet === themePref));
  }
  function setTheme(pref) { themePref = pref; store.set('theme', pref); applyTheme(); }
  mqLight.addEventListener('change', () => { if (themePref === 'system') applyTheme(); });

  /* ---------- seed data ---------- */
  // Playable sample clips: open-licensed Blender films and short test clips on a public server.
  const BASE = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/';

  const SEED_CHANNELS = [
    { id: 'openframe', name: 'Open Frame Studio', subs: 2400000, hue: 265 },
    { id: 'starlane', name: 'Starlane Pictures', subs: 1100000, hue: 190 },
    { id: 'motionlab', name: 'Motion Lab', subs: 640000, hue: 28 },
    { id: 'roadnotes', name: 'Road Notes', subs: 318000, hue: 140 }
  ];

  const SEED_VIDEOS = [
    { id: 'bunny', title: 'Big Buck Bunny: a gentle giant pushed too far', thumb: 'Big Buck Bunny', ch: 'openframe', views: 48200000, days: 1095, cat: 'Animation', dur: 596, hue: 128, likes: 412000, src: BASE + 'BigBuckBunny.mp4',
      desc: 'A large and lovable rabbit deals with three tiny bullies, led by a flying squirrel, who are determined to ruin his day. Revenge is a dish best served with style.\n\nBig Buck Bunny is an open movie by the Blender Foundation, released under the Creative Commons Attribution 3.0 license.' },
    { id: 'sintel', title: 'Sintel: one warrior, one dragon, one very long road', thumb: 'Sintel', ch: 'openframe', views: 21700000, days: 1460, cat: 'Animation', dur: 888, hue: 14, likes: 238000, src: BASE + 'Sintel.mp4',
      desc: 'A lonely young woman, Sintel, helps and befriends a dragon she calls Scales. When he is taken from her by an adult dragon, she sets off on a journey to find him.\n\nSintel is an open movie by the Blender Foundation, released under the Creative Commons Attribution 3.0 license.' },
    { id: 'steel', title: 'Tears of Steel: robots, Amsterdam, and one last chance', thumb: 'Tears of Steel', ch: 'starlane', views: 9800000, days: 730, cat: 'Sci-fi', dur: 734, hue: 200, likes: 96000, src: BASE + 'TearsOfSteel.mp4',
      desc: 'In a near-future Amsterdam, a group of scientists and soldiers try to save the world from a robot invasion using the one thing the machines can’t predict.\n\nTears of Steel is an open movie by the Blender Foundation, released under the Creative Commons Attribution 3.0 license.' },
    { id: 'dream', title: 'Elephants Dream: two strangers inside a strange machine', thumb: 'Elephants Dream', ch: 'starlane', views: 6300000, days: 1825, cat: 'Sci-fi', dur: 653, hue: 310, likes: 64000, src: BASE + 'ElephantsDream.mp4',
      desc: 'Emo and Proog explore a vast, surreal machine where nothing works the way it should. One of them sees wonders; the other sees a trap.\n\nElephants Dream is an open movie by the Blender Foundation, released under the Creative Commons Attribution 3.0 license.' },
    { id: 'blazes', title: 'Blazes: a 15-second burst of pure momentum', thumb: 'Blazes', ch: 'motionlab', views: 3400000, days: 240, cat: 'Action', dur: 15, hue: 18, likes: 41000, short: true, src: BASE + 'ForBiggerBlazes.mp4',
      desc: 'A quick, high-energy sample clip. Perfect for testing playback, seeking, and speed controls.' },
    { id: 'escapes', title: 'Escapes: a short getaway you can replay all day', thumb: 'Escapes', ch: 'motionlab', views: 2100000, days: 235, cat: 'Action', dur: 15, hue: 340, likes: 27000, short: true, src: BASE + 'ForBiggerEscapes.mp4',
      desc: 'Another quick sample clip for testing playback and seeking.' },
    { id: 'fun', title: 'Fun: one minute, zero stress', thumb: 'Pure Fun', ch: 'roadnotes', views: 1500000, days: 180, cat: 'Comedy', dur: 60, hue: 48, likes: 19000, short: true, src: BASE + 'ForBiggerFun.mp4',
      desc: 'A light, one-minute sample clip. Good for checking the progress bar and volume controls.' },
    { id: 'joyrides', title: 'Joyrides: take the long way home', thumb: 'Joyrides', ch: 'roadnotes', views: 890000, days: 150, cat: 'Travel', dur: 15, hue: 160, likes: 12000, short: true, src: BASE + 'ForBiggerJoyrides.mp4',
      desc: 'A short road-themed sample clip.' },
    { id: 'meltdowns', title: 'Meltdowns: when everything goes sideways', thumb: 'Meltdowns', ch: 'motionlab', views: 1200000, days: 90, cat: 'Action', dur: 15, hue: 0, likes: 15000, short: true, src: BASE + 'ForBiggerMeltdowns.mp4',
      desc: 'A short sample clip with plenty of motion.' }
  ];
  SEED_VIDEOS.forEach((v, i) => { v.seed = i + 3; v.ts = Date.now() - v.days * DAY; });

  const ALL_CATS = ['Animation', 'Sci-fi', 'Action', 'Comedy', 'Travel', 'Music', 'Gaming', 'Education', 'Vlog', 'Other'];

  const COMMENT_POOL = [
    ['Mira K.', 'This looks incredible for something made by such a small team.', 1240],
    ['Dev Patel', 'Watching this on my commute again. Never gets old.', 418],
    ['Lena Ortiz', 'The sound design alone deserves an award.', 903],
    ['Tomás R.', 'Who else is here after a long day? This is the reset I needed.', 266],
    ['Aiko S.', 'The attention to detail in every frame is unreal.', 587],
    ['Jonah B.', 'Shared this with my whole class. They loved it.', 142],
    ['Priya N.', 'Can we get a behind-the-scenes video next?', 331]
  ];
  const seedComments = v => [0, 1, 2].map(k => {
    const c = COMMENT_POOL[(v.seed + k * 2) % COMMENT_POOL.length];
    return { id: 'c' + v.id + k, name: c[0], uid: null, hue: (c[0].charCodeAt(0) * 37) % 360, text: c[1], likes: c[2], likedBy: [], when: Date.now() - [2, 9, 24][k] * DAY };
  });

  /* ---------- users & session (stored locally; demo only, no server) ---------- */
  const Users = {
    all() { return store.get('users', []); },
    save(list) { store.set('users', list); },
    find(id) { return this.all().find(u => u.id === id); }
  };
  let me = null;
  const ns = () => (me ? 'u:' + me.id + ':' : 'guest:');

  async function hashPw(pw, salt) {
    const data = new TextEncoder().encode(salt + ':' + pw);
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', data);
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch { /* fall through */ }
    let h = 5381;
    for (const b of data) h = ((h * 33) ^ b) >>> 0;
    return 'x' + h.toString(16);
  }

  /* ---------- state ---------- */
  const state = {
    liked: new Set(), disliked: new Set(), later: new Set(), subs: new Set(),
    history: [], notifs: [],
    recent: store.get('recent', []),
    mini: store.get('mini', false),
    autoplay: store.get('autoplay', true),
    cat: 'All', sort: 'relevance', shortsMuted: true, firstLoad: true
  };
  let commentsDB = store.get('comments', {});
  const saveComments = () => store.set('comments', commentsDB);

  function loadUserData() {
    const n = ns();
    state.liked = new Set(store.get(n + 'liked', []));
    state.disliked = new Set(store.get(n + 'disliked', []));
    state.later = new Set(store.get(n + 'later', []));
    state.subs = new Set(store.get(n + 'subs', []));
    state.history = store.get(n + 'history', []);
    state.notifs = me ? store.get(n + 'notifs', []) : [];
  }
  const persist = name => { const v = state[name]; store.set(ns() + name, v instanceof Set ? [...v] : v); };
  const toggleIn = (set, key, name) => { set.has(key) ? set.delete(key) : set.add(key); persist(name); return set.has(key); };

  // like / subscriber totals include every account saved on this device
  const userSet = (u, key) => (me && u.id === me.id ? state[key] : new Set(store.get('u:' + u.id + ':' + key, [])));
  const countFor = (key, id) => Users.all().reduce((n, u) => n + (userSet(u, key).has(id) ? 1 : 0), 0);
  const likeCount = v => v.likes + countFor('liked', v.id);
  const subCount = c => c.subs + countFor('subs', c.id);

  /* ---------- uploads: IndexedDB ---------- */
  const DB = {
    db: null,
    open() {
      return new Promise((res, rej) => {
        if (!('indexedDB' in window)) return rej(new Error('IndexedDB unavailable'));
        let r;
        try { r = indexedDB.open('vidora', 1); } catch (e) { return rej(e); }
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
        };
        r.onsuccess = () => { DB.db = r.result; res(); };
        r.onerror = () => rej(r.error);
        r.onblocked = () => rej(new Error('blocked'));
      });
    },
    run(stores, mode, fn) {
      return new Promise((res, rej) => {
        let t, out;
        try {
          t = DB.db.transaction(stores, mode);
          out = fn(...[].concat(stores).map(s => t.objectStore(s)));
        } catch (e) { return rej(e); }
        t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('aborted'));
      });
    },
    async all() {
      const metas = await DB.run('meta', 'readonly', s => s.getAll());
      const rows = [];
      for (const m of metas || []) {
        const blob = await DB.run('blobs', 'readonly', s => s.get(m.id));
        if (blob) rows.push({ ...m, blob });
      }
      return rows;
    },
    put(meta, blob) { return DB.run(['meta', 'blobs'], 'readwrite', (m, b) => { m.put(meta); return b.put(blob, meta.id); }); },
    setMeta(meta) { return DB.run('meta', 'readwrite', s => s.put(meta)); },
    del(id) { return DB.run(['meta', 'blobs'], 'readwrite', (m, b) => { m.delete(id); return b.delete(id); }); }
  };

  let uploads = [];
  let persistentUploads = false;
  const stripMeta = v => { const { src, ...meta } = v; return meta; };

  async function initUploads() {
    try {
      await DB.open();
      const rows = await DB.all();
      rows.forEach(({ blob, ...m }) => uploads.push({ ...m, src: URL.createObjectURL(blob) }));
      persistentUploads = true;
    } catch { persistentUploads = false; }
  }

  /* ---------- catalog ---------- */
  const catalog = () => [...uploads.slice().sort((a, b) => b.ts - a.ts), ...SEED_VIDEOS];
  const byId = id => catalog().find(v => v.id === id);
  const shortsList = () => catalog().filter(v => v.short);
  const catsPresent = () => ['All', ...ALL_CATS.filter(c => catalog().some(v => v.cat === c))];
  const ageOf = v => timeAgo(v.ts);

  function chan(id) {
    const s = SEED_CHANNELS.find(c => c.id === id);
    if (s) return s;
    if (id && id.startsWith('u_')) {
      const u = Users.find(id.slice(2));
      if (u) return { id, name: u.name, hue: u.hue, subs: 0, uid: u.id };
    }
    return { id, name: 'Unknown channel', hue: 220, subs: 0, missing: true };
  }

  /* ---------- thumbnails ---------- */
  function art(v, vert = false) {
    const h1 = v.hue ?? 220, h2 = (h1 + 55) % 360;
    const seed = v.seed ?? 5;
    let shapes = '';
    for (let i = 0; i < 5; i++) {
      const x = (seed * 37 + i * 61) % 100, y = (seed * 53 + i * 29) % 100, r = 12 + ((seed * 17 + i * 23) % 30);
      shapes += `<circle cx="${x}%" cy="${y}%" r="${r}%" fill="hsla(${(h1 + i * 28) % 360},85%,${58 + i * 4}%,.2)"/>`;
    }
    const label = v.thumb || v.title.split(' ').slice(0, 3).join(' ');
    const words = label.split(' ');
    const mid = Math.ceil(words.length / 2);
    const lines = words.length > 1 ? [words.slice(0, mid).join(' '), words.slice(mid).join(' ')] : [label];
    const vb = vert ? '0 0 90 160' : '0 0 160 90';
    const baseY = vert ? 118 : 60, size = vert ? 11 : 12;
    const text = lines.map((l, i) => `<text x="8" y="${baseY + i * (size + 2)}" font-size="${size}" font-weight="800" fill="#fff" letter-spacing="-.3" stroke="rgba(0,0,0,.25)" stroke-width="2" style="paint-order:stroke">${esc(l)}</text>`).join('');
    const gid = `g-${v.id}${vert ? 'v' : ''}`;
    return `<svg class="art" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h1},70%,32%)"/><stop offset="1" stop-color="hsl(${h2},75%,18%)"/></linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#${gid})"/>${shapes}${text}</svg>`;
  }
  const artHTML = (v, vert = false) => (v.thumbUrl ? `<img class="art" src="${v.thumbUrl}" alt="" loading="lazy">` : art(v, vert));
  const avatar = (c, extra = '') => `<span class="avatar ${extra}" style="background:hsl(${c.hue},70%,70%)">${esc((c.name || '?')[0].toUpperCase())}</span>`;

  /* ---------- card templates ---------- */
  function cardHTML(v, i = 0, rise = false) {
    const c = chan(v.ch);
    return `<article class="card ${rise ? 'rise' : ''}" style="--i:${i}">
      <a class="thumb" href="#/watch/${v.id}" aria-label="Watch ${esc(v.title)}">
        ${artHTML(v)}<span class="play-hint"><span>${icon('play-f')}</span></span>
        <span class="badge">${fmtTime(v.dur)}</span>
      </a>
      <div class="card-info">
        ${avatar(c)}
        <div class="card-text">
          <a class="card-title" href="#/watch/${v.id}">${esc(v.title)}</a>
          <div class="card-meta"><a href="#/channel/${c.id}">${esc(c.name)}</a><br>${fmtViews(v.views)} • ${esc(ageOf(v))}</div>
        </div>
      </div>
    </article>`;
  }

  function rowCardHTML(v) {
    const c = chan(v.ch);
    return `<article class="card row-card">
      <a class="thumb" href="#/watch/${v.id}" aria-label="Watch ${esc(v.title)}">${artHTML(v)}<span class="play-hint"><span>${icon('play-f')}</span></span><span class="badge">${fmtTime(v.dur)}</span></a>
      <div class="card-text">
        <a class="card-title" href="#/watch/${v.id}">${esc(v.title)}</a>
        <div class="card-meta">${fmtViews(v.views)} • ${esc(ageOf(v))}</div>
        <a class="chan" href="#/channel/${c.id}">${avatar(c)}<span>${esc(c.name)}</span></a>
        <p class="snippet">${esc(v.desc.split('\n')[0])}</p>
      </div>
    </article>`;
  }

  function sideCardHTML(v) {
    const c = chan(v.ch);
    return `<article class="card side-card">
      <a class="thumb" href="#/watch/${v.id}" aria-label="Watch ${esc(v.title)}">${artHTML(v)}<span class="badge">${fmtTime(v.dur)}</span></a>
      <div class="card-text">
        <a class="card-title" href="#/watch/${v.id}">${esc(v.title)}</a>
        <div class="card-meta">${esc(c.name)}<br>${fmtViews(v.views)} • ${esc(ageOf(v))}</div>
      </div>
    </article>`;
  }

  const shortCardHTML = v => `<a class="short-card" href="#/shorts/${v.id}" aria-label="Watch short: ${esc(v.title)}">
      <span class="s-thumb">${artHTML(v, true)}<span class="play-hint"><span>${icon('play-f')}</span></span></span>
      <span class="s-title">${esc(v.title)}</span>
      <span class="card-meta">${fmtViews(v.views)}</span>
    </a>`;

  const shortsShelfHTML = list => `<section class="shorts-shelf" aria-label="Shorts">
      <div class="shelf-head">${icon('shorts')}<h2>Shorts</h2></div>
      <div class="shelf-row">${list.map(shortCardHTML).join('')}</div>
    </section>`;

  const skeletonGrid = (n = 9) => `<div class="grid" aria-hidden="true">${Array.from({ length: n }, () =>
    '<div><div class="sk sk-thumb"></div><div class="sk-row"><div class="sk sk-dot"></div><div class="sk-lines"><div class="sk sk-line" style="width:92%"></div><div class="sk sk-line" style="width:60%"></div></div></div></div>').join('')}</div>`;

  const emptyHTML = (ic, title, text, action = '') =>
    `<div class="empty">${icon(ic)}<h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</div>`;

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ---------- modals ---------- */
  const modalRoot = $('#modalRoot');
  let activeModal = null;
  function openModal(html, { label = 'Dialog', wide = false, onClose } = {}) {
    closeModal();
    closePopover();
    const lastFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-back';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${html}</div>`;
    modalRoot.appendChild(wrap);
    body.classList.add('modal-open');
    const el = wrap.firstElementChild;
    wrap.addEventListener('mousedown', e => { if (e.target === wrap) closeModal(); });
    el.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
    activeModal = { wrap, el, onClose, lastFocus };
    requestAnimationFrame(() => {
      wrap.classList.add('in');
      const f = el.querySelector('[autofocus], input:not([type=hidden]):not([hidden]), button:not([data-close])');
      (f || el).focus();
    });
    return el;
  }
  function closeModal() {
    if (!activeModal) return;
    const { wrap, onClose, lastFocus } = activeModal;
    activeModal = null;
    wrap.classList.remove('in');
    setTimeout(() => wrap.remove(), 220);
    body.classList.remove('modal-open');
    if (onClose) onClose();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch { /* ignore */ } }
  }
  document.addEventListener('keydown', e => {
    if (!activeModal) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {
      const f = $$('button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), select, textarea, [tabindex="0"]', activeModal.el).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function confirmDialog(title, text, okLabel = 'Delete') {
    return new Promise(resolve => {
      const el = openModal(`<h2 class="m-title">${esc(title)}</h2><p class="m-text">${esc(text)}</p>
        <div class="m-actions"><button class="btn ghost" data-r="0">Cancel</button><button class="btn danger" data-r="1">${esc(okLabel)}</button></div>`,
        { label: title, onClose: () => resolve(false) });
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        activeModal.onClose = null;
        closeModal();
        resolve(b.dataset.r === '1');
      });
    });
  }

  /* ---------- popover ---------- */
  const pop = $('#popover');
  let popAnchor = null;
  function openPopover(anchor, html) {
    closePopover();
    popAnchor = anchor;
    pop.innerHTML = html;
    pop.hidden = false;
    const r = anchor.getBoundingClientRect();
    pop.style.top = (r.bottom + 8) + 'px';
    pop.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    pop.style.left = 'auto';
    requestAnimationFrame(() => pop.classList.add('in'));
    anchor.setAttribute('aria-expanded', 'true');
    return pop;
  }
  function closePopover() {
    if (popAnchor) { popAnchor.setAttribute('aria-expanded', 'false'); popAnchor = null; }
    pop.hidden = true;
    pop.classList.remove('in');
  }
  document.addEventListener('pointerdown', e => {
    if (!pop.hidden && !pop.contains(e.target) && !(popAnchor && popAnchor.contains(e.target))) closePopover();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) closePopover(); });
  window.addEventListener('resize', closePopover);

  /* ---------- auth ---------- */
  let pending = null;   // action to run after a successful sign-in
  let refresh = null;   // lets the current view repaint without reloading

  function afterAuthChange() {
    renderAccount();
    renderSideChannels();
    if (refresh) refresh(); else route();
  }

  function requireAuth(reason, fn) {
    if (me) return fn();
    pending = fn;
    openAuth('login', reason);
  }

  async function signUp({ name, email, password }) {
    name = name.trim(); email = email.trim().toLowerCase();
    if (name.length < 2) throw new Error('Enter your name (at least 2 characters).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
    if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
    const users = Users.all();
    if (users.some(u => u.email === email)) throw new Error('An account with this email already exists. Try logging in.');
    const salt = rid();
    const u = { id: rid(), name, email, salt, hash: await hashPw(password, salt), hue: Math.floor(Math.random() * 360), created: Date.now() };
    users.push(u);
    if (!store.set('users', users)) throw new Error('Your browser blocked saving data, so the account couldn’t be created.');
    startSession(u);
    notify(`Welcome to Vidora, ${name.split(' ')[0]}! Upload your first video from the Upload button.`, '#/');
    return u;
  }
  async function logIn({ email, password }) {
    email = email.trim().toLowerCase();
    const u = Users.all().find(x => x.email === email);
    if (!u || (await hashPw(password, u.salt)) !== u.hash) throw new Error('Incorrect email or password.');
    startSession(u);
    return u;
  }
  function startSession(u) {
    me = u;
    store.set('session', u.id);
    loadUserData();
  }
  function signOut() {
    me = null;
    store.del('session');
    loadUserData();
    closePopover();
    toast('Signed out');
    afterAuthChange();
  }

  const authInner = (mode, reason) => {
    const signup = mode === 'signup';
    return `
      <div class="auth-top">
        <span class="logo-mark">${icon('play-f')}</span>
        <h2>${signup ? 'Create your account' : 'Welcome back'}</h2>
        <p>${esc(reason || (signup ? 'Join Vidora to upload, like and subscribe.' : 'Log in to like, subscribe and upload.'))}</p>
      </div>
      <div class="auth-tabs" role="tablist">
        <button type="button" role="tab" data-mode="login" class="${signup ? '' : 'on'}" aria-selected="${!signup}">Log in</button>
        <button type="button" role="tab" data-mode="signup" class="${signup ? 'on' : ''}" aria-selected="${signup}">Sign up</button>
      </div>
      <form id="authForm" novalidate>
        ${signup ? `<label class="field"><span>Name</span><div class="input-wrap">${icon('user')}<input name="name" type="text" autocomplete="name" placeholder="Your name" maxlength="40" required></div></label>` : ''}
        <label class="field"><span>Email</span><div class="input-wrap">${icon('mail')}<input name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div></label>
        <label class="field"><span>Password</span><div class="input-wrap">${icon('lock')}<input name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" placeholder="${signup ? 'At least 8 characters' : 'Your password'}" required><button type="button" class="pass-toggle" data-pass aria-label="Show password">${icon('eye')}</button></div></label>
        <div class="m-error" id="authErr" role="alert"></div>
        <button class="btn accent block" type="submit" id="authGo">${signup ? 'Create account' : 'Log in'}</button>
      </form>
      <p class="auth-foot">${signup ? 'Already have an account?' : 'New to Vidora?'} <button type="button" data-mode="${signup ? 'login' : 'signup'}">${signup ? 'Log in' : 'Sign up'}</button></p>
      <p class="auth-note">Accounts are saved in this browser only. There is no server, so don’t reuse an important password.</p>`;
  };

  function openAuth(mode = 'login', reason = '') {
    let currentMode = mode;
    const el = openModal(authInner(mode, reason), { label: 'Sign in to Vidora', onClose: () => { if (!me) pending = null; } });
    const paint = () => { el.innerHTML = authInner(currentMode, reason); const f = $('input', el); if (f) f.focus(); };
    el.addEventListener('click', e => {
      const m = e.target.closest('[data-mode]');
      if (m && m.dataset.mode !== currentMode) { currentMode = m.dataset.mode; paint(); return; }
      const p = e.target.closest('[data-pass]');
      if (p) {
        const input = $('input[name=password]', el);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        p.innerHTML = icon(show ? 'eyeoff' : 'eye');
        p.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      }
    });
    el.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.target, err = $('#authErr', el), go = $('#authGo', el);
      const data = Object.fromEntries(new FormData(form));
      err.textContent = '';
      go.disabled = true;
      const label = go.textContent;
      go.textContent = 'Please wait…';
      try {
        const u = currentMode === 'signup' ? await signUp(data) : await logIn(data);
        closeModal();
        toast(currentMode === 'signup' ? `Welcome, ${u.name.split(' ')[0]}!` : `Welcome back, ${u.name.split(' ')[0]}`);
        const run = pending; pending = null;
        afterAuthChange();
        if (run) run();
      } catch (ex) {
        err.textContent = ex.message || 'Something went wrong. Please try again.';
        go.disabled = false;
        go.textContent = label;
      }
    });
  }

  /* ---------- notifications ---------- */
  function notify(text, href = '#/') {
    if (!me) return;
    state.notifs.unshift({ id: rid(), text, href, ts: Date.now(), read: false });
    state.notifs = state.notifs.slice(0, 20);
    persist('notifs');
    renderNotifDot();
  }
  function renderNotifDot() {
    const unread = state.notifs.some(n => !n.read);
    $('#bellBtn').classList.toggle('has-dot', !!me && unread);
  }
  function openNotifs(anchor) {
    if (!me) {
      const p = openPopover(anchor, `<div class="pm-empty">${icon('bell')}<p>Sign in to see your notifications.</p><button class="btn accent" data-act="signin">Sign in</button></div>`);
      return p;
    }
    const list = state.notifs;
    const html = `<div class="pm-title">Notifications</div>` + (list.length
      ? `<div>${list.map(n => `<a class="notif ${n.read ? '' : 'unread'}" href="${esc(n.href)}"><div><p>${esc(n.text)}</p><small>${esc(timeAgo(n.ts))}</small></div></a>`).join('')}</div>`
      : `<div class="pm-empty">${icon('bell')}<p>You’re all caught up.</p></div>`);
    const p = openPopover(anchor, html);
    state.notifs.forEach(n => { n.read = true; });
    persist('notifs');
    renderNotifDot();
    return p;
  }

  /* ---------- account UI ---------- */
  function renderAccount() {
    const slot = $('#accountSlot');
    if (me) {
      slot.innerHTML = `<button class="me" id="meBtn" aria-label="Account menu" aria-haspopup="true" aria-expanded="false" style="background:hsl(${me.hue},70%,70%)">${esc(me.name[0].toUpperCase())}</button>`;
    } else {
      slot.innerHTML = `<button class="btn-pill signin" id="signinBtn" aria-label="Sign in">${icon('user')}<span class="lbl">Sign in</span></button>`;
    }
    renderNotifDot();
  }

  function accountMenuHTML() {
    const unread = state.notifs.filter(n => !n.read).length;
    return `<div class="pm-head">${avatar(me, 'lg')}<div><strong>${esc(me.name)}</strong><small>${esc(me.email)}</small></div></div>
      <div class="pm-list">
        <button data-act="channel">${icon('user')}Your channel</button>
        <button data-act="library">${icon('library')}Your library</button>
        <button data-act="upload">${icon('create')}Upload video</button>
        <button data-act="notifs">${icon('bell')}Notifications${unread ? `<em>${unread}</em>` : ''}</button>
      </div>
      <div class="pm-theme"><span>Appearance</span>
        <div class="seg" role="group" aria-label="Appearance">
          <button data-theme-set="dark" class="${themePref === 'dark' ? 'on' : ''}">${icon('moon')}Dark</button>
          <button data-theme-set="light" class="${themePref === 'light' ? 'on' : ''}">${icon('sun')}Light</button>
          <button data-theme-set="system" class="${themePref === 'system' ? 'on' : ''}">${icon('device')}Device</button>
        </div></div>
      <div class="pm-list"><button data-act="signout">${icon('logout')}Sign out</button></div>`;
  }

  $('#accountSlot').addEventListener('click', e => {
    if (e.target.closest('#signinBtn')) { openAuth('login'); return; }
    const b = e.target.closest('#meBtn');
    if (!b) return;
    if (popAnchor === b) closePopover(); else openPopover(b, accountMenuHTML());
  });
  pop.addEventListener('click', e => {
    const t = e.target.closest('[data-theme-set]');
    if (t) { setTheme(t.dataset.themeSet); return; }
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      const anchor = popAnchor;
      if (act === 'notifs') { openNotifs(anchor); return; }
      closePopover();
      if (act === 'channel') location.hash = '#/channel/u_' + me.id;
      else if (act === 'library') location.hash = '#/library';
      else if (act === 'upload') openUpload();
      else if (act === 'signout') signOut();
      else if (act === 'signin') openAuth('login');
      return;
    }
    if (e.target.closest('a')) closePopover();
  });

  $('#themeBtn').addEventListener('click', () => setTheme(resolveTheme() === 'dark' ? 'light' : 'dark'));
  $('#bellBtn').addEventListener('click', e => {
    const b = e.currentTarget;
    if (popAnchor === b) closePopover(); else openNotifs(b);
  });
  $('#uploadBtn').addEventListener('click', () => openUpload());

  /* ---------- sidebar & chrome ---------- */
  const NAV = [
    { id: 'home', label: 'Home', icon: 'home', href: '#/' },
    { id: 'shorts', label: 'Shorts', icon: 'shorts', href: '#/shorts' },
    { id: 'subscriptions', label: 'Subscriptions', icon: 'subs', href: '#/subscriptions' },
    { id: 'library', label: 'Library', icon: 'library', href: '#/library' }
  ];

  $('#sideNav').innerHTML =
    NAV.map(n => `<a class="side-link" data-nav="${n.id}" href="${n.href}">${icon(n.icon)}<span>${n.label}</span></a>`).join('') +
    `<div class="side-extra">
      <div class="side-sep"></div>
      <div class="side-title">You</div>
      <a class="side-link" href="#/library/history">${icon('history')}<span>History</span></a>
      <a class="side-link" href="#/library/later">${icon('clock')}<span>Watch later</span></a>
      <a class="side-link" href="#/library/liked">${icon('like')}<span>Liked videos</span></a>
      <div class="side-sep"></div>
      <div id="sideChannels"></div>
      <div class="side-sep"></div>
      <button class="side-link" id="sideTheme" type="button"></button>
      <div class="side-foot">Demo site. Sample videos are open-licensed clips streamed from a public server.</div>
    </div>`;
  $('#bottomNav').innerHTML = NAV.map(n => `<a class="bn-link" data-nav="${n.id}" href="${n.href}">${icon(n.icon)}<span>${n.label}</span></a>`).join('');
  $('#sideTheme').addEventListener('click', () => setTheme(resolveTheme() === 'dark' ? 'light' : 'dark'));

  function renderSideChannels() {
    const el = $('#sideChannels');
    if (!el) return;
    const mine = [...state.subs].map(chan).filter(c => !c.missing);
    const list = mine.length ? mine : SEED_CHANNELS;
    el.innerHTML = `<div class="side-title">${mine.length ? 'Subscriptions' : 'Explore channels'}</div>` +
      list.map(c => `<a class="side-link" href="#/channel/${c.id}">${avatar(c)}<span>${esc(c.name)}</span></a>`).join('');
  }

  function setActiveNav(page) {
    const key = ['watch', 'results', 'channel'].includes(page) ? '' : page;
    $$('[data-nav]').forEach(a => {
      const on = a.dataset.nav === key;
      a.classList.toggle('active', on);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
  }

  const sidebar = $('#sidebar'), scrim = $('#scrim');
  const mqMobile = window.matchMedia('(max-width: 900px)');
  function syncMode() {
    const drawer = mqMobile.matches || body.classList.contains('watching');
    body.classList.toggle('drawer', drawer);
    body.classList.toggle('mini', !drawer && state.mini);
    if (!drawer) closeDrawer();
  }
  function openDrawer() { sidebar.classList.add('open'); scrim.classList.add('show'); }
  function closeDrawer() { sidebar.classList.remove('open'); scrim.classList.remove('show'); }
  $('#menuBtn').addEventListener('click', () => {
    if (body.classList.contains('drawer')) sidebar.classList.contains('open') ? closeDrawer() : openDrawer();
    else { state.mini = !state.mini; store.set('mini', state.mini); syncMode(); }
  });
  $('#drawerClose').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  sidebar.addEventListener('click', e => { if (e.target.closest('a') && body.classList.contains('drawer')) closeDrawer(); });
  mqMobile.addEventListener('change', syncMode);

  /* ---------- search ---------- */
  const topbar = $('#topbar'), form = $('#searchForm'), input = $('#searchInput'), clearBtn = $('#clearBtn'), suggest = $('#suggest');
  let sugIdx = -1;
  const suggestPool = () => [...new Set([...catalog().map(v => v.title), ...SEED_CHANNELS.map(c => c.name), ...Users.all().filter(u => uploads.some(v => v.uid === u.id)).map(u => u.name), ...ALL_CATS])];

  function updateSuggest() {
    const q = input.value.trim().toLowerCase();
    clearBtn.hidden = !input.value;
    const items = q
      ? suggestPool().filter(t => t.toLowerCase().includes(q)).slice(0, 7).map(t => ({ t, i: 'search' }))
      : state.recent.slice(0, 6).map(t => ({ t, i: 'history' }));
    sugIdx = -1;
    if (!items.length) { suggest.hidden = true; return; }
    suggest.innerHTML = items.map(x => `<li role="option" data-q="${esc(x.t)}">${icon(x.i)}<span>${esc(x.t)}</span></li>`).join('');
    suggest.hidden = false;
  }
  function highlight(dir) {
    const lis = $$('li', suggest);
    if (!lis.length) return;
    sugIdx = (sugIdx + dir + lis.length) % lis.length;
    lis.forEach((li, i) => li.classList.toggle('active', i === sugIdx));
    input.value = lis[sugIdx].dataset.q;
  }
  function doSearch(q) {
    q = q.trim();
    if (!q) return;
    state.recent = [q, ...state.recent.filter(r => r.toLowerCase() !== q.toLowerCase())].slice(0, 8);
    store.set('recent', state.recent);
    input.value = q;
    suggest.hidden = true;
    input.blur();
    topbar.classList.remove('search-open');
    state.sort = 'relevance';
    const target = '#/results/' + encodeURIComponent(q);
    if (location.hash === target) route(); else location.hash = target;
  }
  form.addEventListener('submit', e => { e.preventDefault(); doSearch(input.value); });
  input.addEventListener('input', updateSuggest);
  input.addEventListener('focus', updateSuggest);
  input.addEventListener('blur', () => setTimeout(() => { suggest.hidden = true; }, 120));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(-1); }
    else if (e.key === 'Escape') { suggest.hidden = true; input.blur(); }
  });
  suggest.addEventListener('mousedown', e => {
    e.preventDefault();
    const li = e.target.closest('li');
    if (li) doSearch(li.dataset.q);
  });
  clearBtn.addEventListener('click', () => { input.value = ''; input.focus(); updateSuggest(); });
  $('#searchToggle').addEventListener('click', () => { topbar.classList.add('search-open'); input.focus(); });
  $('#searchBack').addEventListener('click', () => { topbar.classList.remove('search-open'); suggest.hidden = true; });

  /* ---------- categories ---------- */
  const chipsEl = $('#chips');
  function renderChips() {
    const cats = catsPresent();
    if (!cats.includes(state.cat)) state.cat = 'All';
    chipsEl.innerHTML = cats.map(c => `<button class="chip ${c === state.cat ? 'active' : ''}" role="tab" aria-selected="${c === state.cat}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  }
  chipsEl.addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    state.cat = b.dataset.cat;
    renderChips();
    if ($('#homeGrid')) fillHome();
  });

  /* ---------- router ---------- */
  const view = $('#view');
  let cleanup = null;

  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    refresh = null;
    closePopover();
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/');
    const page = parts[0] || 'home';
    let arg = '';
    try { arg = decodeURIComponent(parts.slice(1).join('/')); } catch { arg = parts.slice(1).join('/'); }

    body.classList.toggle('watching', page === 'watch');
    body.classList.toggle('shorts-page', page === 'shorts');
    syncMode();
    closeDrawer();
    setActiveNav(page);
    chipsEl.hidden = page !== 'home';
    window.scrollTo(0, 0);
    if (page !== 'results') input.value = '';
    clearBtn.hidden = !input.value;

    let result;
    switch (page) {
      case 'home': document.title = 'Vidora'; result = renderHome(); break;
      case 'shorts': document.title = 'Shorts • Vidora'; result = renderShorts(arg); break;
      case 'subscriptions': document.title = 'Subscriptions • Vidora'; result = renderSubs(); break;
      case 'library': document.title = 'Library • Vidora'; result = renderLibrary(arg); break;
      case 'watch': result = renderWatch(arg); break;
      case 'results': document.title = `${arg} • Vidora`; input.value = arg; clearBtn.hidden = !arg; result = renderResults(arg); break;
      case 'channel': result = renderChannel(arg); break;
      default: result = renderNotFound();
    }
    if (typeof result === 'function') cleanup = result;
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
  }
  window.addEventListener('hashchange', route);

  /* ---------- shared actions (all need an account) ---------- */
  function toggleSub(c, done) {
    requireAuth('Log in to subscribe to channels.', () => {
      if (me && c.uid === me.id) { toast('You can’t subscribe to your own channel'); return; }
      const on = toggleIn(state.subs, c.id, 'subs');
      toast(on ? `Subscribed to ${c.name}` : 'Subscription removed');
      renderSideChannels();
      if (done) done(on);
    });
  }
  function toggleLike(v, done) {
    requireAuth('Log in to like videos.', () => {
      const on = toggleIn(state.liked, v.id, 'liked');
      if (on && state.disliked.delete(v.id)) persist('disliked');
      if (done) done(on);
    });
  }

  /* ---------- views: home ---------- */
  function renderHome() {
    renderChips();
    if (state.firstLoad) {
      view.innerHTML = skeletonGrid();
      const t = setTimeout(() => {
        state.firstLoad = false;
        if ($('.sk', view)) { view.innerHTML = '<div class="grid" id="homeGrid"></div>'; fillHome(true); }
      }, 550);
      return () => clearTimeout(t);
    }
    view.innerHTML = '<div class="grid" id="homeGrid"></div>';
    fillHome();
  }
  function fillHome(animate = false) {
    const grid = $('#homeGrid');
    if (!grid) return;
    const list = catalog().filter(v => state.cat === 'All' || v.cat === state.cat);
    if (!list.length) {
      grid.innerHTML = emptyHTML('search', 'Nothing here yet', 'No videos in this category. Try another one.');
      return;
    }
    const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    const cards = list.map((v, i) => cardHTML(v, i, animate));
    const shorts = state.cat === 'All' ? shortsList() : [];
    if (shorts.length) cards.splice(Math.min(cols, cards.length), 0, shortsShelfHTML(shorts));
    grid.innerHTML = cards.join('');
  }

  /* ---------- views: results ---------- */
  function renderResults(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    let list = catalog().filter(v => {
      const hay = (v.title + ' ' + chan(v.ch).name + ' ' + v.cat + ' ' + v.desc).toLowerCase();
      return terms.every(t => hay.includes(t));
    });
    const score = v => terms.reduce((n, t) => n + (v.title.toLowerCase().includes(t) ? 3 : 0) + (chan(v.ch).name.toLowerCase().includes(t) ? 2 : 0) + (v.cat.toLowerCase() === t ? 2 : 0), 0);
    if (state.sort === 'newest') list.sort((a, b) => b.ts - a.ts);
    else if (state.sort === 'views') list.sort((a, b) => b.views - a.views);
    else list.sort((a, b) => score(b) - score(a));

    if (!list.length) {
      view.innerHTML = emptyHTML('search', `No results for “${q}”`, 'Check the spelling or try a broader term, like a category or channel name.', '<a class="btn" href="#/">Browse all videos</a>');
      return;
    }
    const sorts = [['relevance', 'Relevance'], ['newest', 'Newest'], ['views', 'Most viewed']];
    view.innerHTML = `<div class="results-bar"><p class="results-note">${plural(list.length, 'result')} for “${esc(q)}”</p>
      <div class="sort-row" role="group" aria-label="Sort results">${sorts.map(([k, l]) => `<button class="chip ${state.sort === k ? 'active' : ''}" data-sort="${k}">${l}</button>`).join('')}</div></div>
      <div class="results">${list.map(rowCardHTML).join('')}</div>`;
    $('.sort-row', view).addEventListener('click', e => {
      const b = e.target.closest('[data-sort]');
      if (!b) return;
      state.sort = b.dataset.sort;
      renderResults(q);
    });
  }

  /* ---------- views: channel ---------- */
  function renderChannel(id) {
    const c = chan(id);
    if (c.missing) return renderNotFound();
    document.title = `${c.name} • Vidora`;
    const own = !!(me && c.uid === me.id);
    const vids = catalog().filter(v => v.ch === id);
    const paintHead = () => {
      $('#chSubs').textContent = `${plural(subCount(c), 'subscriber')} • ${plural(vids.length, 'video')}`;
      const sb = $('#chSub');
      if (sb) { const on = state.subs.has(c.id); sb.textContent = on ? 'Subscribed' : 'Subscribe'; sb.className = 'btn' + (on ? ' ghost' : ''); }
    };
    view.innerHTML = `
      <div class="ch-banner" style="--h:${c.hue}"></div>
      <div class="ch-head">${avatar(c, 'xl')}
        <div class="ch-info"><h1>${esc(c.name)}</h1><p id="chSubs"></p></div>
        ${own ? `<button class="btn accent" id="chUpload">${icon('create')}Upload video</button>` : '<button class="btn" id="chSub"></button>'}
      </div>
      <div class="grid" style="padding-top:22px">${vids.length ? vids.map((v, i) => cardHTML(v, i)).join('')
        : emptyHTML('create', own ? 'Upload your first video' : 'No videos yet', own ? 'Videos you upload are saved on this device and appear here.' : 'This channel hasn’t uploaded anything yet.')}</div>`;
    paintHead();
    const sb = $('#chSub');
    if (sb) sb.addEventListener('click', () => toggleSub(c, paintHead));
    const up = $('#chUpload');
    if (up) up.addEventListener('click', () => openUpload());
    refresh = () => renderChannel(id);
  }

  /* ---------- views: subscriptions ---------- */
  function renderSubs() {
    if (!me) {
      view.innerHTML = emptyHTML('subs', 'Don’t miss new videos', 'Log in to see updates from the channels you subscribe to.', '<button class="btn accent" id="subLogin">Log in</button>');
      $('#subLogin').addEventListener('click', () => openAuth('login', 'Log in to see your subscriptions.'));
      return;
    }
    const mine = [...state.subs].map(chan).filter(c => !c.missing);
    if (!mine.length) {
      view.innerHTML = emptyHTML('subs', 'No subscriptions yet', 'Subscribe to a channel from any video page and its latest uploads will appear here.', '<a class="btn" href="#/">Find something to watch</a>');
      return;
    }
    const list = catalog().filter(v => state.subs.has(v.ch));
    view.innerHTML = `
      <div class="page-head"><h1>Subscriptions</h1></div>
      <div class="ch-strip">${mine.map(c => `<a class="ch-pill" href="#/channel/${c.id}">${avatar(c)}<span>${esc(c.name)}</span></a>`).join('')}</div>
      <div class="grid" style="padding-top:22px">${list.length ? list.map((v, i) => cardHTML(v, i)).join('') : emptyHTML('subs', 'Nothing new yet', 'Your channels haven’t uploaded any videos.')}</div>`;
  }

  /* ---------- views: library ---------- */
  function renderLibrary(section = '') {
    const shelf = (key, name, ic, ids, empty) => {
      const vids = ids.map(byId).filter(Boolean);
      return `<section class="shelf" id="shelf-${key}">
        <div class="shelf-head">${icon(ic)}<h2>${name}</h2><span class="count">${vids.length}</span></div>
        ${vids.length ? `<div class="shelf-row">${vids.map(v => cardHTML(v)).join('')}</div>` : `<div class="shelf-empty">${empty}</div>`}
      </section>`;
    };
    const profile = me
      ? `<div class="profile">${avatar(me, '')}<div><h1>${esc(me.name)}</h1><p>${plural(state.subs.size, 'subscription')} • ${plural(uploads.filter(v => v.uid === me.id).length, 'upload')}</p></div></div>`
      : `<div class="profile"><span class="avatar" style="background:var(--surface-3);color:var(--text)">${icon('user')}</span><div><h1>Your library</h1><p>Watch history is saved on this device.</p></div></div>
         <div class="notice"><p>Log in to keep liked videos and Watch later, and to upload.</p><button class="btn accent" id="libLogin">Log in</button></div>`;
    view.innerHTML = `${profile}
      ${shelf('history', 'History', 'history', state.history, 'Videos you watch will show up here.')}
      ${shelf('later', 'Watch later', 'clock', [...state.later], me ? 'Save videos from their watch page to see them here.' : 'Log in to save videos for later.')}
      ${shelf('liked', 'Liked videos', 'like', [...state.liked], me ? 'Videos you like will be collected here.' : 'Log in to like videos.')}
      <div style="padding:8px 24px 40px">${state.history.length ? '<button class="btn ghost" id="clearHistory">Clear watch history</button>' : ''}</div>`;
    const lg = $('#libLogin');
    if (lg) lg.addEventListener('click', () => openAuth('login'));
    const ch = $('#clearHistory');
    if (ch) ch.addEventListener('click', () => { state.history = []; persist('history'); toast('Watch history cleared'); renderLibrary(); });
    if (section) { const t = $('#shelf-' + section); if (t) setTimeout(() => t.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
    refresh = () => renderLibrary(section);
  }

  function renderNotFound() {
    document.title = 'Not found • Vidora';
    view.innerHTML = emptyHTML('search', 'Page not found', 'That page doesn’t exist or the video was removed.', '<a class="btn" href="#/">Go to Home</a>');
  }

  /* ---------- views: watch ---------- */
  function bumpViews(v) {
    if (!v.uid) return;
    v.views += 1;
    if (persistentUploads) DB.setMeta(stripMeta(v)).catch(() => {});
  }
  function getComments(v) {
    if (!commentsDB[v.id]) { commentsDB[v.id] = v.uid ? [] : seedComments(v); saveComments(); }
    return commentsDB[v.id];
  }

  function renderWatch(id) {
    const v = byId(id);
    if (!v) return renderNotFound();
    document.title = `${v.title} • Vidora`;
    state.history = [v.id, ...state.history.filter(x => x !== v.id)].slice(0, 30);
    persist('history');
    bumpViews(v);

    const c = chan(v.ch);
    const comments = getComments(v);
    const others = catalog().filter(x => x.id !== v.id);
    const next = others[0] || null;

    view.innerHTML = `
    <div class="watch">
      <div class="watch-main">
        <div class="player" id="player" tabindex="0" aria-label="Video player">
          <video id="vid" playsinline preload="metadata"></video>
          <div class="p-flash" id="flash"><span></span></div>
          <div class="p-spin"></div>
          <div class="p-error" id="perr" hidden>
            <h3>This video can’t be played</h3>
            <p>The file couldn’t be loaded. Check your internet connection or try a different video.</p>
            <button class="btn" id="retry">Try again</button>
          </div>
          ${next ? `<div class="p-next" id="pNext" hidden><small>Up next</small><strong>${esc(next.title)}</strong><div class="p-count" id="nextCount">5</div><div class="p-next-row"><button class="btn" id="nextNow">Play now</button><button class="btn ghost" id="nextCancel">Cancel</button></div></div>` : ''}
          <div class="p-controls" id="ctrl">
            <div class="seek" id="seek" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <div class="seek-track"><div class="seek-buf" id="sbuf"></div><div class="seek-fill" id="sfill"></div></div>
              <div class="seek-dot" id="sdot"></div><div class="seek-tip" id="stip">0:00</div>
            </div>
            <div class="p-row">
              <button class="icon-btn" id="pPlay" aria-label="Play">${icon('play-f')}</button>
              <button class="icon-btn p-back" id="pBack" aria-label="Back 10 seconds" title="Back 10s (J)">${icon('replay')}</button>
              <button class="icon-btn p-fwd" id="pFwd" aria-label="Forward 10 seconds" title="Forward 10s (L)">${icon('replay', 'flip')}</button>
              <div class="vol"><button class="icon-btn" id="pMute" aria-label="Mute" title="Mute (M)">${icon('volume')}</button><input class="vol-range" id="pVol" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume"></div>
              <span class="p-time" id="pTime">0:00 / 0:00</span>
              <span class="p-grow"></span>
              <button class="p-speed" id="pSpeed" aria-label="Playback speed" aria-haspopup="true">1x</button>
              <button class="icon-btn" id="pFs" aria-label="Fullscreen" title="Fullscreen (F)">${icon('fullscreen')}</button>
            </div>
          </div>
        </div>

        <h1 class="w-title">${esc(v.title)}</h1>
        <div class="w-row">
          <div class="w-chan">
            <a href="#/channel/${c.id}" aria-label="Open channel">${avatar(c)}</a>
            <div><strong><a href="#/channel/${c.id}">${esc(c.name)}</a></strong><small id="subCount"></small></div>
            ${me && c.uid === me.id ? '' : '<button class="btn sub-btn" id="subBtn"></button>'}
          </div>
          <div class="w-actions">
            <div class="pill-group">
              <button class="act" id="likeBtn" aria-pressed="false">${icon('like')}<span id="likeCount"></span></button>
              <button class="act" id="dislikeBtn" aria-label="Dislike" aria-pressed="false">${icon('like', 'down')}</button>
            </div>
            <button class="act" id="shareBtn">${icon('share')}Share</button>
            <button class="act" id="laterBtn">${icon('save')}<span>Save</span></button>
            ${me && v.uid === me.id ? `<button class="act danger" id="deleteBtn">${icon('trash')}Delete</button>` : ''}
          </div>
        </div>

        <div class="desc" id="desc" tabindex="0" role="button" aria-expanded="false">
          <strong>${fmtViews(v.views)} • ${esc(ageOf(v))}</strong>
          <div class="desc-body">${esc(v.desc || 'No description.')}</div>
          <div class="tags"><span class="tag">#${esc(v.cat.toLowerCase().replace(/\W/g, ''))}</span><span class="tag">#${esc(c.name.toLowerCase().replace(/\W/g, ''))}</span></div>
          <div class="more" id="descMore">Show more</div>
        </div>

        <section class="comments">
          <h2 id="cCount"></h2>
          <div class="c-form">
            <span id="cAvatar"></span>
            <div class="c-input">
              <input id="cInput" type="text" placeholder="Add a comment" aria-label="Add a comment" maxlength="500">
              <div class="c-btns" id="cBtns" hidden><button class="btn ghost" id="cCancel" type="button">Cancel</button><button class="btn accent" id="cPost" type="button" disabled>Comment</button></div>
            </div>
          </div>
          <div class="c-list" id="cList"></div>
        </section>
      </div>

      <aside class="watch-side" aria-label="Up next">
        <div class="side-top"><h2>Up next</h2><label class="switch"><span>Autoplay</span><input type="checkbox" id="autoSwitch" ${state.autoplay ? 'checked' : ''}><i></i></label></div>
        ${others.map(sideCardHTML).join('')}
      </aside>
    </div>`;

    const stopPlayer = initPlayer(v, next);
    initWatchActions(v, c, comments);
    return stopPlayer;
  }

  function initWatchActions(v, c, comments) {
    const subBtn = $('#subBtn'), likeBtn = $('#likeBtn'), dislikeBtn = $('#dislikeBtn'), laterBtn = $('#laterBtn');
    const bump = el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };

    const paint = () => {
      if (subBtn) {
        const subbed = state.subs.has(c.id);
        subBtn.textContent = subbed ? 'Subscribed' : 'Subscribe';
        subBtn.className = 'btn sub-btn' + (subbed ? ' on' : '');
      }
      $('#subCount').textContent = plural(subCount(c), 'subscriber');
      const liked = state.liked.has(v.id), disliked = state.disliked.has(v.id);
      likeBtn.classList.toggle('on', liked); likeBtn.setAttribute('aria-pressed', liked);
      dislikeBtn.classList.toggle('on', disliked); dislikeBtn.setAttribute('aria-pressed', disliked);
      $('#likeCount').textContent = fmtCount(likeCount(v));
      const later = state.later.has(v.id);
      laterBtn.classList.toggle('on', later);
      $('span', laterBtn).textContent = later ? 'Saved' : 'Save';
      paintCommentForm();
    };

    if (subBtn) subBtn.addEventListener('click', () => toggleSub(c, paint));
    likeBtn.addEventListener('click', () => toggleLike(v, () => { bump(likeBtn); paint(); }));
    dislikeBtn.addEventListener('click', () => requireAuth('Log in to rate videos.', () => {
      const on = toggleIn(state.disliked, v.id, 'disliked');
      if (on && state.liked.delete(v.id)) persist('liked');
      bump(dislikeBtn); paint();
    }));
    laterBtn.addEventListener('click', () => requireAuth('Log in to save videos for later.', () => {
      const on = toggleIn(state.later, v.id, 'later');
      toast(on ? 'Saved to Watch later' : 'Removed from Watch later');
      paint();
    }));
    $('#shareBtn').addEventListener('click', async () => {
      const url = location.href;
      try {
        if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: v.title, url }); return; }
        await navigator.clipboard.writeText(url);
        toast('Link copied to clipboard');
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); toast('Link copied to clipboard'); } catch { toast('Copy the link from the address bar'); }
        t.remove();
      }
    });
    const del = $('#deleteBtn');
    if (del) del.addEventListener('click', async () => {
      if (!(await confirmDialog('Delete this video?', 'This removes the video and its comments from this device. You can’t undo this.'))) return;
      await deleteUpload(v);
      toast('Video deleted');
      location.hash = '#/channel/' + v.ch;
    });
    $('#autoSwitch').addEventListener('change', e => { state.autoplay = e.target.checked; store.set('autoplay', state.autoplay); });

    const desc = $('#desc');
    const toggleDesc = () => {
      const open = desc.classList.toggle('open');
      desc.setAttribute('aria-expanded', open);
      $('#descMore').textContent = open ? 'Show less' : 'Show more';
    };
    desc.addEventListener('click', e => { if (!e.target.closest('a')) toggleDesc(); });
    desc.addEventListener('keydown', e => { if (e.target === desc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleDesc(); } });

    /* comments */
    const list = $('#cList'), cInput = $('#cInput'), cBtns = $('#cBtns'), cPost = $('#cPost');
    function paintCommentForm() {
      $('#cAvatar').innerHTML = me ? avatar(me, '') : `<span class="avatar" style="background:var(--surface-3);color:var(--text)">${icon('user')}</span>`;
      cInput.placeholder = me ? 'Add a comment' : 'Log in to add a comment';
    }
    const commentHTML = m => {
      const liked = !!(me && m.likedBy.includes(me.id));
      const mine = !!(me && m.uid === me.id);
      return `<div class="comment" data-id="${m.id}">
        ${avatar({ name: m.name, hue: m.hue })}
        <div><b>${esc(m.name)}</b><time>${esc(timeAgo(m.when))}</time><p>${esc(m.text)}</p>
        <div class="c-actions"><button class="c-like ${liked ? 'on' : ''}" aria-pressed="${liked}" aria-label="Like comment">${icon('like')}<span>${fmtCount(m.likes + m.likedBy.length)}</span></button>
        ${mine ? '<button class="c-del">Delete</button>' : ''}</div></div></div>`;
    };
    const paintComments = () => {
      $('#cCount').textContent = plural(comments.length, 'comment');
      list.innerHTML = comments.map(commentHTML).join('');
    };
    list.addEventListener('click', e => {
      const row = e.target.closest('.comment');
      if (!row) return;
      const m = comments.find(x => x.id === row.dataset.id);
      if (!m) return;
      if (e.target.closest('.c-like')) {
        requireAuth('Log in to like comments.', () => {
          const i = m.likedBy.indexOf(me.id);
          i >= 0 ? m.likedBy.splice(i, 1) : m.likedBy.push(me.id);
          saveComments(); paintComments();
        });
      } else if (e.target.closest('.c-del')) {
        const i = comments.indexOf(m); comments.splice(i, 1); saveComments(); paintComments(); toast('Comment deleted');
      }
    });
    cInput.addEventListener('focus', () => {
      if (!me) { cInput.blur(); requireAuth('Log in to comment on videos.', () => cInput.focus()); return; }
      cBtns.hidden = false;
    });
    cInput.addEventListener('input', () => { cPost.disabled = !cInput.value.trim(); });
    const resetForm = () => { cInput.value = ''; cPost.disabled = true; cBtns.hidden = true; cInput.blur(); };
    $('#cCancel').addEventListener('click', resetForm);
    const post = () => {
      const text = cInput.value.trim();
      if (!text || !me) return;
      comments.unshift({ id: rid(), name: me.name, uid: me.id, hue: me.hue, text, likes: 0, likedBy: [], when: Date.now() });
      saveComments(); paintComments(); resetForm(); toast('Comment posted');
    };
    cPost.addEventListener('click', post);
    cInput.addEventListener('keydown', e => { if (e.key === 'Enter') post(); });

    paint(); paintComments();
    refresh = () => { paint(); paintComments(); };
  }

  /* ---------- custom video player ---------- */
  function initPlayer(v, next) {
    const p = $('#player'), vid = $('#vid'), flash = $('#flash'), perr = $('#perr'), pNext = $('#pNext');
    const seek = $('#seek'), sfill = $('#sfill'), sbuf = $('#sbuf'), sdot = $('#sdot'), stip = $('#stip');
    const pPlay = $('#pPlay'), pMute = $('#pMute'), pVol = $('#pVol'), pTime = $('#pTime'), pSpeed = $('#pSpeed'), pFs = $('#pFs');
    let idleTimer, nextTimer, scrubbing = false, speedMenu = null;

    vid.src = v.src;
    vid.addEventListener('error', () => { p.classList.remove('loading'); perr.hidden = false; });
    $('#retry').addEventListener('click', () => { perr.hidden = true; p.classList.add('loading'); vid.load(); vid.play().catch(() => {}); });
    p.classList.add('loading');
    vid.play().catch(() => { /* autoplay blocked: the viewer presses play */ });

    const dur = () => (isFinite(vid.duration) && vid.duration > 0 ? vid.duration : v.dur || 0);
    const showFlash = name => {
      $('span', flash).innerHTML = icon(name);
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    };
    const wake = () => {
      p.classList.remove('idle');
      clearTimeout(idleTimer);
      if (!vid.paused && !scrubbing) idleTimer = setTimeout(() => p.classList.add('idle'), 2600);
    };
    const toggle = (withFlash = true) => {
      if (vid.paused || vid.ended) { vid.play().catch(() => {}); if (withFlash) showFlash('play-f'); }
      else { vid.pause(); if (withFlash) showFlash('pause-f'); }
    };
    const skip = s => { vid.currentTime = clamp(vid.currentTime + s, 0, dur()); wake(); };
    const paintVol = () => {
      const m = vid.muted || vid.volume === 0;
      pMute.innerHTML = icon(m ? 'mute' : 'volume');
      pVol.value = m ? 0 : vid.volume;
    };
    const paintTime = () => {
      const d = dur(), t = vid.currentTime;
      const pct = d ? clamp((t / d) * 100, 0, 100) : 0;
      sfill.style.width = pct + '%';
      sdot.style.left = pct + '%';
      seek.setAttribute('aria-valuenow', Math.round(pct));
      pTime.textContent = `${fmtTime(t)} / ${fmtTime(d)}`;
      if (vid.buffered.length) {
        let end = 0;
        for (let i = 0; i < vid.buffered.length; i++) if (vid.buffered.start(i) <= t + .5) end = Math.max(end, vid.buffered.end(i));
        sbuf.style.width = (d ? (end / d) * 100 : 0) + '%';
      }
    };
    const paintPlay = () => {
      pPlay.innerHTML = icon(vid.ended ? 'replay' : vid.paused ? 'play-f' : 'pause-f');
      pPlay.setAttribute('aria-label', vid.paused ? 'Play' : 'Pause');
      if (vid.paused) { p.classList.remove('idle'); clearTimeout(idleTimer); } else wake();
    };

    vid.addEventListener('timeupdate', paintTime);
    vid.addEventListener('progress', paintTime);
    vid.addEventListener('loadedmetadata', () => { paintTime(); perr.hidden = true; });
    vid.addEventListener('play', () => { paintPlay(); hideNext(); });
    vid.addEventListener('pause', paintPlay);
    vid.addEventListener('volumechange', paintVol);
    vid.addEventListener('waiting', () => p.classList.add('loading'));
    ['canplay', 'playing', 'seeked'].forEach(ev => vid.addEventListener(ev, () => p.classList.remove('loading')));

    /* autoplay next */
    function hideNext() { clearInterval(nextTimer); if (pNext) pNext.hidden = true; }
    vid.addEventListener('ended', () => {
      paintPlay();
      if (!next || !state.autoplay || !pNext) return;
      let n = 5;
      $('#nextCount').textContent = n;
      pNext.hidden = false;
      clearInterval(nextTimer);
      nextTimer = setInterval(() => {
        n -= 1;
        if (n <= 0) { clearInterval(nextTimer); location.hash = '#/watch/' + next.id; }
        else $('#nextCount').textContent = n;
      }, 1000);
    });
    if (pNext) {
      $('#nextNow').addEventListener('click', () => { location.hash = '#/watch/' + next.id; });
      $('#nextCancel').addEventListener('click', hideNext);
    }

    vid.addEventListener('click', () => toggle());
    vid.addEventListener('dblclick', () => toggleFs());
    pPlay.addEventListener('click', () => toggle(false));
    $('#pBack').addEventListener('click', () => skip(-10));
    $('#pFwd').addEventListener('click', () => skip(10));
    pMute.addEventListener('click', () => {
      const m = vid.muted || vid.volume === 0;
      vid.muted = !m;
      if (m && vid.volume === 0) vid.volume = .6;
    });
    pVol.addEventListener('input', () => { vid.volume = +pVol.value; vid.muted = +pVol.value === 0; });

    /* seeking */
    const ratioAt = e => { const r = seek.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
    const moveTip = e => { const r = ratioAt(e); stip.style.left = (r * 100) + '%'; stip.textContent = fmtTime(r * dur()); };
    seek.addEventListener('pointerdown', e => {
      scrubbing = true; seek.classList.add('drag'); seek.setPointerCapture(e.pointerId);
      vid.currentTime = ratioAt(e) * dur(); moveTip(e); paintTime();
    });
    seek.addEventListener('pointermove', e => { moveTip(e); if (scrubbing) { vid.currentTime = ratioAt(e) * dur(); paintTime(); } });
    const endScrub = () => { scrubbing = false; seek.classList.remove('drag'); wake(); };
    seek.addEventListener('pointerup', endScrub);
    seek.addEventListener('pointercancel', endScrub);

    /* speed menu */
    const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const closeSpeed = () => { if (speedMenu) { speedMenu.remove(); speedMenu = null; } };
    pSpeed.addEventListener('click', e => {
      e.stopPropagation();
      if (speedMenu) return closeSpeed();
      speedMenu = document.createElement('div');
      speedMenu.className = 'speed-menu';
      speedMenu.innerHTML = SPEEDS.map(s => `<button data-s="${s}" class="${s === vid.playbackRate ? 'on' : ''}">${s === 1 ? 'Normal' : s + 'x'}${s === vid.playbackRate ? icon('check') : ''}</button>`).join('');
      speedMenu.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return;
        vid.playbackRate = +b.dataset.s; pSpeed.textContent = vid.playbackRate + 'x'; closeSpeed();
      });
      p.appendChild(speedMenu);
    });
    const outside = e => { if (speedMenu && !e.target.closest('.speed-menu')) closeSpeed(); };
    document.addEventListener('click', outside);

    /* fullscreen */
    function toggleFs() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (p.requestFullscreen) p.requestFullscreen();
      else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
    }
    pFs.addEventListener('click', toggleFs);
    const onFs = () => { pFs.innerHTML = icon(document.fullscreenElement ? 'exitfs' : 'fullscreen'); };
    document.addEventListener('fullscreenchange', onFs);

    /* idle / keyboard */
    p.addEventListener('pointermove', wake);
    p.addEventListener('pointerdown', wake);
    p.addEventListener('mouseleave', () => { if (!vid.paused) p.classList.add('idle'); });
    const onKey = e => {
      if (activeModal || !e.target.closest || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const onControl = e.target.closest('button, a, [role=button]');
      if (k === ' ' || k === 'k') { if (onControl && k === ' ') return; e.preventDefault(); toggle(); }
      else if (k === 'j') skip(-10);
      else if (k === 'l') skip(10);
      else if (k === 'arrowleft') { e.preventDefault(); skip(-5); }
      else if (k === 'arrowright') { e.preventDefault(); skip(5); }
      else if (k === 'arrowup') { e.preventDefault(); vid.volume = clamp(vid.volume + .1, 0, 1); vid.muted = false; }
      else if (k === 'arrowdown') { e.preventDefault(); vid.volume = clamp(vid.volume - .1, 0, 1); }
      else if (k === 'm') vid.muted = !vid.muted;
      else if (k === 'f') toggleFs();
      else if (/^[0-9]$/.test(k)) vid.currentTime = (+k / 10) * dur();
      else return;
      wake();
    };
    document.addEventListener('keydown', onKey);

    paintVol(); paintPlay(); onFs();

    return () => {
      clearTimeout(idleTimer); clearInterval(nextTimer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', outside);
      document.removeEventListener('fullscreenchange', onFs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      vid.pause(); vid.removeAttribute('src'); vid.load();
    };
  }

  /* ---------- views: shorts ---------- */
  function renderShorts(startId = '') {
    const list = shortsList();
    if (!list.length) {
      view.innerHTML = emptyHTML('shorts', 'No shorts yet', 'Upload a vertical video under three minutes and it will appear here.', '<button class="btn accent" id="shortUp">Upload a video</button>');
      $('#shortUp').addEventListener('click', () => openUpload());
      return;
    }
    const subBtn = v => {
      const c = chan(v.ch);
      if (me && c.uid === me.id) return '';
      return `<button class="btn s-sub ${state.subs.has(c.id) ? 'on' : ''}">${state.subs.has(c.id) ? 'Subscribed' : 'Subscribe'}</button>`;
    };
    view.innerHTML = `<div class="shorts-feed" id="feed" tabindex="0" aria-label="Shorts feed">${list.map(v => {
      const c = chan(v.ch);
      const liked = state.liked.has(v.id);
      return `<section class="short" data-id="${v.id}">
        <div class="short-wrap">
          <div class="short-frame">
            <video loop playsinline muted preload="none" data-src="${v.src}"></video>
            <div class="short-shade"></div>
            <button class="short-sound" aria-label="Toggle sound">${icon('mute')}</button>
            <div class="short-flash"><span></span></div>
            <div class="short-info"><div class="who">${avatar(c)}<span>${esc(c.name)}</span>${subBtn(v)}</div><p>${esc(v.title)}</p></div>
            <div class="short-prog"><i></i></div>
          </div>
          <div class="short-actions">
            <button class="s-like ${liked ? 'on' : ''}" aria-label="Like"><span class="c">${icon('like')}</span><span class="n">${fmtCount(likeCount(v))}</span></button>
            <button class="s-comment" aria-label="Comments"><span class="c">${icon('chat')}</span><span>${fmtCount(Math.max(0, Math.round(v.likes / 40)) + (commentsDB[v.id] || []).filter(m => m.uid).length)}</span></button>
            <button class="s-share" aria-label="Share"><span class="c">${icon('share')}</span><span>Share</span></button>
          </div>
        </div>
      </section>`;
    }).join('')}</div>`;

    const feed = $('#feed');
    const vids = $$('video', feed);
    const flashFor = (section, name) => {
      const f = $('.short-flash', section);
      $('span', f).innerHTML = icon(name);
      f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    };
    const paintSound = () => $$('.short-sound', feed).forEach(b => { b.innerHTML = icon(state.shortsMuted ? 'mute' : 'volume'); });
    paintSound();
    vids.forEach(x => { x.muted = state.shortsMuted; });

    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        const vd = $('video', en.target);
        if (en.isIntersecting && en.intersectionRatio >= .6) {
          if (!vd.getAttribute('src')) vd.src = vd.dataset.src;
          vd.muted = state.shortsMuted;
          vd.play().catch(() => {});
        } else {
          vd.pause();
          if (!en.isIntersecting && vd.getAttribute('src')) vd.currentTime = 0;
        }
      });
    }, { root: feed, threshold: [0, .6] });
    $$('.short', feed).forEach(s => io.observe(s));

    vids.forEach(vd => {
      const bar = $('.short-prog i', vd.closest('.short-frame'));
      vd.addEventListener('timeupdate', () => { bar.style.width = (vd.currentTime / (vd.duration || 1)) * 100 + '%'; });
    });

    feed.addEventListener('click', e => {
      const section = e.target.closest('.short');
      if (!section) return;
      const id = section.dataset.id, v = byId(id), vd = $('video', section);
      if (e.target.closest('.short-sound')) {
        state.shortsMuted = !state.shortsMuted;
        vids.forEach(x => { x.muted = state.shortsMuted; });
        paintSound();
      } else if (e.target.closest('.s-like')) {
        const b = e.target.closest('.s-like');
        toggleLike(v, on => { b.classList.toggle('on', on); $('.n', b).textContent = fmtCount(likeCount(v)); });
      } else if (e.target.closest('.s-sub')) {
        const b = e.target.closest('.s-sub'), c = chan(v.ch);
        toggleSub(c, on => { b.classList.toggle('on', on); b.textContent = on ? 'Subscribed' : 'Subscribe'; });
      } else if (e.target.closest('.s-comment')) {
        location.hash = '#/watch/' + id;
      } else if (e.target.closest('.s-share')) {
        const url = location.href.split('#')[0] + '#/watch/' + id;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
          .then(() => toast('Link copied to clipboard')).catch(() => toast('Copy the link from the address bar'));
      } else if (e.target.closest('.short-frame')) {
        if (vd.paused) { vd.play().catch(() => {}); flashFor(section, 'play-f'); } else { vd.pause(); flashFor(section, 'pause-f'); }
      }
    });

    const idx = Math.max(0, list.findIndex(v => v.id === startId));
    requestAnimationFrame(() => { feed.scrollTop = idx * feed.clientHeight; feed.focus({ preventScroll: true }); });
    refresh = null;
    return () => { io.disconnect(); vids.forEach(x => { x.pause(); x.removeAttribute('src'); x.load(); }); };
  }

  /* ---------- upload ---------- */
  const MAX_UPLOAD = 300 * 1024 * 1024;

  function openUpload() {
    requireAuth('Log in to upload videos.', showUpload);
  }

  function probeVideo(file) {
    return new Promise(resolve => {
      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
      const done = info => { URL.revokeObjectURL(url); resolve(info); };
      const timer = setTimeout(() => done({ dur: 0, w: 0, h: 0, thumb: '' }), 9000);
      v.onerror = () => { clearTimeout(timer); done({ dur: 0, w: 0, h: 0, thumb: '' }); };
      v.onloadedmetadata = () => {
        const d = isFinite(v.duration) ? v.duration : 0;
        v.currentTime = d ? Math.min(1, d * 0.1) : 0;
      };
      v.onseeked = () => {
        clearTimeout(timer);
        let thumb = '';
        try {
          const w = 640, h = Math.round(w * (v.videoHeight / (v.videoWidth || 1))) || 360;
          const cv = document.createElement('canvas');
          cv.width = v.videoHeight > v.videoWidth ? Math.round(640 * (v.videoWidth / v.videoHeight)) : w;
          cv.height = v.videoHeight > v.videoWidth ? 640 : h;
          cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
          thumb = cv.toDataURL('image/jpeg', 0.82);
        } catch { /* thumbnail is optional */ }
        done({ dur: isFinite(v.duration) ? v.duration : 0, w: v.videoWidth, h: v.videoHeight, thumb });
      };
    });
  }

  function showUpload() {
    let file = null, previewUrl = '', busy = false;
    const el = openModal(`
      <div class="m-head"><h2 class="m-title">Upload video</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
      <div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose a video file">
        ${icon('upload')}<strong>Drag a video here</strong><span>or click to browse. MP4, WebM or MOV, up to 300 MB.</span>
        <input type="file" id="upFile" accept="video/*" hidden>
      </div>
      <div id="upForm" hidden>
        <div class="up-preview"><video id="upPrev" controls muted playsinline></video></div>
        <div class="up-file" id="upMeta"></div>
        <label class="field"><span>Title</span><input id="upTitle" maxlength="100" placeholder="Add a title that describes your video"></label>
        <label class="field"><span>Description</span><textarea id="upDesc" rows="3" maxlength="2000" placeholder="Tell viewers about your video"></textarea></label>
        <label class="field"><span>Category</span><select id="upCat">${ALL_CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
        <div class="progress" id="upProg" hidden><i></i></div>
        <div class="progress-label" id="upLabel" hidden></div>
      </div>
      <div class="m-error" id="upErr" role="alert"></div>
      <div class="m-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn accent" id="upGo" disabled>Publish</button></div>`,
      { label: 'Upload video', wide: true, onClose: () => { if (previewUrl) URL.revokeObjectURL(previewUrl); } });

    const drop = $('#drop', el), fileInput = $('#upFile', el), go = $('#upGo', el), err = $('#upErr', el), prev = $('#upPrev', el);
    const setProgress = (pct, label) => {
      $('#upProg', el).hidden = false; $('#upLabel', el).hidden = false;
      $('#upProg i', el).style.width = pct + '%';
      $('#upLabel', el).textContent = label;
    };

    function pick(f) {
      err.textContent = '';
      if (!f) return;
      const looksVideo = f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name);
      if (!looksVideo) { err.textContent = 'That file isn’t a video. Choose an MP4, WebM or MOV file.'; return; }
      if (f.size > MAX_UPLOAD) { err.textContent = `That file is ${fmtSize(f.size)}. The limit is 300 MB.`; return; }
      file = f;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(f);
      prev.src = previewUrl;
      $('#upMeta', el).textContent = `${f.name} • ${fmtSize(f.size)}`;
      $('#upTitle', el).value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 100);
      drop.hidden = true;
      $('#upForm', el).hidden = false;
      go.disabled = false;
      prev.onerror = () => { err.textContent = 'This browser can’t play that file format. Try an MP4 or WebM file.'; go.disabled = true; };
      prev.onloadedmetadata = () => { if (err.textContent.startsWith('This browser')) err.textContent = ''; go.disabled = false; };
      $('#upTitle', el).focus();
    }

    drop.addEventListener('click', () => fileInput.click());
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
    fileInput.addEventListener('change', () => pick(fileInput.files[0]));
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => pick(e.dataTransfer.files[0]));

    go.addEventListener('click', async () => {
      if (!file || busy) return;
      const title = $('#upTitle', el).value.trim();
      if (!title) { err.textContent = 'Add a title before publishing.'; $('#upTitle', el).focus(); return; }
      busy = true; go.disabled = true; err.textContent = '';
      $$('input, textarea, select', el).forEach(x => { x.disabled = true; });
      try {
        setProgress(12, 'Reading your video…');
        const info = await probeVideo(file);
        setProgress(55, 'Saving to this device…');
        const meta = {
          id: 'up' + rid(), title, desc: $('#upDesc', el).value.trim(), cat: $('#upCat', el).value,
          uid: me.id, ch: 'u_' + me.id, ts: Date.now(), views: 0, likes: 0,
          dur: Math.round(info.dur), w: info.w, h: info.h, thumbUrl: info.thumb, size: file.size, mime: file.type,
          hue: Math.floor(Math.random() * 360), seed: Math.floor(Math.random() * 90) + 3,
          short: !!(info.h > info.w && info.dur && info.dur <= 180)
        };
        let saved = true;
        if (persistentUploads) {
          try { await DB.put(meta, file); }
          catch (ex) {
            if (ex && ex.name === 'QuotaExceededError') throw new Error('Your browser is out of storage space. Delete some videos and try again.');
            saved = false;
          }
        } else saved = false;
        uploads.push({ ...meta, src: URL.createObjectURL(file) });
        setProgress(100, 'Published');
        await sleep(350);
        activeModal && (activeModal.onClose = () => { if (previewUrl) URL.revokeObjectURL(previewUrl); });
        closeModal();
        toast(saved ? 'Video published' : 'Published for this session only (storage unavailable)');
        notify(`Your video “${title}” is live.`, '#/watch/' + meta.id);
        renderChips();
        location.hash = '#/watch/' + meta.id;
      } catch (ex) {
        busy = false; go.disabled = false;
        $$('input, textarea, select', el).forEach(x => { x.disabled = false; });
        $('#upProg', el).hidden = true; $('#upLabel', el).hidden = true;
        err.textContent = ex.message || 'Upload failed. Please try again.';
      }
    });
  }

  async function deleteUpload(v) {
    if (persistentUploads) { try { await DB.del(v.id); } catch { /* ignore */ } }
    try { URL.revokeObjectURL(v.src); } catch { /* ignore */ }
    uploads = uploads.filter(x => x.id !== v.id);
    delete commentsDB[v.id]; saveComments();
    ['history', 'liked', 'disliked', 'later'].forEach(k => {
      if (state[k] instanceof Set) state[k].delete(v.id); else state[k] = state[k].filter(x => x !== v.id);
      persist(k);
    });
    renderChips();
  }

  /* ---------- boot ---------- */
  (async function boot() {
    const sid = store.get('session', null);
    me = sid ? Users.find(sid) || null : null;
    loadUserData();
    applyTheme();
    renderAccount();
    renderSideChannels();
    syncMode();

    let loaded = false;
    const ready = initUploads().then(() => { loaded = true; });
    await Promise.race([ready, sleep(1500)]);
    route();
    // If IndexedDB was slow, refresh once uploads arrive
    ready.then(() => { if (!loaded) return; });
    if (!loaded) ready.then(() => { const h = location.hash; if (!/^#\/watch\//.test(h)) route(); else if (!byId(h.split('/')[2])) route(); });
  })();
})();

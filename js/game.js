(function () {
  'use strict';
  const OS = window.OneStroke;
  const Geo = OS.geom;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);

  function svg(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }

  // ------------------------------------------------------------------ data
  const COLLECTIONS = {
    word: {
      id: 'word', name: 'Word Sketchbook', accent: '#16806f', soft: '#dcf1ea', deep: '#0f5e52', defs: OS.wordPuzzles, cover: 'boat',
      kick: 'From the sketchbook PDF', blurb: 'Start at the circled dot and trace every line once. Collect the gold letters in order to spell the picture’s word.',
    },
    free: {
      id: 'free', name: 'Free Draw', accent: '#b14b87', soft: '#f8e3ef', deep: '#82325f', defs: OS.freePuzzles, cover: 'butterfly',
      kick: 'Animals, vehicles and patterns', blurb: 'No letters and no starting dot. Work out where to begin, then finish each shape in one continuous line.',
    },
  };
  const TIERS = {
    easy: { label: 'Easy', note: 'Warm-up shapes with few crossings', dots: 1 },
    medium: { label: 'Medium', note: 'More junctions, more ways to get stuck', dots: 2 },
    hard: { label: 'Hard', note: 'Long routes and busy crossroads', dots: 3 },
  };
  function setAccent(c) {
    const r = document.documentElement.style;
    r.setProperty('--accent', c.accent);
    r.setProperty('--accent-soft', c.soft);
    r.setProperty('--accent-deep', c.deep);
  }

  const STAR_PATH = 'M12 2.6l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.1l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z';
  const STAR = `<svg class="star-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
  const starRow = (n) => [1, 2, 3].map((i) => `<span class="${i <= n ? 'on' : 'off'}">${STAR}</span>`).join('');
  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 001.5.9l12-7.5a1 1 0 000-1.8l-12-7.5A1 1 0 007 4.5z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  };
  const cache = {};
  const puzzle = (cid, idx) => cache[cid + idx] || (cache[cid + idx] = OS.compile(COLLECTIONS[cid].defs[idx]));

  // ------------------------------------------------------------------ storage
  const KEY = 'oneStrokeSketchbook.v1';
  const save = (() => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private mode */ }
    s.progress = s.progress || {};
    s.settings = Object.assign({ sound: true, strict: false, unlockAll: false }, s.settings);
    return s;
  })();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const starsOf = (cid, id) => save.progress[`${cid}:${id}`] || 0;
  const unlocked = (cid, idx) => save.settings.unlockAll || idx === 0 || starsOf(cid, COLLECTIONS[cid].defs[idx - 1].id) > 0;

  // ------------------------------------------------------------------ sound
  let audio;
  function tone(freq, dur = 0.09, type = 'sine', vol = 0.05, when = 0) {
    if (!save.settings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime + when;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (e) { /* audio unavailable */ }
  }
  const SCALE = [0, 2, 4, 7, 9];
  const sfx = {
    step(i) { const n = SCALE[i % 5] + 12 * Math.floor(i / 5) % 24; tone(392 * Math.pow(2, n / 12), 0.08, 'triangle', 0.045); },
    letter() { tone(784, 0.1, 'sine', 0.06); tone(1175, 0.16, 'sine', 0.05, 0.07); },
    undo() { tone(330, 0.07, 'sine', 0.04); },
    error() { tone(150, 0.18, 'square', 0.03); },
    hint() { tone(660, 0.12, 'sine', 0.05); tone(880, 0.12, 'sine', 0.04, 0.1); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.06, i * 0.09)); },
  };

  // ------------------------------------------------------------------ thumbnails
  function thumb(p, solved) {
    const pad = 6;
    const s = svg('svg', { viewBox: `${-pad} ${-pad} ${p.view.w + pad * 2} ${p.view.h + pad * 2}`, class: `thumb${solved ? ' is-solved' : ''}`, 'aria-hidden': 'true' });
    p.fills.forEach((f) => svg('path', { d: f.d, fill: f.c, 'fill-opacity': (solved ? 1 : 0.5) * (f.o || 1) }, s));
    p.edges.forEach((e, k) => {
      const el = svg('path', { d: Geo.pathD(e.P), class: 'th-line', 'stroke-width': 1.5, pathLength: 1 }, s);
      el.style.setProperty('--k', k);
    });
    return s;
  }

  // ------------------------------------------------------------------ screens
  function show(name) {
    ['home', 'levels', 'play'].forEach((n) => ($(`#screen-${n}`).hidden = n !== name));
    document.body.dataset.screen = name;
    if (name !== 'home') stopDemo();
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ background doodles
  (function doodles() {
    const shapes = [
      `<path d="${'M30 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L7 23l16-2z'}"/>`,
      '<path d="M6 40c8-22 16 22 24 0s16 22 24 0"/>',
      '<circle cx="30" cy="30" r="20"/>',
      '<path d="M30 50S8 36 8 22a11 11 0 0122-4 11 11 0 0122 4c0 14-22 28-22 28z"/>',
      '<path d="M30 8l22 40H8z"/>',
      '<path d="M6 44c10 0 14-28 26-28 8 0 8 12 0 12s-8-14 4-14c10 0 12 30 20 30"/>',
      '<path d="M10 10h40v40H10zM10 10l40 40M50 10L10 50"/>',
      '<path d="M8 30h44M30 8v44"/>',
    ];
    const cols = ['#16806f', '#ff7a59', '#e0a21f', '#b14b87', '#5b8fd6'];
    const spots = [[3, 12], [88, 8], [12, 58], [93, 46], [46, 4], [70, 86], [4, 88], [55, 60], [30, 92], [80, 26]];
    const host = $('#doodles');
    spots.forEach(([x, y], i) => {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 60 60');
      s.innerHTML = shapes[i % shapes.length];
      const st = s.style;
      st.setProperty('--x', `${x}%`); st.setProperty('--y', `${y}%`);
      st.setProperty('--s', `${46 + (i * 17) % 40}px`);
      st.setProperty('--col', cols[i % cols.length]);
      st.setProperty('--d', `${9 + (i * 3) % 8}s`); st.setProperty('--dl', `${-i * 1.3}s`);
      st.setProperty('--r0', `${(i * 37) % 40 - 20}deg`); st.setProperty('--r1', `${(i * 53) % 50 - 10}deg`);
      st.setProperty('--tx', `${(i % 2 ? 1 : -1) * (14 + i * 2)}px`); st.setProperty('--ty', `${(i % 3 ? -1 : 1) * (18 + i)}px`);
      host.append(s);
    });
  })();

  // ------------------------------------------------------------------ hero demo: a picture that draws itself
  const DEMOS = ['cottage', 'heart', 'butterfly', 'pine', 'star'];
  const demoRoutes = {};
  let demoToken = 0;
  function stopDemo() { demoToken++; }
  function routeOf(p) {
    const start = OS.solver.startCandidates(p).find((s) => OS.solver.solve(p, new Uint8Array(p.edges.length), s, 0));
    const sol = OS.solver.solve(p, new Uint8Array(p.edges.length), start, 0);
    let d = '';
    sol.forEach((st, k) => {
      const e = p.edges[st.e];
      d += Geo.pathD(st.from === e.a ? e.P : e.P.slice().reverse(), k === 0);
    });
    return { d, start };
  }
  function runDemo(host, label) {
    const token = ++demoToken;
    const freeDefs = COLLECTIONS.free.defs;
    let n = 0;
    const alive = () => token === demoToken && host.isConnected;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    (async function loop() {
      while (alive()) {
        const id = DEMOS[n++ % DEMOS.length];
        const idx = freeDefs.findIndex((d) => d.id === id);
        if (idx < 0) continue;
        const p = puzzle('free', idx);
        const r = demoRoutes[id] || (demoRoutes[id] = routeOf(p));
        const pad = 8;
        host.innerHTML = '';
        host.setAttribute('viewBox', `${-pad} ${-pad} ${p.view.w + pad * 2} ${p.view.h + pad * 2}`);
        host.setAttribute('class', 'demo-svg');
        label.textContent = p.title;
        p.fills.forEach((f, i) => {
          const el = svg('path', { d: f.d, fill: f.c, 'fill-opacity': f.o || 1, class: 'demo-fill' }, host);
          el.style.transitionDelay = `${i * 0.07}s`;
        });
        p.edges.forEach((e) => svg('path', { d: Geo.pathD(e.P), class: 'demo-guide' }, host));
        const ink = svg('path', { d: r.d, class: 'demo-ink' }, host);
        p.ids.forEach((nid) => svg('circle', { cx: p.nodes[nid].x, cy: p.nodes[nid].y, r: 1.3, class: 'demo-dot' }, host));
        const pen = makePencil(host, 1.25);
        const len = ink.getTotalLength();
        ink.style.strokeDasharray = `${len} ${len}`;
        ink.style.strokeDashoffset = len;
        const dur = Math.min(5200, Math.max(2600, len * 5.5));
        await wait(350);
        const t0 = performance.now();
        await new Promise((done) => {
          (function frame(t) {
            if (!alive()) return done();
            const f = Math.min(1, (t - t0) / dur);
            const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
            ink.style.strokeDashoffset = len * (1 - e);
            const q = ink.getPointAtLength(len * e);
            pen.setAttribute('transform', `translate(${q.x} ${q.y})`);
            pen.setAttribute('visibility', 'visible');
            if (f < 1) requestAnimationFrame(frame); else done();
          })(t0);
        });
        if (!alive()) return;
        pen.setAttribute('visibility', 'hidden');
        host.classList.add('bloom');
        await wait(1900);
        if (!alive()) return;
        host.classList.add('fade');
        await wait(500);
      }
    })();
  }

  // a little pencil whose tip sits at (0,0)
  function makePencil(parent, scale = 1) {
    const g = svg('g', { class: 'pencil', visibility: 'hidden' }, parent);
    const inner = svg('g', { transform: `rotate(-40) scale(${scale})` }, g);
    svg('path', { d: 'M0 0L2.4-.95V.95Z', class: 'p-wood' }, inner);
    svg('path', { d: 'M0 0L.85-.34V.34Z', class: 'p-lead' }, inner);
    svg('rect', { x: 2.4, y: -0.95, width: 6.2, height: 1.9, class: 'p-body' }, inner);
    svg('rect', { x: 2.4, y: -0.95, width: 6.2, height: 0.6, class: 'p-shine' }, inner);
    svg('rect', { x: 8.6, y: -0.95, width: 0.9, height: 1.9, class: 'p-band' }, inner);
    svg('path', { d: 'M9.5-.95h.6a.95.95 0 010 1.9h-.6Z', class: 'p-eraser' }, inner);
    return g;
  }

  function nextTarget() {
    for (const cid of ['word', 'free']) {
      const defs = COLLECTIONS[cid].defs;
      const i = defs.findIndex((d, k) => starsOf(cid, d.id) === 0 && unlocked(cid, k));
      if (i >= 0) return { cid, i };
    }
    return { cid: 'word', i: 0 };
  }

  const STEP_ART = {
    drag: `<svg viewBox="0 0 140 80"><path class="sa-guide" d="M22 60L70 18L118 60"/><path class="sa-ink" pathLength="1" d="M22 60L70 18L118 60"/>
      <circle class="sa-dot" cx="22" cy="60" r="6"/><circle class="sa-dot" cx="70" cy="18" r="6"/><circle class="sa-dot" cx="118" cy="60" r="6"/></svg>`,
    once: `<svg viewBox="0 0 140 80"><path class="sa-ink static" d="M30 64L70 14L110 64"/><path class="sa-guide" d="M30 64H110"/>
      <path class="sa-ink" pathLength="1" d="M30 64H110"/><circle class="sa-dot" cx="30" cy="64" r="6"/><circle class="sa-dot" cx="110" cy="64" r="6"/>
      <circle class="sa-head" cx="70" cy="14" r="6"/><path class="sa-x" d="M44 30l12 12M56 30L44 42"/></svg>`,
    letters: `<svg viewBox="0 0 140 80"><path class="sa-line" d="M14 40H126"/>
      <g class="sa-badge"><circle cx="38" cy="40" r="13"/><text x="38" y="41">C</text></g>
      <g class="sa-badge"><circle cx="70" cy="40" r="13"/><text x="70" y="41">A</text></g>
      <g class="sa-badge"><circle cx="102" cy="40" r="13"/><text x="102" y="41">T</text></g></svg>`,
    hint: `<svg viewBox="0 0 140 80"><path class="sa-bulb" d="M70 10a20 20 0 00-11 36.6c1.7 1.4 3 3.6 3 6.4h16c0-2.8 1.3-5 3-6.4A20 20 0 0070 10z"/>
      <path class="sa-line" d="M63 61h14M65 69h10"/><path class="sa-line" d="M28 40a14 14 0 1114 14M28 40l-6-6M28 40l6-6"/>
      <path class="sa-line" d="M112 30v10l7 4"/><circle class="sa-line" cx="112" cy="40" r="14"/></svg>`,
  };

  function renderHome() {
    const root = $('#screen-home');
    root.innerHTML = '';
    setAccent(COLLECTIONS.word);
    let allSolved = 0, allStars = 0, allCount = 0;
    const cards = Object.values(COLLECTIONS).map((c) => {
      const total = c.defs.length;
      const solved = c.defs.filter((d) => starsOf(c.id, d.id) > 0).length;
      const stars = c.defs.reduce((n, d) => n + starsOf(c.id, d.id), 0);
      allSolved += solved; allStars += stars; allCount += total;
      const coverIdx = Math.max(0, c.defs.findIndex((d) => d.id === c.cover));
      return h('button', { class: `coll-card coll--${c.id}`, style: `--c:${c.accent};--c-deep:${c.deep}`, onclick: () => openLevels(c.id) },
        h('div', { class: 'coll-banner' },
          h('span', { class: 'coll-count' }, `${total} puzzles · Easy to Hard`),
          h('div', { class: 'polaroid' }, thumb(puzzle(c.id, coverIdx), true))),
        h('span', { class: 'coll-go', html: ICON.arrow }),
        h('div', { class: 'coll-body' },
          h('h3', {}, c.name),
          h('p', {}, c.blurb),
          h('div', { class: 'coll-meta' },
            h('span', { class: 'bar' }, h('i', { style: `width:${(solved / total) * 100}%` })),
            h('span', {}, `${solved}/${total}`),
            h('span', { class: 'coll-stars', html: `${STAR}${stars}` }))));
    });

    const toggle = (key, label, note) => {
      const input = h('input', { type: 'checkbox', class: 'switch', id: `set-${key}`, checked: save.settings[key] });
      input.addEventListener('change', () => { save.settings[key] = input.checked; persist(); if (key === 'sound' && input.checked) sfx.letter(); });
      return h('label', { class: 'toggle', for: `set-${key}` }, h('span', {}, label, h('small', {}, note)), input);
    };
    const step = (n, art, title, text) => h('div', { class: 'step' },
      h('span', { class: 'step-n' }, String(n)), h('div', { class: 'step-art', html: STEP_ART[art] }), h('h4', {}, title), h('p', {}, text));

    const t = nextTarget();
    const demoSvg = svg('svg', { class: 'demo-svg', 'aria-hidden': 'true' });
    const demoLabel = h('b', {}, '');
    root.append(
      h('header', { class: 'hero' },
        h('div', { class: 'hero-copy' },
          h('p', { class: 'eyebrow' }, h('i'), `${allCount} drawings · one line each`),
          h('h1', {}, 'One-Stroke', h('br'),
            h('span', { class: 'hl', html: 'Sketchbook<svg viewBox="0 0 300 20" preserveAspectRatio="none"><path pathLength="1" d="M4 14C60 4 120 18 180 9S270 6 296 11"/></svg>' })),
          h('p', { class: 'lede' }, 'Trace every picture in a single line, without lifting your pencil and without drawing any line twice. You can pass through a dot as often as you like.'),
          h('div', { class: 'hero-cta' },
            h('button', { class: 'btn--play', onclick: () => startLevel(t.cid, t.i) },
              h('span', { class: 'pi', html: ICON.play }),
              h('span', {}, h('b', {}, allSolved ? 'Continue' : 'Start drawing'),
                h('small', {}, `${COLLECTIONS[t.cid].name} · Level ${t.i + 1}`))),
            h('div', { class: 'hero-stats' },
              h('div', { class: 'stat' }, h('b', { html: `<span class="ok">${ICON.check}</span>${allSolved}` }), h('small', {}, 'solved')),
              h('div', { class: 'stat' }, h('b', { html: `${STAR}${allStars}` }), h('small', {}, `of ${allCount * 3} stars`))))),
        h('div', { class: 'hero-demo' },
          h('div', { class: 'demo-card' },
            h('span', { class: 'tape' }), h('span', { class: 'tape tape--r' }),
            demoSvg,
            h('p', { class: 'demo-cap' }, demoLabel, h('span', {}, 'one stroke, no repeats'))))),
      h('h2', { class: 'section-title' }, 'Pick a sketchbook'),
      h('div', { class: 'collections' }, cards),
      h('h2', { class: 'section-title' }, 'How to play'),
      h('div', { class: 'steps' },
        step(1, 'drag', 'Drag along the lines', 'Press on a dot and slide to the next one. Each line you trace turns into ink.'),
        step(2, 'once', 'Every line once', 'Keep going from the glowing dot. A line can’t be drawn twice, so plan your route.'),
        step(3, 'letters', 'Spell the word', 'Word puzzles start at the circled dot. Collect the gold letters in order.'),
        step(4, 'hint', 'Stuck? Rewind', 'Drag back or press Undo. Hint shows the next line, or how far to rewind.')),
      h('section', { class: 'settings' },
        h('h3', { html: `${ICON.gear}Settings` }),
        h('div', { class: 'settings-grid' },
          toggle('sound', 'Sound effects', 'Soft tones as you draw'),
          toggle('strict', 'Strict pencil', 'Lifting your pencil starts over'),
          toggle('unlockAll', 'Unlock every puzzle', 'Skip ahead without solving in order'))));
    show('home');
    runDemo(demoSvg, demoLabel);
  }

  let currentCid = 'word';
  function openLevels(cid) {
    currentCid = cid;
    const c = COLLECTIONS[cid];
    setAccent(c);
    const root = $('#screen-levels');
    root.innerHTML = '';
    const solved = c.defs.filter((d) => starsOf(cid, d.id) > 0).length;
    const stars = c.defs.reduce((n, d) => n + starsOf(cid, d.id), 0);
    const pct = Math.round((solved / c.defs.length) * 100);
    root.append(h('header', { class: 'levels-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Back to home', onclick: renderHome, html: ICON.back }),
      h('div', { class: 'lt-copy' },
        h('p', { class: 'lt-kick' }, c.kick),
        h('h1', {}, c.name),
        h('p', { class: 'lt-sub' }, `${solved} of ${c.defs.length} solved`)),
      h('div', { class: 'ring', html: `<svg viewBox="0 0 44 44" width="70" height="70"><circle class="ring-bg" cx="22" cy="22" r="18"/><circle class="ring-fg" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${Math.max(pct, 0.01)} 100"/><text x="22" y="22.5">${pct}%</text></svg>` }),
      h('div', { class: 'lt-stars', html: `${STAR}<b>${stars}</b><small>/ ${c.defs.length * 3}</small>` })));

    let nextMarked = false, order = 0;
    Object.keys(TIERS).forEach((tier) => {
      const items = c.defs.map((d, i) => ({ d, i })).filter((x) => x.d.difficulty === tier);
      if (!items.length) return;
      const tierSolved = items.filter(({ d }) => starsOf(cid, d.id) > 0).length;
      root.append(h('section', { class: 'tier' },
        h('div', { class: 'tier-head' },
          h('h2', { class: `tier-pill tier--${tier}`, html: `<i>${[1, 2, 3].map((k) => `<span class="${k <= TIERS[tier].dots ? 'on' : ''}"></span>`).join('')}</i>${TIERS[tier].label}` }),
          h('span', { class: 'tier-note' }, TIERS[tier].note),
          h('span', { class: 'tier-count' }, `${tierSolved} / ${items.length}`)),
        h('div', { class: 'grid' }, items.map(({ d, i }) => {
          const st = starsOf(cid, d.id), open = unlocked(cid, i);
          const isNext = open && st === 0 && !nextMarked;
          if (isNext) nextMarked = true;
          const p = puzzle(cid, i);
          const cls = ['lvl', st > 0 ? 'is-solved' : '', isNext ? 'is-next' : ''].join(' ').trim();
          return h('button', { class: cls, style: `--i:${order++}`, disabled: !open, onclick: () => startLevel(cid, i), 'aria-label': `Level ${i + 1}: ${d.title}${open ? '' : ' (locked)'}` },
            h('span', { class: 'lvl-badge' }, String(i + 1)),
            isNext ? h('span', { class: 'lvl-tag lvl-tag--play', html: `${ICON.play}Play` })
              : st > 0 ? h('span', { class: 'lvl-tag lvl-tag--done', html: `${ICON.check}Done` }) : null,
            h('div', { class: 'lvl-art' }, thumb(p, st > 0), !open ? h('span', { class: 'lock', html: ICON.lock }) : null),
            h('div', { class: 'lvl-num' }, d.word ? d.word : d.tag),
            h('div', { class: 'lvl-title' }, d.title),
            h('div', { class: 'lvl-foot' },
              h('span', {}, `${p.edges.length} lines`),
              h('span', { class: 'stars', html: starRow(st) })));
        }))));
    });
    show('levels');
  }

  // ------------------------------------------------------------------ play state
  const board = $('#board');
  let S = null;
  let L = {}; // svg layers

  function startLevel(cid, idx) {
    const c = COLLECTIONS[cid];
    currentCid = cid;
    setAccent(c);
    const p = puzzle(cid, idx);
    S = {
      cid, idx, p,
      used: new Uint8Array(p.edges.length), path: [], head: null, k: 0, hints: 0, done: false,
      dragging: false, samples: [], blocked: null, lastPt: null, pendingUndo: 0, inks: [],
      t0: null, time: 0, stake: 3,
    };
    $('#stamp').classList.remove('show');
    $('#board-wrap').classList.remove('thump');
    $('#play-stars').innerHTML = starRow(3);
    $('#status-time b').textContent = '0:00';
    $('#play-kicker').textContent = `${c.name} · Level ${idx + 1} of ${c.defs.length}${p.number ? ` · Sketchbook #${p.number}` : ''}`;
    $('#play-title').textContent = p.title;
    const chip = $('#play-diff');
    chip.textContent = TIERS[p.difficulty].label;
    chip.className = `chip chip--${p.difficulty}`;
    buildWordRow();
    buildBoard();
    refresh();
    $('#modal').hidden = true;
    show('play');
    toast(p.start ? 'Start at the circled dot.' : 'Pick any dot to start, but choose wisely.', '', 2600);
  }

  function buildWordRow() {
    const row = $('#word-row');
    row.innerHTML = '';
    S.p.word.split('').forEach(() => row.append(h('div', { class: 'slot' })));
  }

  function buildBoard() {
    const p = S.p, pad = 7;
    board.innerHTML = '';
    board.classList.remove('board-done');
    board.setAttribute('viewBox', `${-pad} ${-pad} ${p.view.w + pad * 2} ${p.view.h + pad * 2}`);
    board.setAttribute('aria-label', `Drawing board: ${p.title}`);
    L = {};
    ['fills', 'guides', 'ink', 'hint', 'band', 'badges', 'dots', 'head', 'fx'].forEach((n) => (L[n] = svg('g', { class: `layer-${n}` }, board)));

    p.fills.forEach((f, i) => {
      const el = svg('path', { d: f.d, fill: f.c, class: 'fill', 'fill-opacity': f.o || 1 }, L.fills);
      el.style.animationDelay = `${0.15 + i * 0.08}s`;
    });
    p.edges.forEach((e) => svg('path', { d: Geo.pathD(e.P), class: 'guide' }, L.guides));

    S.badges = {};
    p.edges.forEach((e) => {
      if (!e.l) return;
      const g = svg('g', { class: 'badge' }, L.badges);
      svg('circle', { cx: e.mid[0], cy: e.mid[1], r: 2.4 }, g);
      const t = svg('text', { x: e.mid[0], y: e.mid[1] + 0.1 }, g);
      t.textContent = e.l;
      S.badges[e.i] = g;
    });

    S.dots = {};
    S.avail = {};
    p.ids.forEach((id) => {
      const n = p.nodes[id];
      S.avail[id] = svg('circle', { cx: n.x, cy: n.y, r: 2.3, class: 'avail' }, L.dots);
      if (id === p.start) {
        const g = svg('g', { class: 'start' }, L.dots);
        svg('circle', { cx: n.x, cy: n.y, r: 2.1, class: 'start-ring' }, g);
        svg('circle', { cx: n.x, cy: n.y, r: 1.05, class: 'start-core' }, g);
        S.startEl = g;
      }
      S.dots[id] = svg('circle', { cx: n.x, cy: n.y, r: id === p.start ? 0 : 1.15, class: 'dot' }, L.dots);
    });

    S.band = svg('line', { class: 'band', x1: 0, y1: 0, x2: 0, y2: 0, visibility: 'hidden' }, L.band);
    S.halo = svg('circle', { r: 3.2, class: 'head-halo', visibility: 'hidden' }, L.head);
    S.headCore = svg('circle', { r: 1.5, class: 'head-core', visibility: 'hidden' }, L.head);
    S.pencil = makePencil(L.head, 1);
  }

  // little celebration burst when the pencil reaches a dot
  function burst(id, gold) {
    const n = S.p.nodes[id];
    const g = svg('g', { class: `burst${gold ? ' gold' : ''}` }, L.fx);
    svg('circle', { cx: n.x, cy: n.y, r: 1.4, class: 'burst-ring' }, g);
    const count = gold ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const d = (gold ? 6 : 4) + Math.random() * 2;
      const c = svg('circle', { cx: n.x, cy: n.y, r: 0.4 + Math.random() * 0.35, class: 'burst-dot' }, g);
      c.style.setProperty('--dx', `${(Math.cos(a) * d).toFixed(2)}px`);
      c.style.setProperty('--dy', `${(Math.sin(a) * d).toFixed(2)}px`);
    }
    setTimeout(() => g.remove(), 700);
  }

  const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  setInterval(() => {
    if (S && S.t0 && !S.done && !$('#screen-play').hidden) $('#status-time b').textContent = fmtTime(performance.now() - S.t0);
  }, 500);

  function refresh() {
    const p = S.p;
    const showHead = S.head !== null && !S.done;
    [S.halo, S.headCore].forEach((c) => {
      c.setAttribute('visibility', showHead ? 'visible' : 'hidden');
      if (showHead) { c.setAttribute('cx', p.nodes[S.head].x); c.setAttribute('cy', p.nodes[S.head].y); }
    });
    p.ids.forEach((id) => {
      const spent = p.adj[id].every((ei) => S.used[ei]);
      S.dots[id].classList.toggle('spent', spent && S.path.length > 0);
    });
    // rings on the dots the pencil can move to next
    const next = new Set();
    if (showHead) p.adj[S.head].forEach((ei) => { if (!S.used[ei]) next.add(other(p.edges[ei], S.head)); });
    p.ids.forEach((id) => S.avail[id].classList.toggle('on', next.has(id)));
    // stars still on offer
    const stake = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    if (stake !== S.stake) {
      const lostIdx = stake;
      S.stake = stake;
      $('#play-stars').innerHTML = starRow(stake);
      const lost = $('#play-stars').children[lostIdx];
      if (lost) lost.classList.add('lost');
    }
    const hc = $('#hint-count');
    hc.hidden = S.hints === 0;
    hc.textContent = S.hints;
    const slots = $('#word-row').children;
    for (let i = 0; i < slots.length; i++) {
      const got = i < S.k;
      if (got && !slots[i].classList.contains('got')) slots[i].textContent = p.word[i];
      if (!got) slots[i].textContent = '';
      slots[i].classList.toggle('got', got);
      slots[i].classList.toggle('next', i === S.k && !S.done);
    }
    const total = p.edges.length;
    $('#status-count').textContent = `${S.path.length} / ${total} lines`;
    $('#progress-bar').style.width = `${(S.path.length / total) * 100}%`;
    $('#btn-undo').disabled = S.done || (S.head === null);
    $('#btn-reset').disabled = S.done || (S.head === null);
    $('#btn-hint').disabled = S.done;
  }

  // ------------------------------------------------------------------ moves
  const unusedAt = (id) => S.p.adj[id].some((ei) => !S.used[ei]);
  const other = (e, id) => (e.a === id ? e.b : e.a);

  function inkPath(step) {
    const e = S.p.edges[step.e];
    const P = step.from === e.a ? e.P : e.P.slice().reverse();
    const el = svg('path', { d: Geo.pathD(P), class: 'ink', pathLength: 1 }, L.ink);
    el.getBoundingClientRect(); // commit the hidden state so the stroke animates in
    requestAnimationFrame(() => el.classList.add('drawn'));
    return el;
  }

  function applyMove(ei, from, to) {
    const e = S.p.edges[ei];
    S.used[ei] = 1;
    const step = { e: ei, from, to };
    S.path.push(step);
    S.inks.push(inkPath(step));
    S.head = to;
    S.pendingUndo = 0;
    if (!S.t0) S.t0 = performance.now();
    clearHint();
    burst(to, !!e.l);
    if (e.l) {
      S.k++;
      const b = S.badges[ei];
      b.classList.remove('got');
      b.getBoundingClientRect();
      b.classList.add('got');
      sfx.letter();
    } else sfx.step(S.path.length - 1);
    refresh();
    if (S.path.length === S.p.edges.length) complete();
    else if (!unusedAt(to)) { toast('No lines left from this dot. Undo, or press Hint.', 'warn', 2800); sfx.error(); }
  }

  function undo(silent) {
    if (!S || S.done) return;
    clearHint();
    if (!S.path.length) {
      if (S.head !== null) { S.head = null; refresh(); }
      return;
    }
    const st = S.path.pop();
    S.used[st.e] = 0;
    S.head = st.from;
    S.inks.pop().remove();
    if (S.p.edges[st.e].l) { S.k--; S.badges[st.e].classList.remove('got'); }
    if (!silent) sfx.undo();
    refresh();
  }

  function reset() {
    if (!S || S.done) return;
    clearHint();
    S.path = []; S.used.fill(0); S.head = null; S.k = 0; S.pendingUndo = 0;
    S.inks.forEach((el) => el.remove());
    S.inks = [];
    Object.values(S.badges).forEach((b) => b.classList.remove('got'));
    refresh();
  }

  function pickEdge(cands) {
    if (cands.length === 1 || !S.samples.length) return cands.find((c) => !c.retract) || cands[0];
    let best = null, bestScore = Infinity;
    for (const c of cands) {
      const pts = S.p.edges[c.ei].pts;
      let sum = 0;
      for (const s of S.samples) sum += Geo.distToPoly(s, pts);
      const score = sum / S.samples.length;
      if (score < bestScore) { bestScore = score; best = c; }
    }
    return best;
  }

  function tryMove(n) {
    const hd = S.head, cands = [];
    for (const ei of S.p.adj[hd]) {
      if (!S.used[ei] && other(S.p.edges[ei], hd) === n) cands.push({ ei });
    }
    const last = S.path[S.path.length - 1];
    if (last && last.from === n && last.to === hd) cands.push({ ei: last.e, retract: true });
    if (!cands.length) {
      const adjacent = S.p.adj[hd].some((ei) => other(S.p.edges[ei], hd) === n);
      if (adjacent && S.warned !== n) { S.warned = n; toast('That line is already drawn.', 'warn'); sfx.error(); }
      return false;
    }
    const c = pickEdge(cands);
    S.samples = [];
    if (c.retract) { undo(); return true; }
    const e = S.p.edges[c.ei];
    if (e.l && e.l !== S.p.word[S.k]) {
      S.blocked = n;
      const b = S.badges[c.ei];
      b.classList.remove('shake');
      b.getBoundingClientRect();
      b.classList.add('shake');
      toast(`Spell ${S.p.word} in order: the next letter is “${S.p.word[S.k]}”.`, 'warn', 2600);
      sfx.error();
      return false;
    }
    S.warned = null;
    applyMove(c.ei, hd, n);
    return true;
  }

  // ------------------------------------------------------------------ pointer input
  function toSvg(ev) {
    const m = board.getScreenCTM();
    if (!m) return [0, 0];
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return [pt.x, pt.y];
  }
  function unitsPerPx() {
    const r = board.getBoundingClientRect(), vb = board.viewBox.baseVal;
    return Math.max(vb.width / r.width, vb.height / r.height);
  }
  function snapR(ev) {
    const px = ev && ev.pointerType === 'touch' ? 26 : 18;
    return Math.min(px * unitsPerPx(), S.p.minDist * 0.46);
  }
  function nearest(pt, R) {
    let best = null, bd = R;
    for (const id of S.p.ids) {
      const n = S.p.nodes[id];
      const d = Math.hypot(n.x - pt[0], n.y - pt[1]);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  function beginDrag(ev, pt) {
    S.dragging = true;
    S.pointerId = ev.pointerId;
    S.samples = [];
    S.lastPt = pt;
    try { board.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    drawPencil(pt);
  }

  function movePencil(pt) {
    S.pencil.setAttribute('visibility', 'visible');
    S.pencil.setAttribute('transform', `translate(${pt[0]} ${pt[1]})`);
  }
  function drawPencil(pt) {
    movePencil(pt);
    if (S.head !== null) {
      const n = S.p.nodes[S.head];
      S.band.setAttribute('visibility', 'visible');
      S.band.setAttribute('x1', n.x); S.band.setAttribute('y1', n.y);
      S.band.setAttribute('x2', pt[0]); S.band.setAttribute('y2', pt[1]);
    }
  }

  function endDrag(keepPencil) {
    S.dragging = false;
    S.band.setAttribute('visibility', 'hidden');
    if (!keepPencil) S.pencil.setAttribute('visibility', 'hidden');
  }

  board.addEventListener('pointerdown', (ev) => {
    if (!S || S.done || ev.button > 0) return;
    ev.preventDefault();
    const pt = toSvg(ev), R = snapR(ev);
    const n = nearest(pt, R * 1.25);
    if (S.head === null) {
      if (!n) return;
      if (S.p.start && n !== S.p.start) {
        toast('Start at the circled dot.', 'warn');
        pulseStart();
        sfx.error();
        return;
      }
      S.head = n;
      sfx.step(0);
      refresh();
      beginDrag(ev, pt);
      return;
    }
    const hp = S.p.nodes[S.head];
    if (n === S.head || Math.hypot(hp.x - pt[0], hp.y - pt[1]) < R * 1.6) { beginDrag(ev, pt); return; }
    if (n) {
      S.samples = [];
      if (tryMove(n)) beginDrag(ev, pt);
      else if (!S.p.adj[S.head].some((ei) => other(S.p.edges[ei], S.head) === n)) {
        toast('Keep going from the glowing dot.', 'warn');
      }
      return;
    }
    toast('Keep going from the glowing dot.');
  });

  board.addEventListener('pointerleave', () => { if (S && !S.dragging) S.pencil.setAttribute('visibility', 'hidden'); });
  board.addEventListener('pointermove', (ev) => {
    if (S && !S.dragging && !S.done && ev.pointerType === 'mouse') { movePencil(toSvg(ev)); return; }
    if (!S || !S.dragging || ev.pointerId !== S.pointerId || S.done) return;
    const events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
    const R = snapR(ev);
    for (const ce of events.length ? events : [ev]) {
      const pt = toSvg(ce);
      // walk the segment from the last position in small steps so fast strokes never skip a dot
      const from = S.lastPt || pt;
      const steps = Math.max(1, Math.ceil(Math.hypot(pt[0] - from[0], pt[1] - from[1]) / (R * 0.5)));
      for (let i = 1; i <= steps && !S.done; i++) {
        const q = [from[0] + ((pt[0] - from[0]) * i) / steps, from[1] + ((pt[1] - from[1]) * i) / steps];
        S.samples.push(q);
        if (S.samples.length > 120) S.samples.splice(0, S.samples.length - 120);
        if (S.blocked) {
          const b = S.p.nodes[S.blocked];
          if (Math.hypot(b.x - q[0], b.y - q[1]) > R * 1.5) S.blocked = null;
        }
        const n = nearest(q, R);
        if (n && n !== S.head && n !== S.blocked) tryMove(n);
      }
      S.lastPt = pt;
    }
    if (!S.done) drawPencil(S.lastPt);
  });

  function pointerEnd(ev) {
    if (!S || !S.dragging || ev.pointerId !== S.pointerId) return;
    endDrag(ev.pointerType === 'mouse' && !S.done);
    if (save.settings.strict && !S.done && S.path.length) {
      toast('Pencil lifted, so the drawing starts over (Strict pencil is on).', 'warn', 2800);
      sfx.error();
      reset();
    }
  }
  board.addEventListener('pointerup', pointerEnd);
  board.addEventListener('pointercancel', pointerEnd);

  // ------------------------------------------------------------------ hints
  let hintTimer = null;
  function clearHint() {
    clearTimeout(hintTimer);
    L.hint && (L.hint.innerHTML = '');
    S && S.inks.forEach((el) => el.classList.remove('bad'));
  }

  function showStep(step) {
    const e = S.p.edges[step.e];
    const P = step.from === e.a ? e.P : e.P.slice().reverse();
    svg('path', { d: Geo.pathD(P), class: 'hint-trace', pathLength: 1 }, L.hint);
    const n = S.p.nodes[step.to];
    svg('circle', { cx: n.x, cy: n.y, r: 2.6, class: 'hint-target' }, L.hint);
  }
  function markStart(id) {
    const n = S.p.nodes[id];
    svg('circle', { cx: n.x, cy: n.y, r: 3.2, class: 'hint-target' }, L.hint);
  }

  function hint() {
    if (!S || S.done) return;
    // a second press after "rewind" advice performs the rewind
    if (S.pendingUndo > 0) {
      const count = S.pendingUndo;
      for (let i = 0; i < count; i++) undo(true);
      S.pendingUndo = 0;
      sfx.undo();
      toast(`Rewound ${count} line${count > 1 ? 's' : ''}. Press Hint again for the next move.`, 'good');
      return;
    }
    clearHint();
    const r = OS.solver.hint(S.p, S.used, S.head, S.k, S.path);
    S.hints++;
    sfx.hint();
    if (r.type === 'start') {
      markStart(r.node);
      showStep(r.step);
      toast(S.p.start ? 'Begin at the circled dot and follow the glowing line.' : 'Try starting from the highlighted dot.', 'good', 3000);
      if (S.p.start) pulseStart();
    } else if (r.type === 'next') {
      showStep(r.step);
      toast('Follow the glowing line.', 'good', 2200);
    } else if (r.type === 'undo') {
      S.inks.slice(-r.count).forEach((el) => el.classList.add('bad'));
      S.pendingUndo = r.count;
      toast(`Dead end ahead: rewind ${r.count} line${r.count > 1 ? 's' : ''}. Press Hint again to rewind for you.`, 'warn', 4200);
    } else if (r.type === 'restart') {
      S.inks.forEach((el) => el.classList.add('bad'));
      markStart(r.node);
      toast('This starting dot can’t finish the drawing. Reset and begin at the highlighted dot.', 'warn', 4500);
    } else {
      toast('No hint available.', 'warn');
    }
    hintTimer = setTimeout(clearHint, 4200);
  }

  function pulseStart() {
    if (!S.startEl) return;
    S.startEl.classList.remove('pulse');
    S.startEl.getBoundingClientRect();
    S.startEl.classList.add('pulse');
  }

  // ------------------------------------------------------------------ toast
  let toastTimer = null;
  function toast(msg, kind = '', ms = 2000) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = `toast show ${kind}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), ms);
  }

  // ------------------------------------------------------------------ completion
  function complete() {
    S.done = true;
    S.time = S.t0 ? performance.now() - S.t0 : 0;
    $('#status-time b').textContent = fmtTime(S.time);
    endDrag();
    clearHint();
    refresh();
    sfx.win();
    setTimeout(() => {
      $('#stamp').classList.add('show');
      const wrap = $('#board-wrap');
      wrap.classList.remove('thump');
      wrap.getBoundingClientRect();
      setTimeout(() => wrap.classList.add('thump'), 380);
    }, 1050);
    $('#toast').className = 'toast';

    // a spark travels the whole route, then the picture blooms into colour
    let d = '';
    S.path.forEach((st, i) => {
      const e = S.p.edges[st.e];
      const P = st.from === e.a ? e.P : e.P.slice().reverse();
      d += Geo.pathD(P, i === 0);
    });
    const glow = svg('path', { d, class: 'glow', pathLength: 1 }, L.fx);
    glow.getBoundingClientRect();
    glow.classList.add('run');
    setTimeout(() => board.classList.add('board-done'), 700);
    setTimeout(() => confetti(), 900);

    const stars = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    const key = `${S.cid}:${S.p.id}`;
    const best = Math.max(save.progress[key] || 0, stars);
    save.progress[key] = best;
    persist();
    setTimeout(() => openModal(stars), 1700);
  }

  function openModal(stars) {
    const c = COLLECTIONS[S.cid];
    const last = S.idx === c.defs.length - 1;
    $('#modal-kicker').textContent = `Level ${S.idx + 1} solved`;
    $('#modal-title').textContent = S.p.title;
    const art = $('#modal-art');
    art.innerHTML = '';
    art.append(h('div', { class: 'rays' }), h('div', { class: 'frame' }, thumb(S.p, true)));
    const w = $('#modal-word');
    w.innerHTML = '';
    S.p.word.split('').forEach((ch, i) => {
      const s = h('span', {}, ch);
      s.style.animationDelay = `${0.15 + i * 0.09}s`;
      w.append(s);
    });
    $('#modal-stars').innerHTML = [1, 2, 3]
      .map((n) => `<span class="${n <= stars ? 'on' : ''}" style="animation-delay:${0.3 + n * 0.18}s">${STAR}</span>`).join('');
    [0, 1, 2].forEach((n) => n < stars && tone(880 + n * 220, 0.14, 'triangle', 0.05, 0.3 + (n + 1) * 0.18));
    const time = S.time ? ` in ${fmtTime(S.time)}` : '';
    $('#modal-note').textContent = S.hints === 0
      ? `All ${S.p.edges.length} lines in one stroke${time}, no hints. Perfect!`
      : `Solved${time} with ${S.hints} hint${S.hints > 1 ? 's' : ''}. Solve it without hints for 3 stars.`;
    const next = $('#modal-next');
    next.textContent = last ? 'Back to collections' : 'Next puzzle';
    next.onclick = () => (last ? renderHome() : startLevel(S.cid, S.idx + 1));
    $('#modal-replay').onclick = () => startLevel(S.cid, S.idx);
    $('#modal-levels').onclick = () => { $('#modal').hidden = true; openLevels(S.cid); };
    $('#modal').hidden = false;
    next.focus({ focusVisible: false });
  }

  // ------------------------------------------------------------------ confetti
  function confetti() {
    const cv = $('#confetti');
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const rect = $('#board-wrap').getBoundingClientRect();
    const colors = ['#ffc94d', '#16806f', '#ff7a59', '#b14b87', '#5b8fd6', '#f49aa6', '#3aa66a'];
    const parts = Array.from({ length: 140 }, () => ({
      x: rect.left + rect.width / 2 + (Math.random() - 0.5) * rect.width * 0.4,
      y: rect.top + rect.height * 0.45,
      vx: (Math.random() - 0.5) * 13,
      vy: -Math.random() * 13 - 5,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    (function frame(t) {
      const age = t - t0;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age / 2600);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        ctx.restore();
      });
      if (age < 2600) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ------------------------------------------------------------------ controls
  $('#btn-undo').addEventListener('click', () => undo());
  $('#btn-reset').addEventListener('click', () => { reset(); toast('Fresh page.'); });
  $('#btn-hint').addEventListener('click', hint);
  $('#btn-back').addEventListener('click', () => openLevels(currentCid));

  document.addEventListener('keydown', (ev) => {
    if ($('#screen-play').hidden || !S) return;
    if (!$('#modal').hidden) { if (ev.key === 'Escape') $('#modal-levels').click(); return; }
    const k = ev.key.toLowerCase();
    if ((ev.metaKey || ev.ctrlKey) && k === 'z') { ev.preventDefault(); undo(); }
    else if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    else if (k === 'u' || k === 'backspace') { ev.preventDefault(); undo(); }
    else if (k === 'r') reset();
    else if (k === 'h') hint();
    else if (k === 'escape') openLevels(currentCid);
  });

  renderHome();
})();

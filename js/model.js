/* Turns a compact puzzle definition into a ready-to-play graph.
 *
 * Definition format:
 *   nodes: { id: [x, y], ... }               any coordinate scale
 *   edges: ['a-b', 'a-b L', 'a-b ~x,y x,y']  optional gold letter, optional curve via points
 *   start: 'id'                               optional fixed starting dot
 *   word:  'BOAT'                             optional word spelled by the letters, in order
 *   fills: [{ c: '#hex', loop: 'a-b-c-a' }]   coloured regions, traced along the edges
 *
 * Coordinates are normalised so the longer side of the drawing is 100 units. */
(function (root) {
  'use strict';
  const OS = (root.OneStroke = root.OneStroke || {});
  const G = OS.geom;

  function parseEdge(src) {
    if (typeof src !== 'string') return { a: String(src.a), b: String(src.b), via: src.via || [], l: src.l || null };
    let main = src, via = [];
    const t = src.indexOf('~');
    if (t >= 0) {
      main = src.slice(0, t);
      via = src.slice(t + 1).trim().split(/\s+/).map((p) => p.split(',').map(Number));
    }
    const parts = main.trim().split(/\s+/);
    const ends = parts[0].split('-');
    if (ends.length !== 2) throw new Error(`Bad edge "${src}"`);
    return { a: ends[0], b: ends[1], via, l: parts[1] || null };
  }

  OS.compile = function compile(def) {
    const ids = Object.keys(def.nodes);
    const raw = def.edges.map(parseEdge);

    const xs = [], ys = [];
    ids.forEach((id) => { xs.push(def.nodes[id][0]); ys.push(def.nodes[id][1]); });
    raw.forEach((e) => e.via.forEach((p) => { xs.push(p[0]); ys.push(p[1]); }));
    (def.fills || []).forEach((f) => {
      if (f.circle) { xs.push(f.circle[0] - f.circle[2], f.circle[0] + f.circle[2]); ys.push(f.circle[1] - f.circle[2], f.circle[1] + f.circle[2]); }
    });
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const w = Math.max(...xs) - minX, h = Math.max(...ys) - minY;
    const s = 100 / Math.max(w, h);
    const T = (p) => [(p[0] - minX) * s, (p[1] - minY) * s];

    const nodes = {};
    ids.forEach((id) => { const [x, y] = T(def.nodes[id]); nodes[id] = { id, x, y }; });

    const adj = {};
    ids.forEach((id) => (adj[id] = []));
    const edges = raw.map((e, i) => {
      if (!nodes[e.a] || !nodes[e.b]) throw new Error(`${def.id}: edge ${e.a}-${e.b} uses an unknown dot`);
      if (e.a === e.b) throw new Error(`${def.id}: self-loop on ${e.a}`);
      const P = [[nodes[e.a].x, nodes[e.a].y], ...e.via.map(T), [nodes[e.b].x, nodes[e.b].y]];
      const pts = G.sample(P);
      adj[e.a].push(i);
      adj[e.b].push(i);
      return { i, a: e.a, b: e.b, l: e.l, P, pts, mid: G.pointAt(pts, 0.5) };
    });

    const fills = (def.fills || []).map((f) => {
      if (f.circle) {
        const [cx, cy] = T(f.circle), r = f.circle[2] * s;
        return { c: f.c, o: f.o, d: `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` };
      }
      const loop = f.loop.split('-');
      const taken = new Set();
      const pts = [];
      for (let i = 0; i < loop.length - 1; i++) {
        const u = loop[i], v = loop[i + 1];
        if (!nodes[u] || !nodes[v]) throw new Error(`${def.id}: fill uses unknown dot ${u} or ${v}`);
        const e = edges.find((x) => !taken.has(x.i) && ((x.a === u && x.b === v) || (x.a === v && x.b === u)));
        let seg;
        if (e) { taken.add(e.i); seg = e.a === u ? e.pts : e.pts.slice().reverse(); }
        else seg = [[nodes[u].x, nodes[u].y], [nodes[v].x, nodes[v].y]];
        pts.push(...(i ? seg.slice(1) : seg));
      }
      return { c: f.c, o: f.o, d: 'M' + pts.map((p) => `${G.r2(p[0])} ${G.r2(p[1])}`).join('L') + 'Z' };
    });

    let minDist = Infinity;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = nodes[ids[i]], b = nodes[ids[j]];
        minDist = Math.min(minDist, Math.hypot(a.x - b.x, a.y - b.y));
      }
    }

    return {
      id: def.id,
      title: def.title,
      tag: def.tag || '',
      number: def.number || null,
      difficulty: def.difficulty,
      word: def.word || '',
      start: def.start != null ? String(def.start) : null,
      ids,
      nodes,
      edges,
      adj,
      fills,
      view: { w: w * s, h: h * s },
      minDist,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Depth-first Euler-trail search with pruning. Used for hints and for validation.
 * A state is: which edges are used, where the pencil is, and how many letters are collected. */
(function (root) {
  'use strict';
  const OS = (root.OneStroke = root.OneStroke || {});

  function solve(p, usedIn, head, k, budget = 400000) {
    const E = p.edges;
    const used = Uint8Array.from(usedIn);
    const word = p.word || '';
    const deg = {};
    let remaining = 0;
    p.ids.forEach((id) => (deg[id] = 0));
    E.forEach((e, i) => { if (!used[i]) { deg[e.a]++; deg[e.b]++; remaining++; } });

    const out = [];
    const seen = new Set();

    function feasible(h) {
      let odd = 0, headOdd = false;
      for (const id of p.ids) if (deg[id] & 1) { odd++; if (id === h) headOdd = true; }
      if (odd > 2 || (odd === 2 && !headOdd) || deg[h] === 0) return false;
      // every remaining edge must be reachable from the pencil
      seen.clear();
      const stack = [h];
      seen.add(h);
      while (stack.length) {
        const n = stack.pop();
        for (const ei of p.adj[n]) {
          if (used[ei]) continue;
          const e = E[ei];
          const o = e.a === n ? e.b : e.a;
          if (!seen.has(o)) { seen.add(o); stack.push(o); }
        }
      }
      let reachable = 0;
      E.forEach((e, i) => { if (!used[i] && seen.has(e.a)) reachable++; });
      return reachable === remaining;
    }

    function dfs(h, kk) {
      if (remaining === 0) return true;
      if (--budget < 0) throw new Error('budget');
      if (!feasible(h)) return false;
      for (const ei of p.adj[h]) {
        if (used[ei]) continue;
        const e = E[ei];
        if (e.l && e.l !== word[kk]) continue;
        const to = e.a === h ? e.b : e.a;
        used[ei] = 1; remaining--; deg[e.a]--; deg[e.b]--;
        out.push({ e: ei, from: h, to });
        if (dfs(to, kk + (e.l ? 1 : 0))) return true;
        out.pop();
        used[ei] = 0; remaining++; deg[e.a]++; deg[e.b]++;
      }
      return false;
    }

    try {
      return dfs(head, k) ? out : null;
    } catch (err) {
      return null;
    }
  }

  function startCandidates(p) {
    if (p.start) return [p.start];
    const odd = p.ids.filter((id) => p.adj[id].length % 2 === 1);
    return odd.length ? odd : p.ids.slice();
  }

  /* Returns what the hint button should do for the current state. */
  function hint(p, used, head, k, path) {
    if (head === null) {
      for (const s of startCandidates(p)) {
        const sol = solve(p, new Uint8Array(p.edges.length), s, 0);
        if (sol) return { type: 'start', node: s, step: sol[0] };
      }
      return { type: 'none' };
    }
    const sol = solve(p, used, head, k);
    if (sol) return { type: 'next', step: sol[0] };
    const u = Uint8Array.from(used);
    let h = head, kk = k;
    for (let i = path.length - 1; i >= 0; i--) {
      const st = path[i];
      u[st.e] = 0;
      h = st.from;
      if (p.edges[st.e].l) kk--;
      const s = solve(p, u, h, kk);
      if (s) return { type: 'undo', count: path.length - i, step: s[0] };
    }
    for (const s of startCandidates(p)) {
      const sol2 = solve(p, new Uint8Array(p.edges.length), s, 0);
      if (sol2) return { type: 'restart', node: s, step: sol2[0] };
    }
    return { type: 'none' };
  }

  OS.solver = { solve, hint, startCandidates };
})(typeof window !== 'undefined' ? window : globalThis);

/* Curve maths shared by the game, the solver and the validator.
 * Every edge is a list of points [start, ...via, end]; we draw a smooth
 * Catmull-Rom curve through them (a straight line when there are no vias). */
(function (root) {
  'use strict';
  const OS = (root.OneStroke = root.OneStroke || {});

  function segments(P) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i];
      const p1 = P[i];
      const p2 = P[i + 1];
      const p3 = P[i + 2] || P[i + 1];
      out.push([
        p1,
        [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
        [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
        p2,
      ]);
    }
    return out;
  }

  const r2 = (n) => Math.round(n * 100) / 100;

  function pathD(P, withMove = true) {
    let d = withMove ? `M${r2(P[0][0])} ${r2(P[0][1])}` : '';
    if (P.length === 2) return d + `L${r2(P[1][0])} ${r2(P[1][1])}`;
    for (const s of segments(P)) {
      d += `C${r2(s[1][0])} ${r2(s[1][1])} ${r2(s[2][0])} ${r2(s[2][1])} ${r2(s[3][0])} ${r2(s[3][1])}`;
    }
    return d;
  }

  function bez(s, t) {
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [
      a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0],
      a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1],
    ];
  }

  function sample(P, n = 16) {
    const out = [P[0].slice()];
    if (P.length === 2) {
      for (let i = 1; i <= n; i++) {
        out.push([P[0][0] + ((P[1][0] - P[0][0]) * i) / n, P[0][1] + ((P[1][1] - P[0][1]) * i) / n]);
      }
      return out;
    }
    for (const s of segments(P)) for (let i = 1; i <= n; i++) out.push(bez(s, i / n));
    return out;
  }

  function length(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  }

  function pointAt(pts, frac) {
    const target = length(pts) * frac;
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc + seg >= target) {
        const t = seg ? (target - acc) / seg : 0;
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      }
      acc += seg;
    }
    return pts[pts.length - 1].slice();
  }

  function distToSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }

  function distToPoly(p, pts) {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) best = Math.min(best, distToSeg(p, pts[i - 1], pts[i]));
    return best;
  }

  /* Via points along a circular arc (angles in degrees, y axis pointing down). */
  function arc(cx, cy, r, a0, a1, n = 2) {
    const v = [];
    for (let i = 1; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / (n + 1)) * Math.PI) / 180;
      v.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return v;
  }

  /* Via points along a rotated ellipse (phi = tilt in degrees, t = parameter in degrees). */
  function ellipseArc(cx, cy, a, b, phi, t0, t1, n = 2) {
    const f = (phi * Math.PI) / 180, cf = Math.cos(f), sf = Math.sin(f);
    const v = [];
    for (let i = 1; i <= n; i++) {
      const t = ((t0 + ((t1 - t0) * i) / (n + 1)) * Math.PI) / 180;
      const ct = Math.cos(t), st = Math.sin(t);
      v.push([cx + a * ct * cf - b * st * sf, cy + a * ct * sf + b * st * cf]);
    }
    return v;
  }

  const viaStr = (pts) => pts.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ');

  OS.geom = { segments, pathD, sample, length, pointAt, distToPoly, arc, ellipseArc, viaStr, r2 };
})(typeof window !== 'undefined' ? window : globalThis);

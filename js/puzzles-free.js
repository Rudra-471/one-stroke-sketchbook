/* Free Draw: original one-stroke shapes with no letters and no fixed start.
 * The player has to work out which dot to begin from (an odd dot, when there are two). */
(function (root) {
  'use strict';
  const OS = (root.OneStroke = root.OneStroke || {});
  const { arc, viaStr, r2 } = OS.geom;
  const deg = Math.PI / 180;
  const pt = (cx, cy, r, a) => [r2(cx + r * Math.cos(a * deg)), r2(cy + r * Math.sin(a * deg))];

  /* Star compass: five-point star with its inner pentagon, inside a circle. */
  function starCompass() {
    const cx = 50, cy = 52, R = 44, r = (R * Math.cos(72 * deg)) / Math.cos(36 * deg);
    const nodes = {}, edges = [];
    for (let k = 0; k < 5; k++) {
      nodes['P' + k] = pt(cx, cy, R, -90 + 72 * k);
      nodes['Q' + k] = pt(cx, cy, r, -54 + 72 * k);
    }
    for (let k = 0; k < 5; k++) {
      const k1 = (k + 1) % 5;
      edges.push(`P${k}-Q${k}`, `Q${k}-Q${k1}`, `Q${k}-P${k1}`);
      edges.push(`P${k}-P${k1} ~${viaStr(arc(cx, cy, R, -90 + 72 * k, -18 + 72 * k, 2))}`);
    }
    return {
      nodes, edges,
      fills: [
        { c: '#dfe8f4', loop: 'P0-P1-P2-P3-P4-P0' },
        { c: '#f9e2b3', loop: 'P0-Q0-P1-Q1-P2-Q2-P3-Q3-P4-Q4-P0' },
        { c: '#f4cfd6', loop: 'Q0-Q1-Q2-Q3-Q4-Q0' },
      ],
    };
  }

  /* Mandala bloom: six double-arc petals around a centre, ringed by a circle. */
  function mandala() {
    const cx = 50, cy = 50, R = 42, nodes = { O: [cx, cy] }, edges = [], fills = [];
    for (let k = 0; k < 6; k++) nodes['P' + k] = pt(cx, cy, R, -90 + 60 * k);
    for (let k = 0; k < 6; k++) {
      const a = (-90 + 60 * k) * deg, mx = cx + (R / 2) * Math.cos(a), my = cy + (R / 2) * Math.sin(a);
      const nx = -Math.sin(a) * 10, ny = Math.cos(a) * 10;
      edges.push(`O-P${k} ~${r2(mx + nx)},${r2(my + ny)}`, `O-P${k} ~${r2(mx - nx)},${r2(my - ny)}`);
      edges.push(`P${k}-P${(k + 1) % 6} ~${viaStr(arc(cx, cy, R, -90 + 60 * k, -30 + 60 * k, 2))}`);
    }
    fills.push({ c: '#f3e6f2', loop: 'P0-P1-P2-P3-P4-P5-P0' });
    for (let k = 0; k < 6; k++) fills.push({ c: k % 2 ? '#f6d5c3' : '#e6c8e2', loop: `O-P${k}-O` });
    return { nodes, edges, fills };
  }

  /* Trefoil charm: three overlapping circles with a triangle joining the inner crossings. */
  function trefoil() {
    const r = 24, centres = [[50, 30], [36, 54.25], [64, 54.25]];
    const gx = 50, gy = (30 + 54.25 * 2) / 3;
    const nodes = {}, edges = [], onCircle = [[], [], []];
    const pairs = [[0, 1], [0, 2], [1, 2]];
    pairs.forEach(([i, j]) => {
      const [x1, y1] = centres[i], [x2, y2] = centres[j];
      const d = Math.hypot(x2 - x1, y2 - y1), a = d / 2, hh = Math.sqrt(r * r - a * a);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ux = -(y2 - y1) / d, uy = (x2 - x1) / d;
      const cands = [[mx + ux * hh, my + uy * hh], [mx - ux * hh, my - uy * hh]];
      cands.sort((p, q) => Math.hypot(p[0] - gx, p[1] - gy) - Math.hypot(q[0] - gx, q[1] - gy));
      const name = `${i + 1}${j + 1}`;
      nodes['I' + name] = [r2(cands[0][0]), r2(cands[0][1])];
      nodes['O' + name] = [r2(cands[1][0]), r2(cands[1][1])];
      [i, j].forEach((c) => onCircle[c].push('I' + name, 'O' + name));
    });
    centres.forEach(([cx, cy], c) => {
      const list = onCircle[c]
        .map((id) => ({ id, a: Math.atan2(nodes[id][1] - cy, nodes[id][0] - cx) / deg }))
        .sort((p, q) => p.a - q.a);
      list.forEach((p, i) => {
        const q = list[(i + 1) % list.length];
        const a1 = q.a > p.a ? q.a : q.a + 360;
        edges.push(`${p.id}-${q.id} ~${viaStr(arc(cx, cy, r, p.a, a1, 2))}`);
      });
    });
    edges.push('I12-I13', 'I13-I23', 'I23-I12');
    return {
      nodes, edges,
      fills: [
        { c: '#f6c9c0', o: 0.7, circle: [50, 30, r] },
        { c: '#c9dff0', o: 0.7, circle: [36, 54.25, r] },
        { c: '#f8e2a6', o: 0.7, circle: [64, 54.25, r] },
        { c: '#fffaf0', o: 0.9, loop: 'I12-I13-I23-I12' },
      ],
    };
  }

  OS.freePuzzles = [
    // ---------------------------------------------------------------- easy
    {
      id: 'cottage', title: 'Little cottage', tag: 'Objects', difficulty: 'easy',
      nodes: { A: [20, 90], B: [80, 90], C: [80, 50], D: [20, 50], E: [50, 18] },
      edges: ['A-B', 'B-C', 'C-D', 'D-A', 'D-E', 'E-C', 'A-C', 'B-D'],
      fills: [{ c: '#f6e5c6', loop: 'A-B-C-D-A' }, { c: '#f3c9bb', loop: 'D-E-C-D' }],
    },
    {
      id: 'paperfish', title: 'Paper fish', tag: 'Animals', difficulty: 'easy',
      nodes: { N: [12, 50], T: [42, 24], B: [42, 76], J: [74, 50], TT: [94, 26], TB: [94, 74] },
      edges: ['N-T ~24,32', 'T-J ~60,32', 'J-B ~60,68', 'B-N ~24,68', 'J-TT', 'TT-TB ~86,50', 'TB-J', 'T-B ~50,50'],
      fills: [{ c: '#d6e6f3', loop: 'N-T-J-B-N' }, { c: '#f9e2b3', loop: 'J-TT-TB-J' }],
    },
    {
      id: 'heart', title: 'Sweetheart', tag: 'Patterns', difficulty: 'easy',
      nodes: { C: [50, 30], L: [28, 14], R: [72, 14], L2: [8, 36], R2: [92, 36], P: [50, 92] },
      edges: ['C-L ~39,15', 'L-L2 ~12,19', 'L2-P ~20,64', 'P-R2 ~80,64', 'R2-R ~88,19', 'R-C ~61,15', 'C-P'],
      fills: [{ c: '#f4c6cf', loop: 'C-L-L2-P-R2-R-C' }],
    },
    {
      id: 'pine', title: 'Winter pine', tag: 'Objects', difficulty: 'easy',
      nodes: {
        A: [50, 12], S1: [44, 2], S2: [56, 2], B: [34, 38], C: [66, 38], D: [20, 66], E: [80, 66],
        F: [43, 66], G: [57, 66], H: [43, 92], I: [57, 92],
      },
      edges: ['A-S1', 'S1-S2 ~50,-5', 'S2-A', 'A-B', 'A-C', 'B-C', 'B-D', 'C-E', 'D-F', 'G-E', 'F-H', 'H-I', 'I-G'],
      fills: [{ c: '#cfe6cf', loop: 'A-B-D-F-H-I-G-E-C-A' }, { c: '#e2c9a6', loop: 'F-H-I-G-F' }, { c: '#f9d77c', loop: 'A-S1-S2-A' }],
    },
    {
      id: 'icecream', title: 'Cherry cone', tag: 'Objects', difficulty: 'easy',
      nodes: { L: [26, 46], R: [74, 46], P: [50, 96], M1: [38, 71], M2: [62, 71], Tp: [50, 10], Ch1: [44, 1], Ch2: [56, 1] },
      edges: [
        'L-R', 'L-M1', 'M1-P', 'R-M2', 'M2-P', 'M1-M2', 'L-M2', 'R-M1', 'L-Tp ~16,30 30,12', 'Tp-R ~70,12 84,30',
        'Tp-Ch1 ~45,6', 'Ch1-Ch2 ~50,-5', 'Ch2-Tp ~55,6',
      ],
      fills: [{ c: '#f4cfd6', loop: 'L-Tp-R-L' }, { c: '#f3d9b1', loop: 'L-R-M2-P-M1-L' }, { c: '#ec8b7e', loop: 'Tp-Ch1-Ch2-Tp' }],
    },
    // ---------------------------------------------------------------- medium
    {
      id: 'swallow', title: 'Swooping swallow', tag: 'Birds', difficulty: 'medium',
      nodes: {
        K: [4, 44], H: [18, 36], Q: [18, 52], N: [32, 44], W1: [40, 4], R: [58, 42], W2: [72, 8], Tm: [80, 52],
        T1: [100, 40], Ti: [88, 58], T2: [98, 72], B: [52, 64],
      },
      edges: [
        'K-H', 'H-N ~26,35', 'N-Q ~25,51', 'Q-K', 'N-W1 ~32,22', 'W1-R ~52,22', 'N-R', 'R-W2 ~62,22', 'W2-Tm ~78,28',
        'R-Tm', 'Tm-T1', 'T1-Ti', 'Ti-T2', 'T2-B ~78,72', 'B-Q ~32,64',
      ],
      fills: [
        { c: '#dfe8f4', loop: 'K-H-N-R-Tm-T1-Ti-T2-B-Q-K' },
        { c: '#c4d5ec', loop: 'N-W1-R-N' }, { c: '#c4d5ec', loop: 'R-W2-Tm-R' },
        { c: '#f3cfc4', loop: 'K-H-N-Q-K' },
      ],
    },
    {
      id: 'car', title: 'Weekend car', tag: 'Vehicles', difficulty: 'medium',
      nodes: {
        B1: [4, 70], w1a: [18, 70], w1c: [28, 80], w1b: [38, 70], w2a: [62, 70], w2c: [72, 80], w2b: [82, 70],
        F1: [96, 70], F2: [96, 52], H: [74, 46], W: [62, 26], R: [32, 26], Q: [18, 46], B2: [4, 50],
      },
      edges: [
        'B1-w1a', 'w1a-w1c ~20.9,77.1', 'w1c-w1b ~35.1,77.1', 'w1b-w2a', 'w2a-w2c ~64.9,77.1', 'w2c-w2b ~79.1,77.1',
        'w2b-F1', 'F1-F2', 'F2-H', 'H-W', 'W-R', 'R-Q', 'Q-B2', 'B2-B1', 'Q-H',
      ],
      fills: [
        { c: '#f4c6b8', loop: 'B1-w1a-w1c-w1b-w2a-w2c-w2b-F1-F2-H-Q-B2-B1' },
        { c: '#dfe8f4', loop: 'Q-R-W-H-Q' },
        { c: '#6d7f84', loop: 'w1a-w1c-w1b-w1a' }, { c: '#6d7f84', loop: 'w2a-w2c-w2b-w2a' },
      ],
    },
    {
      id: 'balloon', title: 'Hot-air balloon', tag: 'Vehicles', difficulty: 'medium',
      nodes: {
        T: [50, 4], L: [16, 36], R: [84, 36], Ml: [37, 38], Mr: [63, 38], BL: [36, 68], BR: [64, 68],
        KL: [40, 82], KR: [60, 82], KBL: [41, 96], KBR: [59, 96],
      },
      edges: [
        'T-L ~24,10', 'L-BL ~22,58', 'T-R ~76,10', 'R-BR ~78,58', 'T-Ml ~39,14', 'Ml-BL ~38,56', 'T-Mr ~61,14',
        'Mr-BR ~62,56', 'L-Ml ~26,39', 'Ml-Mr ~50,40', 'Mr-R ~74,39', 'BL-BR', 'BL-KL', 'BR-KR', 'KR-KBR', 'KBR-KBL',
        'KBL-KL',
      ],
      fills: [
        { c: '#f4c3b6', loop: 'T-L-BL-BR-R-T' },
        { c: '#f9dc9c', loop: 'T-Ml-BL-BR-Mr-T' },
        { c: '#e3c79d', loop: 'KL-KR-KBR-KBL-KL' },
      ],
    },
    {
      id: 'shamrock', title: 'Lucky shamrock', tag: 'Patterns', difficulty: 'medium',
      nodes: {
        C: [50, 48], U1: [38, 26], U2: [62, 26], L1: [24, 36], L2: [26, 60], R1: [76, 36], R2: [74, 60],
        St: [52, 74], S: [44, 98], Lf1: [64, 68], Lf: [82, 70],
      },
      edges: [
        'C-U1 ~42,38', 'U1-U2 ~34,8 66,8', 'U2-C ~58,38', 'C-L1 ~36,40', 'L1-L2 ~6,30 8,64', 'L2-C ~38,56',
        'C-R1 ~64,40', 'R1-R2 ~94,30 92,64', 'R2-C ~62,56', 'C-St ~54,62', 'St-S ~48,88', 'St-Lf1 ~58,69',
        'Lf1-Lf ~74,62', 'Lf-St ~70,78',
      ],
      fills: [
        { c: '#bfe0bf', loop: 'C-U1-U2-C' }, { c: '#bfe0bf', loop: 'C-L1-L2-C' }, { c: '#bfe0bf', loop: 'C-R1-R2-C' },
        { c: '#a9d3a4', loop: 'St-Lf1-Lf-St' },
      ],
    },
    {
      id: 'butterfly', title: 'Garden butterfly', tag: 'Butterflies', difficulty: 'medium',
      nodes: {
        C1: [50, 34], C2: [50, 66], UL: [8, 8], UR: [92, 8], L: [16, 52], Rm: [84, 52], LL: [20, 92], LR: [80, 92],
        A1: [41, 12], A2: [59, 12],
      },
      edges: [
        'C1-UL ~30,12', 'UL-L ~2,30', 'L-C1 ~34,46', 'C2-L ~32,58', 'L-LL ~8,78', 'LL-C2 ~40,88', 'C1-UR ~70,12',
        'UR-Rm ~98,30', 'Rm-C1 ~66,46', 'C2-Rm ~68,58', 'Rm-LR ~92,78', 'LR-C2 ~60,88', 'C1-C2', 'C1-A1 ~44,24',
        'A1-A2 ~50,3', 'A2-C1 ~56,24',
      ],
      fills: [
        { c: '#f4cbd9', loop: 'C1-UL-L-C1' }, { c: '#f4cbd9', loop: 'C1-UR-Rm-C1' },
        { c: '#f9dfa8', loop: 'C2-L-LL-C2' }, { c: '#f9dfa8', loop: 'C2-Rm-LR-C2' },
        { c: '#d8cbe8', loop: 'C1-A1-A2-C1' },
      ],
    },
    {
      id: 'dragonfly', title: 'Pond dragonfly', tag: 'Animals', difficulty: 'medium',
      nodes: {
        B0: [50, 20], Ha: [43, 9], Hb: [57, 9], B1: [50, 30], B2: [50, 42], T1: [50, 60], T2: [50, 78], B3: [50, 98],
        UL1: [8, 14], UL2: [8, 30], UR1: [92, 14], UR2: [92, 30], LL1: [12, 46], LL2: [20, 60], LR1: [88, 46], LR2: [80, 60],
      },
      edges: [
        'B0-Ha ~43,17', 'Ha-Hb ~50,2', 'Hb-B0 ~57,17', 'B0-B1', 'B1-B2', 'B2-T1', 'T1-T2', 'T2-B3',
        'B1-UL1 ~28,14', 'UL1-UL2 ~2,22', 'UL2-B1 ~30,34', 'B1-UR1 ~72,14', 'UR1-UR2 ~98,22', 'UR2-B1 ~70,34',
        'B2-LL1 ~30,40', 'LL1-LL2 ~8,56', 'LL2-B2 ~36,54', 'B2-LR1 ~70,40', 'LR1-LR2 ~92,56', 'LR2-B2 ~64,54',
      ],
      fills: [
        { c: '#d3e9f1', loop: 'B1-UL1-UL2-B1' }, { c: '#d3e9f1', loop: 'B1-UR1-UR2-B1' },
        { c: '#e0eff4', loop: 'B2-LL1-LL2-B2' }, { c: '#e0eff4', loop: 'B2-LR1-LR2-B2' },
        { c: '#b9d8c6', loop: 'B0-Ha-Hb-B0' },
      ],
    },
    Object.assign({ id: 'trefoil', title: 'Trefoil charm', tag: 'Patterns', difficulty: 'medium' }, trefoil()),
    // ---------------------------------------------------------------- hard
    Object.assign({ id: 'mandala', title: 'Mandala bloom', tag: 'Patterns', difficulty: 'hard' }, mandala()),
    Object.assign({ id: 'star', title: 'Star compass', tag: 'Patterns', difficulty: 'hard' }, starCompass()),
    {
      id: 'turtle', title: 'Wandering turtle', tag: 'Animals', difficulty: 'hard',
      nodes: {
        S1: [18, 62], A: [30, 36], B: [50, 26], C: [70, 36], S2: [82, 62], P1: [36, 62], P2: [64, 62], X1: [40, 44],
        X2: [60, 44], Hd1: [90, 46], Hd2: [100, 58], L1: [66, 76], L2: [78, 76], L3: [22, 76], L4: [34, 76],
        Ta: [5, 60], Tb: [10, 68],
      },
      edges: [
        'S1-A ~22,46', 'A-B ~39,28', 'B-C ~61,28', 'C-S2 ~78,46', 'S1-P1', 'P1-P2', 'P2-S2', 'P1-X1', 'X1-B', 'B-X2',
        'X2-P2', 'S2-Hd1 ~84,50', 'Hd1-Hd2 ~98,48', 'Hd2-S2 ~90,64', 'P2-L1', 'L1-L2 ~72,82', 'L2-S2', 'S1-L3',
        'L3-L4 ~28,82', 'L4-P1', 'S1-Ta ~11,59', 'Ta-Tb', 'Tb-S1 ~14,67',
      ],
      fills: [
        { c: '#e9dcb8', loop: 'S2-Hd1-Hd2-S2' }, { c: '#e9dcb8', loop: 'P2-L1-L2-S2-P2' },
        { c: '#e9dcb8', loop: 'S1-L3-L4-P1-S1' }, { c: '#e9dcb8', loop: 'S1-Ta-Tb-S1' },
        { c: '#bfe0c4', loop: 'S1-A-B-C-S2-P2-P1-S1' }, { c: '#9fcda8', loop: 'P1-X1-B-X2-P2-P1' },
      ],
    },
    {
      id: 'jet', title: 'Jumbo jet', tag: 'Vehicles', difficulty: 'hard',
      nodes: {
        N: [50, 2], WL: [44, 36], WR: [56, 36], WL2: [44, 54], WR2: [56, 54], TL: [46, 80], TR: [54, 80], E: [50, 96],
        TLt: [32, 94], TRt: [68, 94], LT: [4, 58], LT2: [6, 64], RT: [96, 58], RT2: [94, 64], EL: [26, 46], ER: [74, 46],
        Ea: [21, 37], Eb: [29, 35], Ea2: [79, 37], Eb2: [71, 35],
      },
      edges: [
        'N-WL ~43,14', 'N-WR ~57,14', 'WL-WL2', 'WR-WR2', 'WL2-TL', 'WR2-TR', 'TL-TLt', 'TLt-E', 'E-TRt', 'TRt-TR',
        'WL-EL', 'EL-LT', 'LT-LT2', 'LT2-WL2', 'WR-ER', 'ER-RT', 'RT-RT2', 'RT2-WR2', 'WL-WR ~50,31', 'WL2-WR2',
        'TL-TR', 'EL-Ea ~22,43', 'Ea-Eb ~24,33', 'Eb-EL ~29,41', 'ER-Ea2 ~78,43', 'Ea2-Eb2 ~76,33', 'Eb2-ER ~71,41',
      ],
      fills: [
        { c: '#c8d6ea', loop: 'WL-EL-LT-LT2-WL2-WL' }, { c: '#c8d6ea', loop: 'WR-ER-RT-RT2-WR2-WR' },
        { c: '#c8d6ea', loop: 'TL-TLt-E-TRt-TR-TL' },
        { c: '#e8edf3', loop: 'N-WL-WL2-TL-TR-WR2-WR-N' }, { c: '#9cc0dc', loop: 'N-WL-WR-N' },
        { c: '#f3d3b0', loop: 'EL-Ea-Eb-EL' }, { c: '#f3d3b0', loop: 'ER-Ea2-Eb2-ER' },
      ],
    },
    {
      id: 'robot', title: 'Tin robot', tag: 'Objects', difficulty: 'hard',
      nodes: {
        A: [26, 14], M: [50, 14], B: [74, 14], E1: [26, 30], E2: [74, 30], D: [26, 46], C: [74, 46], N1: [42, 46],
        N2: [58, 46], K1: [45, 4], K2: [55, 4], F1: [40, 30], F2: [60, 30], Ea: [35, 22], Eb: [45, 22], Ec: [55, 22],
        Ed: [65, 22], N3: [42, 54], N4: [58, 54], P: [14, 54], Q: [86, 54], P2: [14, 70], Q2: [86, 70], S: [14, 96],
        R: [86, 96], L1: [26, 96], L2: [42, 96], L3: [58, 96], L4: [74, 96], La: [26, 110], Lb: [42, 110],
        Lc: [58, 110], Ld: [74, 110], Ar1: [96, 64], Ar2: [100, 86], Ar3: [92, 88], Al1: [4, 64], Al2: [0, 86], Al3: [8, 88],
      },
      edges: [
        'A-M', 'M-B', 'B-E2', 'E2-C', 'C-N2', 'N1-D', 'D-E1', 'E1-A',
        'M-K1 ~46,9', 'K1-K2 ~50,-1', 'K2-M ~54,9',
        'E1-F1', 'F1-F2', 'F2-E2',
        'F1-Ea ~35.5,27', 'Ea-Eb ~40,17', 'Eb-F1 ~44.5,27', 'F2-Ec ~55.5,27', 'Ec-Ed ~60,17', 'Ed-F2 ~64.5,27',
        'N1-N3', 'N2-N4', 'N3-P', 'P-P2', 'P2-S', 'S-L1', 'L1-La', 'La-Lb', 'Lb-L2', 'L2-L3', 'L3-Lc', 'Lc-Ld',
        'Ld-L4', 'L4-R', 'R-Q2', 'Q2-Q', 'Q-N4',
        'Q2-Ar1 ~93,64', 'Ar1-Ar2', 'Ar2-Ar3 ~97,90', 'Ar3-Q2', 'P2-Al1 ~7,64', 'Al1-Al2', 'Al2-Al3 ~3,90', 'Al3-P2',
      ],
      fills: [
        { c: '#dbe3e8', loop: 'A-M-B-E2-C-N2-N4-Q-Q2-R-L4-Ld-Lc-L3-L2-Lb-La-L1-S-P2-P-N3-N1-D-E1-A' },
        { c: '#c3cfd8', loop: 'Q2-Ar1-Ar2-Ar3-Q2' }, { c: '#c3cfd8', loop: 'P2-Al1-Al2-Al3-P2' },
        { c: '#f9d77c', loop: 'F1-Ea-Eb-F1' }, { c: '#f9d77c', loop: 'F2-Ec-Ed-F2' },
        { c: '#f4b7a8', loop: 'M-K1-K2-M' },
      ],
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);

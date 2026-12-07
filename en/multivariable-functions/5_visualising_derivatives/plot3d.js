// plot3d.js – Funktionen in zwei Variablen: 3D-Schrägansicht und Draufsicht mit Höhenlinien.
//
// 3D: feste Parallelprojektion (Azimut/Elevation je Funktion), Fläche als schattiertes Gitter,
//     von hinten nach vorn gezeichnet (Maler-Algorithmus); Höhenlinien je Zelle, damit die
//     Verdeckung stimmt. Fläche, Achsen und Höhenlinien werden je Funktion einmal in einen
//     Zwischenspeicher gezeichnet; pro Bild kommen nur Figur, Schatten, Kurven und Pfeile dazu.
// Draufsicht: helle Farbfläche nach Höhe, Höhenlinien mit Beschriftung, Figur als Symbol mit
//     deutlichem Blickpfeil.

(function () {
  const D = () => window.DV_DRAW;
  const C = () => window.DV_CONTOURS;
  const N_SURF = 64;       // Zellen je Richtung (fein genug für glatte Höhenlinien und Schattierung)
  const GRID_EVERY = 4;    // jede 4. Zellkante als Gitterlinie → 16 Felder je Richtung

  // ------------------------------------------------------------------ 3D-Projektion
  function makeProjection(fn, W, H) {
    const az = (fn.view ? fn.view.az : -30) * Math.PI / 180;
    const el = (fn.view ? fn.view.el : 30) * Math.PI / 180;
    const [[a0, a1], [b0, b1]] = fn.domain;
    const [z0, z1] = fn.zRange;
    const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    const HZ = fn.zScale || 1;   // Höhe des Würfels in Weltkoordinaten (Grundfläche −1 … 1)

    const world = (a, b, z) => [
      -1 + 2 * (a - a0) / (a1 - a0),
      -1 + 2 * (b - b0) / (b1 - b0),
      HZ * (z - z0) / (z1 - z0)
    ];
    // Bildschirm: sx nach rechts, sy nach oben, c = Nähe zum Betrachter (größer = näher)
    const rot = (u, v, Z) => {
      const xr = u * ca - v * sa;
      const yr = u * sa + v * ca;
      return [xr, yr * se + Z * ce, -yr * ce + Z * se];
    };

    const pad = { l: 92, r: 50, t: 40, b: 78 };
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const u of [-1, 1]) for (const v of [-1, 1]) for (const Z of [0, HZ]) {
      const [sx, sy] = rot(u, v, Z);
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    }
    const s = Math.min((W - pad.l - pad.r) / (maxX - minX), (H - pad.t - pad.b) / (maxY - minY));
    const ox = pad.l + ((W - pad.l - pad.r) - s * (maxX - minX)) / 2 - s * minX;
    const oy = pad.t + ((H - pad.t - pad.b) - s * (maxY - minY)) / 2 + s * maxY;

    const fromWorld = (u, v, Z) => {
      const [sx, sy, c] = rot(u, v, Z);
      return [ox + s * sx, oy - s * sy, c];
    };
    const toScreen = (a, b, z) => {
      const [u, v, Z] = world(a, b, z);
      return fromWorld(u, v, Z);
    };
    // Waagerechte Achsenrichtung k im Raum der Ansicht: [nach rechts, vom Betrachter weg]
    const heading = k => {
      const [u, v] = k === 0 ? [1, 0] : [0, 1];
      return [u * ca - v * sa, u * sa + v * ca];
    };
    return { toScreen, fromWorld, world, heading, a0, a1, b0, b1, z0, z1, HZ };
  }

  function buildSurfaceCache(fn, W, H, dpr, T) {
    const P = makeProjection(fn, W, H);
    const { COLORS, colormap, rgb, niceTicks, fmtPos, background } = D();
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    background(ctx, W, H);

    const { a0, a1, b0, b1, z0, z1 } = P;
    const at = niceTicks(a0, a1, 6), bt = niceTicks(b0, b1, 6), zt = niceTicks(z0, z1, 5);

    // Grundebene
    const corner = (a, b) => P.toScreen(a, b, z0);
    ctx.fillStyle = "rgba(226, 232, 240, 0.65)";
    ctx.beginPath();
    [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].forEach(([a, b], k) => {
      const [x, y] = corner(a, b);
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(170, 182, 198, 0.55)";
    ctx.lineWidth = 1;
    for (const a of at) line(ctx, corner(a, b0), corner(a, b1));
    for (const b of bt) line(ctx, corner(a0, b), corner(a1, b));

    // Ecken der Grundfläche: vordere Kanten für die Achsenbeschriftung, linke Ecke für die z-Achse
    const cornersAB = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    const leftCorner = cornersAB.reduce((best, c) => corner(...c)[0] < corner(...best)[0] ? c : best);
    const zBottom = P.toScreen(leftCorner[0], leftCorner[1], z0);
    const zTop = P.toScreen(leftCorner[0], leftCorner[1], z1);
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    line(ctx, zBottom, zTop);
    ctx.strokeStyle = "rgba(170, 182, 198, 0.35)";
    ctx.lineWidth = 1;
    // dezente Höhen-Hilfslinien an den beiden hinteren Wänden (durch die hinterste Ecke F)
    const F = cornersAB.reduce((best, c) => corner(...c)[2] < corner(...best)[2] ? c : best);
    const nbA = [F[0] === a0 ? a1 : a0, F[1]], nbB = [F[0], F[1] === b0 ? b1 : b0];
    for (const z of zt) {
      const pf = P.toScreen(F[0], F[1], z);
      line(ctx, P.toScreen(nbA[0], nbA[1], z), pf);
      line(ctx, pf, P.toScreen(nbB[0], nbB[1], z));
    }
    for (const c of [F, nbA, nbB]) line(ctx, P.toScreen(c[0], c[1], z0), P.toScreen(c[0], c[1], z1));

    // Fläche
    const cells = [];
    const as = [], bs = [];
    for (let k = 0; k <= N_SURF; k++) { as.push(a0 + (a1 - a0) * k / N_SURF); bs.push(b0 + (b1 - b0) * k / N_SURF); }
    const vals = as.map(a => bs.map(b => fn.f([a, b])));
    const light = normalize([-0.45, -0.55, 0.75]);
    for (let i = 0; i < N_SURF; i++) {
      for (let j = 0; j < N_SURF; j++) {
        const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => P.toScreen(as[p], bs[q], clampZ(vals[p][q], z0, z1)));
        const w00 = P.world(as[i], bs[j], vals[i][j]);
        const w10 = P.world(as[i + 1], bs[j], vals[i + 1][j]);
        const w01 = P.world(as[i], bs[j + 1], vals[i][j + 1]);
        let n = normalize(cross(sub(w10, w00), sub(w01, w00)));
        if (n[2] < 0) n = n.map(c => -c);
        const shade = 0.80 + 0.20 * Math.max(0, dot(n, light));
        const mean = (vals[i][j] + vals[i + 1][j] + vals[i + 1][j + 1] + vals[i][j + 1]) / 4;
        cells.push({ i, j, pts, depth: (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4, color: rgb(colormap((mean - z0) / (z1 - z0)), shade) });
      }
    }
    cells.sort((p, q) => p.depth - q.depth);
    const levels = fn.levels || [];
    const hl = fn.highlight ? fn.highlight.level : null;
    for (const cell of cells) {
      const { i, j, pts } = cell;
      ctx.fillStyle = cell.color;
      ctx.strokeStyle = cell.color;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      pts.forEach(([x, y], k) => { if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // feines Gitternetz für den räumlichen Eindruck, Rand der Fläche etwas kräftiger
      ctx.strokeStyle = "rgba(32, 36, 42, 0.09)";
      ctx.lineWidth = 0.7;
      if (i % GRID_EVERY === 0 && i > 0) line(ctx, pts[0], pts[3]);
      if (j % GRID_EVERY === 0 && j > 0) line(ctx, pts[0], pts[1]);
      ctx.strokeStyle = "rgba(32, 36, 42, 0.32)";
      ctx.lineWidth = 1.1;
      if (i === 0) line(ctx, pts[0], pts[3]);
      if (j === 0) line(ctx, pts[0], pts[1]);
      if (i === N_SURF - 1) line(ctx, pts[1], pts[2]);
      if (j === N_SURF - 1) line(ctx, pts[3], pts[2]);
      // Höhenlinien dieser Zelle
      const v = [vals[i][j], vals[i + 1][j], vals[i + 1][j + 1], vals[i][j + 1]];
      const drawLevel = (level, color, width) => {
        for (const [p, q] of C().cellSegments(v[0], v[1], v[2], v[3], level)) {
          const A = P.toScreen(as[i] + p[0] * (as[i + 1] - as[i]), bs[j] + p[1] * (bs[j + 1] - bs[j]), level);
          const B = P.toScreen(as[i] + q[0] * (as[i + 1] - as[i]), bs[j] + q[1] * (bs[j + 1] - bs[j]), level);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          line(ctx, A, B);
        }
      };
      for (const level of levels) drawLevel(level, COLORS.contour, 1.1);
      if (hl !== null) drawLevel(hl, COLORS.highlight, 2);
    }

    // Achsenbeschriftung an den vorderen Kanten
    const center = P.toScreen((a0 + a1) / 2, (b0 + b1) / 2, z0);
    const bFront = P.toScreen(a0, b0, z0)[2] + P.toScreen(a1, b0, z0)[2] > P.toScreen(a0, b1, z0)[2] + P.toScreen(a1, b1, z0)[2] ? b0 : b1;
    const aFront = P.toScreen(a0, b0, z0)[2] + P.toScreen(a0, b1, z0)[2] > P.toScreen(a1, b0, z0)[2] + P.toScreen(a1, b1, z0)[2] ? a0 : a1;
    ctx.font = "13px Arial";
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const outward = (pt, dist) => {
      const dx = pt[0] - center[0], dy = pt[1] - center[1];
      const n = Math.hypot(dx, dy) || 1;
      return [pt[0] + dx / n * dist, pt[1] + dy / n * dist];
    };
    const edgeOut = (p, q, dist) => {
      // senkrecht zur Kante, vom Mittelpunkt weg
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      let nx = -(q[1] - p[1]), ny = q[0] - p[0];
      const n = Math.hypot(nx, ny) || 1;
      nx /= n; ny /= n;
      if (nx * (mx - center[0]) + ny * (my - center[1]) < 0) { nx = -nx; ny = -ny; }
      return [nx * dist, ny * dist];
    };
    const [anx, any] = edgeOut(P.toScreen(a0, bFront, z0), P.toScreen(a1, bFront, z0), 18);
    for (const a of at) { const [x, y] = P.toScreen(a, bFront, z0); ctx.fillText(fmtPos(a), x + anx, y + any); }
    const [bnx, bny] = edgeOut(P.toScreen(aFront, b0, z0), P.toScreen(aFront, b1, z0), 18);
    for (const b of bt) { if (Math.abs(b - bFront) < 1e-9) continue; const [x, y] = P.toScreen(aFront, b, z0); ctx.fillText(fmtPos(b), x + bnx, y + bny); }
    ctx.textAlign = "right";
    for (const z of zt) { const [x, y] = P.toScreen(leftCorner[0], leftCorner[1], z); ctx.fillText(fmtPos(z), x - 8, y); }

    ctx.font = "bold 14px Arial";
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "center";
    const am = P.toScreen((a0 + a1) / 2, bFront, z0);
    ctx.fillText(T.axes[0], am[0] + anx * 2.6, am[1] + any * 2.6);
    const bm = P.toScreen(aFront, (b0 + b1) / 2, z0);
    ctx.fillText(T.axes[1], bm[0] + bnx * 2.6, bm[1] + bny * 2.6);
    ctx.textAlign = "left";
    ctx.fillText(T.axes[2], zTop[0] - 8, zTop[1] - 14);

    return { canvas: cv, P, bFront, aFront };
  }

  // ------------------------------------------------------------------ 3D: Bild pro Frame
  function draw3D(ctx, W, H, s, T, cache) {
    const fn = s.fn;
    const { COLORS, arrow, haloText, fmtPos } = D();
    const P = cache.P;
    ctx.drawImage(cache.canvas, 0, 0, W, H);

    const i = s.i, j = s.j;
    const range = k => fn.domain[k][1] - fn.domain[k][0];
    const unit = k => (k === 0 ? [1, 0] : [0, 1]);
    const at = (p, k, t) => { const q = p.slice(); q[k] += t; return q; };
    const surf = p => P.toScreen(p[0], p[1], clampZ(fn.f(p), P.z0, P.z1));
    const base = p => P.toScreen(p[0], p[1], P.z0);

    const pos = s.pos;
    const sh = s.order === 2 ? s.shadow : null;

    // Lot von der Grundebene zur Fläche (zeigt die Steuerung in der x1-x2-Ebene)
    const drop = (p, color) => {
      const B = base(p), S = surf(p);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      line(ctx, B, S);
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(B[0], B[1], 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.restore();
    };
    drop(pos, "rgba(109, 75, 216, 0.75)");
    if (sh) drop(sh, "rgba(109, 75, 216, 0.38)");

    // Schnittkurven in Steigungsrichtung i
    const section = (p, color, width, dash) => {
      const k = i, [lo, hi] = fn.domain[k];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      ctx.beginPath();
      for (let n = 0; n <= 100; n++) {
        const q = p.slice(); q[k] = lo + (hi - lo) * n / 100;
        const [x, y] = surf(q);
        if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };
    const showSlope = s.order > 0;     // Modus Funktionswert: ohne Schnittkurve, Tangente, Blickpfeil
    if (sh && i !== j) section(sh, "rgba(109, 75, 216, 0.45)", 2.6, [7, 5]);
    if (showSlope) section(pos, "rgba(109, 75, 216, 0.85)", 3);

    // Verschiebung des Schattens in Richtung j: auf der Grundebene und auf der Fläche
    if (sh) {
      ctx.save();
      ctx.strokeStyle = "rgba(196, 119, 43, 0.85)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      for (let n = 0; n <= 30; n++) {
        const q = at(pos, j, (sh[j] - pos[j]) * n / 30);
        const [x, y] = surf(q);
        if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      const B0 = base(pos), B1 = base(sh);
      arrow(ctx, B0[0], B0[1], B1[0], B1[1], COLORS.shadowDir, 3.2, { head: 11, halo: true });
      const d = sh[j] - pos[j];
      haloText(ctx, `${T.shadow}: ${fn.varsPlain[j]} ${d >= 0 ? "+" : "−"} ${fmtPos(Math.abs(d))}`,
        (B0[0] + B1[0]) / 2 + 10, (B0[1] + B1[1]) / 2 + 22, COLORS.shadowDir, "bold 14px Arial", "left");
    }

    // Tangenten in Richtung i
    const tangent = (p, color, width) => {
      const L = 0.2 * range(i);
      const m = fn.d1[i](p);
      const z = fn.f(p);
      const A = P.toScreen(...at(p, i, -L).slice(0, 2), z - m * L);
      const B = P.toScreen(...at(p, i, L).slice(0, 2), z + m * L);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash([8, 7]);
      line(ctx, A, B);
      ctx.restore();
    };
    const screenDir = p => {
      const L = 0.05 * range(i);
      const m = fn.d1[i](p);
      const A = surf(p);
      const B = P.toScreen(...at(p, i, L).slice(0, 2), fn.f(p) + m * L);
      const n = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      return [(B[0] - A[0]) / n, (B[1] - A[1]) / n];
    };
    // Die Figur blickt in Richtung i: Blick im Raum (für Profil/Rücken/Gesicht) und als
    // Bildschirmrichtung der waagerechten Achse i (für den Zeigearm).
    const [hx, hz] = P.heading(i);
    const o0 = P.fromWorld(0, 0, 0), o1 = i === 0 ? P.fromWorld(1, 0, 0) : P.fromWorld(0, 1, 0);
    const walker = (p, ghost) => {
      const [dx, dy] = screenDir(p);
      const flip = hx < 0;
      const [x, y] = surf(p);
      const gx = o1[0] - o0[0], gy = o1[1] - o0[1];
      window.DV_FIGURE.drawFigure(ctx, {
        x, y, flip, boardAngle: Math.atan2(dy, flip ? -dx : dx), upright: true,
        facing: [Math.abs(hx), hz], gaze: [flip ? -gx : gx, gy],
        scale: 0.85, phase: s.phase, moving: s.moving && !ghost, ghost
      });
    };

    if (sh) { tangent(sh, COLORS.tangentPale, 2.2); walker(sh, true); }
    if (showSlope) {
      tangent(pos, COLORS.tangent, 2.4);
      const [dx, dy] = screenDir(pos);
      const [px, py] = surf(pos);
      arrow(ctx, px, py, px + dx * 44, py + dy * 44, COLORS.figure, 4, { head: 13, halo: true });
    }
    walker(pos, false);

    drawCompass(ctx, W, H, s, T, P);
    drawBadge2(ctx, s, T, 16, 14);
    return { pick: () => null };
  }

  // Richtungskompass: Achsenrichtungen der Grundebene, violett = Steigung, orange = Schatten.
  function drawCompass(ctx, W, H, s, T, P) {
    const { COLORS, arrow, haloText, panelBox } = D();
    const fn = s.fn;
    const bw = 170, bh = 138, bx = W - bw - 12, by = H - bh - 12;
    panelBox(ctx, bx, by, bw, bh);
    const cx = bx + 70, cy = by + 78, len = 46;
    const origin = P.fromWorld(0, 0, 0);
    const dirs = [P.fromWorld(1, 0, 0), P.fromWorld(0, 1, 0)].map(q => {
      const dx = q[0] - origin[0], dy = q[1] - origin[1], n = Math.hypot(dx, dy);
      return [dx / n, dy / n];
    });
    ctx.font = "bold 13px Arial";
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "left";
    ctx.fillText(T.directions, bx + 12, by + 20);
    for (let k = 0; k < 2; k++) {
      const [dx, dy] = dirs[k];
      arrow(ctx, cx, cy, cx + dx * len, cy + dy * len, "#9aa3af", 1.6, { head: 8 });
      haloText(ctx, fn.varsPlain[k], cx + dx * (len + 14), cy + dy * (len + 14) + 5, COLORS.muted, "13px Arial", "center");
    }
    const [ix, iy] = dirs[s.i];
    if (s.order > 0) arrow(ctx, cx, cy, cx + ix * len, cy + iy * len, COLORS.figure, 4, { head: 11 });
    if (s.order === 2) {
      const [jx, jy] = dirs[s.j];
      // bei gleicher Richtung leicht parallel versetzt
      const off = s.i === s.j ? 7 : 0;
      const ox = -jy * off, oy = jx * off;
      arrow(ctx, cx + ox, cy + oy, cx + ox + jx * len * 0.85, cy + oy + jy * len * 0.85, COLORS.shadowDir, 3.4, { head: 10 });
    }
  }

  // Werte-Badge für zwei Variablen (3D und Draufsicht)
  function drawBadge2(ctx, s, T, x, y) {
    const { COLORS, fmt, panelBox } = D();
    const fn = s.fn;
    const v = fn.varsPlain[s.i];
    const m = fn.d1[s.i](s.pos);
    if (s.order === 0) {
      panelBox(ctx, x, y, 300, 72);
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.ink;
      ctx.font = "bold 17px Arial";
      ctx.fillText(T.value, x + 16, y + 30);
      ctx.fillStyle = COLORS.figure;
      ctx.font = "16px Arial";
      ctx.fillText(fmt(fn.f(s.pos)), x + 16, y + 56);
      return;
    }
    if (s.order === 2) {
      const ms = fn.d1[s.i](s.shadow);
      const diff = ms - m;
      panelBox(ctx, x, y, 300, 104);
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.ink;
      ctx.font = "bold 15px Arial";
      ctx.fillText(`${T.slopeIn} ${v}`, x + 16, y + 24);
      ctx.font = "14px Arial";
      ctx.fillStyle = COLORS.tangent;
      ctx.fillText(`${T.figure}: ${fmt(m)}`, x + 16, y + 48);
      ctx.fillStyle = "rgba(200, 71, 71, 0.75)";
      ctx.fillText(`${T.shadow}: ${fmt(ms)}`, x + 150, y + 48);
      ctx.fillStyle = COLORS.ink;
      ctx.font = "bold 14px Arial";
      ctx.fillText(Math.abs(diff) < 1e-9 ? T.equal : diff > 0 ? T.larger : T.smaller, x + 16, y + 76);
      ctx.font = "13px Arial";
      ctx.fillStyle = COLORS.shadowDir;
      ctx.fillText(`${T.shadowShifted} ${fn.varsPlain[s.j]}`, x + 16, y + 96);
      return;
    }
    let word = Math.abs(m) < 1e-9 ? T.flatExact : T.flat, color = COLORS.figure;
    if (Math.abs(m) >= 0.005) { word = m > 0 ? T.rises : T.falls; color = m > 0 ? COLORS.up : COLORS.down; }
    panelBox(ctx, x, y, 300, 72);
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.font = "bold 18px Arial";
    ctx.fillText(`${T.inDir} ${v}: ${word}`, x + 16, y + 30);
    ctx.fillStyle = COLORS.ink;
    ctx.font = "15px Arial";
    ctx.fillText(`${T.slope} ${fmt(m)}`, x + 16, y + 56);
  }

  // ------------------------------------------------------------------ Draufsicht
  function topLayout(fn, W, H) {
    const pad = { l: 74, r: 96, t: 28, b: 58 };
    const [[a0, a1], [b0, b1]] = fn.domain;
    const mapA = a => pad.l + (a - a0) / (a1 - a0) * (W - pad.l - pad.r);
    const mapB = b => H - pad.b - (b - b0) / (b1 - b0) * (H - pad.t - pad.b);
    const invA = x => a0 + (x - pad.l) / (W - pad.l - pad.r) * (a1 - a0);
    const invB = y => b0 + (H - pad.b - y) / (H - pad.t - pad.b) * (b1 - b0);
    return { pad, a0, a1, b0, b1, mapA, mapB, invA, invB };
  }

  function buildTopCache(fn, W, H, dpr, T) {
    const L = topLayout(fn, W, H);
    const { COLORS, colormap, niceTicks, fmtPos, background } = D();
    const [z0, z1] = fn.zRange;
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    background(ctx, W, H);

    // Farbfläche (pixelweise, in Gerätepixeln)
    const x0 = Math.round(L.mapA(L.a0) * dpr), x1 = Math.round(L.mapA(L.a1) * dpr);
    const y0 = Math.round(L.mapB(L.b1) * dpr), y1 = Math.round(L.mapB(L.b0) * dpr);
    const img = ctx.createImageData(x1 - x0, y1 - y0);
    for (let py = 0; py < y1 - y0; py++) {
      const b = L.invB((y0 + py + 0.5) / dpr);
      for (let px = 0; px < x1 - x0; px++) {
        const a = L.invA((x0 + px + 0.5) / dpr);
        const c = colormap((fn.f([a, b]) - z0) / (z1 - z0));
        const k = 4 * (py * (x1 - x0) + px);
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, x0, y0);

    // Gitter und Achsen
    const at = niceTicks(L.a0, L.a1, 8), bt = niceTicks(L.b0, L.b1, 8);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1;
    for (const a of at) line(ctx, [L.mapA(a), L.mapB(L.b0)], [L.mapA(a), L.mapB(L.b1)]);
    for (const b of bt) line(ctx, [L.mapA(L.a0), L.mapB(b)], [L.mapA(L.a1), L.mapB(b)]);
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(L.mapA(L.a0), L.mapB(L.b1), L.mapA(L.a1) - L.mapA(L.a0), L.mapB(L.b0) - L.mapB(L.b1));

    ctx.fillStyle = COLORS.muted;
    ctx.font = "13px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const a of at) ctx.fillText(fmtPos(a), L.mapA(a), L.mapB(L.b0) + 6);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const b of bt) ctx.fillText(fmtPos(b), L.mapA(L.a0) - 8, L.mapB(b));
    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(T.axes[0], L.mapA(L.a1), H - 10);
    ctx.save();
    ctx.translate(18, L.mapB(L.b1));
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(T.axes[1], 0, 0);
    ctx.restore();

    // Höhenlinien
    const NG = 140;
    const as = [], bs = [];
    for (let k = 0; k <= NG; k++) { as.push(L.a0 + (L.a1 - L.a0) * k / NG); bs.push(L.b0 + (L.b1 - L.b0) * k / NG); }
    const vals = as.map(a => bs.map(b => fn.f([a, b])));
    const labelSpots = [];
    const drawLevel = (level, color, width, label) => {
      const segs = C().gridContour(vals, as, bs, level);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const [p, q] of segs) { ctx.moveTo(L.mapA(p[0]), L.mapB(p[1])); ctx.lineTo(L.mapA(q[0]), L.mapB(q[1])); }
      ctx.stroke();
      if (segs.length && label) {
        // Beschriftung an einer Stelle der Linie, die möglichst weit von anderen Beschriftungen entfernt ist
        let best = null, bestScore = -Infinity;
        for (let k = 0; k < segs.length; k += 3) {
          const mx = L.mapA((segs[k][0][0] + segs[k][1][0]) / 2), my = L.mapB((segs[k][0][1] + segs[k][1][1]) / 2);
          const edge = Math.min(mx - L.mapA(L.a0), L.mapA(L.a1) - mx, my - L.mapB(L.b1), L.mapB(L.b0) - my);
          if (edge < 30) continue;
          const near = labelSpots.reduce((d, q) => Math.min(d, Math.hypot(q[0] - mx, q[1] - my)), 400);
          const startDist = Math.hypot(mx - L.mapA(fn.start[0]), my - L.mapB(fn.start[1]));
          const score = Math.min(near, 160) + 0.15 * edge - (startDist < 140 ? 400 : 0);
          if (score > bestScore) { bestScore = score; best = [mx, my]; }
        }
        if (best) { labelSpots.push(best); D().haloText(ctx, label, best[0], best[1] + 4, color === COLORS.highlight ? COLORS.highlight : "#4a5260", "12px Arial", "center"); }
      }
    };
    for (const level of fn.levels || []) drawLevel(level, COLORS.contourTop, 1.2, fmtPos(level));
    if (fn.highlight) drawLevel(fn.highlight.level, COLORS.highlight, 2.4, fn.highlight.label);

    // Farbskala
    const sx = W - L.pad.r + 30, sy0 = L.mapB(L.b1), sy1 = L.mapB(L.b0);
    for (let y = sy0; y < sy1; y++) {
      ctx.fillStyle = D().rgb(colormap(1 - (y - sy0) / (sy1 - sy0)));
      ctx.fillRect(sx, y, 16, 1.5);
    }
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy0, 16, sy1 - sy0);
    ctx.fillStyle = COLORS.muted;
    ctx.font = "12px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const z of niceTicks(z0, z1, 5)) {
      const y = sy1 - (z - z0) / (z1 - z0) * (sy1 - sy0);
      ctx.fillText(fmtPos(z), sx + 22, y);
    }
    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    // über der Farbskala, damit die letzte Teilstrich-Zahl der waagerechten Achse frei bleibt
    ctx.fillText(T.axes[2], Math.min(sx + 8, W - ctx.measureText(T.axes[2]).width / 2 - 4), sy0 - 3);

    return { canvas: cv, L };
  }

  function drawTop(ctx, W, H, s, T, cache) {
    const fn = s.fn;
    const L = cache.L;
    const { COLORS, arrow, haloText, fmtPos } = D();
    ctx.drawImage(cache.canvas, 0, 0, W, H);
    const P = p => [L.mapA(p[0]), L.mapB(p[1])];
    const i = s.i, j = s.j;
    const pos = s.pos, sh = s.order === 2 ? s.shadow : null;
    const dirPx = k => (k === 0 ? [1, 0] : [0, -1]);

    // Spur in Steigungsrichtung durch die Figur (entspricht der violetten Schnittkurve in 3D)
    const showSlope = s.order > 0;
    ctx.save();
    ctx.strokeStyle = showSlope ? "rgba(109, 75, 216, 0.55)" : "rgba(0, 0, 0, 0)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    const [fx, fy] = P(pos);
    if (i === 0) line(ctx, [L.mapA(L.a0), fy], [L.mapA(L.a1), fy]);
    else line(ctx, [fx, L.mapB(L.b0)], [fx, L.mapB(L.b1)]);
    if (sh && i !== j) {
      ctx.strokeStyle = "rgba(109, 75, 216, 0.3)";
      const [sx, sy] = P(sh);
      if (i === 0) line(ctx, [L.mapA(L.a0), sy], [L.mapA(L.a1), sy]);
      else line(ctx, [sx, L.mapB(L.b0)], [sx, L.mapB(L.b1)]);
    }
    ctx.restore();

    const marker = (p, pale) => {
      const [x, y] = P(p);
      const [dx, dy] = dirPx(i);
      const len = pale ? 40 : 54;
      if (showSlope) arrow(ctx, x, y, x + dx * len, y + dy * len, pale ? COLORS.figurePale : COLORS.figure, pale ? 3.5 : 5, { head: pale ? 12 : 15, halo: true });
      ctx.save();
      ctx.fillStyle = pale ? "rgba(170, 150, 232, 0.75)" : COLORS.figure;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, pale ? 8 : 10, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      ctx.restore();
    };

    if (sh) {
      // Verschiebung als Maßpfeil seitlich versetzt (wie Δ in der 1D-Ansicht), damit er nicht
      // unter den Symbolen verschwindet; dünne Hilfslinien verbinden ihn mit Figur und Schatten.
      const [x0, y0] = P(pos), [x1, y1] = P(sh);
      const off = j === 1 ? [-30, 0] : [0, 30];
      ctx.save();
      ctx.strokeStyle = "rgba(196, 119, 43, 0.7)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      line(ctx, [x0, y0], [x0 + off[0] * 1.2, y0 + off[1] * 1.2]);
      line(ctx, [x1, y1], [x1 + off[0] * 1.2, y1 + off[1] * 1.2]);
      ctx.restore();
      arrow(ctx, x0 + off[0], y0 + off[1], x1 + off[0], y1 + off[1], COLORS.shadowDir, 3.6, { head: 11, halo: true });
      marker(sh, true);
      const d = sh[j] - pos[j];
      const label = `${T.shadow}: ${fn.varsPlain[j]} ${d >= 0 ? "+" : "−"} ${fmtPos(Math.abs(d))}`;
      if (j === 1) haloText(ctx, label, x0 + off[0] - 8, (y0 + y1) / 2 + 5, COLORS.shadowDir, "bold 14px Arial", "right");
      else haloText(ctx, label, (x0 + x1) / 2, y0 + off[1] + 20, COLORS.shadowDir, "bold 14px Arial", "center");
    }
    marker(pos, false);
    const [dx, dy] = dirPx(i);
    const tx = fx + dx * 62, ty = fy + dy * 62;
    if (showSlope) haloText(ctx, `${T.slopeIn} ${fn.varsPlain[i]}`, tx + (i === 0 ? 6 : 0), ty + (i === 0 ? 5 : -8), COLORS.figure, "bold 14px Arial", i === 0 ? "left" : "center");

    drawBadge2(ctx, s, T, L.pad.l + 10, L.pad.t + 10);
    return {
      pick(px, py) {
        if (px < L.mapA(L.a0) - 12 || px > L.mapA(L.a1) + 12 || py < L.mapB(L.b1) - 12 || py > L.mapB(L.b0) + 12) return null;
        return [L.invA(px), L.invB(py)];
      }
    };
  }

  // ------------------------------------------------------------------ Hilfen
  function line(ctx, p, q) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  function clampZ(z, z0, z1) { return Math.max(z0, Math.min(z1, z)); }
  function sub(p, q) { return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; }
  function cross(p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
  function dot(p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }
  function normalize(p) { const n = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / n, p[1] / n, p[2] / n]; }

  window.DV_PLOT3D = { buildSurfaceCache, draw3D, buildTopCache, drawTop };
})();

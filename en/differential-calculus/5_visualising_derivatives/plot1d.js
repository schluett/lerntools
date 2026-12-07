// plot1d.js – Darstellung für Funktionen in einer Variablen (Kurve, Tangente, Figur, Schatten).
// Aufbau wie interaktiv_mathe/modules/erste-ableitung, ergänzt um Achsenbeschriftung und den
// Steigungsvergleich mit der Schattenfigur (2. Ableitung).

(function () {
  const D = () => window.DV_DRAW;
  const PAD = { l: 74, r: 24, t: 18, b: 56 };

  // Platz über dem höchsten Kurvenpunkt, damit die Figur (ca. 80 px hoch) ganz sichtbar bleibt.
  const FIGURE_ROOM = 88;
  const ranges = new Map();

  // y-Bereich: vorgegeben oder aus den Funktionswerten; oben so erweitert, dass die Figur auch am
  // höchsten Punkt der Kurve vollständig im Bild steht.
  function yRangeOf(fn, H) {
    if (ranges.has(fn.id)) return ranges.get(fn.id);
    const [x0, x1] = fn.domain[0];
    let lo = Infinity, hi = -Infinity;
    for (let k = 0; k <= 400; k++) {
      const v = fn.f([x0 + (x1 - x0) * k / 400]);
      lo = Math.min(lo, v); hi = Math.max(hi, v);
    }
    let [y0, y1] = fn.yRange || [lo - 0.08 * (hi - lo), hi + 0.04 * (hi - lo)];
    const plotH = H - PAD.t - PAD.b;
    const need = (hi * plotH - FIGURE_ROOM * y0) / (plotH - FIGURE_ROOM);
    if (need > y1) y1 = need;
    ranges.set(fn.id, [y0, y1]);
    return [y0, y1];
  }

  function layout(fn, W, H) {
    const [x0, x1] = fn.domain[0];
    const [y0, y1] = yRangeOf(fn, H);
    const mapX = x => PAD.l + (x - x0) / (x1 - x0) * (W - PAD.l - PAD.r);
    const mapY = y => H - PAD.b - (y - y0) / (y1 - y0) * (H - PAD.t - PAD.b);
    const invX = px => x0 + (px - PAD.l) / (W - PAD.l - PAD.r) * (x1 - x0);
    return { mapX, mapY, invX, x0, x1, y0, y1 };
  }

  // Bildschirmrichtung der Tangente (Einheitsvektor nach rechts).
  function tangentDir(L, x, fx, m) {
    const dx = L.mapX(x + 1) - L.mapX(x);
    const dy = L.mapY(fx + m) - L.mapY(fx);
    const n = Math.hypot(dx, dy);
    return [dx / n, dy / n];
  }

  function drawAxes(ctx, fn, L, W, H, T) {
    const { COLORS, niceTicks, fmtPos } = D();
    const xt = niceTicks(L.x0, L.x1, 10);
    const yt = niceTicks(L.y0, L.y1, 8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.grid;
    for (const x of xt) { ctx.beginPath(); ctx.moveTo(L.mapX(x), PAD.t); ctx.lineTo(L.mapX(x), H - PAD.b); ctx.stroke(); }
    for (const y of yt) { ctx.beginPath(); ctx.moveTo(PAD.l, L.mapY(y)); ctx.lineTo(W - PAD.r, L.mapY(y)); ctx.stroke(); }

    // Achsen bei 0, sonst am Rand des Plotbereichs
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 2;
    const yAxisY = (L.y0 <= 0 && 0 <= L.y1) ? L.mapY(0) : H - PAD.b;
    const xAxisX = (L.x0 <= 0 && 0 <= L.x1) ? L.mapX(0) : PAD.l;
    ctx.beginPath(); ctx.moveTo(PAD.l, yAxisY); ctx.lineTo(W - PAD.r, yAxisY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xAxisX, PAD.t); ctx.lineTo(xAxisX, H - PAD.b); ctx.stroke();

    ctx.fillStyle = COLORS.muted;
    ctx.font = "13px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const x of xt) ctx.fillText(fmtPos(x), L.mapX(x), H - PAD.b + 6);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const y of yt) ctx.fillText(fmtPos(y), PAD.l - 8, L.mapY(y));

    ctx.fillStyle = COLORS.ink;
    ctx.font = "14px Arial";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(T.axes[0], W - PAD.r, H - 10);
    ctx.save();
    ctx.translate(18, PAD.t + 4);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(T.axes[1], 0, 0);
    ctx.restore();
  }

  function drawCurve(ctx, fn, L) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(PAD.l, PAD.t, 1e4, 1e4);
    ctx.clip();
    ctx.strokeStyle = D().COLORS.curve;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    const steps = 500;
    for (let k = 0; k <= steps; k++) {
      const x = L.x0 + (L.x1 - L.x0) * k / steps;
      const px = L.mapX(x), py = L.mapY(fn.f([x]));
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTangent(ctx, L, x, fx, m, color, halfLen) {
    const [ux, uy] = tangentDir(L, x, fx, m);
    const px = L.mapX(x), py = L.mapY(fx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(px - ux * halfLen, py - uy * halfLen);
    ctx.lineTo(px + ux * halfLen, py + uy * halfLen);
    ctx.stroke();
    ctx.restore();
  }

  function drawWalker(ctx, L, x, fx, m, s, ghost) {
    const [ux, uy] = tangentDir(L, x, fx, m);
    const angle = Math.atan2(uy, ux);
    window.DV_FIGURE.drawFigure(ctx, {
      x: L.mapX(x), y: L.mapY(fx), boardAngle: angle, upright: false,
      lean: Math.max(-0.22, Math.min(0.22, angle * 0.25)),
      phase: s.phase, moving: s.moving && !ghost, ghost
    });
  }

  // Exakt 0 (z. B. Kiosk bei x = 30) heißt „waagerecht“; nur sehr kleine Steigungen „fast waagerecht“.
  function slopeWord(T, m) {
    const { COLORS } = D();
    if (Math.abs(m) < 1e-9) return [T.flatExact, COLORS.figure];
    if (Math.abs(m) < 0.005) return [T.flat, COLORS.figure];
    return m > 0 ? [T.rises, COLORS.up] : [T.falls, COLORS.down];
  }

  // Infobox dort platzieren, wo sie Kurve, Figur und Schatten möglichst wenig verdeckt.
  function chooseBox(fn, L, W, H, s, bw, bh, extra) {
    const xs = [PAD.l + 12, (W - bw) / 2, W - PAD.r - bw - 12];
    const ys = [PAD.t + 10, H - PAD.b - bh - 34];
    const pts = [];
    for (let k = 0; k <= 160; k++) {
      const x = L.x0 + (L.x1 - L.x0) * k / 160;
      pts.push([L.mapX(x), L.mapY(fn.f([x])), 1]);
    }
    const figs = [s.x].concat(s.order === 2 ? [s.xs] : []);
    for (const x of figs) {
      const px = L.mapX(x), py = L.mapY(fn.f([x]));
      for (let dy = 0; dy <= 70; dy += 10) for (let dx = -40; dx <= 40; dx += 20) pts.push([px + dx, py - dy, 12]);
    }
    for (const q of extra || []) pts.push(q);
    let best = [xs[0], ys[0]], bestScore = Infinity;
    for (const by of ys) for (const bx of xs) {
      let score = 0;
      for (const [px, py, w] of pts) if (px > bx - 8 && px < bx + bw + 8 && py > by - 8 && py < by + bh + 8) score += w;
      if (score < bestScore - 1e-9) { bestScore = score; best = [bx, by]; }
    }
    return best;
  }

  function drawBadge(ctx, fn, s, T, bx, by) {
    const { fmt, fmtPos, panelBox, COLORS } = D();
    const m = fn.d1[0]([s.x]);
    const [word, color] = slopeWord(T, m);
    panelBox(ctx, bx, by, 290, 72);
    ctx.fillStyle = color;
    ctx.font = "bold 19px Arial";
    ctx.textAlign = "left";
    ctx.fillText(`${T.toRight}: ${word}`, bx + 18, by + 30);
    ctx.fillStyle = COLORS.ink;
    ctx.font = "15px Arial";
    ctx.fillText(`${fn.name}'(${fmtPos(s.x)}) = ${fmt(m)}`, bx + 18, by + 56);
  }

  // Modus Funktionswert: Wert an der Stelle der Figur.
  function drawValueBadge(ctx, fn, s, T, bx, by) {
    const { fmt, fmtPos, panelBox, COLORS } = D();
    panelBox(ctx, bx, by, 290, 72);
    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "left";
    ctx.fillText(T.value, bx + 18, by + 30);
    ctx.font = "16px Arial";
    ctx.fillStyle = COLORS.figure;
    ctx.fillText(`${fn.name}(${fmtPos(s.x)}) = ${fmt(fn.f([s.x]))}`, bx + 18, by + 56);
  }

  // Hilfslinien vom Punkt der Kurve zu beiden Achsen: Position und Funktionswert.
  function drawValueGuides(ctx, fn, L, s, W, H) {
    const { COLORS, fmt, haloText } = D();
    const px = L.mapX(s.x), py = L.mapY(fn.f([s.x]));
    const yAxisY = (L.y0 <= 0 && 0 <= L.y1) ? L.mapY(0) : H - PAD.b;
    const xAxisX = (L.x0 <= 0 && 0 <= L.x1) ? L.mapX(0) : PAD.l;
    ctx.save();
    ctx.strokeStyle = "rgba(109, 75, 216, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(px, yAxisY); ctx.lineTo(px, py); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xAxisX, py); ctx.lineTo(px, py); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.figure;
    ctx.beginPath(); ctx.arc(px, yAxisY, 4.5, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(xAxisX, py, 4.5, 0, 2 * Math.PI); ctx.fill();
    haloText(ctx, fmt(fn.f([s.x])), xAxisX + 8, py - 8, COLORS.figure, "bold 14px Arial", "left");
  }

  // Einsatzbild: beide Tangentenrichtungen vom selben Startpunkt aus.
  function drawCompare(ctx, fn, L, s, T, bx, by) {
    const { fmt, fmtPos, panelBox, COLORS } = D();
    const bw = 360, bh = 132;
    panelBox(ctx, bx, by, bw, bh);
    const fx = fn.f([s.x]), fs = fn.f([s.xs]);
    const m = fn.d1[0]([s.x]), ms = fn.d1[0]([s.xs]);
    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "left";
    ctx.fillText(T.compareTitle, bx + 16, by + 24);

    const ox = bx + 22, oy = by + 84, len = 92;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx + 6, by + 32, 116, bh - 38);
    ctx.clip();
    const [sx, sy] = tangentDir(L, s.xs, fs, ms);
    const [ux, uy] = tangentDir(L, s.x, fx, m);
    ctx.strokeStyle = "#cbd2dc";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + len, oy); ctx.stroke();
    D().arrow(ctx, ox, oy, ox + sx * len, oy + sy * len, COLORS.tangentPale, 3, { head: 9 });
    D().arrow(ctx, ox, oy, ox + ux * len, oy + uy * len, COLORS.tangent, 3, { head: 9 });
    ctx.restore();

    ctx.font = "14px Arial";
    ctx.fillStyle = COLORS.tangent;
    ctx.fillText(`${T.figure}: ${fn.name}'(${fmtPos(s.x)}) = ${fmt(m)}`, bx + 130, by + 54);
    ctx.fillStyle = "rgba(200, 71, 71, 0.75)";
    ctx.fillText(`${T.shadow}: ${fn.name}'(${fmtPos(s.xs)}) = ${fmt(ms)}`, bx + 130, by + 78);
    const diff = ms - m;
    const word = Math.abs(diff) < 1e-9 ? T.equal : diff > 0 ? T.larger : T.smaller;
    ctx.fillStyle = COLORS.ink;
    ctx.font = "bold 14px Arial";
    ctx.fillText(word, bx + 130, by + 106);
  }

  function drawDelta(ctx, fn, L, s, H, T) {
    const { COLORS, fmtPos, arrow, haloText } = D();
    const y = H - PAD.b - 14;
    const xa = L.mapX(s.x), xb = L.mapX(s.xs);
    ctx.save();
    ctx.strokeStyle = "rgba(196, 119, 43, 0.5)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    for (const [px, x] of [[xa, s.x], [xb, s.xs]]) {
      ctx.beginPath(); ctx.moveTo(px, L.mapY(fn.f([x]))); ctx.lineTo(px, y); ctx.stroke();
    }
    ctx.restore();
    arrow(ctx, xa, y, xb, y, COLORS.shadowDir, 3, { head: 10, halo: true });
    haloText(ctx, `Δ = ${fmtPos(s.xs - s.x)}`, (xa + xb) / 2, y - 8, COLORS.shadowDir, "bold 14px Arial", "center");
  }

  function draw(ctx, W, H, s, T) {
    const fn = s.fn;
    const L = layout(fn, W, H);
    const { COLORS, background, arrow } = D();
    background(ctx, W, H);
    drawAxes(ctx, fn, L, W, H, T);
    drawCurve(ctx, fn, L);

    const fx = fn.f([s.x]);
    const m = fn.d1[0]([s.x]);
    if (s.order === 0) {
      drawValueGuides(ctx, fn, L, s, W, H);
      drawWalker(ctx, L, s.x, fx, m, s, false);
      // Wertelabel an der y-Achse und die waagerechte Hilfslinie freihalten
      const xAxisX = (L.x0 <= 0 && 0 <= L.x1) ? L.mapX(0) : PAD.l;
      const extra = [];
      for (let dx = 0; dx <= 70; dx += 10) extra.push([xAxisX + dx, L.mapY(fx) - 10, 12]);
      for (let px = xAxisX; px < L.mapX(s.x); px += 20) extra.push([px, L.mapY(fx), 3]);
      drawValueBadge(ctx, fn, s, T, ...chooseBox(fn, L, W, H, s, 290, 72, extra));
      return picker1d(L, W, H);
    }
    if (s.order === 2) {
      const fs = fn.f([s.xs]);
      const ms = fn.d1[0]([s.xs]);
      drawDelta(ctx, fn, L, s, H, T);
      drawTangent(ctx, L, s.xs, fs, ms, COLORS.tangentPale, 95);
      drawWalker(ctx, L, s.xs, fs, ms, s, true);
    }
    drawTangent(ctx, L, s.x, fx, m, COLORS.tangent, 110);
    const [ux, uy] = tangentDir(L, s.x, fx, m);
    arrow(ctx, L.mapX(s.x), L.mapY(fx), L.mapX(s.x) + ux * 46, L.mapY(fx) + uy * 46, COLORS.figure, 4, { head: 13 });
    drawWalker(ctx, L, s.x, fx, m, s, false);

    if (s.order === 2) drawCompare(ctx, fn, L, s, T, ...chooseBox(fn, L, W, H, s, 360, 132));
    else drawBadge(ctx, fn, s, T, ...chooseBox(fn, L, W, H, s, 290, 72));

    return picker1d(L, W, H);
  }

  function picker1d(L, W, H) {
    return {
      pick(px, py) {
        if (px < PAD.l - 10 || px > W - PAD.r + 10 || py < PAD.t || py > H - 10) return null;
        return [L.invX(px)];
      }
    };
  }

  window.DV_PLOT1D = { draw };
})();

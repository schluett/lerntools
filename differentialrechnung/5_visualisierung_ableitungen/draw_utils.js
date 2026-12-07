// draw_utils.js – gemeinsame Zeichen- und Formathilfen (Farben, Pfeile, Achsenteilung, Zahlen).

(function () {
  const COLORS = {
    ink: "#20242A",
    curve: "#172033",
    contour: "rgba(84, 92, 104, 0.42)",
    contourTop: "rgba(70, 78, 90, 0.62)",
    highlight: "rgba(150, 82, 24, 0.85)",
    figure: "#6d4bd8",
    figurePale: "rgba(109, 75, 216, 0.42)",
    tangent: "#c84747",
    tangentPale: "rgba(200, 71, 71, 0.45)",
    shadowDir: "#C4772B",
    up: "#178d73",
    down: "#b65a24",
    grid: "#e2e8f0",
    axis: "#aab6c6",
    muted: "#5b6472"
  };

  // Helle Farbskala nach Höhe: hellblau (niedrig) → hellgrün → hellbeige (hoch).
  const STOPS = [[0, [214, 230, 247]], [0.5, [226, 241, 220]], [1, [251, 232, 204]]];

  function colormap(t) {
    t = Math.max(0, Math.min(1, t));
    for (let k = 0; k < STOPS.length - 1; k++) {
      const [t0, c0] = STOPS[k];
      const [t1, c1] = STOPS[k + 1];
      if (t <= t1) {
        const s = (t - t0) / (t1 - t0);
        return [0, 1, 2].map(m => c0[m] + (c1[m] - c0[m]) * s);
      }
    }
    return STOPS[STOPS.length - 1][1].slice();
  }

  function rgb(c, shade) {
    const k = shade === undefined ? 1 : shade;
    return `rgb(${Math.round(c[0] * k)}, ${Math.round(c[1] * k)}, ${Math.round(c[2] * k)})`;
  }

  // „Schöne“ Achsenteilung mit etwa n Schritten.
  function niceTicks(min, max, n) {
    const span = max - min;
    const raw = span / Math.max(1, n);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const ticks = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + 1e-9; v += step) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return ticks;
  }

  let locale = "de-DE";
  function setLocale(l) { locale = l; }

  // Zahl mit fester Nachkommazahl; −0,00 wird zu 0,00; echtes Minuszeichen.
  function fmt(v, digits) {
    const d = digits === undefined ? 2 : digits;
    if (Math.abs(v) < 0.5 * Math.pow(10, -d)) v = 0;
    return v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  }

  // Position/Schrittweite: höchstens drei Nachkommastellen (Zinssatz r = 0,055), ohne überflüssige Nullen.
  function fmtPos(v) {
    if (Math.abs(v) < 0.0005) v = 0;
    return v.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 3 }).replace("-", "−");
  }

  function arrow(ctx, x1, y1, x2, y2, color, width, opts) {
    const o = opts || {};
    const head = o.head || 12;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 2) return;
    const draw = (col, w, extra) => {
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash(o.dash || []);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - Math.cos(angle) * head * 0.6, y2 - Math.sin(angle) * head * 0.6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x2 + Math.cos(angle) * extra, y2 + Math.sin(angle) * extra);
      ctx.lineTo(x2 - (head + extra) * Math.cos(angle - 0.42), y2 - (head + extra) * Math.sin(angle - 0.42));
      ctx.lineTo(x2 - (head + extra) * Math.cos(angle + 0.42), y2 - (head + extra) * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fill();
      if (extra) ctx.stroke();
    };
    ctx.save();
    if (o.halo) draw(o.halo === true ? "rgba(255,255,255,0.95)" : o.halo, width + 5, 2.5);
    draw(color, width, 0);
    ctx.restore();
  }

  function haloText(ctx, text, x, y, color, font, align, baseline) {
    ctx.save();
    ctx.font = font || "14px Arial";
    ctx.textAlign = align || "left";
    ctx.textBaseline = baseline || "alphabetic";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 4;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || COLORS.ink;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function panelBox(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.93)";
    window.DV_FIGURE.roundedRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(30, 41, 59, 0.14)";
    ctx.lineWidth = 1;
    window.DV_FIGURE.roundedRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    ctx.restore();
  }

  function background(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fbfdff");
    g.addColorStop(1, "#eef4fb");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  window.DV_DRAW = { COLORS, colormap, rgb, niceTicks, fmt, fmtPos, setLocale, arrow, haloText, panelBox, background };
})();

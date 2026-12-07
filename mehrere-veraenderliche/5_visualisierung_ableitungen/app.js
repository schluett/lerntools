// app.js – Zustand, Bedienung, Werte-Panel, Interpretation und Texte (I18N) für die
// Visualisierung „Ableitungen erster und zweiter Ordnung“.
//
// Durchgehende Konvention (wie Folienskript): f_{x_i x_j} = erst nach x_i, dann nach x_j ableiten.
//   i = Richtung, in der die Steigung betrachtet wird (Figur, violett)
//   j = Richtung, in der der Schatten verschoben wird (orange)
// Modi (state.order): 0 = Funktionswert, 1 = 1. Ableitung, 2 = 2. Ableitung.
// Einstellungen lassen sich als Text kopieren und stehen im URL-Hash (#fn=…&ord=…&i=…&j=…&p=…&d=…&view=…).

(function () {
  const LANG = (document.documentElement.lang || "de").toLowerCase().startsWith("en") ? "en" : "de";

  const I18N = {
    de: {
      locale: "de-DE",
      toolName: "Visualisierung Ableitungen",
      fnLabel: "Funktion",
      groups: ["Eine Variable", "Zwei Variablen"],
      orders: ["Funktionswert", "1. Ableitung", "2. Ableitung"],
      orderPlain: o => o === 0 ? "Funktionswert" : `${o}. Ableitung`,
      dirSlope: "Steigung in Richtung",
      dirShadow: "Schatten verschieben in Richtung",
      views: { "3d": "Schrägansicht 3D", top: "Draufsicht mit Höhenlinien" },
      control: { figure: "Figur bewegen", shadow: "Schatten bewegen" },
      copy: "Einstellung kopieren",
      copied: "Einstellung kopiert.",
      reset: "Zurücksetzen",
      legend: "Violett: Richtung, in der die Steigung betrachtet wird · Orange: Verschiebung des Schattens",
      canvas: {
        toRight: "nach rechts", rises: "steigt", falls: "fällt", flat: "fast waagerecht", flatExact: "waagerecht",
        value: "Funktionswert",
        compareTitle: "Steigungen im Vergleich", figure: "Figur", shadow: "Schatten",
        larger: "Steigung beim Schatten größer", smaller: "Steigung beim Schatten kleiner",
        equal: "Steigung an beiden Stellen gleich", directions: "Richtungen",
        slopeIn: "Steigung in Richtung", inDir: "in Richtung", slope: "Steigung",
        shadowShifted: "Schatten verschoben in Richtung"
      },
      calc: {
        position: "Position",
        figure: "Figur", shadow: "Schatten",
        slopeIn: v => `Steigung in Richtung $${v}$`,
        ahead: (h, v) => (h === "1" ? "eine Einheit weiter" : `${h} weiter`) + (v ? ` in Richtung $${v}$` : ""),
        dq: "Differenzenquotient"
      },
      panel: {
        tableTitle: "Alle Ableitungen zweiter Ordnung an der Stelle der Figur",
        tableCol: v => `Schatten in Richtung $${v}$`,
        tableRow: v => `Steigung in Richtung $${v}$`,
        tableNote: "Erster Index: Richtung der Steigung · zweiter Index: Verschiebung des Schattens. Klick auf ein Feld stellt beide Richtungen ein."
      },
      hint: {
        o0_1: "Bewegen Sie die Figur mit ◀ ▶, den Pfeiltasten oder durch Ziehen im Bild. Die Höhe der Kurve an der Stelle der Figur ist der Funktionswert.",
        o0_2: "Bewegen Sie die Figur mit ◀ ▶ und ▲ ▼ oder den Pfeiltasten. Die Höhe der Fläche über der Grundebene ist der Funktionswert.",
        o1_1: "Bewegen Sie die Figur mit ◀ ▶, den Pfeiltasten oder durch Ziehen im Bild. Die rote Linie ist die Tangente; ihre Steigung ist die Ableitung.",
        o2_1: "Der Schatten steht ein Stück weiter. Vergleichen Sie die Steigungen von Figur und Schatten. Mit „Schatten bewegen“ oder Umschalt + Pfeiltaste ändern Sie den Abstand Δ.",
        o1_2: (vi, vo) => `Die Figur schaut in Richtung ${vi}; ${vo} bleibt fest. Die rote Linie zeigt die Steigung der Fläche in dieser Richtung. Steuerung: ◀ ▶ und ▲ ▼ oder Pfeiltasten.`,
        o2_2: (vi, vj) => `Der Schatten steht ein Stück weiter in Richtung ${vj}. Beide schauen in Richtung ${vi}. Vergleichen Sie die beiden Steigungen.`,
        top: " In der Draufsicht können Sie die Figur auch durch Klicken oder Ziehen setzen. Entlang einer Höhenlinie ist die Steigung null.",
        topValue: " In der Draufsicht können Sie die Figur auch durch Klicken oder Ziehen setzen. Entlang einer Höhenlinie ist der Funktionswert überall gleich."
      },
      words: { up: "nach oben", down: "nach unten", larger: "größer", smaller: "kleiner", rises: "steigt", falls: "sinkt", about: "um etwa" },
      say: {
        valueEcon: (out, v, unit) => `An der Stelle der Figur beträgt ${out} ${v}${unit ? " " + unit : ""}.`,
        valuePlain: v => `An der Stelle der Figur hat die Funktion den Wert ${v}.`,
        tangent1: (m, up) => `Die Tangente hat die Steigung ${m}: Eine Einheit nach rechts geht es entlang der Tangente ${up}.`,
        tangentFlat: "Die Tangente ist hier waagerecht (Steigung 0).",
        tangent2: (v, m, up, h) => `In Richtung ${v} hat die Fläche an der Stelle der Figur die Steigung ${m}: ${h === "1" ? "Eine Einheit" : h} in Richtung ${v} geht es entlang der Tangente ${up}.`,
        tangent2Flat: v => `In Richtung ${v} ist die Fläche an der Stelle der Figur waagerecht (Steigung 0).`,
        econ: (inc, verb, out, amount, unit) => `${inc} ${verb} ${out} um etwa ${amount}${unit ? " " + unit : ""}.`,
        econFlat: (inc, out) => `${inc} ändert sich ${out} kaum.`,
        shadow1: (d, right) => `Der Schatten steht ${d} weiter ${right ? "rechts" : "links"}.`,
        shadow2: (d, v, pos) => `Der Schatten ist ${pos ? "in" : "entgegen der"} Richtung ${v} um ${d} verschoben; beide schauen in dieselbe Richtung.`,
        compare: (who, word) => `${who} ist die Steigung ${word}.`,
        compareEqual: "Die Steigung ist an beiden Stellen gleich.",
        compareShadow: "Beim Schatten",
        trend1: (v, word, f2, sign) => `Die Steigung ${word}, wenn ${v} steigt: ${f2} ${sign} 0.`,
        trend2: (vj, vi, word, f2, sign) => `Wenn ${vj} steigt, wird die Steigung in Richtung ${vi} ${word}: ${f2} ${sign} 0.`,
        trend2Equal: (vj, vi, f2) => `Wenn ${vj} steigt, bleibt die Steigung in Richtung ${vi} gleich: ${f2} = 0.`,
        incWord: { inc: "nimmt zu", dec: "nimmt ab" },
        convex: "Die Kurve ist hier linksgekrümmt (konvex).",
        concave: "Die Kurve ist hier rechtsgekrümmt (konkav).",
        flat2: "Die zweite Ableitung ist hier 0. Verkleinern Sie Δ: Der Differenzenquotient geht dann ebenfalls gegen 0.",
        convexDir: v => `Entlang der violetten Kurve in Richtung ${v} ist die Fläche hier linksgekrümmt (konvex).`,
        concaveDir: v => `Entlang der violetten Kurve in Richtung ${v} ist die Fläche hier rechtsgekrümmt (konkav).`
      },
      copyText: (label, ord, notation, fig, sh, view) => `Visualisierung Ableitungen · ${label} · ${ord}${notation ? " " + notation : ""} · Figur ${fig}` + (sh ? ` · Schatten ${sh}` : "") + (view ? ` · ${view}` : "")
    },
    en: {
      locale: "en-GB",
      pointSep: ",",
      toolName: "Visualising Derivatives",
      fnLabel: "Function",
      groups: ["One variable", "Two variables"],
      orders: ["Function value", "1st derivative", "2nd derivative"],
      orderPlain: o => o === 0 ? "Function value" : o === 1 ? "1st derivative" : "2nd derivative",
      dirSlope: "Slope in direction",
      dirShadow: "Move shadow in direction",
      views: { "3d": "3D oblique view", top: "Top view with contour lines" },
      control: { figure: "Move figure", shadow: "Move shadow" },
      copy: "Copy setting",
      copied: "Setting copied.",
      reset: "Reset",
      legend: "Purple: direction in which the slope is considered · Orange: shift of the shadow",
      canvas: {
        toRight: "to the right", rises: "rises", falls: "falls", flat: "almost horizontal", flatExact: "horizontal",
        value: "Function value",
        compareTitle: "Slopes compared", figure: "Figure", shadow: "Shadow",
        larger: "Slope larger at the shadow", smaller: "Slope smaller at the shadow",
        equal: "Slope equal at both points", directions: "Directions",
        slopeIn: "Slope in direction", inDir: "in direction", slope: "Slope",
        shadowShifted: "Shadow shifted in direction"
      },
      calc: {
        position: "Position",
        figure: "Figure", shadow: "Shadow",
        slopeIn: v => `Slope in direction $${v}$`,
        ahead: (h, v) => (h === "1" ? "one unit further" : `${h} further`) + (v ? ` in direction $${v}$` : ""),
        dq: "Difference quotient"
      },
      panel: {
        tableTitle: "All second-order derivatives at the figure's position",
        tableCol: v => `Shadow in direction $${v}$`,
        tableRow: v => `Slope in direction $${v}$`,
        tableNote: "First index: direction of the slope · second index: shift of the shadow. Clicking a cell sets both directions."
      },
      hint: {
        o0_1: "Move the figure with ◀ ▶, the arrow keys or by dragging in the graph. The height of the curve at the figure's position is the function value.",
        o0_2: "Move the figure with ◀ ▶ and ▲ ▼ or the arrow keys. The height of the surface above the base plane is the function value.",
        o1_1: "Move the figure with ◀ ▶, the arrow keys or by dragging in the graph. The red line is the tangent; its slope is the derivative.",
        o2_1: "The shadow stands a little further along. Compare the slopes at the figure and at the shadow. Use “Move shadow” or Shift + arrow key to change the distance Δ.",
        o1_2: (vi, vo) => `The figure looks in direction ${vi}; ${vo} stays fixed. The red line shows the slope of the surface in this direction. Controls: ◀ ▶ and ▲ ▼ or the arrow keys.`,
        o2_2: (vi, vj) => `The shadow stands a little further along in direction ${vj}. Both look in direction ${vi}. Compare the two slopes.`,
        top: " In the top view you can also place the figure by clicking or dragging. Along a contour line the slope is zero.",
        topValue: " In the top view you can also place the figure by clicking or dragging. Along a contour line the function value is the same everywhere."
      },
      words: { up: "upwards", down: "downwards", larger: "larger", smaller: "smaller", rises: "rises", falls: "falls", about: "by about" },
      say: {
        valueEcon: (out, v, unit) => `At the figure's position, ${out} is ${v}${unit ? " " + unit : ""}.`,
        valuePlain: v => `At the figure's position, the function has the value ${v}.`,
        tangent1: (m, up) => `The tangent has slope ${m}: one unit to the right, the tangent goes ${up}.`,
        tangentFlat: "The tangent is horizontal here (slope 0).",
        tangent2: (v, m, up, h) => `In direction ${v}, the surface has slope ${m} at the figure's position: ${h === "1" ? "one unit" : h} in direction ${v}, the tangent goes ${up}.`,
        tangent2Flat: v => `In direction ${v}, the surface is horizontal at the figure's position (slope 0).`,
        econ: (inc, verb, out, amount, unit) => `${inc} ${out} ${verb} by about ${amount}${unit ? " " + unit : ""}.`,
        econFlat: (inc, out) => `${inc} ${out} hardly changes.`,
        shadow1: (d, right) => `The shadow stands ${d} further to the ${right ? "right" : "left"}.`,
        shadow2: (d, v, pos) => `The shadow is shifted by ${d} ${pos ? "in" : "against the"} direction ${v}; both look in the same direction.`,
        compare: (who, word) => `${who} the slope is ${word}.`,
        compareEqual: "The slope is the same at both points.",
        compareShadow: "At the shadow,",
        trend1: (v, word, f2, sign) => `The slope ${word} as ${v} increases: ${f2} ${sign} 0.`,
        trend2: (vj, vi, word, f2, sign) => `As ${vj} increases, the slope in direction ${vi} becomes ${word}: ${f2} ${sign} 0.`,
        trend2Equal: (vj, vi, f2) => `As ${vj} increases, the slope in direction ${vi} stays the same: ${f2} = 0.`,
        incWord: { inc: "increases", dec: "decreases" },
        convex: "The curve is convex here (it bends upwards).",
        concave: "The curve is concave here (it bends downwards).",
        flat2: "The second derivative is 0 here. Make Δ smaller: the difference quotient then also tends to 0.",
        convexDir: v => `Along the purple curve in direction ${v}, the surface is convex here (it bends upwards).`,
        concaveDir: v => `Along the purple curve in direction ${v}, the surface is concave here (it bends downwards).`
      },
      copyText: (label, ord, notation, fig, sh, view) => `Visualising Derivatives · ${label} · ${ord}${notation ? " " + notation : ""} · Figure ${fig}` + (sh ? ` · Shadow ${sh}` : "") + (view ? ` · ${view}` : "")
    }
  };
  const T = I18N[LANG] || I18N.de;
  const D = window.DV_DRAW;
  D.setLocale(T.locale);

  const FUNCTIONS = window.DV_FUNCTIONS;
  // Sprachabhängiger Funktionsname (z. B. EN „R“ für revenue statt „U“ für Umsatz); eine Seite = eine Sprache
  for (const fn of FUNCTIONS) {
    const t = fn[LANG];
    if (t && t.name) fn.name = t.name;
  }
  window.DV_SELFTEST();

  // ------------------------------------------------------------------ DOM
  const $ = id => document.getElementById(id);
  const canvas = $("dvCanvas");
  const ctx = canvas.getContext("2d");
  // Breite fest; Höhe je Funktion (canvasH in functions.js, Standard 560), siehe sizeCanvas().
  const W = 900, H_DEFAULT = 560;
  let H = H_DEFAULT;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  function sizeCanvas(fn) {
    const h = fn.canvasH || H_DEFAULT;
    if (h === H) return;
    H = h;
    canvas.height = Math.round(H * DPR);
    canvas.style.aspectRatio = `${W} / ${H}`;
  }

  // ------------------------------------------------------------------ Zustand
  // Voreingestellte Funktion je Einbindung: data-default-fn am Tool-Abschnitt (z. B. „restaurant“
  // im Thema Funktionen in mehreren Veränderlichen); sonst die erste Funktion der Liste.
  const presetEl = document.querySelector("[data-default-fn]");
  const presetFn = FUNCTIONS.find(f => presetEl && f.id === presetEl.getAttribute("data-default-fn"));
  const state = { fnId: (presetFn || FUNCTIONS[0]).id, order: 1, i: 0, j: 0, view: "3d", control: "figure", pos: [], delta: [] };
  const anim = { pos: [], d: 0, phase: 0, moving: false, last: 0 };
  let caches = {};
  let picker = null;
  let dragging = false;

  const fnOf = () => FUNCTIONS.find(f => f.id === state.fnId) || FUNCTIONS[0];
  const txt = fn => fn[LANG] || fn.de;

  function snap(fn, k, v) {
    const [lo, hi] = fn.domain[k];
    const st = fn.step[k];
    const n = Math.round((v - lo) / st);
    return clamp(lo + n * st, lo, hi);
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round9(v) { return Math.round(v * 1e9) / 1e9; }

  // Effektive Verschiebung des Schattens: bleibt im Bereich; am Rand wird die Richtung umgekehrt.
  function effectiveDelta(fn, pos, j, d) {
    const [lo, hi] = fn.domain[j];
    if (pos[j] + d >= lo - 1e-9 && pos[j] + d <= hi + 1e-9) return d;
    if (pos[j] - d >= lo - 1e-9 && pos[j] - d <= hi + 1e-9) return -d;
    return clamp(pos[j] + d, lo, hi) - pos[j];
  }
  const shadowOf = (fn, pos, j, d) => { const q = pos.slice(); q[j] = round9(q[j] + d); return q; };

  function resetPosition(fn) {
    state.pos = fn.start.slice();
    state.delta = fn.delta.slice();
    anim.pos = state.pos.slice();
    anim.d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]);
  }

  // ------------------------------------------------------------------ URL-Hash
  function readHash() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    const fn = FUNCTIONS.find(f => f.id === h.get("fn"));
    if (!fn) return false;
    state.fnId = fn.id;
    state.order = h.get("ord") === "2" ? 2 : h.get("ord") === "0" ? 0 : 1;
    state.i = fn.dim === 2 && h.get("i") === "2" ? 1 : 0;
    state.j = fn.dim === 2 && h.get("j") === "2" ? 1 : 0;
    state.view = h.get("view") === "top" ? "top" : "3d";
    resetPosition(fn);
    const p = h.get("p") ? h.get("p").split(",").map(Number) : [];
    if (p.length === fn.dim && p.every(Number.isFinite)) state.pos = p.map((v, k) => clamp(v, ...fn.domain[k]));
    const d = Number(h.get("d"));
    if (Number.isFinite(d) && d !== 0) state.delta[state.j] = d;
    anim.pos = state.pos.slice();
    anim.d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]);
    return true;
  }

  function writeHash() {
    const fn = fnOf();
    const parts = [`fn=${fn.id}`, `ord=${state.order}`];
    if (fn.dim === 2) parts.push(`i=${state.i + 1}`, `j=${state.j + 1}`, `view=${state.view}`);
    parts.push(`p=${state.pos.map(v => round9(v)).join(",")}`);
    if (state.order === 2) parts.push(`d=${round9(state.delta[state.j])}`);
    // Hash nur als Komfort (Link auf eine Einstellung); manche file://-Umgebungen verbieten replaceState.
    try { history.replaceState(null, "", "#" + parts.join("&")); } catch (e) { /* ignorieren */ }
  }

  // ------------------------------------------------------------------ Formeln
  function rich(s) {
    return String(s).replace(/\$([^$]+)\$/g, (_, tex) => {
      try { return katex.renderToString(tex, { throwOnError: false }); } catch (e) { return tex; }
    });
  }
  const texNum = (v, d) => D.fmt(v, d).replace("−", "-").replace(/,/g, "{,}");
  const texNumP = (v, d) => (v < -0.005 ? `(${texNum(v, d)})` : texNum(v, d));
  const texPos = v => D.fmtPos(v).replace("−", "-").replace(/,/g, "{,}");
  // Trennzeichen zwischen Koordinaten: DE „;“ (wegen Dezimalkomma), EN „,“
  const SEP = T.pointSep || ";";
  const texPoint = (fn, p) => fn.dim === 1 ? texPos(p[0]) : `${texPos(p[0])}${SEP}\\,${texPos(p[1])}`;
  const plainPoint = (fn, p) => fn.dim === 1 ? D.fmtPos(p[0]) : `(${D.fmtPos(p[0])}${SEP} ${D.fmtPos(p[1])})`;

  // Name für Ableitungen: bei Namen mit Index geklammert, z. B. (K_T)_r.
  const dName = fn => fn.nameD || fn.name;
  const dNamePlain = fn => fn.namePlainD || fn.name;
  const valTex = (fn, p) => `${fn.name}(${texPoint(fn, p)})`;
  function d1Tex(fn, i, p) {
    return fn.dim === 1 ? `${fn.name}'(${texPoint(fn, p)})` : `${dName(fn)}_{${fn.vars[i]}}(${texPoint(fn, p)})`;
  }
  function d2Tex(fn, i, j, p) {
    return fn.dim === 1 ? `${fn.name}''(${texPoint(fn, p)})` : `${dName(fn)}_{${fn.vars[i]} ${fn.vars[j]}}(${texPoint(fn, p)})`;
  }
  function d2Plain(fn, i, j) {
    return fn.dim === 1 ? `${fn.name}''` : `${dNamePlain(fn)}_${fn.varsPlain[i]}${fn.varsPlain[j]}`;
  }
  // Schrittweite h für „eine Einheit weiter“ (beim Zinssatz r: 0,01).
  const unitOf = (fn, i) => (fn.unit && fn.unit[i]) || 1;
  // Auf zwei Nachkommastellen gerundet: Der Differenzenquotient wird aus den angezeigten Werten
  // berechnet, damit die sichtbare Rechnung aufgeht.
  const r2 = v => Math.round(v * 100) / 100;

  // ------------------------------------------------------------------ Aufbau der Bedienelemente
  function buildSelect() {
    const sel = $("fnSelect");
    sel.innerHTML = "";
    [1, 2].forEach((dim, g) => {
      const og = document.createElement("optgroup");
      og.label = T.groups[g];
      for (const fn of FUNCTIONS.filter(f => f.dim === dim)) {
        const o = document.createElement("option");
        o.value = fn.id;
        o.textContent = txt(fn).label;
        og.appendChild(o);
      }
      sel.appendChild(og);
    });
    sel.addEventListener("change", () => {
      state.fnId = sel.value;
      const fn = fnOf();
      if (fn.dim === 1) { state.i = 0; state.j = 0; }
      state.control = "figure";
      resetPosition(fn);
      updateUI();
    });
  }

  function segButtons(container, items, isActive, onClick) {
    container.innerHTML = "";
    items.forEach((item, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dv-seg-btn" + (isActive(k) ? " is-active" : "");
      b.setAttribute("aria-pressed", isActive(k) ? "true" : "false");
      b.innerHTML = rich(item);
      b.addEventListener("click", () => onClick(k));
      container.appendChild(b);
    });
  }

  function buildControls() {
    const fn = fnOf();
    segButtons($("orderSeg"), T.orders, k => state.order === k, k => {
      state.order = k;
      if (state.order !== 2) state.control = "figure";
      anim.d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]);
      updateUI();
    });

    const dirRow = $("dirRow");
    dirRow.hidden = fn.dim === 1 || state.order === 0;
    if (fn.dim === 2) {
      const varsTex = fn.vars.map(v => `$${v}$`);
      segButtons($("dirSlope"), varsTex, k => state.i === k, k => { state.i = k; updateUI(); });
      $("dirShadowWrap").hidden = state.order !== 2;
      segButtons($("dirShadow"), varsTex, k => state.j === k, k => {
        state.j = k;
        anim.d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]);
        updateUI();
      });
    }

    $("viewSeg").hidden = fn.dim === 1;
    if (fn.dim === 2) {
      segButtons($("viewSeg"), [T.views["3d"], T.views.top], k => state.view === (k === 0 ? "3d" : "top"), k => {
        state.view = k === 0 ? "3d" : "top";
        updateUI();
      });
    }

    const controlSeg = $("controlSeg");
    controlSeg.hidden = state.order !== 2;
    if (state.order === 2) {
      segButtons(controlSeg, [T.control.figure, T.control.shadow], k => state.control === (k === 0 ? "figure" : "shadow"), k => {
        state.control = k === 0 ? "figure" : "shadow";
        updateUI();
      });
    }

    // Bewegungsbuttons
    const mv = $("moveButtons");
    mv.innerHTML = "";
    const defs = fn.dim === 1
      ? [[0, -1, "◀"], [0, 1, "▶"]]
      : [[0, -1, `◀ ${fn.varsPlain[0]}`], [0, 1, `${fn.varsPlain[0]} ▶`], [1, -1, `▼ ${fn.varsPlain[1]}`], [1, 1, `${fn.varsPlain[1]} ▲`]];
    for (const [axis, sign, label] of defs) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dv-move";
      b.textContent = label;
      const shadowMode = state.order === 2 && state.control === "shadow";
      b.disabled = shadowMode && axis !== state.j;
      if (shadowMode) b.classList.add("is-shadow");
      b.addEventListener("click", () => step(axis, sign, shadowMode));
      mv.appendChild(b);
    }
    $("legend").hidden = fn.dim === 1 || state.order === 0;
    $("legend").textContent = T.legend;
  }

  // ------------------------------------------------------------------ Bewegung
  function step(axis, sign, shadow) {
    const fn = fnOf();
    if (axis >= fn.dim) return;
    if (shadow) {
      if (state.order !== 2 || axis !== state.j) return;
      const st = fn.step[axis];
      let d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]) + sign * st;
      if (Math.abs(d) < st / 2) d = sign * st;        // Δ = 0 überspringen
      const target = clamp(state.pos[axis] + d, ...fn.domain[axis]);
      d = round9(target - state.pos[axis]);
      if (Math.abs(d) < 1e-9) return;
      state.delta[state.j] = d;
    } else {
      state.pos[axis] = round9(snap(fn, axis, state.pos[axis] + sign * fn.step[axis]));
    }
    updateUI();
  }

  function setFromPick(p) {
    const fn = fnOf();
    // Schutz gegen einen Picker aus der vorherigen Ansicht/Funktion (bis zum nächsten Bild)
    if (!p || p.length !== fn.dim || !p.every(Number.isFinite)) return;
    if (state.order === 2 && state.control === "shadow") {
      const target = snap(fn, state.j, p[state.j]);
      const d = round9(target - state.pos[state.j]);
      if (Math.abs(d) > 1e-9) state.delta[state.j] = d;
    } else {
      state.pos = p.map((v, k) => round9(snap(fn, k, v)));
    }
    updateUI();
  }

  // ------------------------------------------------------------------ Panel und Texte
  function slopeUpDown(m) {
    const a = D.fmt(Math.abs(m));
    return m > 0 ? `${a} ${T.words.up}` : `${a} ${T.words.down}`;
  }

  // Kopf: Funktionsterm und kurze Erläuterung.
  function renderHead() {
    const t = txt(fnOf());
    $("fnHead").innerHTML = `<div class="dv-term">${rich("$" + t.term + "$")}</div><p class="dv-note">${rich(t.note)}</p>`;
  }

  // Rechenleiste direkt über der Interpretation: links die Position, rechts der Wert des gewählten
  // Modus; bei Ableitungen darunter die beiden verwendeten Werte, die über Linien in den
  // Differenzenquotienten münden (≈ Wert oben).
  function renderCalc() {
    const fn = fnOf();
    const C = T.calc;
    const p = state.pos;
    const i = fn.dim === 1 ? 0 : state.i, j = fn.dim === 1 ? 0 : state.j;
    const pos = fn.vars.map((v, k) => `<div>${rich(`$${v} = ${texPos(p[k])}$`)}</div>`).join("");
    let html = `<div class="dv-calc-pos"><div class="dv-calc-label">${C.position}</div>${pos}</div>`;

    const val = (cls, tex, cap) =>
      `<div class="dv-calc-val ${cls}"><div class="dv-calc-math">${rich(`$${tex}$`)}</div><div class="dv-calc-cap">${rich(cap)}</div></div>`;
    const dq = (num1, num0, h, target) => {
      const hTex = h < 0 ? `(${texPos(h)})` : texPos(h);
      const q = (r2(num1) - r2(num0)) / h;
      return `<svg class="dv-calc-lines" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true">` +
        `<line x1="25" y1="1" x2="45" y2="25"/><line x1="75" y1="1" x2="55" y2="25"/></svg>` +
        `<div class="dv-calc-dq"><div class="dv-calc-label">${C.dq}</div>` +
        `${rich(`$\\dfrac{${texNumP(num1)} - ${texNumP(num0)}}{${hTex}} = ${texNum(q)} \\approx ${target}$`)}</div>`;
    };

    let main;
    if (state.order === 0) {
      main = `<div class="dv-calc-result"><div class="dv-calc-label">${T.orders[0]}</div>${rich(`$${valTex(fn, p)} = ${texNum(fn.f(p))}$`)}</div>`;
    } else if (state.order === 1) {
      const h = unitOf(fn, i);
      const q = p.slice(); q[i] = round9(q[i] + h);
      const label = fn.dim === 1 ? T.orders[1] : C.slopeIn(fn.vars[i]);
      main = `<div class="dv-calc-result is-slope"><div class="dv-calc-label">${rich(label)}</div>${rich(`$${d1Tex(fn, i, p)} = ${texNum(fn.d1[i](p))}$`)}</div>`;
      main += `<div class="dv-calc-pair">` +
        val("is-figure", `${valTex(fn, p)} = ${texNum(fn.f(p))}`, C.figure) +
        val("is-ahead", `${valTex(fn, q)} = ${texNum(fn.f(q))}`, C.ahead(D.fmtPos(h), fn.dim === 2 ? fn.vars[i] : null)) +
        `</div>`;
      main += dq(fn.f(q), fn.f(p), h, d1Tex(fn, i, p));
    } else {
      const d = effectiveDelta(fn, p, j, state.delta[j]);
      const s = shadowOf(fn, p, j, d);
      const m = fn.d1[i](p), ms = fn.d1[i](s);
      main = `<div class="dv-calc-result is-slope"><div class="dv-calc-label">${T.orders[2]}</div>${rich(`$${d2Tex(fn, i, j, p)} = ${texNum(fn.d2[i][j](p))}$`)}</div>`;
      main += `<div class="dv-calc-pair">` +
        val("is-figure", `${d1Tex(fn, i, p)} = ${texNum(m)}`, C.figure) +
        val("is-shadow", `${d1Tex(fn, i, s)} = ${texNum(ms)}`, C.shadow) +
        `</div>`;
      main += dq(ms, m, d, d2Tex(fn, i, j, p));
    }
    html += `<div class="dv-calc-main">${main}</div>`;
    $("calc").innerHTML = html;
  }

  // Übersicht aller zweiten Ableitungen (nur zwei Variablen, 2. Ableitung).
  function renderPanel() {
    const fn = fnOf();
    const p = state.pos;
    const out = [];
    if (state.order === 2) {
      if (fn.dim === 2) {
        let tb = `<div class="dv-block"><div class="dv-block-title">${T.panel.tableTitle}</div><table class="dv-table"><thead><tr><th></th>`;
        for (let jj = 0; jj < 2; jj++) tb += `<th class="is-shadow-head">${rich(T.panel.tableCol(fn.vars[jj]))}</th>`;
        tb += "</tr></thead><tbody>";
        for (let ii = 0; ii < 2; ii++) {
          tb += `<tr><th class="is-slope-head">${rich(T.panel.tableRow(fn.vars[ii]))}</th>`;
          for (let jj = 0; jj < 2; jj++) {
            const active = ii === state.i && jj === state.j;
            tb += `<td><button type="button" class="dv-cell${active ? " is-active" : ""}" data-i="${ii}" data-j="${jj}">${rich(`$${dName(fn)}_{${fn.vars[ii]} ${fn.vars[jj]}} = ${texNum(fn.d2[ii][jj](p))}$`)}</button></td>`;
          }
          tb += "</tr>";
        }
        tb += `</tbody></table><p class="dv-note">${T.panel.tableNote}</p></div>`;
        out.push(tb);
      }
    }
    const panel = $("panel");
    panel.innerHTML = out.join("");
    panel.hidden = out.length === 0;
    panel.querySelectorAll(".dv-cell").forEach(b => b.addEventListener("click", () => {
      state.i = Number(b.dataset.i);
      state.j = Number(b.dataset.j);
      anim.d = effectiveDelta(fn, state.pos, state.j, state.delta[state.j]);
      updateUI();
    }));
  }

  function renderInterpretation() {
    const fn = fnOf();
    const t = txt(fn);
    const S = T.say;
    const p = state.pos;
    const i = fn.dim === 1 ? 0 : state.i;
    const vi = fn.varsPlain[i];
    const parts = [];
    const m = fn.d1[i](p);
    const flat = Math.abs(m) < 0.005;

    if (state.order === 0) {
      const v = D.fmt(fn.f(p));
      parts.push(t.inc ? S.valueEcon(t.out, v, t.unit) : S.valuePlain(v));
    } else if (state.order === 1) {
      if (fn.dim === 1) parts.push(flat ? S.tangentFlat : S.tangent1(D.fmt(m), slopeUpDown(m)));
      else {
        // Schritt h wie in der Rechenleiste (beim Zinssatz 0,01 statt 1 = 100 Prozentpunkte)
        const h = unitOf(fn, i);
        parts.push(flat ? S.tangent2Flat(vi) : S.tangent2(vi, D.fmt(m), slopeUpDown(m * h), D.fmtPos(h)));
      }
      if (t.inc && t.inc[i]) {
        parts.push(flat ? S.econFlat(t.inc[i], t.out)
          : S.econ(t.inc[i], m > 0 ? T.words.rises : T.words.falls, t.out, D.fmt(Math.abs(m) * unitOf(fn, i)), t.unit));
      }
      if (t.ctx1) { const c = t.ctx1(m); if (c) parts.push(c); }
    } else {
      const j = fn.dim === 1 ? 0 : state.j;
      const vj = fn.varsPlain[j];
      const d = effectiveDelta(fn, p, j, state.delta[j]);
      const s = shadowOf(fn, p, j, d);
      const ms = fn.d1[i](s);
      const f2 = fn.d2[i][j](p);
      const f2Tex = `$${d2Tex(fn, i, j, p)} = ${texNum(f2)}$`;
      parts.push(fn.dim === 1 ? S.shadow1(D.fmtPos(Math.abs(d)), d > 0) : S.shadow2(D.fmtPos(Math.abs(d)), vj, d > 0));
      const diff = ms - m;
      parts.push(Math.abs(diff) < 1e-9 ? S.compareEqual
        : S.compare(S.compareShadow, diff > 0 ? T.words.larger : T.words.smaller));
      const zero = Math.abs(f2) < 1e-9;
      if (fn.dim === 1) {
        if (zero || Math.abs(f2) < 0.005) parts.push(S.flat2);
        else {
          parts.push(S.trend1(vi, f2 > 0 ? S.incWord.inc : S.incWord.dec, f2Tex, f2 > 0 ? ">" : "<"));
          parts.push(f2 > 0 ? S.convex : S.concave);
        }
      } else if (zero) {
        parts.push(S.trend2Equal(vj, vi, `$${d2Tex(fn, i, j, p)}$`));
      } else {
        parts.push(S.trend2(vj, vi, f2 > 0 ? T.words.larger : T.words.smaller, f2Tex, f2 > 0 ? ">" : "<"));
        if (i === j) parts.push(f2 > 0 ? S.convexDir(vi) : S.concaveDir(vi));
      }
      const c = t.ctx2 && t.ctx2[`${i}${j}`];
      if (c) { const sentence = c(f2); if (sentence) parts.push(sentence); }
    }
    $("interpret").innerHTML = rich(parts.join(" "));
  }

  function renderHint() {
    const fn = fnOf();
    let h;
    if (fn.dim === 1) h = [T.hint.o0_1, T.hint.o1_1, T.hint.o2_1][state.order];
    else {
      const vi = fn.varsPlain[state.i], vo = fn.varsPlain[1 - state.i], vj = fn.varsPlain[state.j];
      h = state.order === 0 ? T.hint.o0_2 : state.order === 1 ? T.hint.o1_2(vi, vo) : T.hint.o2_2(vi, vj);
      if (state.view === "top") h += state.order === 0 ? T.hint.topValue : T.hint.top;
    }
    $("statusLine").textContent = h;
  }

  function updateUI() {
    const fn = fnOf();
    picker = null;            // wird im nächsten Bild für die aktuelle Ansicht neu gesetzt
    $("fnSelect").value = fn.id;
    buildControls();
    renderHead();
    renderCalc();
    renderPanel();
    renderInterpretation();
    renderHint();
    writeHash();
  }

  // ------------------------------------------------------------------ Kopieren / Zurücksetzen
  function copySetting() {
    const fn = fnOf();
    const t = txt(fn);
    const i = state.i, j = state.j;
    const notation = state.order === 0 ? ""
      : state.order === 1 ? (fn.dim === 1 ? `${fn.name}'` : `${dNamePlain(fn)}_${fn.varsPlain[i]}`)
      : d2Plain(fn, i, j);
    let sh = null;
    if (state.order === 2) {
      const d = effectiveDelta(fn, state.pos, j, state.delta[j]);
      sh = plainPoint(fn, shadowOf(fn, state.pos, j, d));
    }
    const view = fn.dim === 2 ? T.views[state.view] : "";
    const text = T.copyText(t.label, T.orderPlain(state.order), notation, plainPoint(fn, state.pos), sh, view);
    const done = () => { const c = $("copyStatus"); c.textContent = T.copied; setTimeout(() => { c.textContent = ""; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignorieren */ }
    ta.remove();
    done();
  }

  // ------------------------------------------------------------------ Zeichnen
  function cacheFor(fn, view) {
    const key = `${fn.id}:${view}`;
    if (!caches[key]) {
      const Tc = Object.assign({}, T.canvas, { axes: txt(fn).axes });
      caches[key] = view === "3d"
        ? window.DV_PLOT3D.buildSurfaceCache(fn, W, H, DPR, Tc)
        : window.DV_PLOT3D.buildTopCache(fn, W, H, DPR, Tc);
    }
    return caches[key];
  }

  function frame(ts) {
    if (!anim.last) anim.last = ts;
    const dt = Math.min((ts - anim.last) / 1000, 0.04);
    anim.last = ts;
    const fn = fnOf();
    sizeCanvas(fn);
    if (anim.pos.length !== fn.dim) anim.pos = state.pos.slice();

    let moving = false;
    for (let k = 0; k < fn.dim; k++) {
      const diff = state.pos[k] - anim.pos[k];
      const span = fn.domain[k][1] - fn.domain[k][0];
      if (Math.abs(diff) > 1e-4 * span) { anim.pos[k] += diff * Math.min(1, dt * 8); moving = true; }
      else anim.pos[k] = state.pos[k];
    }
    const j = fn.dim === 1 ? 0 : state.j;
    const dTarget = effectiveDelta(fn, state.pos, j, state.delta[j]);
    const dd = dTarget - anim.d;
    if (Math.abs(dd) > 1e-4) anim.d += dd * Math.min(1, dt * 8); else anim.d = dTarget;
    anim.moving = moving;
    anim.phase += dt * (moving ? 12 : 2);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const Tc = Object.assign({}, T.canvas, { axes: txt(fn).axes });
    const shadowPos = shadowOf(fn, anim.pos, j, anim.d);
    if (fn.dim === 1) {
      picker = window.DV_PLOT1D.draw(ctx, W, H, {
        fn, x: anim.pos[0], xs: shadowPos[0], order: state.order, phase: anim.phase, moving
      }, Tc);
    } else {
      const s = { fn, pos: anim.pos.slice(), shadow: shadowPos, i: state.i, j: state.j, order: state.order, phase: anim.phase, moving };
      picker = state.view === "3d"
        ? window.DV_PLOT3D.draw3D(ctx, W, H, s, Tc, cacheFor(fn, "3d"))
        : window.DV_PLOT3D.drawTop(ctx, W, H, s, Tc, cacheFor(fn, "top"));
    }
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ Eingaben
  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
  }
  canvas.addEventListener("pointerdown", ev => {
    if (!picker || !picker.pick) return;
    const p = picker.pick(...canvasPoint(ev));
    if (!p) return;
    dragging = true;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* z. B. synthetische Ereignisse */ }
    setFromPick(p);
  });
  canvas.addEventListener("pointermove", ev => {
    if (!dragging || !picker || !picker.pick) return;
    const p = picker.pick(...canvasPoint(ev));
    if (p) setFromPick(p);
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", ev => {
    const tag = (ev.target && ev.target.tagName) || "";
    if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
    const map = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowDown: [1, -1], ArrowUp: [1, 1] };
    const m = map[ev.key];
    if (!m) return;
    const fn = fnOf();
    if (m[0] >= fn.dim) return;
    ev.preventDefault();
    const shadow = state.order === 2 && (ev.shiftKey || state.control === "shadow");
    step(m[0], m[1], shadow);
  });

  $("copyButton").textContent = T.copy;
  $("resetButton").textContent = T.reset;
  $("copyButton").addEventListener("click", copySetting);
  $("resetButton").addEventListener("click", () => { resetPosition(fnOf()); updateUI(); });
  $("fnLabel").textContent = T.fnLabel;
  $("dirSlopeLabel").textContent = T.dirSlope;
  $("dirShadowLabel").textContent = T.dirShadow;

  buildSelect();
  if (!readHash()) resetPosition(fnOf());
  updateUI();
  requestAnimationFrame(frame);
})();

// figure.js – Figur (auf einem Brett entlang der Tangente) und Schattenfigur.
//
// Die Figur ist in einfacher Pseudo-3D gezeichnet: Sie kann seitlich (Profil), schräg, von vorn
// oder von hinten zu sehen sein. So blickt sie in der 3D-Schrägansicht sichtbar in die Richtung,
// nach der gerade abgeleitet wird; Mützenschirm, Gesicht und ausgestreckter Arm zeigen dorthin.
//
// Optionen:
//   x, y        Berührpunkt mit Kurve bzw. Fläche (Bildschirm)
//   boardAngle  Neigung des Bretts (Richtung der Tangente auf dem Bildschirm; bei flip bereits gespiegelt)
//   flip        horizontal spiegeln (Figur blickt nach links)
//   upright     true → Körper bleibt senkrecht (3D), sonst kippt er mit dem Brett (1D)
//   facing      [fx, fz]: Blickrichtung im Raum nach einer evtl. Spiegelung; fx ≥ 0 = nach rechts,
//               fz > 0 = vom Betrachter weg, fz < 0 = zum Betrachter hin. Standard [1, 0] (Profil).
//   gaze        [gx, gy]: Blickrichtung auf dem Bildschirm (für den ausgestreckten Arm); Standard [1, 0]
//   scale, lean, phase, moving, ghost

(function () {
  // Farbwelt: Violett (Hoodie, Mütze) als Figurfarbe, dunkles Anthrazit für Hose und Brett,
  // helle Sneaker. Kurze Haare unter der Kappe, Hoodie und Rucksack: bewusst genderneutral.
  const COL = {
    board: "#25213a", boardEdge: "#3a3456", boardStripe: "#8f72ea", wheel: "#cfc6f3",
    leg: "#2e2b40", shoe: "#f6f5fb", sole: "#4a3a9a",
    jacket: "#6d4bd8", jacketLight: "#9277ec", jacketDark: "#5034b4", sleeve: "#5c3fc4",
    pocket: "rgba(56, 34, 140, 0.28)", string: "rgba(255, 255, 255, 0.85)",
    pack: "#7e7a96", packDark: "#69657f", packStrap: "#4a4662",
    skin: "#efbf98", skinDark: "#d9a079",
    hair: "#2b2232", cap: "#2f2470", capLight: "#4d3bb0",
    eye: "#1d1a2b", contact: "#c84747"
  };
  const HIP = 30;      // Hüfthöhe über dem Brett
  const HEAD_Y = -40;  // Kopfmittelpunkt relativ zur Hüfte
  const R = 10.5;      // Kopfradius

  function roundedRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function stroke(ctx, pts, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 2 * Math.PI);
    ctx.fill();
  }

  function drawFigure(ctx, o) {
    const scale = o.scale || 1;
    const phase = o.phase || 0;
    const speed = o.moving ? 1 : 0;
    const swing = Math.sin(phase) * speed;
    const bounce = Math.abs(Math.sin(phase)) * 1.6 * speed;
    const lean = o.lean || 0;
    const ghost = !!o.ghost;
    const theta = o.boardAngle || 0;

    // Blickrichtung normieren
    let [fx, fz] = o.facing || [1, 0];
    const fn = Math.hypot(fx, fz) || 1;
    fx = Math.abs(fx / fn); fz /= fn;
    let [gx, gy] = o.gaze || [1, 0];
    const gn = Math.hypot(gx, gy) || 1;
    gx /= gn; gy /= gn;
    const yaw = Math.atan2(fz, fx);   // 0 = Profil nach rechts, +π/2 = Rücken, −π/2 = Gesicht

    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.scale(scale, scale);
    ctx.globalAlpha = ghost ? 0.42 : 1;
    if (ghost && "filter" in ctx) ctx.filter = "grayscale(65%)";

    // ---------------------------------------------------------- Brett (entlang der Tangente)
    ctx.save();
    ctx.rotate(theta);
    if (!ghost) ellipse(ctx, 0, 11, 30, 6, "rgba(30, 20, 60, 0.10)");
    // kleine Rollen unter dem Deck
    for (const wx of [-17, 17]) {
      ellipse(ctx, wx, 4.6, 2.6, 2.6, COL.boardEdge);
      ellipse(ctx, wx, 4.6, 1.5, 1.5, COL.wheel);
    }
    // Deck mit leicht hochgezogenen Enden (Kicktails)
    ctx.fillStyle = COL.board;
    ctx.beginPath();
    ctx.moveTo(-22, -1.8);
    ctx.lineTo(22, -1.8);
    ctx.quadraticCurveTo(27, -1.8, 29.5, -5);
    ctx.quadraticCurveTo(31.5, -3.2, 29.5, -0.5);
    ctx.quadraticCurveTo(27, 2.6, 22, 2.6);
    ctx.lineTo(-22, 2.6);
    ctx.quadraticCurveTo(-27, 2.6, -29.5, -0.5);
    ctx.quadraticCurveTo(-31.5, -3.2, -29.5, -5);
    ctx.quadraticCurveTo(-27, -1.8, -22, -1.8);
    ctx.closePath();
    ctx.fill();
    stroke(ctx, [[-21, 1.4], [21, 1.4]], COL.boardStripe, 1.3);
    ctx.restore();

    // Füße auf dem Brett (Brettkoordinaten) → Körperkoordinaten (Ursprung Hüfte)
    const footSpread = 6 + 5 * fx;
    const feetBoard = [[-footSpread, -3], [footSpread, -3]];
    const toBody = ([bx, by]) => {
      // Brett → Bildschirm (vor Körperdrehung)
      const sx = bx * Math.cos(theta) - by * Math.sin(theta);
      const sy = bx * Math.sin(theta) + by * Math.cos(theta);
      // Bildschirm → Körper (bei upright nur verschoben, sonst mit dem Brett gedreht)
      let x = sx, y = sy;
      if (!o.upright) { x = bx; y = by; }
      return [x, y + HIP + bounce];
    };
    const feet = feetBoard.map(toBody);

    ctx.save();
    if (!o.upright) ctx.rotate(theta);
    ctx.translate(0, -HIP - bounce);
    ctx.rotate(lean);

    const torsoW = 17 + 9 * Math.abs(fz);
    const backX = -fx * (torsoW / 2 + 2);   // Rücken-/Rucksackseite
    const awayFirst = fz > 0;               // Rucksack liegt vorn im Bild, wenn die Figur wegblickt

    // ---------------------------------------------------------- Beine
    const legs = feet.map(([fxp, fyp], k) => {
      const hipX = (k === 0 ? -1 : 1) * (2 + 2.5 * Math.abs(fz));
      const kneeX = (hipX + fxp) / 2 + (k === 0 ? 1 : -1) * swing * 2.5 + fx * 2.5;
      const kneeY = fyp * 0.52;
      return [[hipX, 0], [kneeX, kneeY], [fxp, fyp - 3]];
    });
    legs.forEach(l => stroke(ctx, l, COL.leg, 6));
    // Sneaker: helles Obermaterial auf farbiger Sohle
    feet.forEach(([x, y]) => {
      const sx = x + fx * 2, rx = 4.3 + 2.2 * fx;
      ellipse(ctx, sx, y - 1.9, rx + 0.4, 2.3, COL.sole);
      ellipse(ctx, sx - fx * 0.4, y - 3.1, rx, 2.6, COL.shoe);
    });

    // ---------------------------------------------------------- Rucksack, Arme, Oberkörper
    const shoulderY = -24;
    const drawPack = () => {
      const w = 7 + 9 * Math.max(0, fz) + 3 * fx;
      const cx = backX * (1 - 0.6 * Math.max(0, fz));
      ctx.fillStyle = COL.pack;
      roundedRect(ctx, cx - w / 2, -27, w, 21, 5);
      ctx.fill();
      ctx.fillStyle = COL.packDark;
      roundedRect(ctx, cx - w / 2 + 1.5, -14, w - 3, 7, 3);
      ctx.fill();
      // Tragegriff oben
      stroke(ctx, [[cx - 2, -27], [cx, -29], [cx + 2, -27]], COL.packStrap, 1.4);
    };
    // Schultergurt auf der Vorderseite (nur im Profil bzw. schräg sichtbar)
    const strap = () => {
      if (fx < 0.3 || fz > 0.6) return;
      const sx = -fx * torsoW * 0.18;
      stroke(ctx, [[sx, -27], [sx - fx * 1.5, -12]], COL.packStrap, 2.2);
    };
    // Zeigearm: von der Schulter in Blickrichtung (Bildschirmprojektion), leicht nach unten
    const reach = 15 + 3 * fx;
    const shoulderFront = [fx * 3, shoulderY + 2];
    const hand = [shoulderFront[0] + gx * reach, shoulderFront[1] + gy * reach + 3];
    const elbow = [shoulderFront[0] + gx * reach * 0.5, shoulderFront[1] + gy * reach * 0.5 + 4];
    const pointArm = () => {
      stroke(ctx, [shoulderFront, elbow, hand], COL.sleeve, 5.5);
      ellipse(ctx, hand[0], hand[1], 2.9, 2.9, COL.skin);
    };
    // hängender Arm mit leichtem Schwung
    const hangArm = () => {
      const sx = -fx * 3 - 3 * Math.abs(fz), sy = shoulderY + 2;
      const hx = sx - fx * 3 + swing * 4, hy = sy + 19;
      stroke(ctx, [[sx, sy], [sx - fx * 1.5 + swing * 2, sy + 10], [hx, hy]], COL.jacketDark, 5.5);
      ellipse(ctx, hx, hy + 1, 2.6, 2.6, COL.skin);
    };
    // Zeigearm liegt hinter dem Körper, wenn die Figur vom Betrachter wegblickt
    if (!awayFirst) drawPack();
    if (awayFirst) pointArm();
    hangArm();

    // Hoodie mit leichtem Verlauf (Licht von vorn oben) und abgesetztem Bund
    const grad = ctx.createLinearGradient(-torsoW / 2, 0, torsoW / 2, 0);
    grad.addColorStop(0, COL.jacketDark);
    grad.addColorStop(0.55, COL.jacket);
    grad.addColorStop(1, COL.jacketLight);
    ctx.fillStyle = grad;
    roundedRect(ctx, -torsoW / 2, -29, torsoW, 31, 8);
    ctx.fill();
    ctx.save();
    roundedRect(ctx, -torsoW / 2, -29, torsoW, 31, 8);
    ctx.clip();
    ctx.fillStyle = COL.jacketDark;
    ctx.fillRect(-torsoW / 2, -1.5, torsoW, 4);
    ctx.restore();
    // Vorderseite: Bauchtasche und Kordeln, ausgeblendet, sobald die Figur sich abwendet
    if (fz < 0.35) {
      const zx = fx * torsoW * 0.3;
      ctx.globalAlpha *= Math.min(1, (0.35 - fz) * 2.5);
      const pw = torsoW * (0.42 + 0.2 * Math.max(0, -fz));
      // Bauchtasche nur bei zugewandter Vorderseite (im Profil wäre sie nur ein Fleck am Rand)
      if (fz < -0.2) {
        ctx.fillStyle = COL.pocket;
        roundedRect(ctx, zx - pw / 2, -11, pw, 7.5, 3);
        ctx.fill();
      }
      for (const d of fz < -0.3 ? [-2.4, 2.4] : [0]) {
        stroke(ctx, [[zx + d, -26], [zx + d + fx * 0.6, -19]], COL.string, 1.1);
        ellipse(ctx, zx + d + fx * 0.6, -18.6, 0.9, 0.9, COL.string);
      }
      ctx.globalAlpha = ghost ? 0.42 : 1;
    }
    if (awayFirst) drawPack();
    else strap();
    // Kapuze: auf dem Rücken liegend, in der Vorderansicht als Kragen um den Hals
    const hoodX = -fx * torsoW * 0.28;
    const hoodRx = 5.5 + 2 * fx + 2.5 * Math.max(0, fz), hoodRy = 4 + 2.5 * Math.max(0, fz);
    ellipse(ctx, hoodX, -27.5 + 1.5 * Math.max(0, fz), hoodRx, hoodRy, COL.jacketDark);
    ellipse(ctx, hoodX + fx * 1.2, -28.2 + 1.5 * Math.max(0, fz), hoodRx * 0.62, hoodRy * 0.5, "rgba(40, 24, 110, 0.45)");
    if (!awayFirst) pointArm();

    // ---------------------------------------------------------- Kopf
    const hy = HEAD_Y;
    // Hals; kurze Haare liegen vollständig innerhalb des Kopfumrisses (siehe unten)
    ellipse(ctx, 0, -29.5, 3.6, 3, COL.skinDark);

    // Ohren bei Azimut yaw ± 90°: am Kopfrand (Vorder-/Rückansicht) hinter dem Kopf gezeichnet,
    // im Profil auf der Kopfseite nach den Haaren
    const ears = [-Math.PI / 2, Math.PI / 2].map(d => {
      const a = yaw + d;
      return { x: R * 0.92 * Math.cos(a), depth: Math.sin(a) };
    }).filter(e => e.depth < 0.25);
    const drawEar = e => {
      ellipse(ctx, e.x - fx * 0.8, hy + 1.6, 2.1, 2.7, COL.skinDark);
      ellipse(ctx, e.x - fx * 0.6, hy + 1.6, 1.2, 1.7, COL.skin);
    };
    ears.filter(e => Math.abs(e.x) > R * 0.6).forEach(drawEar);

    // Mützenschirm hinter dem Kopf, wenn die Figur wegblickt
    // (in der Vorderansicht flach und oberhalb der Augen, damit das Gesicht frei bleibt)
    const visorX = fx * R * 0.95, visorY = hy - R * 0.42 - Math.max(0, fz) * 3.2 - Math.max(0, -fz) * 1.6;
    const visor = () => {
      ctx.fillStyle = COL.cap;
      ctx.beginPath();
      ctx.ellipse(visorX + fx * 3, visorY, 3 + 6.5 * fx + 2 * Math.abs(fz), 2.6 + 1.6 * Math.max(0, fz) + 0.4 * Math.max(0, -fz), 0, 0, 2 * Math.PI);
      ctx.fill();
    };
    if (fz > 0.15) visor();

    // Kopf (Haut), Haare und Mütze innerhalb des Kopfkreises
    ellipse(ctx, 0, hy, R, R, COL.skin);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, hy, R, 0, 2 * Math.PI);
    ctx.clip();
    // Haare an der Rückseite: Kreis zur Rückseite versetzt; bei Rückansicht deckt er den Kopf ab
    // in der Vorderansicht kleiner, damit der Pony über den Augen endet
    const hairR = R * (0.95 + 0.15 * Math.max(0, fz) - 0.27 * Math.max(0, -fz));
    const hairCx = -fx * R * 0.62, hairCy = hy - R * 0.35 + fz * R * 0.45;
    ellipse(ctx, hairCx, hairCy, hairR, hairR, COL.hair);
    // Kantenglättung am Kopfrand dort, wo Haare sind (sonst schimmert ein heller Ring durch)
    ctx.save();
    ctx.beginPath();
    ctx.arc(hairCx, hairCy, hairR, 0, 2 * Math.PI);
    ctx.clip();
    ctx.strokeStyle = COL.hair;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, hy, R, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    // Mütze (oberer Teil)
    const capGrad = ctx.createLinearGradient(0, hy - R, 0, hy - R * 0.3);
    capGrad.addColorStop(0, COL.capLight);
    capGrad.addColorStop(1, COL.cap);
    ctx.fillStyle = capGrad;
    ctx.fillRect(-R - 1, hy - R - 1, 2 * R + 2, R * 0.68);
    // dünner Abschlussrand der Kappe
    ctx.fillStyle = COL.cap;
    ctx.fillRect(-R - 1, hy - R * 0.36, 2 * R + 2, 1.1);
    ctx.restore();
    ears.filter(e => Math.abs(e.x) <= R * 0.6).forEach(drawEar);
    // Mützenknopf
    ellipse(ctx, 0, hy - R + 0.6, 1.8, 1.4, COL.cap);

    // Gesicht: Merkmale auf der Kugel bei Azimut yaw (+ Versatz für die Augen)
    const onSphere = (dAz, rad) => {
      const a = yaw + dAz;
      return { x: rad * Math.cos(a), depth: Math.sin(a) };   // depth > 0: abgewandt
    };
    for (const d of [-0.55, 0.55]) {
      const e = onSphere(d, R * 0.82);
      if (e.depth < 0.12) {
        const vis = Math.min(1, (0.12 - e.depth) * 3);
        ellipse(ctx, e.x, hy + 0.5, 0.8 + 0.8 * vis, 1.6, COL.eye);
      }
    }
    // Nase nur als kleine Andeutung im Profil bzw. schräg (Flat-Design: Vorderansicht ohne Nase)
    const nose = onSphere(0, R);
    if (nose.depth < 0.45 && nose.depth > -0.75) ellipse(ctx, nose.x * 0.97, hy + 2.4, 1.3 + 0.5 * fx, 1.4, COL.skinDark);
    const mouth = onSphere(0, R * 0.74);
    if (mouth.depth < -0.15) {
      ctx.strokeStyle = "rgba(110, 56, 50, 0.8)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(mouth.x, hy + 4.4, 2.1, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
    if (fz <= 0.15) visor();

    ctx.restore();

    // Berührpunkt mit Kurve bzw. Fläche
    ctx.fillStyle = COL.contact;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  window.DV_FIGURE = { drawFigure, roundedRect };
})();

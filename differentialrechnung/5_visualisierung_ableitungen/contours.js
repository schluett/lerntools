// contours.js – Höhenlinien per Marching Squares.
// Wird für die 3D-Fläche (je Gitterzelle, damit Verdeckung beim Zeichnen stimmt) und für die
// Draufsicht (ganzes Gitter) verwendet.

(function () {
  // Segmente einer Zelle mit Ecken (0,0)=v00, (1,0)=v10, (1,1)=v11, (0,1)=v01 in lokalen Koordinaten.
  function cellSegments(v00, v10, v11, v01, level) {
    const pts = [];
    const cross = (va, vb) => (va < level) !== (vb < level);
    const t = (va, vb) => (level - va) / (vb - va);
    // Reihenfolge der Kanten: unten, rechts, oben, links (für den Sattelfall wichtig)
    if (cross(v00, v10)) pts.push([t(v00, v10), 0]);
    if (cross(v10, v11)) pts.push([1, t(v10, v11)]);
    if (cross(v01, v11)) pts.push([t(v01, v11), 1]);
    if (cross(v00, v01)) pts.push([0, t(v00, v01)]);
    if (pts.length === 2) return [[pts[0], pts[1]]];
    if (pts.length === 4) {
      // Sattelfall: Mittelwert entscheidet, welche Kanten verbunden werden.
      const center = (v00 + v10 + v11 + v01) / 4;
      const centerAbove = center >= level;
      const v00Above = v00 >= level;
      if (centerAbove === v00Above) return [[pts[0], pts[1]], [pts[2], pts[3]]];
      return [[pts[0], pts[3]], [pts[1], pts[2]]];
    }
    return [];
  }

  // Alle Segmente einer Höhenlinie auf einem Gitter; Rückgabe in Funktionskoordinaten (a, b).
  function gridContour(values, xs, ys, level) {
    const segs = [];
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < ys.length - 1; j++) {
        const local = cellSegments(values[i][j], values[i + 1][j], values[i + 1][j + 1], values[i][j + 1], level);
        for (const [p, q] of local) {
          segs.push([
            [xs[i] + p[0] * (xs[i + 1] - xs[i]), ys[j] + p[1] * (ys[j + 1] - ys[j])],
            [xs[i] + q[0] * (xs[i + 1] - xs[i]), ys[j] + q[1] * (ys[j + 1] - ys[j])]
          ]);
        }
      }
    }
    return segs;
  }

  window.DV_CONTOURS = { cellSegments, gridContour };
})();

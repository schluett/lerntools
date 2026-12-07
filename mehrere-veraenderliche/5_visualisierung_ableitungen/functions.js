// functions.js – Funktionsliste für die Visualisierung „Ableitungen“.
//
// Jede Funktion bringt Term, analytische Ableitungen, Bereich, Startposition, Schrittweiten,
// Höhenlinien-Niveaus und Texte mit. Neue Funktionen werden hier ergänzt; app.js bleibt unverändert.
//
// Konventionen (siehe claude_prompts/Plan Mathe Visualisierung Ableitungen.txt):
//   p        Position als Array: [x] bzw. [x1, x2]
//   d1[i]    erste Ableitung nach Variable i
//   d2[i][j] erst nach Variable i, dann nach Variable j ableiten (f_{x_i x_j});
//            i = Richtung der Steigung (Figur), j = Verschiebungsrichtung des Schattens.
//   Texte je Sprache unter de/en; en.name optional: sprachabhängiger Funktionsname (z. B. R statt U).
//   inc[i]:  Nebensatz „Wird … um eine Einheit erhöht,“ – das Tool ergänzt „steigt/sinkt <out> um etwa …“.
//   ctx1/ctx2: optionale Sätze zum Sachkontext; geben null zurück, wenn das Vorzeichen nicht passt.
//   unit[i]  optional: Schrittweite h für „eine Einheit weiter“ (Differenzenquotient der 1. Ableitung
//            und Sätze mit inc[i]); Standard 1. Beim Zinssatz r (Dezimalform) h = 0,01; bei den
//            Beispielen ohne Sachkontext h = 0,1, sonst wäre die Näherung auf dem kleinen Bereich zu grob.
//   nameD    optional: Funktionsname für Ableitungen, wenn der Name selbst einen Index hat (K_T → (K_T)_r).
//   yRange   optional (1D): sonst aus dem Wertebereich; oben bleibt automatisch Platz für die Figur.
//   zScale   optional (2D): Höhe des 3D-Würfels relativ zur Grundfläche (Standard 1). Größere Werte
//            strecken die Fläche senkrecht, damit Steigungsunterschiede deutlicher sichtbar werden.
//   canvasH  optional: Höhe der Grafik in Bildpunkten bei fester Breite 900 (Standard 560).

(function () {
  const LN11 = Math.log(1.1);

  const FUNCTIONS = [
    // ---------------------------------------------------------------- eine Variable
    {
      id: "umsatz", dim: 1, name: "U", vars: ["x"], varsPlain: ["x"],
      f: p => 6 * p[0] - 0.1 * p[0] * p[0],
      d1: [p => 6 - 0.2 * p[0]],
      d2: [[() => -0.2]],
      domain: [[0, 60]], yRange: [-8, 100],
      start: [15], step: [1], delta: [5],
      de: {
        label: "Umsatzfunktion (Kiosk)",
        term: "U(x) = 6x - 0{,}1x^2",
        note: "Kiosk aus der Vorlesung: Absatzmenge x (Becher Kaffee) bei Preis p = 6 − 0,1x; Umsatz U in €.",
        axes: ["Absatzmenge x", "Umsatz U(x) in €"],
        inc: ["Wird ein Becher mehr verkauft,"],
        out: "der Umsatz", unit: "€",
        ctx1: v => v > 0 ? "Diese Steigung heißt Grenzumsatz." : v < 0 ? "Der Grenzumsatz ist negativ: Ab einer Absatzmenge von 30 Bechern sinkt der Umsatz." : null,
        ctx2: { "00": v => v < 0 ? "Jeder weitere verkaufte Becher bringt weniger zusätzlichen Umsatz als der vorherige." : null }
      },
      en: {
        name: "R",
        label: "Revenue function (kiosk)",
        term: "R(x) = 6x - 0.1x^2",
        note: "Kiosk from the lecture: sales volume x (cups of coffee) at price p = 6 − 0.1x; revenue R in €.",
        axes: ["Sales volume x", "Revenue R(x) in €"],
        inc: ["If one more cup is sold,"],
        out: "revenue", unit: "€",
        ctx1: v => v > 0 ? "This slope is called marginal revenue." : v < 0 ? "Marginal revenue is negative: beyond a sales volume of 30 cups, revenue falls." : null,
        ctx2: { "00": v => v < 0 ? "Each additional cup sold brings less additional revenue than the previous one." : null }
      }
    },
    {
      id: "unternehmenswert", dim: 1, name: "W", vars: ["T"], varsPlain: ["T"],
      f: p => 5 * Math.pow(1.1, p[0]),
      d1: [p => 5 * Math.pow(1.1, p[0]) * LN11],
      d2: [[p => 5 * Math.pow(1.1, p[0]) * LN11 * LN11]],
      domain: [[0, 20]], yRange: [0, 36],
      start: [3], step: [1], delta: [3],
      de: {
        label: "Unternehmenswert (Finanzmathematik)",
        term: "W(T) = 5 \\cdot (1 + 0{,}1)^{T}",
        note: "Wachstum wie bei der Zinsrechnung $K_T = K_0\\,(1 + r)^T$: Startwert 5 Mio. €, Wachstumsrate $r = 0{,}1$ (10 % pro Jahr); $T$ in Jahren, $W$ in Mio. €.",
        axes: ["Zeit T in Jahren", "Wert W(T) in Mio. €"],
        inc: ["Vergeht ein Jahr mehr,"],
        out: "der Unternehmenswert", unit: "Mio. €",
        ctx1: null,
        ctx2: { "00": v => v > 0 ? "Der jährliche Zuwachs wird von Jahr zu Jahr größer (Zinseszinseffekt)." : null }
      },
      en: {
        name: "V",
        label: "Company value (financial mathematics)",
        term: "V(T) = 5 \\cdot (1 + 0.1)^{T}",
        note: "Growth as with compound interest $K_T = K_0\\,(1 + r)^T$: initial value 5 million €, growth rate $r = 0.1$ (10 % per year); $T$ in years, $V$ in million €.",
        axes: ["Time T in years", "Value V(T) in million €"],
        inc: ["If one more year passes,"],
        out: "the company value", unit: "million €",
        ctx1: null,
        ctx2: { "00": v => v > 0 ? "The annual increase grows from year to year (compound interest effect)." : null }
      }
    },
    {
      id: "parabel", dim: 1, name: "f", vars: ["x"], varsPlain: ["x"],
      f: p => -p[0] * p[0],
      d1: [p => -2 * p[0]],
      d2: [[() => -2]],
      domain: [[-3.2, 3.2]], yRange: [-10.5, 3.5],
      start: [-2.2], step: [0.2], delta: [0.6], unit: [0.1],
      de: {
        label: "Grundbeispiel Parabel",
        term: "f(x) = -x^2",
        note: "Dieselbe Funktion wie im Werkzeug „Erste Ableitung“.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      },
      en: {
        label: "Basic example: parabola",
        term: "f(x) = -x^2",
        note: "The same function as in the tool “First Derivative”.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      }
    },
    {
      id: "parabel2", dim: 1, name: "f", vars: ["x"], varsPlain: ["x"],
      f: p => 3 * p[0] * p[0] + 2,
      d1: [p => 6 * p[0]],
      d2: [[() => 6]],
      domain: [[-3, 3]],
      start: [-1.5], step: [0.25], delta: [0.5], unit: [0.1],
      de: {
        label: "Parabel f(x) = 3x² + 2",
        term: "f(x) = 3x^2 + 2",
        note: "Nach oben geöffnete Parabel mit dem Tiefpunkt bei x = 0.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      },
      en: {
        label: "Parabola f(x) = 3x² + 2",
        term: "f(x) = 3x^2 + 2",
        note: "Upward-opening parabola with its minimum at x = 0.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      }
    },
    {
      id: "polynom1", dim: 1, name: "f", vars: ["x"], varsPlain: ["x"],
      f: p => 3 * p[0] ** 3 + p[0] - 20,
      d1: [p => 9 * p[0] * p[0] + 1],
      d2: [[p => 18 * p[0]]],
      domain: [[-1.5, 1.5]],
      start: [-1], step: [0.1], delta: [0.5], unit: [0.1],
      de: {
        label: "Polynom i: f(x) = 3x³ + x − 20",
        term: "f(x) = 3x^3 + x - 20",
        note: "Vergleichen Sie mit Polynom ii: Die beiden Terme unterscheiden sich nur im Vorzeichen vor x.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      },
      en: {
        label: "Polynomial i: f(x) = 3x³ + x − 20",
        term: "f(x) = 3x^3 + x - 20",
        note: "Compare with polynomial ii: the two terms differ only in the sign in front of x.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      }
    },
    {
      id: "polynom2", dim: 1, name: "f", vars: ["x"], varsPlain: ["x"],
      f: p => 3 * p[0] ** 3 - p[0] - 20,
      d1: [p => 9 * p[0] * p[0] - 1],
      d2: [[p => 18 * p[0]]],
      domain: [[-1.5, 1.5]],
      start: [-1], step: [0.1], delta: [0.5], unit: [0.1],
      de: {
        label: "Polynom ii: f(x) = 3x³ − x − 20",
        term: "f(x) = 3x^3 - x - 20",
        note: "Vergleichen Sie mit Polynom i: Die beiden Terme unterscheiden sich nur im Vorzeichen vor x.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      },
      en: {
        label: "Polynomial ii: f(x) = 3x³ − x − 20",
        term: "f(x) = 3x^3 - x - 20",
        note: "Compare with polynomial i: the two terms differ only in the sign in front of x.",
        axes: ["x", "f(x)"],
        inc: null, out: "f", unit: "", ctx1: null, ctx2: {}
      }
    },
    {
      id: "marketing", dim: 1, name: "f", vars: ["x"], varsPlain: ["x"],
      f: p => 500 + 40 * Math.sqrt(p[0]),
      d1: [p => 20 / Math.sqrt(p[0])],
      d2: [[p => -10 / Math.pow(p[0], 1.5)]],
      domain: [[1, 60]], yRange: [490, 820],
      start: [10], step: [1], delta: [5],
      de: {
        label: "Marketing und Umsatz (Video 1)",
        term: "f(x) = 500 + 40\\sqrt{x}",
        note: "Beispiel aus dem Video „Konzept der Ableitung“: Marketingbudget x und Umsatz f(x), beides in Tsd. €.",
        axes: ["Marketingbudget x in Tsd. €", "Umsatz f(x) in Tsd. €"],
        inc: ["Werden tausend Euro mehr für Marketing ausgegeben,"],
        out: "der Umsatz", unit: "Tsd. €",
        ctx1: null,
        ctx2: { "00": v => v < 0 ? "Jeder weitere Euro für Marketing bringt etwas weniger zusätzlichen Umsatz als der vorherige." : null }
      },
      en: {
        label: "Marketing and revenue (video 1)",
        term: "f(x) = 500 + 40\\sqrt{x}",
        note: "Example from the video “The Concept of the Derivative”: marketing budget x and revenue f(x), both in thousand euros.",
        axes: ["Marketing budget x in thousand €", "Revenue f(x) in thousand €"],
        inc: ["If one thousand euros more is spent on marketing,"],
        out: "revenue", unit: "thousand €",
        ctx1: null,
        ctx2: { "00": v => v < 0 ? "Each additional euro spent on marketing brings slightly less additional revenue than the previous one." : null }
      }
    },

    // ---------------------------------------------------------------- zwei Variablen
    {
      id: "temperatur", dim: 2, name: "T", vars: ["x_1", "x_2"], varsPlain: ["x₁", "x₂"],
      f: p => 10 - p[0] * p[0] - p[1] * p[1],
      d1: [p => -2 * p[0], p => -2 * p[1]],
      d2: [[() => -2, () => 0], [() => 0, () => -2]],
      domain: [[-3, 3], [-3, 3]], zRange: [-8, 10],
      start: [2, -2], step: [0.25, 0.25], delta: [0.5, 0.5],
      levels: [-6, -4, -2, 0, 2, 4, 6, 8],
      view: { az: -32, el: 30 },
      de: {
        label: "Temperaturfeld",
        term: "T(x_1, x_2) = 10 - x_1^2 - x_2^2",
        note: "Beispiel aus der Vorlesung: Jeder Ort (x₁, x₂) hat eine Temperatur T(x₁, x₂).",
        axes: ["x₁", "x₂", "T"],
        inc: ["Geht man eine Einheit in Richtung x₁ und bleibt x₂ gleich,",
              "Geht man eine Einheit in Richtung x₂ und bleibt x₁ gleich,"],
        out: "die Temperatur", unit: "",
        ctx1: null,
        ctx2: {
          "01": v => Math.abs(v) < 1e-9 ? "Die Steigung in Richtung x₁ hängt hier nur von x₁ ab – eine Verschiebung in Richtung x₂ ändert sie nicht." : null,
          "10": v => Math.abs(v) < 1e-9 ? "Die Steigung in Richtung x₂ hängt hier nur von x₂ ab – eine Verschiebung in Richtung x₁ ändert sie nicht." : null
        }
      },
      en: {
        label: "Temperature field",
        term: "T(x_1, x_2) = 10 - x_1^2 - x_2^2",
        note: "Example from the lecture: every location (x₁, x₂) has a temperature T(x₁, x₂).",
        axes: ["x₁", "x₂", "T"],
        inc: ["If you go one unit in direction x₁ and x₂ stays the same,",
              "If you go one unit in direction x₂ and x₁ stays the same,"],
        out: "the temperature", unit: "",
        ctx1: null,
        ctx2: {
          "01": v => Math.abs(v) < 1e-9 ? "Here the slope in direction x₁ depends only on x₁ – a shift in direction x₂ does not change it." : null,
          "10": v => Math.abs(v) < 1e-9 ? "Here the slope in direction x₂ depends only on x₂ – a shift in direction x₁ does not change it." : null
        }
      }
    },
    {
      id: "restaurant", dim: 2, name: "y", vars: ["r_1", "r_2"], varsPlain: ["r₁", "r₂"],
      f: p => 30 * Math.pow(p[0], 0.4) * Math.pow(p[1], 0.6),
      d1: [p => 12 * Math.pow(p[0], -0.6) * Math.pow(p[1], 0.6),
           p => 18 * Math.pow(p[0], 0.4) * Math.pow(p[1], -0.4)],
      d2: [[p => -7.2 * Math.pow(p[0], -1.6) * Math.pow(p[1], 0.6),
            p => 7.2 * Math.pow(p[0], -0.6) * Math.pow(p[1], -0.4)],
           [p => 7.2 * Math.pow(p[0], -0.6) * Math.pow(p[1], -0.4),
            p => -7.2 * Math.pow(p[0], 0.4) * Math.pow(p[1], -1.4)]],
      domain: [[1, 8], [1, 16]], zRange: [0, 380],
      start: [3, 8], step: [1, 1], delta: [1, 1],
      levels: [50, 100, 150, 200, 250, 300, 350],
      view: { az: -30, el: 24 }, zScale: 1.7, canvasH: 680,
      de: {
        label: "Restaurant (Cobb-Douglas)",
        term: "y(r_1, r_2) = 30\\, r_1^{0{,}4}\\, r_2^{0{,}6}",
        note: "Personalplanung aus der Vorlesung: r₁ Köchinnen/Köche, r₂ Servicekräfte, y Anzahl der Gäste.",
        axes: ["r₁ Küche", "r₂ Service", "y Gäste"],
        inc: ["Kommt eine Person in der Küche hinzu und bleibt die Zahl der Servicekräfte gleich,",
              "Kommt eine Servicekraft hinzu und bleibt die Zahl der Personen in der Küche gleich,"],
        out: "die Zahl der Gäste", unit: "",
        ctx1: null,
        ctx2: {
          "00": v => v < 0 ? "Jede weitere Person in der Küche bringt weniger zusätzliche Gäste als die vorherige (abnehmender Grenzertrag)." : null,
          "11": v => v < 0 ? "Jede weitere Servicekraft bringt weniger zusätzliche Gäste als die vorherige (abnehmender Grenzertrag)." : null,
          "01": v => v > 0 ? "Mit mehr Servicekräften bringt eine weitere Person in der Küche mehr zusätzliche Gäste." : null,
          "10": v => v > 0 ? "Mit mehr Personen in der Küche bringt eine weitere Servicekraft mehr zusätzliche Gäste." : null
        }
      },
      en: {
        label: "Restaurant (Cobb-Douglas)",
        term: "y(r_1, r_2) = 30\\, r_1^{0.4}\\, r_2^{0.6}",
        note: "Staff planning from the lecture: r₁ kitchen staff, r₂ service staff, y number of guests.",
        axes: ["r₁ kitchen", "r₂ service", "y guests"],
        inc: ["If one more person joins the kitchen and the number of service staff stays the same,",
              "If one more person joins the service team and the number of kitchen staff stays the same,"],
        out: "the number of guests", unit: "",
        ctx1: null,
        ctx2: {
          "00": v => v < 0 ? "Each additional person in the kitchen brings fewer additional guests than the previous one (diminishing marginal returns)." : null,
          "11": v => v < 0 ? "Each additional person in the service team brings fewer additional guests than the previous one (diminishing marginal returns)." : null,
          "01": v => v > 0 ? "With more service staff, an additional person in the kitchen brings more additional guests." : null,
          "10": v => v > 0 ? "With more kitchen staff, an additional person in the service team brings more additional guests." : null
        }
      }
    },
    {
      id: "endkapital", dim: 2, name: "K_T", nameD: "(K_T)", namePlainD: "(K_T)",
      vars: ["r", "T"], varsPlain: ["r", "T"],
      // Notation wie Kapitel 2 Finanzmathematik: K_T = K_0 (1 + r)^T mit K_0 = 1000 €,
      // r Zinssatz pro Jahr in Dezimalform, T Laufzeit in Jahren. Ableitung nach T über (1 + r)^T = e^{T ln(1 + r)}.
      f: p => 1000 * Math.pow(1 + p[0], p[1]),
      d1: [p => 1000 * p[1] * Math.pow(1 + p[0], p[1] - 1),
           p => 1000 * Math.pow(1 + p[0], p[1]) * Math.log(1 + p[0])],
      d2: [[p => 1000 * p[1] * (p[1] - 1) * Math.pow(1 + p[0], p[1] - 2),
            p => 1000 * Math.pow(1 + p[0], p[1] - 1) * (1 + p[1] * Math.log(1 + p[0]))],
           [p => 1000 * Math.pow(1 + p[0], p[1] - 1) * (1 + p[1] * Math.log(1 + p[0])),
            p => 1000 * Math.pow(1 + p[0], p[1]) * Math.pow(Math.log(1 + p[0]), 2)]],
      domain: [[0, 0.1], [0, 20]], zRange: [0, 6800],
      start: [0.05, 10], step: [0.005, 1], delta: [0.02, 3], unit: [0.01, 1],
      levels: [1500, 2000, 2500, 3000, 4000, 5000, 6000],
      view: { az: -30, el: 30 },
      de: {
        label: "Endwert (Finanzmathematik)",
        term: "K_T(r, T) = 1000 \\cdot (1 + r)^{T}",
        note: "Wie in Kapitel 2 Finanzmathematik: $K_0 = 1000$ € werden $T$ Jahre lang zum Zinssatz $r$ (pro Jahr, in Dezimalform) mit Zinseszins angelegt; $K_T$ ist der Endwert in €.",
        axes: ["Zinssatz r", "Laufzeit T", "Endwert in €"],
        inc: ["Steigt der Zinssatz um einen Prozentpunkt (r um 0,01) und bleibt die Laufzeit gleich,",
              "Wird die Laufzeit um ein Jahr verlängert und bleibt der Zinssatz gleich,"],
        out: "der Endwert", unit: "€",
        ctx1: null,
        ctx2: {
          "00": v => v > 0 ? "Jeder weitere Prozentpunkt Zins bringt mehr zusätzlichen Endwert als der vorherige." : null,
          "11": v => v > 0 ? "Jedes weitere Jahr bringt mehr zusätzliches Kapital als das vorherige (Zinseszinseffekt)." : null,
          "01": v => v > 0 ? "Bei längerer Laufzeit lohnt ein höherer Zinssatz stärker." : null,
          "10": v => v > 0 ? "Bei höherem Zinssatz lohnt ein zusätzliches Jahr Laufzeit stärker." : null
        }
      },
      en: {
        label: "Final value (financial mathematics)",
        term: "K_T(r, T) = 1000 \\cdot (1 + r)^{T}",
        note: "As in Chapter 2 Financial Mathematics: $K_0 = 1000$ € is invested for $T$ years at the interest rate $r$ (per year, as a decimal) with compound interest; $K_T$ is the final value in €.",
        axes: ["Interest rate r", "Term T", "Final value in €"],
        inc: ["If the interest rate rises by one percentage point (r by 0.01) and the term stays the same,",
              "If the term is extended by one year and the interest rate stays the same,"],
        out: "the final value", unit: "€",
        ctx1: null,
        ctx2: {
          "00": v => v > 0 ? "Each additional percentage point of interest adds more to the final value than the previous one." : null,
          "11": v => v > 0 ? "Each additional year adds more capital than the previous one (compound interest effect)." : null,
          "01": v => v > 0 ? "With a longer term, a higher interest rate has a stronger effect." : null,
          "10": v => v > 0 ? "With a higher interest rate, an additional year has a stronger effect." : null
        }
      }
    },
    {
      id: "sattel", dim: 2, name: "f", vars: ["x_1", "x_2"], varsPlain: ["x₁", "x₂"],
      f: p => p[0] * p[1],
      d1: [p => p[1], p => p[0]],
      d2: [[() => 0, () => 1], [() => 1, () => 0]],
      domain: [[-3, 3], [-3, 3]], zRange: [-9, 9],
      start: [1.5, 1], step: [0.25, 0.25], delta: [0.5, 0.5],
      levels: [-8, -6, -4, -2, -1, 1, 2, 4, 6, 8],
      view: { az: -32, el: 32 },
      de: {
        label: "Sattelfläche",
        term: "f(x_1, x_2) = x_1 \\cdot x_2",
        note: "Übungsaufgabe aus der Vorlesung: Die reinen zweiten Ableitungen sind 0, die gemischten nicht.",
        axes: ["x₁", "x₂", "f"],
        inc: null, out: "f", unit: "",
        ctx1: null,
        ctx2: {
          "00": v => Math.abs(v) < 1e-9 ? "In Richtung x₁ ist die Fläche überall gerade: Die Steigung bleibt beim Verschieben in Richtung x₁ gleich." : null,
          "11": v => Math.abs(v) < 1e-9 ? "In Richtung x₂ ist die Fläche überall gerade: Die Steigung bleibt beim Verschieben in Richtung x₂ gleich." : null
        }
      },
      en: {
        label: "Saddle surface",
        term: "f(x_1, x_2) = x_1 \\cdot x_2",
        note: "Exercise from the lecture: the pure second derivatives are 0, the mixed ones are not.",
        axes: ["x₁", "x₂", "f"],
        inc: null, out: "f", unit: "",
        ctx1: null,
        ctx2: {
          "00": v => Math.abs(v) < 1e-9 ? "In direction x₁ the surface is straight everywhere: the slope stays the same when shifting in direction x₁." : null,
          "11": v => Math.abs(v) < 1e-9 ? "In direction x₂ the surface is straight everywhere: the slope stays the same when shifting in direction x₂." : null
        }
      }
    }
  ];

  // Selbsttest: analytische Ableitungen gegen zentrale Differenzen (nur Konsolenmeldung).
  function selfTest() {
    const problems = [];
    for (const fn of FUNCTIONS) {
      for (let k = 0; k < 5; k++) {
        const p = fn.domain.map(([a, b]) => a + (b - a) * (0.15 + 0.7 * ((k * 0.37 + 0.11) % 1)));
        for (let i = 0; i < fn.dim; i++) {
          const h = 1e-4 * (fn.domain[i][1] - fn.domain[i][0]);
          const pp = p.slice(); pp[i] += h;
          const pm = p.slice(); pm[i] -= h;
          const num1 = (fn.f(pp) - fn.f(pm)) / (2 * h);
          check(fn, `d1[${i}]`, fn.d1[i](p), num1, problems);
          for (let j = 0; j < fn.dim; j++) {
            const hj = 1e-4 * (fn.domain[j][1] - fn.domain[j][0]);
            const qp = p.slice(); qp[j] += hj;
            const qm = p.slice(); qm[j] -= hj;
            const num2 = (fn.d1[i](qp) - fn.d1[i](qm)) / (2 * hj);
            check(fn, `d2[${i}][${j}]`, fn.d2[i][j](p), num2, problems);
          }
        }
      }
    }
    if (problems.length) console.warn("Visualisierung Ableitungen – Selbsttest:", problems);
    else console.info("Visualisierung Ableitungen – Selbsttest der Ableitungen bestanden.");
    return problems;
  }

  function check(fn, what, exact, numeric, problems) {
    const tol = 1e-4 * Math.max(1, Math.abs(exact));
    if (!(Math.abs(exact - numeric) <= tol)) problems.push(`${fn.id} ${what}: ${exact} vs. ${numeric}`);
  }

  window.DV_FUNCTIONS = FUNCTIONS;
  window.DV_SELFTEST = selfTest;
})();

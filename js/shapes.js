/**
 * shapes.js – model kształtów (scena wektorowa) i ich geometria.
 *
 * Kształt to zwykły obiekt z parametrami, np.:
 *   { type: 'line',    x1, y1, x2, y2, color, width }
 *   { type: 'rect',    x, y, w, h,     color, width }   (x, y – lewy górny róg)
 *   { type: 'circle',  cx, cy, r,      color, width }
 *   { type: 'bezier',  points: [{x, y}, …], color, width }  (punkty kontrolne; stopień = liczba punktów − 1)
 *   { type: 'polygon', points: [{x, y}, …], color, width }  (wierzchołki; wielokąt zamknięty)
 *
 * Dlaczego wektorowo, a nie od razu w pikselach? Narysowany piksel "nie wie",
 * że należy do linii – nie dałoby się go zaznaczyć, przesunąć ani zmienić.
 * Trzymamy więc listę kształtów, a obraz z kształtami generujemy przy każdym
 * odświeżeniu (Shapes.composite) z obrazu bazowego + rasteryzacji.
 *
 * Kształty są niezmienne (immutable): każda operacja (przesunięcie, zmiana
 * rozmiaru) zwraca NOWY obiekt. Dzięki temu historia Cofnij może po prostu
 * pamiętać stare tablice kształtów.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  /** Ograniczenie wartości współrzędnych – chroni przed "zawieszeniem"
   *  pętli rysującej po wpisaniu np. 1e9 w pole tekstowe. */
  const COORD_LIMIT = 20000;
  /** Maksymalna liczba punktów krzywej / wierzchołków wielokąta. */
  const MAX_POINTS = 50;

  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUB[d]).join('');

  /** Pola punktów P₀…Pₙ₋₁: klucze x0, y0, x1, y1, … */
  function pointFields(count) {
    const f = [];
    for (let i = 0; i < count; i++) f.push({ key: `x${i}`, label: `P${sub(i)} x`, point: i }, { key: `y${i}`, label: 'y', point: i });
    return f;
  }

  /**
   * Opis typów: etykieta i parametry edytowalne w polach tekstowych.
   * Dla kształtów z listą punktów (`pointBased`) pola zależą od liczby punktów.
   */
  const TYPES = {
    line: {
      label: 'Linia',
      fields: [
        { key: 'x1', label: 'x₁' },
        { key: 'y1', label: 'y₁' },
        { key: 'x2', label: 'x₂' },
        { key: 'y2', label: 'y₂' },
      ],
    },
    rect: {
      label: 'Prostokąt',
      fields: [
        { key: 'x', label: 'x (lewy)' },
        { key: 'y', label: 'y (górny)' },
        { key: 'w', label: 'Szerokość', min: 0 },
        { key: 'h', label: 'Wysokość', min: 0 },
      ],
    },
    circle: {
      label: 'Okrąg',
      fields: [
        { key: 'cx', label: 'Środek x' },
        { key: 'cy', label: 'Środek y' },
        { key: 'r', label: 'Promień', min: 0 },
      ],
    },
    bezier: { label: 'Krzywa Béziera', pointBased: true, minPoints: 2 },
    polygon: { label: 'Wielokąt', pointBased: true, minPoints: 3 },
  };

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const toCoord = (v) => clamp(Math.round(Number(v) || 0), -COORD_LIMIT, COORD_LIMIT);
  /** Współrzędna punktu krzywej/wielokąta: ułamek (2 miejsca), żeby obroty się nie "rozjeżdżały". */
  const toCoordF = (v) => Math.round(clamp(Number(v) || 0, -COORD_LIMIT, COORD_LIMIT) * 100) / 100;

  /** Pola formularza dla typu (dla kształtów punktowych – dla `count` punktów). */
  function fields(type, count) {
    return TYPES[type].pointBased ? pointFields(count) : TYPES[type].fields;
  }

  // ---------- Tworzenie ----------

  /**
   * Tworzy kształt z parametrów (np. wpisanych w pola tekstowe).
   * Wartości są zaokrąglane, a prostokąt normalizowany: ujemna szerokość/
   * wysokość oznacza "w drugą stronę" od punktu (x, y). Kształty punktowe
   * przyjmują pola x0, y0, x1, y1, … (liczba punktów = liczba par).
   *
   * @param {string} type
   * @param {object} params
   * @param {{color: {r: number, g: number, b: number}, width: number}} style
   * @returns {object} kształt
   */
  function create(type, params, { color, width }) {
    const style = { color: { ...color }, width: clamp(Math.round(width) || 1, 1, 50) };
    if (TYPES[type].pointBased) {
      const points = [];
      for (let i = 0; i < MAX_POINTS && `x${i}` in params; i++) {
        points.push({ x: toCoordF(params[`x${i}`]), y: toCoordF(params[`y${i}`]) });
      }
      return { type, points, ...style };
    }
    const p = {};
    for (const f of TYPES[type].fields) p[f.key] = toCoord(params[f.key]);

    if (type === 'rect') {
      if (p.w < 0) { p.x += p.w; p.w = -p.w; }
      if (p.h < 0) { p.y += p.h; p.h = -p.h; }
    } else if (type === 'circle') {
      p.r = Math.abs(p.r);
    }
    return { type, ...p, ...style };
  }

  /** Kształt punktowy z listy punktów [{x, y}, …]. */
  function fromPointList(type, pts, style) {
    return create(type, pointsToParams(pts), style);
  }

  function pointsToParams(pts) {
    const p = {};
    pts.forEach((q, i) => { p[`x${i}`] = q.x; p[`y${i}`] = q.y; });
    return p;
  }

  /**
   * Tworzy kształt z dwóch punktów klikniętych myszą:
   *   linia     – początek i koniec,
   *   prostokąt – dwa przeciwległe rogi,
   *   okrąg     – środek i dowolny punkt na okręgu (wyznacza promień).
   */
  function fromPoints(type, a, b, style) {
    switch (type) {
      case 'line':
        return create(type, { x1: a.x, y1: a.y, x2: b.x, y2: b.y }, style);
      case 'rect':
        return create(type, { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }, style);
      case 'circle':
        return create(type, { cx: a.x, cy: a.y, r: Math.hypot(b.x - a.x, b.y - a.y) }, style);
      default:
        return fromPointList(type, [a, b], style);
    }
  }

  /** Parametry kształtu do wyświetlenia w polach tekstowych. */
  function params(shape) {
    if (TYPES[shape.type].pointBased) return pointsToParams(shape.points);
    const p = {};
    for (const f of TYPES[shape.type].fields) p[f.key] = shape[f.key];
    return p;
  }

  /** Liczba punktów kształtu (dla zwykłych typów – 0). */
  const pointCount = (shape) => (shape.points ? shape.points.length : 0);

  /**
   * Domyślne parametry nowego kształtu – na środku obrazu W × H.
   * count – liczba punktów kontrolnych krzywej / wierzchołków wielokąta.
   */
  function defaultParams(type, W, H, count = 4) {
    const q = (n) => Math.round(n);
    switch (type) {
      case 'line': return { x1: q(W / 4), y1: q(H / 4), x2: q((3 * W) / 4), y2: q((3 * H) / 4) };
      case 'rect': return { x: q(W / 4), y: q(H / 4), w: q(W / 2), h: q(H / 2) };
      case 'circle': return { cx: q(W / 2), cy: q(H / 2), r: q(Math.min(W, H) / 4) };
      case 'bezier': {
        // Punkty kontrolne na przemian góra–dół w poprzek obrazu ("fala")
        const pts = [];
        for (let i = 0; i < count; i++) {
          pts.push({ x: q(W * (0.15 + (0.7 * i) / Math.max(1, count - 1))), y: q(H * (i % 2 ? 0.25 : 0.75)) });
        }
        return pointsToParams(pts);
      }
      case 'polygon': {
        // Wielokąt foremny wpisany w okrąg na środku obrazu
        const r = Math.min(W, H) / 4;
        const pts = [];
        for (let i = 0; i < count; i++) {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / count;
          pts.push({ x: q(W / 2 + r * Math.cos(a)), y: q(H / 2 + r * Math.sin(a)) });
        }
        return pointsToParams(pts);
      }
      default: return {};
    }
  }

  const withParams = (shape, p) => create(shape.type, p, shape);
  const withStyle = (shape, style) => create(shape.type, params(shape), style);

  // ---------- Krzywa Béziera ----------

  /**
   * Punkt krzywej Béziera dla parametru t ∈ [0, 1] – algorytm de Casteljau.
   *
   * Krzywa stopnia n ma n + 1 punktów kontrolnych P₀…Pₙ. Dla danego t
   * dzielimy każdy odcinek łamanej kontrolnej w proporcji t : (1 − t),
   * dostając n nowych punktów; powtarzamy na nich, aż zostanie jeden –
   * to jest punkt krzywej B(t). Wynik jest ten sam co ze wzoru Bernsteina
   *   B(t) = Σ_{i=0..n} C(n, i) · tⁱ · (1 − t)ⁿ⁻ⁱ · Pᵢ,
   * ale de Casteljau używa tylko interpolacji liniowej (bez dużych
   * współczynników dwumianowych), więc jest stabilny numerycznie dla
   * dowolnego stopnia. Koszt: O(n²) na punkt.
   *
   * @param {{x: number, y: number}[]} points punkty kontrolne
   * @param {number} t
   * @returns {{x: number, y: number}}
   */
  function bezierPoint(points, t) {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    for (let level = points.length - 1; level > 0; level--) {
      for (let i = 0; i < level; i++) {
        xs[i] = (1 - t) * xs[i] + t * xs[i + 1];
        ys[i] = (1 - t) * ys[i] + t * ys[i + 1];
      }
    }
    return { x: xs[0], y: ys[0] };
  }

  /**
   * Łamana przybliżająca krzywą: punkty B(t) dla t = 0, 1/s, …, 1.
   * Liczba odcinków s zależy od długości łamanej kontrolnej (krzywa nie
   * jest od niej dłuższa) – ok. 1 odcinek na 3 px, ale nie mniej niż 16,
   * żeby krótka, mocno wygięta krzywa też była gładka.
   */
  function bezierPolyline(points) {
    let len = 0;
    for (let i = 1; i < points.length; i++) len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    const segments = clamp(Math.ceil(len / 3), 16, 3000);
    const out = [];
    for (let s = 0; s <= segments; s++) out.push(bezierPoint(points, s / segments));
    return out;
  }

  // ---------- Przekształcenia ----------

  /** Przesunięcie o wektor (dx, dy). */
  function translate(shape, dx, dy) {
    return transform(shape, BioEditor.Transform2D.translation(dx, dy));
  }

  /**
   * Przekształcenie kształtu macierzą M (współrzędne jednorodne, transform2d.js).
   *  - linia, krzywa, wielokąt: przekształcamy wszystkie punkty,
   *  - prostokąt: bez obrotu – przekształcamy rogi (zostaje prostokątem);
   *    z obrotem – zamieniamy go na wielokąt o 4 wierzchołkach (obrócony
   *    prostokąt nie jest już "osiowy", a model prostokąta tego nie opisze),
   *  - okrąg: przekształcamy środek, promień mnożymy przez skalę √|det M|.
   */
  function transform(shape, M) {
    const T = BioEditor.Transform2D;
    const map = (p) => T.apply(M, p);
    switch (shape.type) {
      case 'line': {
        const a = map({ x: shape.x1, y: shape.y1 });
        const b = map({ x: shape.x2, y: shape.y2 });
        return withParams(shape, { x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
      case 'rect': {
        const corners = getHandles(shape).map(map);
        if (T.hasRotation(M)) return fromPointList('polygon', corners, shape);
        return fromPoints('rect', corners[0], corners[2], shape);
      }
      case 'circle': {
        const c = map({ x: shape.cx, y: shape.cy });
        return withParams(shape, { cx: c.x, cy: c.y, r: shape.r * T.lengthScale(M) });
      }
      default:
        return fromPointList(shape.type, shape.points.map(map), shape);
    }
  }

  /** Środek kształtu (średnia punktów / środek prostokąta / środek okręgu) – domyślny punkt obrotu. */
  function center(shape) {
    switch (shape.type) {
      case 'line': return { x: (shape.x1 + shape.x2) / 2, y: (shape.y1 + shape.y2) / 2 };
      case 'rect': return { x: shape.x + shape.w / 2, y: shape.y + shape.h / 2 };
      case 'circle': return { x: shape.cx, y: shape.cy };
      default: {
        const n = shape.points.length;
        return {
          x: shape.points.reduce((s, p) => s + p.x, 0) / n,
          y: shape.points.reduce((s, p) => s + p.y, 0) / n,
        };
      }
    }
  }

  /**
   * Uchwyty (punkty charakterystyczne), za które można chwycić myszą:
   *   linia     – oba końce,
   *   prostokąt – cztery rogi,
   *   okrąg     – cztery punkty na okręgu (góra, prawo, dół, lewo),
   *   krzywa    – punkty kontrolne, wielokąt – wierzchołki.
   *
   * @returns {{id: string, x: number, y: number}[]}
   */
  function getHandles(shape) {
    switch (shape.type) {
      case 'line':
        return [
          { id: 'p1', x: shape.x1, y: shape.y1 },
          { id: 'p2', x: shape.x2, y: shape.y2 },
        ];
      case 'rect': {
        const { x, y, w, h } = shape;
        return [
          { id: 'nw', x, y },
          { id: 'ne', x: x + w, y },
          { id: 'se', x: x + w, y: y + h },
          { id: 'sw', x, y: y + h },
        ];
      }
      case 'circle': {
        const { cx, cy, r } = shape;
        return [
          { id: 'n', x: cx, y: cy - r },
          { id: 'e', x: cx + r, y: cy },
          { id: 's', x: cx, y: cy + r },
          { id: 'w', x: cx - r, y: cy },
        ];
      }
      default:
        return shape.points.map((p, i) => ({ id: `p${i}`, x: p.x, y: p.y }));
    }
  }

  /** Zwraca id uchwytu w odległości <= tol od punktu (x, y) albo null. */
  function handleAt(shape, x, y, tol) {
    for (const h of getHandles(shape)) {
      if (Math.abs(h.x - x) <= tol && Math.abs(h.y - y) <= tol) return h.id;
    }
    return null;
  }

  /**
   * Przeciąganie uchwytu do punktu (x, y).
   *
   * Zawsze liczymy względem kształtu z CHWILI ROZPOCZĘCIA przeciągania
   * (origin), a nie poprzedniego kroku – błędy zaokrągleń się nie kumulują.
   * W prostokącie róg przeciwległy do chwyconego jest "kotwicą": zostaje
   * w miejscu, a prostokąt rozpina się między kotwicą a kursorem (można
   * nawet "przewinąć" go na drugą stronę). W krzywej i wielokącie
   * przesuwamy po prostu chwycony punkt.
   */
  function dragHandle(origin, handleId, x, y) {
    switch (origin.type) {
      case 'line':
        return handleId === 'p1'
          ? withParams(origin, { ...params(origin), x1: x, y1: y })
          : withParams(origin, { ...params(origin), x2: x, y2: y });
      case 'rect': {
        const opposite = { nw: 'se', ne: 'sw', se: 'nw', sw: 'ne' }[handleId];
        const anchor = getHandles(origin).find((h) => h.id === opposite);
        return fromPoints('rect', anchor, { x, y }, origin);
      }
      case 'circle':
        return withParams(origin, { ...params(origin), r: Math.hypot(x - origin.cx, y - origin.cy) });
      default: {
        const i = Number(handleId.slice(1));
        return fromPointList(origin.type, origin.points.map((p, j) => (j === i ? { x, y } : p)), origin);
      }
    }
  }

  // ---------- Trafienie myszą (hit-testing) ----------

  /**
   * Odległość punktu P od odcinka AB.
   * Rzutujemy P na prostą AB: t = (AP · AB) / |AB|², przycinamy t do [0, 1]
   * (żeby zostać na odcinku), i liczymy odległość P od punktu A + t·AB.
   */
  function distanceToSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby;
    const t = len2 === 0 ? 0 : clamp(((px - ax) * abx + (py - ay) * aby) / len2, 0, 1);
    return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
  }

  /** Odległość punktu od łamanej (closed – łamana zamknięta). */
  function distanceToPolyline(pts, x, y, closed) {
    let d = Infinity;
    const n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      d = Math.min(d, distanceToSegment(x, y, a.x, a.y, b.x, b.y));
    }
    return d;
  }

  /** Odległość punktu od KONTURU kształtu (chwytamy za krawędź, nie za wnętrze). */
  function distanceToOutline(shape, x, y) {
    switch (shape.type) {
      case 'line':
        return distanceToSegment(x, y, shape.x1, shape.y1, shape.x2, shape.y2);
      case 'rect':
        return distanceToPolyline(getHandles(shape), x, y, true);
      case 'circle':
        // okrąg: |odległość od środka − promień|
        return Math.abs(Math.hypot(x - shape.cx, y - shape.cy) - shape.r);
      case 'polygon':
        return distanceToPolyline(shape.points, x, y, true);
      default:
        return distanceToPolyline(bezierPolyline(shape.points), x, y, false);
    }
  }

  /** Czy punkt (x, y) trafia w kontur kształtu (z tolerancją tol pikseli)? */
  function hitTest(shape, x, y, tol) {
    return distanceToOutline(shape, x, y) <= tol + shape.width / 2;
  }

  /** Czy dwa kształty mają te same parametry i styl? */
  function equals(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  // ---------- Rysowanie ----------

  /** Rysuje łamaną (zamkniętą lub nie) odcinkami Bresenhama. */
  function drawPolyline(img, pts, closed, style) {
    const n = pts.length;
    const R = BioEditor.Raster;
    if (n === 1) R.drawLine(img, Math.round(pts[0].x), Math.round(pts[0].y), Math.round(pts[0].x), Math.round(pts[0].y), style);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      R.drawLine(img, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), style);
    }
  }

  /** Rasteryzuje kształt do bufora img (modyfikuje img). */
  function draw(shape, img) {
    const { Raster } = BioEditor;
    switch (shape.type) {
      case 'line': Raster.drawLine(img, shape.x1, shape.y1, shape.x2, shape.y2, shape); break;
      case 'rect': Raster.drawRect(img, shape.x, shape.y, shape.w, shape.h, shape); break;
      case 'circle': Raster.drawCircle(img, shape.cx, shape.cy, shape.r, shape); break;
      case 'polygon': drawPolyline(img, shape.points, true, shape); break;
      default: drawPolyline(img, bezierPolyline(shape.points), false, shape); break;
    }
  }

  /**
   * Obraz bazowy + kształty -> NOWY obraz (baza zostaje nietknięta).
   * new Uint8ClampedArray(src) kopiuje cały bufor jedną szybką operacją.
   *
   * @param {ImageData} base
   * @param {object[]} shapes
   * @returns {ImageData}
   */
  function composite(base, shapes) {
    const out = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    for (const s of shapes) draw(s, out);
    return out;
  }

  // ---------- Zapis i odczyt (serializacja) ----------

  const FORMAT = 'bioeditor-shapes';

  /**
   * Serializacja: lista kształtów → tekst JSON (do pliku).
   * Zapisujemy też rozmiar obrazu, żeby przy wczytaniu bez obrazu
   * utworzyć kanwę o tym samym rozmiarze.
   */
  function serialize(shapes, width, height) {
    return JSON.stringify({ format: FORMAT, version: 1, width, height, shapes }, null, 2);
  }

  /**
   * Deserializacja: tekst JSON → lista kształtów. Plik pochodzi z zewnątrz,
   * więc nie ufamy mu: każdy kształt przechodzi przez create() (znany typ,
   * liczby przycięte do zakresu, poprawny styl), a nieznane pola są
   * pomijane. Błędny plik → wyjątek z opisem po polsku.
   *
   * @returns {{shapes: object[], width: number, height: number}}
   */
  function deserialize(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('Plik nie jest poprawnym JSON-em.');
    }
    if (!data || data.format !== FORMAT || !Array.isArray(data.shapes)) {
      throw new Error('To nie jest plik z figurami edytora.');
    }
    const shapes = [];
    for (const s of data.shapes) {
      if (!s || !TYPES[s.type]) continue;
      const c = s.color || {};
      const style = {
        color: { r: clamp(c.r | 0, 0, 255), g: clamp(c.g | 0, 0, 255), b: clamp(c.b | 0, 0, 255) },
        width: s.width,
      };
      if (TYPES[s.type].pointBased) {
        const pts = (Array.isArray(s.points) ? s.points : []).slice(0, MAX_POINTS);
        if (pts.length < TYPES[s.type].minPoints) continue;
        shapes.push(fromPointList(s.type, pts.map((p) => ({ x: p && p.x, y: p && p.y })), style));
      } else {
        shapes.push(create(s.type, s, style));
      }
    }
    const dim = (v, def) => clamp(Math.round(Number(v)) || def, 1, 8000);
    return { shapes, width: dim(data.width, 800), height: dim(data.height, 600) };
  }

  BioEditor.Shapes = {
    TYPES,
    MAX_POINTS,
    fields,
    create,
    fromPoints,
    fromPointList,
    params,
    pointCount,
    defaultParams,
    withParams,
    withStyle,
    bezierPoint,
    bezierPolyline,
    translate,
    transform,
    center,
    getHandles,
    handleAt,
    dragHandle,
    hitTest,
    equals,
    draw,
    drawPolyline,
    composite,
    serialize,
    deserialize,
  };
})(typeof window !== 'undefined' ? window : globalThis);

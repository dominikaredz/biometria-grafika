/**
 * Grafika 3–4: krzywe Béziera, przekształcenia jednorodne, serializacja.
 */
'use strict';

const { BioEditor, assert } = require('./pomocnicze');
const { Shapes: S, Transform2D: T } = BioEditor;

const style = { color: { r: 255, g: 0, b: 0 }, width: 1 };
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const closePt = (p, q, eps = 1e-9) => close(p.x, q.x, eps) && close(p.y, q.y, eps);

/** Wzór Bernsteina: B(t) = Σ C(n,i)·tⁱ·(1−t)ⁿ⁻ⁱ·Pᵢ – wzorzec dla de Casteljau. */
function bernstein(points, t) {
  const n = points.length - 1;
  let x = 0, y = 0, c = 1; // c = C(n, i), liczone przyrostowo
  for (let i = 0; i <= n; i++) {
    const w = c * t ** i * (1 - t) ** (n - i);
    x += w * points[i].x;
    y += w * points[i].y;
    c = (c * (n - i)) / (i + 1);
  }
  return { x, y };
}

module.exports = {
  'Bézier (de Casteljau) = wzór Bernsteina dla stopni 1–10'() {
    for (let n = 1; n <= 10; n++) {
      const pts = Array.from({ length: n + 1 }, (_, i) => ({ x: i * 17 % 50, y: (i * i * 7) % 40 }));
      for (const t of [0, 0.1, 0.37, 0.5, 0.9, 1]) assert.ok(closePt(S.bezierPoint(pts, t), bernstein(pts, t), 1e-9), `n=${n}, t=${t}`);
    }
  },

  'Bézier: krzywa zaczyna się w P₀ i kończy w Pₙ; stopień 1 = odcinek'() {
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 40 }, { x: 30, y: -5 }, { x: 50, y: 20 }];
    assert.deepStrictEqual(S.bezierPoint(pts, 0), pts[0]);
    assert.deepStrictEqual(S.bezierPoint(pts, 1), pts[3]);
    assert.deepStrictEqual(S.bezierPoint([{ x: 0, y: 0 }, { x: 10, y: 20 }], 0.5), { x: 5, y: 10 });
  },

  'macierze: obrót o 90° wokół punktu, skalowanie, złożenie z odwrotnością = identyczność'() {
    const p = T.apply(T.rotationAbout(400, 300, Math.PI / 2), { x: 500, y: 300 });
    assert.ok(closePt(p, { x: 400, y: 400 }, 1e-9), JSON.stringify(p));
    assert.ok(closePt(T.apply(T.scalingAbout(10, 10, 2), { x: 15, y: 10 }), { x: 20, y: 10 }));
    const M = T.compose(T.rotationAbout(3, 4, 0.7), T.translation(5, -2), T.scalingAbout(1, 1, 2));
    const back = T.compose(T.scalingAbout(1, 1, 0.5), T.translation(-5, 2), T.rotationAbout(3, 4, -0.7));
    const I = T.multiply(M, back);
    [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => assert.ok(close(I[i], v, 1e-9), `I[${i}] = ${I[i]}`));
  },

  'przekształcenia kształtów: wielokąt, prostokąt (obrót → wielokąt), okrąg (skala promienia)'() {
    const sq = S.fromPointList('polygon', [{ x: 300, y: 200 }, { x: 500, y: 200 }, { x: 500, y: 400 }, { x: 300, y: 400 }], style);
    const rot = S.transform(sq, T.rotationAbout(400, 300, Math.PI / 2));
    assert.deepStrictEqual(rot.points[0], { x: 500, y: 200 });
    const rect = S.create('rect', { x: 0, y: 0, w: 10, h: 20 }, style);
    assert.strictEqual(S.transform(rect, T.rotation(0.3)).type, 'polygon');
    assert.strictEqual(S.transform(rect, T.scaling(2)).type, 'rect');
    assert.strictEqual(S.transform(S.create('circle', { cx: 0, cy: 0, r: 10 }, style), T.scaling(3)).r, 30);
  },

  'zapis i odczyt figur: ten sam zestaw po serializacji; zły plik odrzucony; liczby przycięte'() {
    const shapes = [
      S.fromPointList('polygon', [{ x: 1, y: 2 }, { x: 30, y: 4 }, { x: 5, y: 60 }], style),
      S.fromPointList('bezier', [{ x: 0, y: 0 }, { x: 10, y: 50 }, { x: 40, y: 0 }], style),
      S.create('circle', { cx: 10, cy: 10, r: 5 }, style),
    ];
    const { shapes: back, width, height } = S.deserialize(S.serialize(shapes, 640, 480));
    assert.deepStrictEqual(back, shapes);
    assert.deepStrictEqual([width, height], [640, 480]);
    assert.throws(() => S.deserialize('{"a":1}'), /figurami/);
    assert.throws(() => S.deserialize('nie json'), /JSON/);
    const evil = S.deserialize(JSON.stringify({ format: 'bioeditor-shapes', shapes: [
      { type: 'line', x1: 1e12, y1: 0, x2: 0, y2: 0, color: { r: 999 }, width: 1e9 }, { type: 'nieznany' }] }));
    assert.strictEqual(evil.shapes.length, 1);
    assert.strictEqual(evil.shapes[0].x1, 20000);
    assert.strictEqual(evil.shapes[0].color.r, 255);
    assert.strictEqual(evil.shapes[0].width, 50);
  },

  'trafienie myszą: krawędź krzywej i wielokąta'() {
    const curve = S.fromPointList('bezier', [{ x: 100, y: 400 }, { x: 200, y: 100 }, { x: 400, y: 100 }, { x: 500, y: 400 }], style);
    const mid = S.bezierPoint(curve.points, 0.5);
    assert.ok(S.hitTest(curve, Math.round(mid.x), Math.round(mid.y), 3));
    assert.ok(!S.hitTest(curve, 300, 400, 3));
    const tri = S.fromPointList('polygon', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }], style);
    assert.ok(S.hitTest(tri, 50, 50, 2)); // przeciwprostokątna (krawędź zamykająca)
    assert.ok(!S.hitTest(tri, 20, 20, 2)); // wnętrze
  },
};

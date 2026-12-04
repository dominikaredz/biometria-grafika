/**
 * Grafika 1: przestrzenie barw, rasteryzacja, kształty.
 */
'use strict';

const { BioEditor, assert } = require('./pomocnicze');
const { ColorSpaces: CS, Raster: R, Shapes: S } = BioEditor;

const blank = (W, H) => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) });
const red = { color: { r: 255, g: 0, b: 0 }, width: 1 };
const countRed = (img) => img.data.filter((v, i) => i % 4 === 0 && v === 255).length;

module.exports = {
  'RGB → CMYK → RGB i RGB → HSV → RGB wracają do tego samego koloru'() {
    for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 19) {
      const k = CS.rgbToCmyk(r, g, b);
      assert.deepStrictEqual(CS.cmykToRgb(k.c, k.m, k.y, k.k), { r, g, b });
      const h = CS.rgbToHsv(r, g, b);
      assert.deepStrictEqual(CS.hsvToRgb(h.h, h.s, h.v), { r, g, b });
    }
  },

  'znane wartości: czerń, biel, HEX'() {
    assert.deepStrictEqual(CS.rgbToCmyk(0, 0, 0), { c: 0, m: 0, y: 0, k: 1 });
    assert.deepStrictEqual(CS.cmykToRgb(0, 0, 0, 0), { r: 255, g: 255, b: 255 });
    assert.strictEqual(CS.rgbToHex(255, 8, 0), '#FF0800');
  },

  'Bresenham: przekątna 20 px, linia w obie strony, obcinanie do obrazu'() {
    let img = blank(20, 20);
    R.drawLine(img, 0, 0, 19, 19, red);
    assert.strictEqual(countRed(img), 20);
    img = blank(20, 20);
    R.drawLine(img, 19, 3, 0, 10, red);
    assert.strictEqual(countRed(img), 20);
    img = blank(20, 20);
    R.drawLine(img, -50, 5, 100, 5, red);
    assert.strictEqual(countRed(img), 20);
  },

  'okrąg midpoint: piksele w odległości r ± 0,5 od środka, symetria'() {
    const img = blank(41, 41);
    R.drawCircle(img, 20, 20, 15, red);
    for (let y = 0; y < 41; y++) for (let x = 0; x < 41; x++) {
      if (img.data[(y * 41 + x) * 4] === 255) {
        assert.ok(Math.abs(Math.hypot(x - 20, y - 20) - 15) < 0.75);
        assert.strictEqual(img.data[(y * 41 + (40 - x)) * 4], 255); // lustro w poziomie
      }
    }
  },

  'kształty: trafienie w okrąg, przeciąganie rogu prostokąta, przesunięcie'() {
    const c = S.create('circle', { cx: 0, cy: 0, r: 10 }, red);
    assert.ok(S.hitTest(c, 10, 1, 2));
    assert.ok(!S.hitTest(c, 3, 1, 2));
    const rect = S.create('rect', { x: 0, y: 0, w: 10, h: 10 }, red);
    assert.deepStrictEqual(S.params(S.dragHandle(rect, 'se', -3, 4)), { x: -3, y: 0, w: 3, h: 4 });
    assert.deepStrictEqual(S.params(S.translate(S.create('line', { x1: 0, y1: 0, x2: 5, y2: 5 }, red), 2, -1)),
      { x1: 2, y1: -1, x2: 7, y2: 4 });
  },
};

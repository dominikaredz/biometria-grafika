/**
 * Biometria 4: splot z dowolną maską.
 */
'use strict';

const { BioEditor, assert, noise, maxDiff, at } = require('./pomocnicze');
const { Convolution: C } = BioEditor;

/** Wzorzec: splot z definicji (z odwróceniem maski i powieleniem brzegu). */
function reference(img, rows, { absolute = false, offset = 0 } = {}) {
  const kh = rows.length;
  const kw = rows[0].length;
  const cx = (kw - 1) >> 1;
  const cy = (kh - 1) >> 1;
  const sum = rows.flat().reduce((a, b) => a + b, 0) || 1;
  const out = new Uint8ClampedArray(img.data.length);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let j = 0; j < kh; j++) for (let i = 0; i < kw; i++) acc += rows[j][i] * at(img, x - (i - cx), y - (j - cy), c);
        acc /= sum;
        out[(y * img.width + x) * 4 + c] = (absolute ? Math.abs(acc) : acc) + offset;
      }
      out[(y * img.width + x) * 4 + 3] = 255;
    }
  }
  return out;
}

module.exports = {
  'wszystkie gotowe maski = splot z definicji'() {
    const img = noise(23, 17);
    for (const [name, p] of Object.entries(C.PRESETS)) {
      const out = C.convolve(img, { kernel: C.makeKernel(p.rows), absolute: Boolean(p.absolute) });
      assert.strictEqual(maxDiff(out.data, reference(img, p.rows, { absolute: Boolean(p.absolute) })), 0, name);
    }
  },

  'maska parzysta i niesymetryczna, ze stałą'() {
    const img = noise(15, 11, 2);
    const rows = [[1, 2], [3, 4], [0, -1], [2, 2]];
    assert.strictEqual(maxDiff(C.convolve(img, { kernel: C.makeKernel(rows), offset: 10 }).data, reference(img, rows, { offset: 10 })), 0);
  },

  'maska jednostkowa [1] nie zmienia obrazu'() {
    const img = noise(9, 9, 3);
    assert.deepStrictEqual(C.convolve(img, { kernel: C.makeKernel([[1]]) }).data, img.data);
  },

  'maska Gaussa: symetryczna, największa waga w środku'() {
    const g = C.gaussianKernel(5, 1);
    assert.strictEqual(g[2][2], 1);
    assert.strictEqual(g[0][1], g[1][0]);
    assert.ok(g[0][0] < g[1][1]);
  },

  'parsowanie maski z tekstu: ułamki, przecinki, błędy po polsku'() {
    const { kernel } = C.parseKernel('1/16 2/16\n 3,4');
    assert.deepStrictEqual(Array.from(kernel.data), [0.0625, 0.125, 3, 4]);
    assert.match(C.parseKernel('1 2\n3').error, /Wiersz 2/);
    assert.match(C.parseKernel('1 x').error, /nie jest liczbą/);
  },
};

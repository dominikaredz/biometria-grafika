/**
 * Grafika 2, Biometria 4: filtry sąsiedztwa i morfologia.
 * Główna metoda: porównanie szybkiej implementacji z wolną, oczywistą
 * implementacją "wzorcową" (liczenie wprost z definicji).
 */
'use strict';

const { BioEditor, assert, image, noise, maxDiff, at } = require('./pomocnicze');
const { Filters: F } = BioEditor;

/** Wzorzec: dowolna funkcja okna w × h (z powieleniem brzegu). */
function reference(img, w, h, fn) {
  const out = new Uint8ClampedArray(img.data.length);
  const bx = (w - 1) >> 1;
  const by = (h - 1) >> 1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      for (let c = 0; c < 3; c++) {
        const vals = [];
        for (let dy = -by; dy < h - by; dy++) for (let dx = -bx; dx < w - bx; dx++) vals.push(at(img, x + dx, y + dy, c));
        out[(y * img.width + x) * 4 + c] = fn(vals);
      }
      out[(y * img.width + x) * 4 + 3] = 255;
    }
  }
  return out;
}
const avg = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const med = (v) => v.sort((a, b) => a - b)[v.length >> 1];

module.exports = {
  'filtr uśredniający = średnia z okna (różnica tylko z zaokrąglenia)'() {
    const img = noise(23, 17);
    for (const size of [1, 3, 5, 9]) {
      assert.ok(maxDiff(F.meanFilter(img, { size }).data, reference(img, size, size, avg)) <= 1, `okno ${size}`);
    }
  },

  'filtr medianowy = mediana z okna, także okna prostokątne i parzyste'() {
    const img = noise(23, 17, 2);
    for (const [w, h] of [[3, 3], [5, 5], [7, 1], [1, 5], [4, 4], [6, 3], [2, 2]]) {
      assert.strictEqual(maxDiff(F.medianFilter(img, { width: w, height: h }).data, reference(img, w, h, med)), 0, `okno ${w}×${h}`);
    }
  },

  'mediana usuwa pojedynczy biały piksel na czarnym tle'() {
    const img = image(9, 9, (x, y) => (x === 4 && y === 4 ? 255 : 0));
    assert.strictEqual(F.medianFilter(img, { size: 3 }).data[(4 * 9 + 4) * 4], 0);
  },

  'Sobel: krawędź pionowa daje silną odpowiedź w Gx i zero w Gy'() {
    const img = image(8, 4, (x) => (x < 4 ? 0 : 200));
    const gx = F.sobel(img, { mode: 'x' });
    const gy = F.sobel(img, { mode: 'y' });
    assert.ok(gx.data[(1 * 8 + 3) * 4] > 200);
    assert.strictEqual(Math.max(...gy.data.filter((_, i) => i % 4 === 0)), 0);
  },

  'pikselizacja: każdy blok ma średni kolor swoich pikseli (także niepełne bloki)'() {
    const img = noise(23, 17, 4);
    const out = F.pixelate(img, { blockW: 5, blockH: 4 });
    let s = 0;
    for (let y = 16; y < 17; y++) for (let x = 20; x < 23; x++) s += at(img, x, y, 0);
    assert.strictEqual(out.data[(16 * 23 + 22) * 4], Math.round(s / 3));
  },

  'Kuwahara zachowuje ostrą krawędź'() {
    const img = image(20, 20, (x) => (x < 10 ? 30 : 220));
    const out = F.kuwahara(img, { size: 5 });
    assert.strictEqual(out.data[(10 * 20 + 9) * 4], 30);
    assert.strictEqual(out.data[(10 * 20 + 10) * 4], 220);
  },

  'MinRGB: zostaje tylko najmniejszy kanał'() {
    const img = image(1, 1, () => [200, 50, 120]);
    assert.deepStrictEqual(Array.from(F.minRgb(img).data), [0, 50, 0, 255]);
  },

  'dylatacja krzyżem 3×3 z jednego punktu daje 5 pikseli, erozja wraca do 1'() {
    const dot = image(7, 7, (x, y) => (x === 3 && y === 3 ? 255 : 0));
    const cross = F.createStructuringElement(3, 3, 'cross');
    const dil = F.morphology(dot, { operation: 'dilate', element: cross });
    const count = (img) => img.data.filter((v, i) => i % 4 === 0 && v === 255).length;
    assert.strictEqual(count(dil), 5);
    assert.strictEqual(count(F.morphology(dil, { operation: 'erode', element: cross })), 1);
  },

  'wydajność: filtry na 512×512 poniżej 300 ms'() {
    const big = noise(512, 512, 5);
    for (const [name, f] of [
      ['uśredniający 15', () => F.meanFilter(big, { size: 15 })],
      ['mediana 5', () => F.medianFilter(big, { size: 5 })],
      ['Kuwahara 7', () => F.kuwahara(big, { size: 7 })],
      ['Predator', () => F.predator(big, { pixelSize: 4, amount: 2 })],
    ]) {
      const t0 = performance.now();
      f();
      const ms = performance.now() - t0;
      assert.ok(ms < 300, `${name}: ${ms.toFixed(0)} ms`);
    }
  },
};

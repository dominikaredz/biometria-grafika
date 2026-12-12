/**
 * Biometria 1–2: histogram, binaryzacja, operacje na histogramie.
 */
'use strict';

const { BioEditor, assert, image, noise } = require('./pomocnicze');
const { ImageProcessing: P, Histogram: H } = BioEditor;

const range = (img) => {
  const h = H.compute(img);
  return ['r', 'g', 'b'].map((k) => P.histogramRange(h[k]));
};

module.exports = {
  'histogram: suma liczników = liczba pikseli, średnia liczona jak (R+G+B)/3 | 0'() {
    const img = noise(31, 17);
    const h = H.compute(img);
    for (const k of ['r', 'g', 'b', 'avg']) assert.strictEqual(h[k].reduce((a, b) => a + b, 0), 31 * 17);
    const one = image(1, 1, () => [10, 20, 31]);
    assert.strictEqual(H.compute(one).avg[20], 1); // (10+20+31)/3 = 20,33 → 20
  },

  'binaryzacja: tylko 0 i 255, próg działa jako v >= próg'() {
    const img = image(256, 1, (x) => x);
    const out = P.binarize(img, { channel: 'avg', threshold: 100 });
    for (let x = 0; x < 256; x++) assert.strictEqual(out.data[x * 4], x >= 100 ? 255 : 0);
  },

  'binaryzacja nie zmienia obrazu wejściowego (funkcja czysta)'() {
    const img = noise(10, 10);
    const copy = Uint8ClampedArray.from(img.data);
    P.binarize(img, { channel: 'r', threshold: 128 });
    assert.deepStrictEqual(img.data, copy);
  },

  'Otsu: próg między dwoma wzgórzami histogramu'() {
    const h = new Uint32Array(256);
    for (let v = 40; v <= 60; v++) h[v] = 100;
    for (let v = 190; v <= 210; v++) h[v] = 100;
    const t = P.otsuThreshold(h);
    assert.ok(t > 60 && t <= 190, `próg ${t}`);
  },

  'rozciąganie: zakres 100–150 → 0–255; zakres odwrócony daje negatyw'() {
    const img = image(51, 1, (x) => 100 + x);
    assert.deepStrictEqual(range(P.stretchHistogram(img, { low: 0, high: 255, mode: 'separate' }))[0], { min: 0, max: 255 });
    const inv = P.stretchHistogram(img, { low: 255, high: 0, mode: 'joint' });
    assert.strictEqual(inv.data[0], 255);
  },

  'wyrównanie: wynik obejmuje cały zakres 0–255'() {
    const img = image(64, 64, (x, y) => 90 + ((x * 7 + y * 13) % 40));
    assert.deepStrictEqual(range(P.equalizeHistogram(img, { mode: 'separate' }))[0], { min: 0, max: 255 });
  },

  'jasność/kontrast 0/0 nie zmienia obrazu, negatyw dwa razy = oryginał'() {
    const img = noise(20, 20, 3);
    assert.deepStrictEqual(P.adjustBrightnessContrast(img, { brightness: 0, contrast: 0 }).data, img.data);
    assert.deepStrictEqual(P.invert(P.invert(img)).data, img.data);
  },
};

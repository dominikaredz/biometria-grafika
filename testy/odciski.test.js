/**
 * Biometria 6: szkieletyzacja, Crossing Number, porównanie odcisków.
 */
'use strict';

const { BioEditor, assert } = require('./pomocnicze');
const { fingerprint } = require('./generuj-odcisk');
const { Skeleton: S, Fingerprint: F } = BioEditor;

const W = 80, H = 60;
const shape = (f) => {
  const b = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = f(x, y) ? 1 : 0;
  return b;
};
/** Liczba 8-spójnych składowych (obiektów). */
function components(b) {
  const seen = new Uint8Array(W * H);
  let c = 0;
  for (let i = 0; i < W * H; i++) {
    if (!b[i] || seen[i]) continue;
    c++;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, q = ny * W + nx;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && b[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
      }
    }
  }
  return c;
}
const blocks2x2 = (b) => {
  let n = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) if (b[y * W + x] && b[y * W + x + 1] && b[(y + 1) * W + x] && b[(y + 1) * W + x + 1]) n++;
  return n;
};
const countCN = (b, value) => {
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (b[y * W + x] && F.crossingNumber(b, W, H, x, y) === value) n++;
  return n;
};
const toImageData = (o) => new ImageData(o.data, o.width, o.height);

const SHAPES = {
  bar: { b: shape((x, y) => x >= 10 && x < 70 && y >= 25 && y < 35), ends: 2 },
  ring: { b: shape((x, y) => { const r = Math.hypot(x - 40, y - 30); return r >= 12 && r <= 20; }), ends: 0 },
  cross: { b: shape((x, y) => (x >= 35 && x < 45 && y >= 5 && y < 55) || (y >= 25 && y < 35 && x >= 10 && x < 70)), ends: 4 },
};

module.exports = {
  'szkielet: grubość 1 (bez bloków 2×2), zachowana spójność, właściwa liczba końców – wszystkie algorytmy'() {
    for (const alg of Object.keys(S.ALGORITHMS)) {
      for (const [name, { b, ends }] of Object.entries(SHAPES)) {
        const sk = S.skeletonize(b, W, H, alg);
        assert.strictEqual(blocks2x2(sk), 0, `${alg}/${name}: grubość`);
        assert.strictEqual(components(sk), components(b), `${alg}/${name}: spójność`);
        assert.strictEqual(countCN(sk, 1), ends, `${alg}/${name}: końce`);
      }
    }
  },

  'szkielet nie zmienia wejścia, a linia 1-pikselowa zostaje bez zmian'() {
    const line = shape((x, y) => y === 30 && x >= 10 && x < 70);
    const copy = Uint8Array.from(line);
    for (const alg of Object.keys(S.ALGORITHMS)) {
      assert.deepStrictEqual(S.skeletonize(line, W, H, alg), line, alg);
    }
    assert.deepStrictEqual(line, copy);
  },

  'Crossing Number: koniec = 1, punkt linii = 2, rozwidlenie = 3, skrzyżowanie = 4'() {
    const T = shape((x, y) => (y === 30 && x >= 10 && x <= 50) || (x === 30 && y >= 30 && y <= 50)); // "T"
    assert.strictEqual(F.crossingNumber(T, W, H, 10, 30), 1);
    assert.strictEqual(F.crossingNumber(T, W, H, 20, 30), 2);
    assert.strictEqual(F.crossingNumber(T, W, H, 30, 30), 3);
    const X = shape((x, y) => (y === 30 && x >= 10 && x <= 50) || (x === 30 && y >= 10 && y <= 50));
    assert.strictEqual(F.crossingNumber(X, W, H, 30, 30), 4);
  },

  'syntetyczny odcisk: minucje wykryte, oba główne typy obecne'() {
    const r = F.analyze(toImageData(fingerprint({ seed: 2 })));
    assert.ok(r.minutiae.length >= 8 && r.minutiae.length <= 40, `minucji: ${r.minutiae.length}`);
    assert.ok(r.counts.ending > 0 && r.counts.bifurcation > 0, JSON.stringify(r.counts));
  },

  'porównanie: ten sam palec (obrót 15°, przesunięcie, szum) rozpoznany, inny palec odrzucony'() {
    for (const alg of Object.keys(S.ALGORITHMS)) {
      const a = F.analyze(toImageData(fingerprint({ seed: 3 })), { algorithm: alg });
      const same = F.analyze(toImageData(fingerprint({ seed: 3, rotate: 15, shift: [8, -5], noiseSeed: 7, pressure: 0.85 })), { algorithm: alg });
      const other = F.analyze(toImageData(fingerprint({ seed: 8, noiseSeed: 7 })), { algorithm: alg });
      const m1 = F.match(a.minutiae, same.minutiae);
      const m2 = F.match(a.minutiae, other.minutiae);
      assert.ok(m1.same, `${alg}: ten sam palec, score ${m1.score.toFixed(2)}`);
      assert.ok(!m2.same, `${alg}: inny palec, score ${m2.score.toFixed(2)}`);
      assert.ok(Math.abs((m1.rotation * 180) / Math.PI - 15) < 10, `${alg}: obrót ${(m1.rotation * 180 / Math.PI).toFixed(1)}°`);
    }
  },

  'maska odcisku: szum tła nie udaje odcisku (regresja: stały próg 12 przy szumie ≥ 13)'() {
    const counts = [];
    for (const noise of [8, 14, 20, 28]) {
      const img = toImageData(fingerprint({ seed: 1, noiseSeed: 5, noise }));
      const r = F.analyze(img);
      // róg obrazu to tło skanera – nie może należeć do maski
      assert.strictEqual(r.mask[4 * r.W + 4], 0, `szum ${noise}: róg w masce`);
      counts.push(r.counts.ending);
    }
    // liczba zakończeń nie "wybucha" ze wzrostem szumu
    assert.ok(Math.max(...counts) <= 2 * Math.min(...counts) + 4, `zakończenia: ${counts.join(', ')}`);
  },

  'maska odcisku: odcisk na cały kadr (bez tła) nie zostaje odrzucony'() {
    const fp = fingerprint({ seed: 3, noiseSeed: 4 });
    const w = 160, h = 200;
    const crop = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 4; c++) crop.data[(y * w + x) * 4 + c] = fp.data[((y + 60) * fp.width + x + 48) * 4 + c];
      }
    }
    const r = F.analyze(toImageData(crop));
    const cover = r.mask.reduce((s, v) => s + v, 0) / r.mask.length;
    assert.ok(cover > 0.6, `maska: ${(cover * 100).toFixed(0)}%`);
  },
};

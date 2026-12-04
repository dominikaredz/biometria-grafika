/**
 * Biometria 3: zaawansowane metody binaryzacji.
 * Obraz testowy: ciemne "litery" na tle z silnym gradientem oświetlenia –
 * typowa sytuacja, w której próg globalny zawodzi, a lokalny nie.
 */
'use strict';

const { BioEditor, assert, image } = require('./pomocnicze');
const { Thresholding: T } = BioEditor;

const isDot = (x, y) => x % 20 < 4 && y % 20 < 4;
const doc = image(200, 100, (x, y) => (isDot(x, y) ? 40 : 160) + Math.floor(x * 0.4));

/** Odsetek poprawnie sklasyfikowanych pikseli (obiekt = czarny). */
function score(img) {
  let ok = 0;
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < 200; x++) if ((img.data[(y * 200 + x) * 4] === 0) === isDot(x, y)) ok++;
  }
  return ok / 20000;
}
const defaults = (m) => Object.fromEntries(T.METHODS[m].params.map((f) => [f.key, f.value]));

module.exports = {
  'każda metoda zwraca obraz binarny (tylko 0 i 255)'() {
    for (const m of Object.keys(T.METHODS)) {
      const { image: out } = T.binarize(doc, m, defaults(m));
      assert.ok(out.data.every((v, i) => i % 4 === 3 || v === 0 || v === 255), m);
    }
  },

  'Sauvola, Phansalkar, Bernsen i własna radzą sobie z gradientem oświetlenia (>= 99%)'() {
    for (const m of ['sauvola', 'phansalkar', 'bernsen', 'compensated']) {
      const s = score(T.binarize(doc, m, defaults(m)).image);
      assert.ok(s >= 0.99, `${m}: ${(s * 100).toFixed(1)}%`);
    }
  },

  'Kapur: próg pomiędzy dwoma wzgórzami histogramu'() {
    const h = new Uint32Array(256);
    for (let v = 30; v <= 70; v++) h[v] = 100;
    for (let v = 180; v <= 220; v++) h[v] = 100;
    const t = T.kapurThreshold(h);
    assert.ok(t > 70 && t <= 180, `próg ${t}`);
  },

  'średnia i odchylenie lokalne z obrazu całkowego = liczone wprost'() {
    const W = 13, H = 9;
    const g = Uint8Array.from({ length: W * H }, (_, i) => (i * 37) % 256);
    const { mean, std } = T.localStats(g, W, H, 5);
    const x = 0, y = 4; // piksel przy brzegu – okno przycięte
    const vals = [];
    for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) {
      if (xx >= 0 && yy >= 0 && xx < W && yy < H) vals.push(g[yy * W + xx]);
    }
    const m = vals.reduce((a, b) => a + b, 0) / vals.length;
    const s = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length);
    assert.ok(Math.abs(mean[y * W + x] - m) < 1e-3 && Math.abs(std[y * W + x] - s) < 1e-3);
  },
};

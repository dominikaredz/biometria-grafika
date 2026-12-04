/**
 * Grafika 5: udział terenów zielonych (i innych kolorów) w obrazie.
 */
'use strict';

const { BioEditor, assert, image, rng } = require('./pomocnicze');
const { ColorRegions: CR } = BioEditor;

module.exports = {
  'znany udział zieleni: 3 z 8 pasów zielonych (różne odcienie i jasności) = 37,5%'() {
    const colors = [[90, 170, 70], [30, 80, 35], [130, 170, 60], [40, 90, 160], [120, 120, 118], [170, 60, 50], [205, 190, 150], [250, 250, 250]];
    const img = image(80, 10, (x) => colors[(x / 10) | 0]);
    assert.strictEqual(CR.analyze(img, CR.PRESETS.green).percent, 37.5);
    assert.strictEqual(CR.analyze(img, CR.PRESETS.greenExg).percent, 37.5);
  },

  'szum: z wygładzeniem wynik HSV i ExG blisko prawdy (± 0,5 p.p.), bez wygładzenia gorzej'() {
    const r = rng(4);
    const n = () => (r() - 0.5) * 30;
    // połowa obrazu: trawa / las, połowa: droga / dach
    const img = image(200, 100, (x, y) => {
      const c = x < 100 ? (y < 50 ? [90, 170, 70] : [30, 80, 35]) : (y < 50 ? [120, 120, 118] : [170, 60, 50]);
      return c.map((v) => v + n());
    });
    const smooth = CR.analyze(img, { ...CR.PRESETS.green, smoothing: 1 }).percent;
    const exg = CR.analyze(img, { ...CR.PRESETS.greenExg, smoothing: 1 }).percent;
    const raw = CR.analyze(img, CR.PRESETS.green).percent;
    assert.ok(Math.abs(smooth - 50) <= 0.5, `HSV z wygładzeniem: ${smooth}%`);
    assert.ok(Math.abs(exg - 50) <= 0.5, `ExG z wygładzeniem: ${exg}%`);
    assert.ok(Math.abs(raw - 50) > Math.abs(smooth - 50), `bez wygładzenia: ${raw}%`);
  },

  'zakres odcienia przez 0° (czerwień 340°–20°) i piksele przezroczyste pominięte'() {
    const img = image(4, 1, (x) => [[255, 0, 0], [255, 0, 40], [0, 255, 0], [0, 0, 255]][x]);
    assert.strictEqual(CR.analyze(img, CR.PRESETS.red).percent, 50);
    img.data[3 * 4 + 3] = 0; // niebieski piksel przezroczysty – poza obrazem
    const r = CR.analyze(img, CR.PRESETS.red);
    assert.strictEqual(r.total, 3);
    assert.ok(Math.abs(r.percent - 200 / 3) < 1e-9);
  },

  'szary piksel nie jest zielony (nasycenie), wydajność: 12 Mpx < 1 s'() {
    assert.strictEqual(CR.analyze(image(1, 1, () => [100, 104, 100]), CR.PRESETS.green).count, 0);
    const big = image(4000, 3000, (x) => (x < 1000 ? [60, 160, 60] : [120, 120, 120]));
    const t0 = performance.now();
    const res = CR.analyze(big, CR.PRESETS.green);
    assert.strictEqual(res.percent, 25);
    assert.ok(performance.now() - t0 < 1000);
  },
};

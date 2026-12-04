/**
 * Biometria 5: Keystroke Dynamics – wczytanie próbek, wektory cech,
 * metryki, k-NN, Naive Bayes, centroid, drzewo, leave-one-out.
 */
'use strict';

const { BioEditor, assert, rng } = require('./pomocnicze');
const { Keystroke: K, Classifiers: C } = BioEditor;
const { generate } = require('./generuj-keystroke');

const v = (...a) => Float64Array.from(a);

module.exports = {
  'parser: separator ;, nagłówek pominięty, klawisz "Space" i przecinek'() {
    const ms = K.parseSample('Klawisz;Wcisniecie;Puszczenie\na;0;100\nSpace;150;80\n,;120;90\n');
    assert.deepStrictEqual(ms, [
      { key: 'a', flight: 0, dwell: 100 },
      { key: 'space', flight: 150, dwell: 80 },
      { key: ',', flight: 120, dwell: 90 },
    ]);
    assert.strictEqual(K.parseSample('a 0 100\nb 120 90').length, 2); // spacje jako separator
  },

  'etykieta użytkownika z nazwy folderu / początku nazwy / nazwy bez numeru'() {
    assert.strictEqual(K.labelFromPath('dane/user07/proba3.txt', 'folder'), 'user07');
    assert.strictEqual(K.labelFromPath('user07_3.txt', 'prefix'), 'user07');
    assert.strictEqual(K.labelFromPath('anna12.txt', 'letters'), 'anna');
  },

  'wykrywanie skopiowanego flight (artefakt zbioru z CEZ dla spacji)'() {
    const sample = { label: 'u', measurements: [] };
    for (let i = 0; i < 30; i++) {
      const f = 100 + i * 7;
      sample.measurements.push({ key: 'a', flight: f, dwell: 80 });
      sample.measurements.push({ key: 'space', flight: f, dwell: 300 }); // kopia poprzedniego
    }
    assert.deepStrictEqual([...K.copiedFlightKeys([sample])], ['space']);
    const { names, ignoredFlight } = K.buildFeatures([sample, sample], { set: 'dwellFlight' });
    assert.deepStrictEqual(ignoredFlight, ['space']);
    assert.ok(!names.includes('flight(space)') && names.includes('flight(a)'));
  },

  'parser czyta format z CEZ: przecinki z wyrównaniem spacjami, końce linii Windows'() {
    const ms = K.parseSample('  LShift,    0,  700\r\n       A,    0,   61\r\n   Space,  301,  964\r\n');
    assert.deepStrictEqual(ms.map((m) => m.key), ['lshift', 'a', 'space']);
    assert.deepStrictEqual(ms[2], { key: 'space', flight: 301, dwell: 964 });
    assert.strictEqual(K.labelFromPath('#01_3.txt', 'prefix'), '#01');
  },

  'metryki: znane wartości dla prostych wektorów'() {
    const a = v(0, 0, 0);
    const b = v(3, 4, 0);
    const d = (m, x = a, y = b) => C.METRICS[m].dist(x, y, {});
    assert.strictEqual(d('euclidean'), 5);
    assert.strictEqual(d('manhattan'), 7);
    assert.strictEqual(d('chebyshev'), 4);
    assert.ok(Math.abs(d('minkowski') - Math.cbrt(27 + 64)) < 1e-12);
    assert.strictEqual(d('hamming'), 2);
    assert.strictEqual(d('braycurtis', v(1, 2), v(3, 2)), 2 / 8);
    assert.strictEqual(d('canberra', v(1, 2), v(3, 2)), 2 / 4);
    assert.ok(Math.abs(d('cosine', v(1, 0), v(0, 1)) - 1) < 1e-12);
  },

  'wszystkie metryki: d(a, a) = 0 i d(a, b) = d(b, a)'() {
    const r = rng(3);
    const a = v(...Array.from({ length: 6 }, r));
    const b = v(...Array.from({ length: 6 }, r));
    for (const [name, m] of Object.entries(C.METRICS)) {
      assert.ok(Math.abs(m.dist(a, a, {})) < 1e-12, name);
      assert.ok(Math.abs(m.dist(a, b, {}) - m.dist(b, a, {})) < 1e-12, name);
    }
  },

  'k-NN i Naive Bayes rozpoznają dobrze rozdzielone klasy w 100%'() {
    const r = rng(5);
    const X = [];
    const y = [];
    for (let c = 0; c < 3; c++) for (let s = 0; s < 6; s++) {
      X.push(v(c * 10 + r(), c * -5 + r()));
      y.push('k' + c);
    }
    const D = C.distanceMatrix(X, 'euclidean');
    assert.deepStrictEqual(C.looKnn(D, y, [1, 3, 5]), [1, 1, 1]);
    assert.deepStrictEqual(C.looNaiveBayes(X, y, D, [5, 'all']), [1, 1]);
    assert.strictEqual(C.looCentroid(X, y, 'euclidean', 1), 1);
    assert.strictEqual(C.looTree(X, y), 1);
  },

  'losowe etykiety dają skuteczność bliską przypadku (brak "wycieku" odpowiedzi w LOO)'() {
    const r = rng(9);
    const X = Array.from({ length: 120 }, () => v(r(), r(), r(), r()));
    const y = X.map((_, i) => 'k' + (i % 6));
    const acc = C.looKnn(C.distanceMatrix(X, 'euclidean'), y, [5])[0];
    assert.ok(acc < 0.35, `skuteczność ${acc}`); // przypadek ≈ 1/6
  },

  'cały potok na syntetycznym zbiorze: wektor cech + k-NN > 80%'() {
    const samples = generate({ users: 10, perUser: 6, seed: 4 });
    const labels = samples.map((s) => s.label);
    for (const set of Object.keys(K.FEATURE_SETS)) {
      const { vectors } = K.buildFeatures(samples, { set });
      const acc = C.looKnn(C.metricDistanceMatrix(vectors, 'manhattan'), labels, [1])[0];
      assert.ok(acc > 0.8, `${set}: ${acc}`);
    }
  },
};

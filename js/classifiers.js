/**
 * classifiers.js – metryki odległości, klasyfikatory i testy leave-one-out.
 *
 * Dane wejściowe: tablica wektorów cech (Float64Array) i tablica etykiet
 * (np. identyfikatorów użytkowników). Moduł bez DOM.
 *
 * Leave-one-out (LOO): każdą próbkę po kolei traktujemy jako testową,
 * a wszystkie pozostałe jako treningowe. Skuteczność = odsetek próbek
 * sklasyfikowanych poprawnie. To najdokładniejsza ocena przy małych zbiorach,
 * bo do treningu zawsze używamy prawie wszystkich danych.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  // ---------- Metryki odległości ----------

  /**
   * Każda metryka: dist(a, b, params) → liczba >= 0 (0 = identyczne).
   * positive: true – metryka zakłada wartości nieujemne (Bray-Curtis,
   * Canberra), więc dostaje wektory przeskalowane do [0, 1] zamiast
   * standaryzowanych (te mają wartości ujemne).
   */
  const METRICS = {
    euclidean: {
      label: 'Euklidesowa',
      // √Σ (a_i − b_i)² – "zwykła" odległość w linii prostej
      dist(a, b) {
        let s = 0;
        for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
        return Math.sqrt(s);
      },
    },
    manhattan: {
      label: 'Manhattan',
      // Σ |a_i − b_i| – droga "po ulicach" siatki; mniej czuła na pojedyncze duże różnice
      dist(a, b) {
        let s = 0;
        for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
        return s;
      },
    },
    chebyshev: {
      label: 'Czebyszewa',
      // max |a_i − b_i| – liczy się tylko największa różnica jednej cechy
      dist(a, b) {
        let m = 0;
        for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
        return m;
      },
    },
    minkowski: {
      label: 'Minkowskiego (p = 3)',
      // (Σ |a_i − b_i|^p)^(1/p) – uogólnienie: p = 1 Manhattan, p = 2 Euklides, p → ∞ Czebyszew
      dist(a, b, { p = 3 } = {}) {
        let s = 0;
        for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]) ** p;
        return s ** (1 / p);
      },
    },
    cosine: {
      label: 'Kosinusowa',
      // 1 − cos(kąt między wektorami) – porównuje "kształt" profilu, nie skalę
      dist(a, b) {
        let ab = 0, aa = 0, bb = 0;
        for (let i = 0; i < a.length; i++) {
          ab += a[i] * b[i];
          aa += a[i] * a[i];
          bb += b[i] * b[i];
        }
        return aa && bb ? 1 - ab / Math.sqrt(aa * bb) : 1;
      },
    },
    braycurtis: {
      label: 'Bray-Curtis',
      positive: true,
      // Σ |a_i − b_i| / Σ (a_i + b_i) – różnica względna, wynik w [0, 1]
      dist(a, b) {
        let num = 0, den = 0;
        for (let i = 0; i < a.length; i++) {
          num += Math.abs(a[i] - b[i]);
          den += a[i] + b[i];
        }
        return den > 0 ? num / den : 0;
      },
    },
    canberra: {
      label: 'Canberra',
      positive: true,
      // Σ |a_i − b_i| / (|a_i| + |b_i|) – każda cecha waży tyle samo, niezależnie od skali
      dist(a, b) {
        let s = 0;
        for (let i = 0; i < a.length; i++) {
          const den = Math.abs(a[i]) + Math.abs(b[i]);
          if (den > 0) s += Math.abs(a[i] - b[i]) / den;
        }
        return s;
      },
    },
    hamming: {
      label: 'Hamminga (tolerancja 0,5σ)',
      // Liczba cech, które RÓŻNIĄ SIĘ – dla liczb rzeczywistych "różne" znaczy
      // |a_i − b_i| > tolerancja (na cechach standaryzowanych 0,5 odchylenia).
      dist(a, b, { tolerance = 0.5 } = {}) {
        let s = 0;
        for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > tolerance) s++;
        return s;
      },
    },
  };

  /**
   * Macierz odległości N × N (symetryczna) – liczona raz dla metryki,
   * potem używana przez wszystkie k i klasyfikatory. Koszt: O(N²·d).
   */
  function distanceMatrix(vectors, metric, params = {}) {
    const n = vectors.length;
    const D = new Float64Array(n * n);
    const f = METRICS[metric].dist;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = f(vectors[i], vectors[j], params);
        D[i * n + j] = d;
        D[j * n + i] = d;
      }
    }
    return D;
  }

  /** Indeksy pozostałych próbek posortowane od najbliższej do próbki i. */
  function neighbours(D, n, i) {
    const idx = [];
    for (let j = 0; j < n; j++) if (j !== i) idx.push(j);
    idx.sort((a, b) => D[i * n + a] - D[i * n + b]);
    return idx;
  }

  // ---------- k-NN ----------

  /**
   * k najbliższych sąsiadów: wynik = etykieta najczęstsza wśród k najbliższych.
   * Remis: wygrywa klasa, której przedstawiciel pojawia się wcześniej na
   * liście sąsiadów – sąsiedzi są posortowani, więc to klasa z bliższym
   * najbliższym sąsiadem.
   * weighted: głos sąsiada ma wagę 1 / (odległość + ε) – bliżsi ważą więcej.
   */
  function knnVote(order, D, n, i, labels, k, weighted) {
    const votes = new Map();
    const firstSeen = new Map();
    const kk = Math.min(k, order.length);
    for (let t = 0; t < kk; t++) {
      const j = order[t];
      const w = weighted ? 1 / (D[i * n + j] + 1e-9) : 1;
      votes.set(labels[j], (votes.get(labels[j]) || 0) + w);
      if (!firstSeen.has(labels[j])) firstSeen.set(labels[j], t);
    }
    let best = null;
    for (const [label, v] of votes) {
      if (best === null || v > votes.get(best) + 1e-12
        || (Math.abs(v - votes.get(best)) <= 1e-12 && firstSeen.get(label) < firstSeen.get(best))) best = label;
    }
    return best;
  }

  /**
   * LOO dla k-NN, od razu dla wielu wartości k (sąsiadów sortujemy raz
   * na próbkę, a potem tylko liczymy głosy dla kolejnych k).
   *
   * @returns {number[]} skuteczność (0–1) dla każdego k z listy ks
   */
  function looKnn(D, labels, ks, { weighted = false } = {}) {
    const n = labels.length;
    const correct = new Array(ks.length).fill(0);
    for (let i = 0; i < n; i++) {
      const order = neighbours(D, n, i);
      ks.forEach((k, idx) => {
        if (knnVote(order, D, n, i, labels, k, weighted) === labels[i]) correct[idx]++;
      });
    }
    return correct.map((c) => c / n);
  }

  // ---------- Naive Bayes ----------

  /**
   * Gaussowski naiwny klasyfikator Bayesa.
   *
   * Twierdzenie Bayesa: P(klasa | x) ∝ P(klasa) · P(x | klasa).
   * "Naiwne" założenie: cechy są niezależne, więc
   *   P(x | klasa) = Π_j N(x_j; μ_j, σ_j²)
   * – iloczyn rozkładów normalnych każdej cechy (μ, σ² liczone z próbek
   * treningowych danej klasy). Liczymy na logarytmach (suma zamiast
   * iloczynu), żeby uniknąć liczb zbyt małych dla komputera.
   *
   * Wariancje "kurczymy" w stronę wariancji całego zbioru treningowego:
   *   σ_j² = (Σ (x − μ)² + λ · σ_j,global²) / (n_klasy + λ)
   * Bez tego klasa z 1–2 próbkami miałaby wariancję ≈ 0 i absurdalnie
   * pewne (albo zerowe) prawdopodobieństwa.
   *
   * @param {Float64Array[]} train wektory treningowe
   * @param {string[]} trainLabels
   * @param {Float64Array} x próbka testowa
   * @returns {string} przewidziana etykieta
   */
  function naiveBayesPredict(train, trainLabels, x, lambda = 1) {
    const d = x.length;
    const n = train.length;
    const gMean = new Float64Array(d);
    const gVar = new Float64Array(d);
    for (const v of train) for (let j = 0; j < d; j++) gMean[j] += v[j] / n;
    for (const v of train) for (let j = 0; j < d; j++) gVar[j] += (v[j] - gMean[j]) ** 2 / n;
    for (let j = 0; j < d; j++) gVar[j] = Math.max(gVar[j], 1e-6);

    const groups = new Map();
    train.forEach((v, i) => {
      if (!groups.has(trainLabels[i])) groups.set(trainLabels[i], []);
      groups.get(trainLabels[i]).push(v);
    });

    let best = null;
    let bestLog = -Infinity;
    for (const [label, vs] of groups) {
      let logp = Math.log(vs.length / n); // prior P(klasa)
      for (let j = 0; j < d; j++) {
        let mu = 0;
        for (const v of vs) mu += v[j];
        mu /= vs.length;
        let ss = 0;
        for (const v of vs) ss += (v[j] - mu) ** 2;
        const variance = (ss + lambda * gVar[j]) / (vs.length + lambda);
        logp += -0.5 * Math.log(2 * Math.PI * variance) - ((x[j] - mu) ** 2) / (2 * variance);
      }
      if (logp > bestLog) {
        bestLog = logp;
        best = label;
      }
    }
    return best;
  }

  /**
   * LOO dla Naive Bayes "dla k najbliższych sąsiadów": model Bayesa
   * trenujemy tylko na k próbkach najbliższych testowej (wg metryki).
   * Łączy to lokalność k-NN (liczą się tylko podobne próbki) z ważeniem
   * cech przez ich zmienność w każdej klasie (Bayes). k = 'all' –
   * klasyczny Naive Bayes na całym zbiorze (wtedy metryka nie ma znaczenia).
   *
   * @param {Float64Array[]} vectors
   * @param {string[]} labels
   * @param {Float64Array|null} D macierz odległości (null dla k = 'all')
   * @param {(number|'all')[]} ks
   * @returns {number[]} skuteczność dla każdego k
   */
  function looNaiveBayes(vectors, labels, D, ks) {
    const n = labels.length;
    const correct = new Array(ks.length).fill(0);
    for (let i = 0; i < n; i++) {
      const order = D ? neighbours(D, n, i) : [...Array(n).keys()].filter((j) => j !== i);
      ks.forEach((k, idx) => {
        const chosen = k === 'all' ? order : order.slice(0, k);
        const pred = naiveBayesPredict(chosen.map((j) => vectors[j]), chosen.map((j) => labels[j]), vectors[i]);
        if (pred === labels[i]) correct[idx]++;
      });
    }
    return correct.map((c) => c / n);
  }

  // ---------- Dodatkowe: najbliższy centroid (k-Means) ----------

  /**
   * k-Means: dzieli zbiór punktów na m grup (klastrów).
   *  1. Start: m różnych punktów jako środki (deterministycznie: rozłożone
   *     równomiernie w zbiorze – wynik powtarzalny).
   *  2. Każdy punkt przypisujemy do najbliższego środka.
   *  3. Środek = średnia przypisanych punktów.
   *  4. Powtarzamy 2–3, aż przypisania przestaną się zmieniać.
   */
  function kMeans(points, m, maxIter = 20) {
    const d = points[0].length;
    m = Math.min(m, points.length);
    let centers = Array.from({ length: m }, (_, c) => Float64Array.from(points[Math.floor((c * points.length) / m)]));
    let assign = new Int32Array(points.length).fill(-1);
    for (let it = 0; it < maxIter; it++) {
      let changed = false;
      points.forEach((p, i) => {
        let best = 0, bestD = Infinity;
        centers.forEach((c, ci) => {
          const dd = METRICS.euclidean.dist(p, c);
          if (dd < bestD) { bestD = dd; best = ci; }
        });
        if (assign[i] !== best) { assign[i] = best; changed = true; }
      });
      if (!changed) break;
      centers = centers.map((c, ci) => {
        const members = points.filter((_, i) => assign[i] === ci);
        if (!members.length) return c;
        const nc = new Float64Array(d);
        for (const p of members) for (let j = 0; j < d; j++) nc[j] += p[j] / members.length;
        return nc;
      });
    }
    return centers;
  }

  /**
   * LOO dla klasyfikatora "najbliższy centroid": każdą klasę (użytkownika)
   * streszczamy m środkami z k-Means (m = 1 → po prostu średni wektor
   * użytkownika), a próbkę przypisujemy do klasy najbliższego środka.
   */
  function looCentroid(vectors, labels, metric, m = 1) {
    const n = labels.length;
    const vecsFor = metricVectors(vectors, metric);
    let correct = 0;
    for (let i = 0; i < n; i++) {
      const groups = new Map();
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        if (!groups.has(labels[j])) groups.set(labels[j], []);
        groups.get(labels[j]).push(vecsFor[j]);
      }
      let best = null, bestD = Infinity;
      for (const [label, pts] of groups) {
        for (const c of kMeans(pts, m)) {
          const dd = METRICS[metric].dist(vecsFor[i], c);
          if (dd < bestD) { bestD = dd; best = label; }
        }
      }
      if (best === labels[i]) correct++;
    }
    return correct / n;
  }

  // ---------- Dodatkowe: drzewo decyzyjne ----------

  /**
   * Drzewo decyzyjne CART: w każdym węźle szukamy pytania "cecha_j <= próg?",
   * które najlepiej rozdziela klasy – minimalizuje ważony współczynnik Giniego
   *   Gini = 1 − Σ p_c²   (0 = w węźle tylko jedna klasa).
   * Dzielimy dane na dwie gałęzie i powtarzamy rekurencyjnie, aż węzeł
   * będzie czysty, osiągniemy maxDepth albo w węźle zostanie < 2·minLeaf
   * próbek. Liść zwraca najczęstszą klasę.
   */
  function buildTree(X, y, idx, depth, { maxDepth, minLeaf }) {
    const counts = new Map();
    for (const i of idx) counts.set(y[i], (counts.get(y[i]) || 0) + 1);
    let major = null;
    for (const [c, v] of counts) if (major === null || v > counts.get(major)) major = c;
    if (counts.size === 1 || depth >= maxDepth || idx.length < 2 * minLeaf) return { leaf: major };

    const gini = (m, total) => {
      let s = 0;
      for (const v of m.values()) s += (v / total) ** 2;
      return 1 - s;
    };
    let best = null;
    const d = X[0].length;
    for (let j = 0; j < d; j++) {
      const sorted = [...idx].sort((a, b) => X[a][j] - X[b][j]);
      const left = new Map();
      const right = new Map(counts);
      for (let t = 0; t < sorted.length - 1; t++) {
        const c = y[sorted[t]];
        left.set(c, (left.get(c) || 0) + 1);
        right.set(c, right.get(c) - 1);
        if (right.get(c) === 0) right.delete(c);
        const nl = t + 1;
        const nr = sorted.length - nl;
        if (nl < minLeaf || nr < minLeaf || X[sorted[t]][j] === X[sorted[t + 1]][j]) continue;
        const score = (nl * gini(left, nl) + nr * gini(right, nr)) / sorted.length;
        if (!best || score < best.score) {
          best = { score, feature: j, threshold: (X[sorted[t]][j] + X[sorted[t + 1]][j]) / 2 };
        }
      }
    }
    if (!best) return { leaf: major };
    const L = idx.filter((i) => X[i][best.feature] <= best.threshold);
    const R = idx.filter((i) => X[i][best.feature] > best.threshold);
    return {
      feature: best.feature,
      threshold: best.threshold,
      left: buildTree(X, y, L, depth + 1, { maxDepth, minLeaf }),
      right: buildTree(X, y, R, depth + 1, { maxDepth, minLeaf }),
    };
  }

  function treePredict(node, x) {
    while (node.leaf === undefined) node = x[node.feature] <= node.threshold ? node.left : node.right;
    return node.leaf;
  }

  /** LOO dla drzewa decyzyjnego (drzewo budowane od nowa dla każdej próbki). */
  function looTree(vectors, labels, { maxDepth = 20, minLeaf = 1 } = {}) {
    const n = labels.length;
    let correct = 0;
    for (let i = 0; i < n; i++) {
      const idx = [...Array(n).keys()].filter((j) => j !== i);
      const tree = buildTree(vectors, labels, idx, 0, { maxDepth, minLeaf });
      if (treePredict(tree, vectors[i]) === labels[i]) correct++;
    }
    return correct / n;
  }

  // ---------- Pomocnicze ----------

  /**
   * Wektory dla danej metryki: metryki "positive" dostają cechy
   * przeskalowane min-max do [0, 1] (liczone z całego zbioru).
   */
  const scaledCache = new WeakMap();
  function metricVectors(vectors, metric) {
    if (!METRICS[metric].positive) return vectors;
    if (scaledCache.has(vectors)) return scaledCache.get(vectors);
    const d = vectors[0].length;
    const min = new Float64Array(d).fill(Infinity);
    const max = new Float64Array(d).fill(-Infinity);
    for (const v of vectors) for (let j = 0; j < d; j++) {
      if (v[j] < min[j]) min[j] = v[j];
      if (v[j] > max[j]) max[j] = v[j];
    }
    const scaled = vectors.map((v) => {
      const s = new Float64Array(d);
      for (let j = 0; j < d; j++) s[j] = max[j] > min[j] ? (v[j] - min[j]) / (max[j] - min[j]) : 0;
      return s;
    });
    scaledCache.set(vectors, scaled);
    return scaled;
  }

  /** Macierz odległości dla metryki (z właściwym skalowaniem wektorów). */
  function metricDistanceMatrix(vectors, metric) {
    return distanceMatrix(metricVectors(vectors, metric), metric);
  }

  BioEditor.Classifiers = {
    METRICS,
    distanceMatrix,
    metricDistanceMatrix,
    metricVectors,
    looKnn,
    looNaiveBayes,
    naiveBayesPredict,
    kMeans,
    looCentroid,
    buildTree,
    treePredict,
    looTree,
  };
})(typeof window !== 'undefined' ? window : globalThis);

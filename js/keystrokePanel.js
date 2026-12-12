/**
 * keystrokePanel.js – interfejs zadania z klasyfikacji (Keystroke Dynamics):
 * wczytanie plików z próbkami, ustawienia testów i tabele wyników
 * leave-one-out w obszarze roboczym (zamiast obrazu).
 *
 * Obliczenia są w keystroke.js (wektory cech) i classifiers.js
 * (metryki, klasyfikatory, LOO) – tu tylko DOM i kolejność kroków.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});
  const { Keystroke, Classifiers } = BioEditor;

  const pct = (x) => (x * 100).toFixed(1) + '%';
  /** Oddanie sterowania przeglądarce – żeby pasek postępu się odświeżył. */
  const yieldToBrowser = () => new Promise((r) => setTimeout(r, 0));

  /** Tworzy element z klasą i tekstem (tekst zawsze przez textContent – bezpiecznie). */
  function h(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /**
   * @param {object} el elementy panelu i widoku wyników (patrz main.js)
   * @param {{setStatus: (text: string) => void}} hooks
   */
  function create(el, { setStatus }) {
    /** Wczytane pliki: { path, text } – etykiety liczymy przy każdym uruchomieniu (zależą od reguły). */
    let files = [];
    let running = false;

    for (const [key, set] of Object.entries(Keystroke.FEATURE_SETS)) el.features.add(new Option(set.label, key));
    el.features.add(new Option('Wszystkie zestawy (porównanie)', 'all'));
    el.features.value = 'all';

    function samples(rule = el.labelRule.value) {
      return files
        .map((f) => ({ label: Keystroke.labelFromPath(f.path, rule), path: f.path, measurements: Keystroke.parseSample(f.text) }))
        .filter((s) => s.measurements.length > 0);
    }

    /** Podsumowanie zbioru: liczba próbek, użytkowników, pomiarów. */
    function showSummary() {
      if (!files.length) {
        el.summary.textContent = 'Brak danych – wczytaj folder albo pliki z próbkami.';
        el.run.disabled = true;
        return;
      }
      const s = samples();
      const perUser = new Map();
      for (const x of s) perUser.set(x.label, (perUser.get(x.label) || 0) + 1);
      const single = [...perUser.values()].filter((n) => n === 1).length;
      const meas = s.reduce((a, x) => a + x.measurements.length, 0);
      el.summary.textContent = `Próbek: ${s.length} (pominięte puste: ${files.length - s.length}), `
        + `użytkowników: ${perUser.size}, pomiarów: ${meas}.`
        + (single ? ` Uwaga: ${single} użytkowników ma tylko 1 próbkę – w LOO nie da się ich rozpoznać.` : '');
      el.run.disabled = s.length < 3 || perUser.size < 2;
      // Powód wyłączonego przycisku – żeby nie trzeba było zgadywać
      if (s.length < 3) {
        el.summary.textContent += ' Za mało próbek do testu (potrzeba co najmniej 3).';
      } else if (perUser.size < 2) {
        el.summary.textContent += ' Wszystkie próbki mają tę samą etykietę – zmień „Użytkownik (etykieta) brany z”'
          + ' (np. na „początku nazwy pliku”), test wymaga co najmniej 2 użytkowników.';
      } else if (perUser.size === s.length) {
        el.summary.textContent += ' Każda próbka ma inną etykietę – prawdopodobnie zła reguła etykiety.';
      }
    }

    /**
     * Automatyczny wybór reguły etykiety. Dla każdej reguły („nazwa folderu”,
     * „początek nazwy pliku”, „nazwa bez numeru”) liczymy, ilu użytkowników
     * ma co najmniej 2 próbki – tylko takich da się rozpoznać w leave-one-out.
     * Wygrywa reguła z największą liczbą; przy remisie decyduje kolejność
     * (folder pierwszy, gdy pliki leżą w kilku folderach).
     *   CEZ (#01_1.txt w jednym folderze): folder → 1, początek nazwy → 14,
     *   user01/proba1.txt: folder → 10, początek nazwy („proba1”) → 6.
     * Wcześniej decydowała sama struktura folderów, co zawodziło np. przy
     * dodatkowym pliku w innym podfolderze.
     */
    function guessRule() {
      const nested = new Set(files.map((f) => f.path.split('/').slice(0, -1).join('/')));
      const order = nested.size > 1 ? ['folder', 'prefix', 'letters'] : ['prefix', 'letters', 'folder'];
      let best = order[0];
      let bestScore = -1;
      for (const rule of order) {
        const count = new Map();
        for (const x of samples(rule)) count.set(x.label, (count.get(x.label) || 0) + 1);
        const score = [...count.values()].filter((n) => n >= 2).length;
        if (score > bestScore) {
          best = rule;
          bestScore = score;
        }
      }
      return best;
    }

    async function load(fileList) {
      const list = Array.from(fileList).filter((f) => !f.name.startsWith('.'));
      files = await Promise.all(list.map(async (f) => ({ path: f.webkitRelativePath || f.name, text: await f.text() })));
      // Zbiór z CEZ ("#01_1.txt" w jednym folderze) → początek nazwy pliku;
      // podfoldery na użytkowników (user01/proba1.txt) → nazwa folderu.
      el.labelRule.value = guessRule();
      showSummary();
      setStatus(`wczytano ${files.length} plików z próbkami`);
    }

    el.folderBtn.addEventListener('click', () => el.folderInput.click());
    el.filesBtn.addEventListener('click', () => el.filesInput.click());
    el.folderInput.addEventListener('change', () => load(el.folderInput.files));
    el.filesInput.addEventListener('change', () => load(el.filesInput.files));
    el.labelRule.addEventListener('change', showSummary);

    // ---------- Tabele wyników ----------

    /**
     * Tabela: wiersze = metryki, kolumny = wartości k; najlepsza komórka
     * wyróżniona. rows: [{ label, values: number[] }]
     */
    function table(title, colLabels, rows) {
      const wrap = h('section', 'ks-block');
      wrap.append(h('h3', null, title));
      const t = h('table', 'ks-table');
      const head = h('tr');
      head.append(h('th', null, 'Metryka'));
      for (const c of colLabels) head.append(h('th', null, c));
      t.append(head);
      const best = Math.max(...rows.flatMap((r) => r.values));
      for (const r of rows) {
        const tr = h('tr');
        tr.append(h('th', null, r.label));
        for (const v of r.values) {
          const td = h('td', v === best ? 'best' : '', pct(v));
          td.style.setProperty('--level', String(v));
          tr.append(td);
        }
        t.append(tr);
      }
      wrap.append(t);
      return wrap;
    }

    // ---------- Uruchomienie testów ----------

    async function run() {
      if (running) return;
      running = true;
      el.run.disabled = true;
      el.results.replaceChildren();
      const progress = h('p', 'ks-progress', 'Liczenie…');
      el.results.append(progress);
      const t0 = performance.now();

      try {
        const s = samples();
        const labels = s.map((x) => x.label);
        const kMin = Math.max(1, Math.round(Number(el.kMin.value)) || 1);
        const kMax = Math.max(kMin, Math.min(50, Math.round(Number(el.kMax.value)) || 15));
        const ks = [];
        for (let k = kMin; k <= kMax; k++) ks.push(k);
        const maxDepth = Math.max(1, Math.round(Number(el.treeDepth.value)) || 20);
        const centroids = Math.max(1, Math.round(Number(el.centroids.value)) || 1);
        const sets = el.features.value === 'all' ? Object.keys(Keystroke.FEATURE_SETS) : [el.features.value];
        const metrics = Object.keys(Classifiers.METRICS);
        const best = { acc: -1 };
        const consider = (acc, desc) => { if (acc > best.acc) Object.assign(best, { acc, desc }); };

        const users = new Set(labels).size;
        el.results.append(h('p', 'hint', `Zbiór: ${s.length} próbek, ${users} użytkowników. `
          + `Szansa przy losowaniu ≈ ${pct(1 / users)}. Leave-one-out: każda próbka testowana na wszystkich pozostałych.`));

        for (const set of sets) {
          const { vectors, names, ignoredFlight } = Keystroke.buildFeatures(s, { set });
          const setLabel = Keystroke.FEATURE_SETS[set].label;
          el.results.append(h('h2', 'ks-set', `${setLabel} – ${names.length} cech`));
          if (ignoredFlight.length && Keystroke.FEATURE_SETS[set].flight) {
            el.results.append(h('p', 'hint', `Pominięty flight time klawiszy: ${ignoredFlight.join(', ')} – `
              + 'w danych jest kopią wartości z poprzedniego wiersza, a nie pomiarem.'));
          }

          const knnRows = [];
          const nbRows = [];
          const extraRows = [];
          for (const m of metrics) {
            progress.textContent = `Liczenie: ${setLabel}, metryka ${Classifiers.METRICS[m].label}…`;
            await yieldToBrowser();
            const D = Classifiers.metricDistanceMatrix(vectors, m);
            const knn = Classifiers.looKnn(D, labels, ks, { weighted: el.weighted.checked });
            knnRows.push({ label: Classifiers.METRICS[m].label, values: knn });
            knn.forEach((a, i) => consider(a, `k-NN, k = ${ks[i]}, metryka ${Classifiers.METRICS[m].label}, cechy: ${setLabel}`));

            const nbKs = ks.filter((k) => k >= 2);
            const nb = Classifiers.looNaiveBayes(vectors, labels, D, nbKs);
            nbRows.push({ label: Classifiers.METRICS[m].label, values: nb });
            nb.forEach((a, i) => consider(a, `Naive Bayes na k = ${nbKs[i]} najbliższych, metryka ${Classifiers.METRICS[m].label}, cechy: ${setLabel}`));

            const cen = Classifiers.looCentroid(vectors, labels, m, centroids);
            extraRows.push({ label: Classifiers.METRICS[m].label, values: [cen] });
            consider(cen, `najbliższy centroid (k-Means, ${centroids} na użytkownika), metryka ${Classifiers.METRICS[m].label}, cechy: ${setLabel}`);
          }

          progress.textContent = `Liczenie: ${setLabel}, Naive Bayes i drzewo…`;
          await yieldToBrowser();
          const nbAll = Classifiers.looNaiveBayes(vectors, labels, null, ['all'])[0];
          consider(nbAll, `Naive Bayes (cały zbiór), cechy: ${setLabel}`);
          let tree = null;
          if (el.tree.checked) {
            tree = Classifiers.looTree(vectors, labels, { maxDepth });
            consider(tree, `drzewo decyzyjne (głębokość ≤ ${maxDepth}), cechy: ${setLabel}`);
          }

          el.results.append(table('k-NN – skuteczność LOO', ks.map((k) => `k=${k}`), knnRows));
          el.results.append(table('Naive Bayes na k najbliższych sąsiadach', ks.filter((k) => k >= 2).map((k) => `k=${k}`), nbRows));
          el.results.append(table(`Najbliższy centroid (k-Means: ${centroids} środek/ki na użytkownika)`, ['skuteczność'], extraRows));
          const other = h('p', 'ks-other');
          other.textContent = `Naive Bayes na całym zbiorze (bez metryki): ${pct(nbAll)}`
            + (tree !== null ? ` · Drzewo decyzyjne (głębokość ≤ ${maxDepth}): ${pct(tree)}` : '');
          el.results.append(other);
        }

        const card = h('div', 'ks-best');
        card.append(h('strong', null, `Najlepszy wynik: ${pct(best.acc)}`));
        card.append(h('p', null, best.desc));
        el.results.insertBefore(card, progress.nextSibling);
        progress.remove();
        setStatus(`klasyfikacja LOO: najlepiej ${pct(best.acc)} (${best.desc}) – ${((performance.now() - t0) / 1000).toFixed(1)} s`);
      } catch (err) {
        progress.textContent = 'Błąd: ' + err.message;
      } finally {
        running = false;
        el.run.disabled = false;
      }
    }

    el.run.addEventListener('click', run);
    showSummary();
    return { showSummary };
  }

  BioEditor.KeystrokePanel = { create };
})(window);

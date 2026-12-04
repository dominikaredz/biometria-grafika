/**
 * keystroke.js – dane Keystroke Dynamics: wczytanie próbek i wektory cech.
 *
 * Terminologia (jak w treści zadania):
 *   próbka  – jeden plik = jeden zestaw pomiarów jednego użytkownika,
 *   pomiar  – jeden wiersz: klawisz, czas wciśnięcia (od wciśnięcia
 *             poprzedniego klawisza = "flight"), czas puszczenia (od
 *             wciśnięcia bieżącego = "dwell", czas trzymania klawisza),
 *   wektor cech – tablica liczb opisująca styl pisania w próbce.
 *
 * Moduł bez DOM: przyjmuje tekst plików i zwraca dane liczbowe.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  // ---------- Wczytanie próbki ----------

  /**
   * Zamienia tekst pliku na listę pomiarów { key, flight, dwell }.
   *
   * Format pliku nie jest ściśle znany, więc parser jest wyrozumiały:
   *  - separator wykrywany automatycznie (średnik, tabulator, przecinek,
   *    a w ostateczności spacje),
   *  - dwie OSTATNIE kolumny to liczby (czas wciśnięcia, czas puszczenia),
   *    a wszystko przed nimi to klawisz – dzięki temu klawisz może być
   *    np. przecinkiem albo spacją,
   *  - wiersze, w których te kolumny nie są liczbami (np. nagłówek), są pomijane.
   *
   * @param {string} text
   * @returns {{key: string, flight: number, dwell: number}[]}
   */
  function parseSample(text) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    const separator = detectSeparator(lines);
    const out = [];
    for (const line of lines) {
      const parts = separator ? line.split(separator) : line.trim().split(/\s+/);
      if (parts.length < 3) continue;
      const dwell = Number(parts[parts.length - 1].trim().replace(',', '.'));
      const flight = Number(parts[parts.length - 2].trim().replace(',', '.'));
      if (!Number.isFinite(dwell) || !Number.isFinite(flight)) continue;
      let key = parts.slice(0, parts.length - 2).join(separator || ' ');
      if (key.trim() !== '') key = key.trim();
      out.push({ key: normalizeKey(key), flight, dwell });
    }
    return out;
  }

  /** Separator, który występuje w największej liczbie wierszy co najmniej 2 razy. */
  function detectSeparator(lines) {
    let best = null;
    let bestCount = 0;
    for (const sep of [';', '\t', ',']) {
      const count = lines.filter((l) => l.split(sep).length >= 3).length;
      if (count > bestCount) {
        best = sep;
        bestCount = count;
      }
    }
    return bestCount >= lines.length / 2 ? best : null;
  }

  /** Ujednolicenie nazwy klawisza: litery małe, "Space"/" " → "space". */
  function normalizeKey(key) {
    if (key === ' ' || /^space$/i.test(key)) return 'space';
    return key.toLowerCase();
  }

  /**
   * Etykieta (użytkownik) próbki na podstawie ścieżki pliku.
   *   'folder' – nazwa folderu, w którym leży plik (np. "user01/sesja3.txt"),
   *   'prefix' – początek nazwy pliku do pierwszego "_", "-", "." lub spacji
   *              (np. "user01_3.txt" → "user01"),
   *   'letters' – nazwa pliku bez końcowych cyfr i rozszerzenia
   *              (np. "anna12.txt" → "anna").
   *
   * @param {string} path ścieżka względna (webkitRelativePath) albo nazwa pliku
   * @param {'folder'|'prefix'|'letters'} rule
   * @returns {string}
   */
  function labelFromPath(path, rule) {
    const parts = path.split(/[\\/]/);
    const file = parts[parts.length - 1];
    if (rule === 'folder') return parts.length > 1 ? parts[parts.length - 2] : file;
    const base = file.replace(/\.[^.]*$/, '');
    if (rule === 'letters') return base.replace(/[\s_\-.]*\d+$/, '') || base;
    return base.split(/[_\-.\s]/)[0] || base;
  }

  // ---------- Statystyki ----------

  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  function median(a) {
    const s = [...a].sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function std(a) {
    const m = mean(a);
    return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / a.length);
  }

  // ---------- Wektory cech ----------

  /**
   * Wykrywa klawisze, dla których czas wciśnięcia (flight) nie jest
   * prawdziwym pomiarem, tylko KOPIĄ wartości z poprzedniego wiersza.
   * Taki artefakt ma np. zbiór z CEZ: w każdym wierszu "Space" flight
   * równa się flight poprzedniego klawisza. Cecha zbudowana z kopii mierzyłaby
   * tak naprawdę poprzednią literę – podwójnie i w złym miejscu.
   *
   * Kryterium: klawisz wystąpił co najmniej `minCount` razy (nie na początku
   * próbki) i w co najmniej `share` przypadków jego flight = flight poprzednika.
   * Prawdziwy pomiar trafia w identyczną liczbę milisekund tylko sporadycznie.
   *
   * @returns {Set<string>} klawisze z niewiarygodnym flight time
   */
  function copiedFlightKeys(samples, { share = 0.9, minCount = 20 } = {}) {
    const total = new Map();
    const copied = new Map();
    for (const s of samples) {
      const ms = s.measurements;
      for (let i = 1; i < ms.length; i++) {
        total.set(ms[i].key, (total.get(ms[i].key) || 0) + 1);
        if (ms[i].flight === ms[i - 1].flight) copied.set(ms[i].key, (copied.get(ms[i].key) || 0) + 1);
      }
    }
    const out = new Set();
    for (const [k, n] of total) if (n >= minCount && (copied.get(k) || 0) / n >= share) out.add(k);
    return out;
  }

  /**
   * Zestawy cech do wyboru – każdy kolejny dokłada jeden rodzaj cech,
   * więc porównanie wyników pokazuje, co naprawdę pomaga:
   *   dwell        – standard z treści zadania: średni dwell time każdej litery,
   *   dwellFlight  – + średni flight time (przelot DO danej litery),
   *   digraphs     – + średni flight dla najczęstszych par liter (digrafów),
   *                  np. "a→l": ten sam klawisz ma różny czas dojścia
   *                  zależnie od tego, z której litery przychodzimy,
   *   full         – + statystyki globalne tempa (mediany, rozrzut, udział
   *                  długich przerw) i zmienność dwell każdej litery;
   *                  zamiast średnich – mediany (odporne na pojedyncze
   *                  pomyłki, np. przytrzymany klawisz).
   * Flagi: flight, digraphs, extra (statystyki), robust (mediany).
   */
  const FEATURE_SETS = {
    dwell: { label: 'Dwell time liter (standard)', flight: false, digraphs: false, extra: false, robust: false },
    dwellFlight: { label: 'Dwell + flight liter', flight: true, digraphs: false, extra: false, robust: false },
    digraphs: { label: 'Dwell + flight + digrafy', flight: true, digraphs: true, extra: false, robust: false },
    full: { label: 'Rozszerzony: mediany, digrafy, tempo, zmienność', flight: true, digraphs: true, extra: true, robust: true },
  };

  /**
   * Buduje wektory cech dla całego zbioru.
   *
   * Kroki:
   *  1. Wybór klawiszy: tylko te, które występują w co najmniej `minShare`
   *     próbek (rzadkie klawisze dawałyby głównie braki danych).
   *  2. Dla każdej próbki i klawisza: statystyka czasów (średnia/mediana).
   *     Flight > `maxFlight` ms (zamyślenie, przerwa) pomijamy – to nie
   *     jest cecha pisania, tylko szum.
   *  3. Braki (klawisz nie wystąpił w próbce) uzupełniamy średnią tej cechy
   *     z całego zbioru – "neutralną" wartością, która nie przesuwa próbki
   *     w stronę żadnego użytkownika.
   *  4. Standaryzacja (z-score): każda cecha → (x − średnia) / odchylenie.
   *     Bez tego cechy o dużych wartościach (np. flight ~200 ms) zdominowałyby
   *     odległość nad cechami o małych (np. odchylenie ~10 ms).
   *
   * Uwaga do leave-one-out: kroki 3–4 używają statystyk z całego zbioru,
   * ale BEZ etykiet (nie wiedzą, kto jest kim), więc nie zdradzają
   * klasyfikatorowi odpowiedzi.
   *
   * @param {{label: string, measurements: object[]}[]} samples
   * @param {{set: keyof FEATURE_SETS, minShare?: number, maxFlight?: number,
   *          digraphs?: number, standardize?: boolean}} options
   * @returns {{vectors: Float64Array[], names: string[], ignoredFlight: string[]}}
   *   ignoredFlight – klawisze, których flight pominięto (skopiowane wartości)
   */
  function buildFeatures(samples, { set, minShare = 0.5, maxFlight = 1500, digraphs = 30, standardize = true }) {
    const cfg = FEATURE_SETS[set];
    const stat = cfg.robust ? median : mean;

    // 1. Klawisze występujące w wystarczającej liczbie próbek
    const keyShare = new Map();
    for (const s of samples) {
      for (const k of new Set(s.measurements.map((m) => m.key))) keyShare.set(k, (keyShare.get(k) || 0) + 1);
    }
    const keys = [...keyShare.entries()]
      .filter(([, n]) => n >= minShare * samples.length)
      .map(([k]) => k)
      .sort();
    // Flight tylko dla klawiszy z prawdziwym pomiarem (bez skopiowanych wartości)
    const badFlight = copiedFlightKeys(samples);
    const flightKeys = keys.filter((k) => !badFlight.has(k));

    // Najczęstsze digrafy (pary kolejnych klawiszy) w całym zbiorze
    let pairs = [];
    if (cfg.digraphs) {
      const pairShare = new Map();
      for (const s of samples) {
        const seen = new Set();
        for (let i = 1; i < s.measurements.length; i++) seen.add(s.measurements[i - 1].key + '→' + s.measurements[i].key);
        for (const p of seen) if (!badFlight.has(p.split('→')[1])) pairShare.set(p, (pairShare.get(p) || 0) + 1);
      }
      pairs = [...pairShare.entries()]
        .filter(([, n]) => n >= minShare * samples.length)
        .sort((a, b) => b[1] - a[1])
        .slice(0, digraphs)
        .map(([p]) => p);
    }

    const names = [];
    for (const k of keys) names.push(`dwell(${k})`);
    if (cfg.flight) for (const k of flightKeys) names.push(`flight(${k})`);
    for (const p of pairs) names.push(`flight(${p})`);
    if (cfg.extra) {
      for (const k of keys) names.push(`odch. dwell(${k})`);
      names.push('mediana dwell', 'mediana flight', 'odch. dwell', 'odch. flight', 'udział długich przerw');
    }

    // 2. Surowe wartości (NaN = brak danych)
    const raw = samples.map((s) => {
      const byKey = new Map();
      const byPair = new Map();
      const push = (map, k, field, v) => {
        if (!map.has(k)) map.set(k, { dwell: [], flight: [] });
        map.get(k)[field].push(v);
      };
      const ms = s.measurements;
      for (let i = 0; i < ms.length; i++) {
        const m = ms[i];
        push(byKey, m.key, 'dwell', m.dwell);
        if (i > 0 && m.flight > 0 && m.flight <= maxFlight && !badFlight.has(m.key)) {
          push(byKey, m.key, 'flight', m.flight);
          push(byPair, ms[i - 1].key + '→' + m.key, 'flight', m.flight);
        }
      }
      const val = (arr, f) => (arr && arr.length ? f(arr) : NaN);
      const v = [];
      for (const k of keys) v.push(val(byKey.get(k)?.dwell, stat));
      if (cfg.flight) for (const k of flightKeys) v.push(val(byKey.get(k)?.flight, stat));
      for (const p of pairs) v.push(val(byPair.get(p)?.flight, stat));
      if (cfg.extra) {
        for (const k of keys) v.push(val(byKey.get(k)?.dwell, (a) => (a.length > 1 ? std(a) : NaN)));
        const dwells = ms.map((m) => m.dwell);
        const flights = ms.slice(1).filter((m) => !badFlight.has(m.key)).map((m) => m.flight)
          .filter((f) => f > 0 && f <= maxFlight);
        const longPauses = ms.slice(1).filter((m) => m.flight > maxFlight).length / Math.max(1, ms.length - 1);
        v.push(val(dwells, median), val(flights, median), val(dwells, std), val(flights, std), longPauses);
      }
      return v;
    });

    // 3. Uzupełnienie braków średnią cechy, 4. standaryzacja
    const d = names.length;
    const vectors = raw.map(() => new Float64Array(d));
    for (let j = 0; j < d; j++) {
      const present = raw.map((v) => v[j]).filter((x) => Number.isFinite(x));
      const m = present.length ? mean(present) : 0;
      const sd = present.length ? std(present) : 0;
      for (let i = 0; i < raw.length; i++) {
        const x = Number.isFinite(raw[i][j]) ? raw[i][j] : m;
        vectors[i][j] = standardize ? (sd > 0 ? (x - m) / sd : 0) : x;
      }
    }
    return { vectors, names, ignoredFlight: [...badFlight] };
  }

  BioEditor.Keystroke = { parseSample, labelFromPath, buildFeatures, copiedFlightKeys, FEATURE_SETS };
})(typeof window !== 'undefined' ? window : globalThis);

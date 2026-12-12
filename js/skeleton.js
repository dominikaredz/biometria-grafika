/**
 * skeleton.js – szkieletyzacja (ścienianie) obrazów binarnych.
 *
 * Szkielet to "linia środkowa" obiektu o grubości 1 piksela, zachowująca
 * jego kształt i spójność (jeden obiekt → jeden szkielet, bez przerw).
 * Dla odcisku palca: z grubych linii papilarnych zostają cienkie linie,
 * na których łatwo znaleźć zakończenia i rozwidlenia (minucje).
 *
 * Wszystkie algorytmy działają tak samo w ogólnym zarysie: wielokrotnie
 * "obierają" obiekt z brzegowych pikseli, ale tylko takich, których
 * usunięcie nie przerwie obiektu i nie skróci jego końców. Różnią się
 * regułami, które piksele wolno usunąć.
 *
 * Dane: Uint8Array W·H, 1 = obiekt (np. linia papilarna), 0 = tło.
 * Funkcje zwracają NOWĄ tablicę (wejście bez zmian).
 *
 * Sąsiedzi piksela P1 (oznaczenia jak w pracach Zhang-Suen / Guo-Hall):
 *
 *   P9 P2 P3
 *   P8 P1 P4
 *   P7 P6 P5
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  /** Wartość piksela (x, y); poza obrazem = tło. */
  function px(b, W, H, x, y) {
    return x < 0 || y < 0 || x >= W || y >= H ? 0 : b[y * W + x];
  }

  /** Sąsiedzi P2..P9 piksela (x, y) – kolejno zgodnie z ruchem wskazówek zegara od góry. */
  function neighbours(b, W, H, x, y) {
    return [
      px(b, W, H, x, y - 1), // P2 – góra
      px(b, W, H, x + 1, y - 1), // P3
      px(b, W, H, x + 1, y), // P4 – prawo
      px(b, W, H, x + 1, y + 1), // P5
      px(b, W, H, x, y + 1), // P6 – dół
      px(b, W, H, x - 1, y + 1), // P7
      px(b, W, H, x - 1, y), // P8 – lewo
      px(b, W, H, x - 1, y - 1), // P9
    ];
  }

  // ---------- Zhang-Suen (1984) ----------

  /**
   * Zhang-Suen: algorytm RÓWNOLEGŁY w dwóch podkrokach. W każdym podkroku
   * najpierw ZAZNACZAMY piksele do usunięcia (decyzja na podstawie stanu
   * sprzed podkroku), a potem usuwamy je wszystkie naraz – wynik nie zależy
   * od kolejności przeglądania pikseli.
   *
   * Piksel P1 (obiekt) jest usuwany, gdy:
   *   2 <= B(P1) <= 6   – B = liczba sąsiadów-obiektów; 1 = koniec linii
   *                       (nie skracamy), 7–8 = wnętrze obiektu (nie brzeg),
   *   A(P1) = 1         – A = liczba przejść 0→1 w ciągu P2,P3,…,P9,P2;
   *                       A = 1 znaczy, że sąsiedzi tworzą jeden spójny łuk,
   *                       więc usunięcie P1 niczego nie rozspójni,
   *   podkrok 1: P2·P4·P6 = 0 i P4·P6·P8 = 0  (zdejmujemy brzeg południowo-wschodni),
   *   podkrok 2: P2·P4·P8 = 0 i P2·P6·P8 = 0  (brzeg północno-zachodni).
   * Dwa podkroki o "przeciwnych" warunkach sprawiają, że obiekt cienieje
   * symetrycznie z obu stron i szkielet leży pośrodku.
   *
   * @param {Uint8Array} bin
   * @param {number} W
   * @param {number} H
   * @returns {Uint8Array} szkielet
   */
  function zhangSuen(bin, W, H) {
    const b = Uint8Array.from(bin);
    const toDelete = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (let step = 0; step < 2; step++) {
        toDelete.length = 0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (!b[y * W + x]) continue;
            const [p2, p3, p4, p5, p6, p7, p8, p9] = neighbours(b, W, H, x, y);
            const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
            if (B < 2 || B > 6) continue;
            const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            let A = 0;
            for (let i = 0; i < 8; i++) if (!seq[i] && seq[i + 1]) A++;
            if (A !== 1) continue;
            if (step === 0 ? p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0 : p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) {
              toDelete.push(y * W + x);
            }
          }
        }
        for (const i of toDelete) b[i] = 0;
        if (toDelete.length) changed = true;
      }
    }
    return b;
  }

  // ---------- Guo-Hall (1989) ----------

  /**
   * Guo-Hall: również równoległy, dwupodkrokowy, ale z innym warunkiem
   * "bezpiecznego usunięcia", który daje cieńsze szkielety po skosie
   * (Zhang-Suen zostawia czasem "schodki" o grubości 2 na przekątnych).
   *
   *   C(P1) = liczba 8-spójnych składowych obiektu wśród sąsiadów
   *           = Σ [¬P2 ∧ (P3 ∨ P4)] + [¬P4 ∧ (P5 ∨ P6)] + [¬P6 ∧ (P7 ∨ P8)] + [¬P8 ∧ (P9 ∨ P2)]
   *   N(P1) = min(N1, N2), gdzie N1 = Σ (P9∨P2)+(P3∨P4)+(P5∨P6)+(P7∨P8),
   *                              N2 = Σ (P2∨P3)+(P4∨P5)+(P6∨P7)+(P8∨P9)
   *   m     = podkrok 1: (P6 ∨ P7 ∨ ¬P9) ∧ P8,  podkrok 2: (P2 ∨ P3 ∨ ¬P5) ∧ P4
   * Usuwamy P1, gdy C = 1 (nie rozspójnimy), 2 <= N <= 3 (P1 leży na brzegu
   * i nie jest końcem) oraz m = 0.
   */
  function guoHall(bin, W, H) {
    const b = Uint8Array.from(bin);
    const toDelete = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (let step = 0; step < 2; step++) {
        toDelete.length = 0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (!b[y * W + x]) continue;
            const [p2, p3, p4, p5, p6, p7, p8, p9] = neighbours(b, W, H, x, y);
            const C = (!p2 && (p3 || p4)) + (!p4 && (p5 || p6)) + (!p6 && (p7 || p8)) + (!p8 && (p9 || p2));
            const N1 = (p9 || p2) + (p3 || p4) + (p5 || p6) + (p7 || p8);
            const N2 = (p2 || p3) + (p4 || p5) + (p6 || p7) + (p8 || p9);
            const N = Math.min(N1, N2);
            const m = step === 0 ? (p6 || p7 || !p9) && p8 : (p2 || p3 || !p5) && p4;
            if (C === 1 && N >= 2 && N <= 3 && !m) toDelete.push(y * W + x);
          }
        }
        for (const i of toDelete) b[i] = 0;
        if (toDelete.length) changed = true;
      }
    }
    return b;
  }

  // ---------- K3M (Saeed, Tabędzki, Rybnik, Adamski 2010) ----------

  /**
   * K3M opisuje sąsiedztwo piksela jedną liczbą – WAGĄ – sumą wag sąsiadów
   * będących obiektem:
   *
   *   128   1   2
   *    64   ●   4
   *    32  16   8
   *
   * Każda konfiguracja sąsiadów ma więc unikalny numer 0–255, a reguły
   * algorytmu to po prostu listy dozwolonych numerów (tablice A0–A5, A1pix).
   * Sprawdzenie reguły = jedno sprawdzenie w tablicy (szybkie).
   *
   * Jedna iteracja:
   *   faza 0: zaznacz piksele brzegowe (waga ∈ A0),
   *   fazy 1–5: usuń zaznaczone piksele, których waga ∈ A1, A2, … A5 –
   *             A1 to piksele z 3 sąsiadami ułożonymi obok siebie, A5 –
   *             z 7; zdejmujemy brzeg stopniowo, od najbardziej
   *             "wystających" pikseli, co daje gładki szkielet,
   *   faza 6: zdejmij zaznaczenie z pozostałych.
   * Iterujemy, dopóki coś się usuwa. Na końcu faza "1-piksel": usuwa
   * piksele, przez które szkielet ma miejscami grubość 2 (tablica A1pix).
   * Usuwanie w fazach jest SEKWENCYJNE (waga liczona na bieżąco).
   */
  const K3M_TABLES = {
    A0: [3, 6, 7, 12, 14, 15, 24, 28, 30, 31, 48, 56, 60, 62, 63, 96, 112, 120, 124, 126, 127, 129, 131, 135, 143,
      159, 191, 192, 193, 195, 199, 207, 223, 224, 225, 227, 231, 239, 240, 241, 243, 247, 248, 249, 251, 252, 253, 254],
    A1: [7, 14, 28, 56, 112, 131, 193, 224],
    A2: [7, 14, 15, 28, 30, 56, 60, 112, 120, 131, 135, 193, 195, 224, 225, 240],
    A3: [7, 14, 15, 28, 30, 31, 56, 60, 62, 112, 120, 124, 131, 135, 143, 193, 195, 199, 224, 225, 227, 240, 241, 248],
    A4: [7, 14, 15, 28, 30, 31, 56, 60, 62, 63, 112, 120, 124, 126, 131, 135, 143, 159, 193, 195, 199, 207, 224, 225,
      227, 231, 240, 241, 243, 248, 249, 252],
    A5: [7, 14, 15, 28, 30, 31, 56, 60, 62, 63, 112, 120, 124, 126, 131, 135, 143, 159, 191, 193, 195, 199, 207, 224,
      225, 227, 231, 239, 240, 241, 243, 248, 249, 251, 252, 254],
    A1pix: [3, 6, 7, 12, 14, 15, 24, 28, 30, 31, 48, 56, 60, 62, 63, 96, 112, 120, 124, 126, 127, 129, 131, 135, 143,
      159, 191, 192, 193, 195, 199, 207, 223, 224, 225, 227, 231, 239, 240, 241, 243, 247, 248, 249, 251, 252, 253, 254],
  };
  // Tablice → zbiory 256 wartości logicznych (sprawdzenie w O(1))
  const K3M = Object.fromEntries(Object.entries(K3M_TABLES).map(([k, list]) => {
    const t = new Uint8Array(256);
    for (const v of list) t[v] = 1;
    return [k, t];
  }));

  /** Waga sąsiedztwa K3M piksela (x, y). */
  function k3mWeight(b, W, H, x, y) {
    return px(b, W, H, x, y - 1) * 1 + px(b, W, H, x + 1, y - 1) * 2 + px(b, W, H, x + 1, y) * 4
      + px(b, W, H, x + 1, y + 1) * 8 + px(b, W, H, x, y + 1) * 16 + px(b, W, H, x - 1, y + 1) * 32
      + px(b, W, H, x - 1, y) * 64 + px(b, W, H, x - 1, y - 1) * 128;
  }

  function k3m(bin, W, H) {
    const b = Uint8Array.from(bin);
    const phases = [K3M.A1, K3M.A2, K3M.A3, K3M.A4, K3M.A5];
    let changed = true;
    while (changed) {
      changed = false;
      // Faza 0: piksele brzegowe
      const border = [];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (b[y * W + x] && K3M.A0[k3mWeight(b, W, H, x, y)]) border.push(y * W + x);
        }
      }
      // Fazy 1–5: sekwencyjne usuwanie
      let remaining = border;
      for (const table of phases) {
        const keep = [];
        for (const i of remaining) {
          const x = i % W;
          const y = (i / W) | 0;
          if (table[k3mWeight(b, W, H, x, y)]) {
            b[i] = 0;
            changed = true;
          } else {
            keep.push(i);
          }
        }
        remaining = keep;
      }
    }
    // Faza końcowa: szkielet o grubości 1 piksela
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (b[y * W + x] && K3M.A1pix[k3mWeight(b, W, H, x, y)]) b[y * W + x] = 0;
      }
    }
    return b;
  }

  const ALGORITHMS = {
    zhangSuen: { label: 'Zhang-Suen (1984)', run: zhangSuen },
    guoHall: { label: 'Guo-Hall (1989)', run: guoHall },
    k3m: { label: 'K3M (Saeed i in., 2010)', run: k3m },
  };

  /**
   * Szkieletyzacja wybranym algorytmem.
   * @param {Uint8Array} bin obraz binarny (1 = obiekt)
   * @param {number} W
   * @param {number} H
   * @param {keyof ALGORITHMS} algorithm
   * @returns {Uint8Array}
   */
  function skeletonize(bin, W, H, algorithm) {
    return ALGORITHMS[algorithm].run(bin, W, H);
  }

  BioEditor.Skeleton = { ALGORITHMS, skeletonize, zhangSuen, guoHall, k3m, neighbours };
})(typeof window !== 'undefined' ? window : globalThis);

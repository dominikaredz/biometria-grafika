/**
 * transform2d.js – przekształcenia 2D we współrzędnych jednorodnych.
 *
 * Punkt (x, y) zapisujemy jako wektor [x, y, 1]. Dzięki trzeciej
 * współrzędnej KAŻDE przekształcenie afiniczne – także przesunięcie,
 * które nie jest liniowe w zwykłych współrzędnych – to mnożenie przez
 * macierz 3 × 3:
 *
 *   ⎡x'⎤   ⎡a b c⎤ ⎡x⎤
 *   ⎢y'⎥ = ⎢d e f⎥ ⎢y⎥      x' = a·x + b·y + c,  y' = d·x + e·y + f
 *   ⎣1 ⎦   ⎣0 0 1⎦ ⎣1⎦
 *
 * Złożenie przekształceń = iloczyn macierzy, np. obrót wokół punktu P:
 *   M = T(P) · R(θ) · T(−P)
 * (czytamy od prawej: przesuń P do początku układu, obróć, przesuń z powrotem).
 *
 * Macierz trzymamy jako tablicę 9 liczb wierszami: [a, b, c, d, e, f, 0, 0, 1].
 * Moduł bez DOM.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  const identity = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];

  /** Przesunięcie o wektor (tx, ty). */
  const translation = (tx, ty) => [1, 0, tx, 0, 1, ty, 0, 0, 1];

  /**
   * Obrót o kąt θ (radiany) wokół początku układu.
   * W układzie ekranu oś y rośnie w DÓŁ, więc dodatni kąt obraca
   * zgodnie z ruchem wskazówek zegara (tak, jak widzi to użytkownik).
   */
  function rotation(theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    return [c, -s, 0, s, c, 0, 0, 0, 1];
  }

  /** Skalowanie względem początku układu (sy domyślnie = sx – skala jednorodna). */
  const scaling = (sx, sy = sx) => [sx, 0, 0, 0, sy, 0, 0, 0, 1];

  /** Iloczyn macierzy A · B (najpierw działa B, potem A). */
  function multiply(A, B) {
    const C = new Array(9);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
      }
    }
    return C;
  }

  /** Złożenie wielu przekształceń: compose(M1, M2, M3) = M1 · M2 · M3 (działa od prawej). */
  const compose = (...ms) => ms.reduce((acc, m) => multiply(acc, m), identity());

  /** Przekształcenie M wykonane względem punktu P: T(P) · M · T(−P). */
  const about = (px, py, M) => compose(translation(px, py), M, translation(-px, -py));

  const rotationAbout = (px, py, theta) => about(px, py, rotation(theta));
  const scalingAbout = (px, py, sx, sy = sx) => about(px, py, scaling(sx, sy));

  /** Punkt × macierz: [x', y', 1] = M · [x, y, 1]. */
  function apply(M, { x, y }) {
    return { x: M[0] * x + M[1] * y + M[2], y: M[3] * x + M[4] * y + M[5] };
  }

  /** Czy macierz zawiera obrót/pochylenie (wtedy prostokąt przestaje być osiowy). */
  const hasRotation = (M) => Math.abs(M[1]) > 1e-12 || Math.abs(M[3]) > 1e-12;

  /** Współczynnik zmiany długości (dla skali jednorodnej = |k|): √|det|. */
  const lengthScale = (M) => Math.sqrt(Math.abs(M[0] * M[4] - M[1] * M[3]));

  BioEditor.Transform2D = {
    identity, translation, rotation, scaling, multiply, compose, about, rotationAbout, scalingAbout,
    apply, hasRotation, lengthScale,
  };
})(typeof window !== 'undefined' ? window : globalThis);

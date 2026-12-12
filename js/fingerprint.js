/**
 * fingerprint.js – odciski palców: od obrazu do minucji i porównania.
 *
 * Potok przetwarzania:
 *   obraz → szarość → binaryzacja (linie papilarne = 1) → szkielet
 *   → Crossing Number (minucje) → odfiltrowanie fałszywych minucji
 *   → kierunki minucji → porównanie z drugim odciskiem.
 *
 * MINUCJE to charakterystyczne punkty linii papilarnych – głównie
 * zakończenia linii i rozwidlenia. Ich układ jest unikalny dla palca
 * i to on (a nie cały obraz) jest porównywany w biometrii.
 *
 * Moduł bez DOM (oprócz rysowania wizualizacji do bufora ImageData).
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});

  // ---------- Przygotowanie obrazu ----------

  function toGray(src) {
    const s = src.data;
    const g = new Uint8Array(src.width * src.height);
    for (let i = 0, p = 0; i < s.length; i += 4, p++) g[p] = ((s[i] + s[i + 1] + s[i + 2]) / 3) | 0;
    return g;
  }

  /**
   * Wygładzenie obrazu szarości filtrem uśredniającym (2r+1)×(2r+1) –
   * suma krocząca w wierszach, potem w kolumnach (koszt niezależny od r).
   * Szum skanera tworzy po binaryzacji drobne "wyspy" i "dziury", a z nich
   * w szkielecie fałszywe minucje. Lekkie rozmycie usuwa szum, a linie
   * papilarne (szerokie na kilka pikseli) zostają.
   */
  function smooth(gray, W, H, r) {
    if (r < 1) return gray;
    const tmp = new Float32Array(W * H);
    const out = new Uint8Array(W * H);
    const n = 2 * r + 1;
    const cl = (v, max) => (v < 0 ? 0 : v > max ? max : v);
    for (let y = 0; y < H; y++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += gray[y * W + cl(k, W - 1)];
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = s / n;
        s += gray[y * W + cl(x + r + 1, W - 1)] - gray[y * W + cl(x - r, W - 1)];
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += tmp[cl(k, H - 1) * W + x];
      for (let y = 0; y < H; y++) {
        out[y * W + x] = s / n;
        s += tmp[cl(y + r + 1, H - 1) * W + x] - tmp[cl(y - r, H - 1) * W + x];
      }
    }
    return out;
  }

  /**
   * Binaryzacja odcisku: linie papilarne są CIEMNE, więc obiekt (1) to
   * piksele ciemniejsze od progu.
   *   'sauvola' – próg lokalny (domyślnie): odciski mają nierówny docisk
   *               i kontrast w różnych miejscach, próg globalny gubi linie,
   *   'otsu'    – próg globalny z histogramu,
   *   'binary'  – obraz już binarny (próg 128).
   *
   * @returns {Uint8Array} 1 = linia papilarna
   */
  function binarize(gray, W, H, { method = 'sauvola', window = 15, k = 0.2 } = {}) {
    const out = new Uint8Array(W * H);
    if (method === 'binary') {
      for (let p = 0; p < out.length; p++) out[p] = gray[p] < 128 ? 1 : 0;
      return out;
    }
    if (method === 'otsu') {
      const h = new Uint32Array(256);
      for (const v of gray) h[v]++;
      const t = BioEditor.ImageProcessing.otsuThreshold(h);
      for (let p = 0; p < out.length; p++) out[p] = gray[p] < t ? 1 : 0;
      return out;
    }
    const { mean, std } = BioEditor.Thresholding.localStats(gray, W, H, window);
    for (let p = 0; p < out.length; p++) out[p] = gray[p] < mean[p] * (1 + k * (std[p] / 128 - 1)) ? 1 : 0;
    return out;
  }

  /**
   * Maska obszaru odcisku (ROI – region of interest).
   * Obraz dzielimy na bloki block × block; blok należy do odcisku, gdy
   * odchylenie standardowe jasności w nim jest > minStd (są tam linie,
   * a nie jednolite tło). Maskę "zwężamy" o `erode` bloków, bo przy
   * brzegu odcisku linie urywają się sztucznie – to nie są prawdziwe
   * zakończenia i trzeba je pominąć.
   *
   * Próg nie jest stały: szum skanera ma w tle odchylenie porównywalne
   * z minStd i przy stałym progu (np. 12) już przy szumie 13 całe tło
   * "udawało" odcisk, a na brzegu obrazu powstawały dziesiątki fałszywych
   * zakończeń. Dlatego poziom szumu szacujemy z samego obrazu (patrz niżej).
   *
   * @returns {Uint8Array} W·H, 1 = wnętrze odcisku
   */
  function roiMask(gray, W, H, { block = 16, minStd = 12, erode = 1 } = {}) {
    const bw = Math.ceil(W / block);
    const bh = Math.ceil(H / block);
    const stds = new Float64Array(bw * bh);
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        let s = 0, s2 = 0, n = 0;
        for (let y = by * block; y < Math.min(H, (by + 1) * block); y++) {
          for (let x = bx * block; x < Math.min(W, (bx + 1) * block); x++) {
            const v = gray[y * W + x];
            s += v;
            s2 += v * v;
            n++;
          }
        }
        const m = s / n;
        stds[by * bw + bx] = Math.sqrt(Math.max(0, s2 / n - m * m));
      }
    }
    // Próg dopasowany do szumu: najspokojniejsze bloki (10. percentyl) to tło,
    // ich odchylenie ≈ poziom szumu skanera. Blok odcisku musi mieć wyraźnie
    // więcej (×1,5). Gdy odcisk wypełnia cały obraz (brak tła), 10. percentyl
    // też jest odciskiem – wtedy ogranicza nas połowa 90. percentyla.
    const sorted = Float64Array.from(stds).sort();
    const p10 = sorted[Math.floor(0.1 * (sorted.length - 1))];
    const p90 = sorted[Math.floor(0.9 * (sorted.length - 1))];
    const thr = Math.max(minStd, Math.min(1.5 * p10, 0.5 * p90));
    let blocks = new Uint8Array(bw * bh);
    for (let k = 0; k < blocks.length; k++) blocks[k] = stds[k] > thr ? 1 : 0;
    for (let e = 0; e < erode; e++) {
      const next = new Uint8Array(bw * bh);
      for (let by = 0; by < bh; by++) {
        for (let bx = 0; bx < bw; bx++) {
          let all = 1;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = bx + dx, ny = by + dy;
            if (nx < 0 || ny < 0 || nx >= bw || ny >= bh || !blocks[ny * bw + nx]) all = 0;
          }
          next[by * bw + bx] = all;
        }
      }
      blocks = next;
    }
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = blocks[((y / block) | 0) * bw + ((x / block) | 0)];
    return mask;
  }

  /**
   * Pole kierunków linii papilarnych (orientacja, kąt w [0, π)).
   *
   * Gradient jasności (Sobel: gx, gy) jest prostopadły do linii. Pojedyncze
   * gradienty są zaszumione, a do tego po dwóch stronach linii wskazują
   * przeciwne zwroty – zwykła średnia by się wyzerowała. Dlatego uśredniamy
   * w oknie TENSOR STRUKTURY: Gxx = Σ gx², Gyy = Σ gy², Gxy = Σ gx·gy
   * (iloczyny nie zależą od zwrotu). Dominujący kierunek gradientu:
   *   φ = ½ · atan2(2·Gxy, Gxx − Gyy),
   * a kierunek linii jest do niego prostopadły: θ = φ + π/2 (mod π).
   * Sumy w oknach liczymy obrazami całkowymi – koszt O(W·H).
   *
   * @returns {Float32Array} kąt linii dla każdego piksela, 0 ≤ θ < π
   */
  function orientationField(gray, W, H, window = 17) {
    const n1 = (W + 1) * (H + 1);
    const Ixx = new Float64Array(n1), Iyy = new Float64Array(n1), Ixy = new Float64Array(n1);
    const g = (x, y) => gray[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
    for (let y = 0; y < H; y++) {
      let sxx = 0, syy = 0, sxy = 0;
      for (let x = 0; x < W; x++) {
        const gx = g(x + 1, y - 1) + 2 * g(x + 1, y) + g(x + 1, y + 1) - g(x - 1, y - 1) - 2 * g(x - 1, y) - g(x - 1, y + 1);
        const gy = g(x - 1, y + 1) + 2 * g(x, y + 1) + g(x + 1, y + 1) - g(x - 1, y - 1) - 2 * g(x, y - 1) - g(x + 1, y - 1);
        sxx += gx * gx; syy += gy * gy; sxy += gx * gy;
        const k = (y + 1) * (W + 1) + x + 1, up = y * (W + 1) + x + 1;
        Ixx[k] = Ixx[up] + sxx; Iyy[k] = Iyy[up] + syy; Ixy[k] = Ixy[up] + sxy;
      }
    }
    const r = window >> 1;
    const rect = (I, x0, y0, x1, y1) => I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
        const phi = 0.5 * Math.atan2(2 * rect(Ixy, x0, y0, x1, y1), rect(Ixx, x0, y0, x1, y1) - rect(Iyy, x0, y0, x1, y1));
        let theta = phi + Math.PI / 2;
        if (theta >= Math.PI) theta -= Math.PI;
        if (theta < 0) theta += Math.PI;
        out[y * W + x] = theta;
      }
    }
    return out;
  }

  // ---------- Crossing Number ----------

  /** Typy minucji wg wartości Crossing Number. */
  const TYPES = {
    ending: { label: 'Zakończenie', cn: 1, color: { r: 255, g: 64, b: 64 } },
    bifurcation: { label: 'Rozwidlenie', cn: 3, color: { r: 64, g: 200, b: 255 } },
    crossing: { label: 'Skrzyżowanie', cn: 4, color: { r: 255, g: 210, b: 0 } },
    point: { label: 'Punkt (kropka)', cn: 0, color: { r: 200, g: 90, b: 255 } },
  };

  /**
   * Crossing Number piksela szkieletu:
   *   CN = ½ · Σ_{i=1..8} |P_i − P_{i+1}|,   P_9 = P_1
   * czyli połowa liczby zmian 0↔1, gdy obchodzimy 8 sąsiadów dookoła.
   * Każda gałąź szkieletu wychodząca z piksela daje dwie zmiany (wejście
   * i wyjście z gałęzi), więc CN = liczba gałęzi:
   *   CN = 0 – samotny punkt,  CN = 1 – zakończenie linii,
   *   CN = 2 – zwykły punkt linii,  CN = 3 – rozwidlenie,  CN >= 4 – skrzyżowanie.
   */
  function crossingNumber(skel, W, H, x, y) {
    const n = BioEditor.Skeleton.neighbours(skel, W, H, x, y);
    let s = 0;
    for (let i = 0; i < 8; i++) s += Math.abs(n[i] - n[(i + 1) % 8]);
    return s / 2;
  }

  /** Różnica kątów orientacji (mod π) – wynik w [0, π/2]. */
  const orientDiff = (a, b) => {
    const d = Math.abs(a - b) % Math.PI;
    return d > Math.PI / 2 ? Math.PI - d : d;
  };

  /**
   * Wykrywa minucje w szkielecie metodą Crossing Number i odrzuca fałszywe:
   *  - poza maską odcisku (tło, brzeg odcisku, margines `margin` px od krawędzi obrazu),
   *  - pary minucji bliżej niż `minDistance` px – typowe artefakty: krótkie
   *    "ostrogi" przy linii (zakończenie + rozwidlenie), przerwy w linii
   *    (dwa zakończenia naprzeciw siebie), mostki między liniami (dwa
   *    rozwidlenia). Usuwamy oba punkty pary.
   * Kąt minucji (`angle`, 0–π) to lokalny kierunek linii papilarnych
   * z pola kierunków (jeśli podano `orientation`).
   *
   * @returns {{x: number, y: number, type: string, angle: number}[]}
   */
  function extractMinutiae(skel, W, H, { mask = null, margin = 8, minDistance = 6, types = Object.keys(TYPES), orientation = null } = {}) {
    const typeOf = { 0: 'point', 1: 'ending', 3: 'bifurcation' };
    let found = [];
    for (let y = margin; y < H - margin; y++) {
      for (let x = margin; x < W - margin; x++) {
        if (!skel[y * W + x] || (mask && !mask[y * W + x])) continue;
        const cn = crossingNumber(skel, W, H, x, y);
        const type = cn >= 4 ? 'crossing' : typeOf[cn];
        if (type && types.includes(type)) found.push({ x, y, type });
      }
    }
    // Usunięcie par zbyt bliskich minucji (oba punkty)
    const drop = new Uint8Array(found.length);
    for (let i = 0; i < found.length; i++) {
      for (let j = i + 1; j < found.length; j++) {
        if (Math.hypot(found[i].x - found[j].x, found[i].y - found[j].y) < minDistance) drop[i] = drop[j] = 1;
      }
    }
    found = found.filter((_, i) => !drop[i]);
    for (const m of found) m.angle = orientation ? orientation[m.y * W + m.x] : 0;
    return found;
  }

  /**
   * Cały potok dla jednego obrazu. smoothing – promień wygładzenia
   * przed binaryzacją (0 = bez, 1 = okno 3×3, 2 = 5×5).
   * @returns {{gray, binary, skeleton, mask, minutiae, counts, W, H}}
   */
  function analyze(src, { binarization = 'sauvola', window = 15, algorithm = 'zhangSuen', minDistance = 6, smoothing = 1,
    types } = {}) {
    const W = src.width;
    const H = src.height;
    const gray = toGray(src);
    const smoothed = binarization === 'binary' ? gray : smooth(gray, W, H, smoothing);
    const binary = binarize(smoothed, W, H, { method: binarization, window });
    const skeleton = BioEditor.Skeleton.skeletonize(binary, W, H, algorithm);
    const mask = binarization === 'binary' ? null : roiMask(gray, W, H);
    const orientation = orientationField(gray, W, H);
    const minutiae = extractMinutiae(skeleton, W, H, { mask, minDistance, types, orientation });
    const counts = Object.fromEntries(Object.keys(TYPES).map((t) => [t, 0]));
    for (const m of minutiae) counts[m.type]++;
    return { gray, binary, skeleton, mask, minutiae, counts, W, H };
  }

  // ---------- Porównanie dwóch odcisków ----------

  /**
   * Porównuje dwa zbiory minucji – odciski mogą być przesunięte i obrócone.
   *
   * 1. Szukanie przekształcenia (uogólniona transformata Hougha): dla
   *    każdej pary minucji tego samego typu (a z A, b z B) zakładamy, że to
   *    ten sam punkt. Wynika z tego obrót Δθ = θb − θa i przesunięcie
   *    t = b − R(Δθ)·a. Kąty to orientacje linii (mod π), więc obrót jest
   *    znany z dokładnością do π – głosujemy na obie hipotezy (Δθ i Δθ + π);
   *    właściwa zbierze głosy wielu par, druga się rozproszy. Każda para "głosuje" na swoje (Δθ, tx, ty) w siatce
   *    przedziałów; prawdziwe przekształcenie dostaje najwięcej głosów,
   *    bo zgadza się na nie wiele par naraz, a pary przypadkowe rozkładają
   *    głosy po całej siatce.
   * 2. Parowanie: przekształcamy minucje A zwycięskim (Δθ, t) i łączymy
   *    w pary z najbliższą wolną minucją B tego samego typu, jeśli jest
   *    bliżej niż `distTol` px, a kierunki różnią się o mniej niż `angleTol`.
   * 3. Wynik: score = liczba par / średnia liczba minucji w A i B (0–1).
   *    score >= threshold → uznajemy, że to ten sam palec.
   *
   * @returns {{matched: number, score: number, same: boolean, rotation: number, tx: number, ty: number}}
   */
  function match(A, B, { distTol = 12, angleTol = Math.PI / 8, threshold = 0.35, angleBin = Math.PI / 18, posBin = 8,
    maxRotation = Math.PI / 2 } = {}) {
    if (!A.length || !B.length) return { matched: 0, score: 0, same: false, rotation: 0, tx: 0, ty: 0 };
    const votes = new Map();
    for (const a of A) {
      for (const b of B) {
        if (a.type !== b.type) continue;
        for (const extra of [0, Math.PI]) {
          const r0 = b.angle - a.angle + extra;
          const rot = Math.atan2(Math.sin(r0), Math.cos(r0));
          if (Math.abs(rot) > maxRotation) continue;
          const c = Math.cos(rot), s = Math.sin(rot);
          const tx = b.x - (c * a.x - s * a.y);
          const ty = b.y - (s * a.x + c * a.y);
          const key = `${Math.round(rot / angleBin)},${Math.round(tx / posBin)},${Math.round(ty / posBin)}`;
          const v = votes.get(key) || { n: 0, rot: 0, tx: 0, ty: 0 };
          v.n++; v.rot += rot; v.tx += tx; v.ty += ty;
          votes.set(key, v);
        }
      }
    }
    let best = null;
    for (const v of votes.values()) if (!best || v.n > best.n) best = v;
    if (!best) return { matched: 0, score: 0, same: false, rotation: 0, tx: 0, ty: 0 };
    const rotation = best.rot / best.n;
    const tx = best.tx / best.n;
    const ty = best.ty / best.n;

    const c = Math.cos(rotation), s = Math.sin(rotation);
    const used = new Uint8Array(B.length);
    let matched = 0;
    for (const a of A) {
      const ax = c * a.x - s * a.y + tx;
      const ay = s * a.x + c * a.y + ty;
      let bi = -1, bd = distTol;
      B.forEach((b, j) => {
        if (used[j] || b.type !== a.type) return;
        const d = Math.hypot(b.x - ax, b.y - ay);
        if (d <= bd && orientDiff(b.angle, a.angle + rotation) <= angleTol) { bd = d; bi = j; }
      });
      if (bi >= 0) { used[bi] = 1; matched++; }
    }
    const score = matched / ((A.length + B.length) / 2);
    return { matched, score, same: score >= threshold, rotation, tx, ty };
  }

  // ---------- Wizualizacja ----------

  /**
   * Obraz do pokazania: rozjaśniony oryginał, szkielet na ciemnoszaro,
   * minucje jako kolorowe znaczniki (kolor wg typu) z kreską kierunku.
   * Rysowane własną rasteryzacją (Raster), do nowego bufora.
   */
  function visualize(src, result) {
    const { W, H, skeleton, minutiae } = result;
    const s = src.data;
    const out = new Uint8ClampedArray(s.length);
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      const g = skeleton[p] ? 40 : 170 + (result.gray[p] * 85) / 255;
      out[i] = out[i + 1] = out[i + 2] = g;
      out[i + 3] = 255;
    }
    const img = new ImageData(out, W, H);
    const R = BioEditor.Raster;
    for (const m of minutiae) {
      const style = { color: TYPES[m.type].color, width: 2 };
      if (m.type === 'bifurcation') R.drawRect(img, m.x - 4, m.y - 4, 8, 8, style);
      else R.drawCircle(img, m.x, m.y, 5, style);
      // Kreska wzdłuż kierunku linii papilarnych
      const dx = Math.round(9 * Math.cos(m.angle)), dy = Math.round(9 * Math.sin(m.angle));
      R.drawLine(img, m.x - dx, m.y - dy, m.x + dx, m.y + dy, { color: TYPES[m.type].color, width: 1 });
    }
    return img;
  }

  /** Obraz binarny / szkielet jako ImageData: obiekt czarny na białym tle. */
  function binaryToImage(bin, W, H) {
    const out = new Uint8ClampedArray(W * H * 4);
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      out[i] = out[i + 1] = out[i + 2] = bin[p] ? 0 : 255;
      out[i + 3] = 255;
    }
    return new ImageData(out, W, H);
  }

  BioEditor.Fingerprint = {
    TYPES, toGray, smooth, binarize, roiMask, orientationField, crossingNumber, extractMinutiae, analyze, match, visualize,
    binaryToImage,
  };
})(typeof window !== 'undefined' ? window : globalThis);

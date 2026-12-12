/**
 * fingerprintPanel.js – panel "Odciski": szkieletyzacja, minucje
 * (Crossing Number) i porównanie dwóch odcisków palców.
 *
 * Odcisk A = obraz aktualnie otwarty w edytorze, odcisk B = drugi obraz
 * wczytany w panelu (podgląd z zaznaczonymi minucjami w panelu).
 * Obliczenia: skeleton.js i fingerprint.js.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});
  const { Fingerprint, Skeleton, ImageIO } = BioEditor;

  function h(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /**
   * @param {object} el elementy panelu (patrz main.js)
   * @param {{getImage: () => ImageData|null,
   *          applyOperation: (op: (src: ImageData) => ImageData, label: string|(() => string)) => void,
   *          setStatus: (text: string) => void}} hooks
   */
  function create(el, { getImage, applyOperation, setStatus }) {
    let imageB = null;
    let nameB = '';

    for (const [key, a] of Object.entries(Skeleton.ALGORITHMS)) el.algorithm.add(new Option(a.label, key));

    // Pola wyboru typów minucji (z kolorem znacznika)
    el.types.replaceChildren();
    for (const [key, t] of Object.entries(Fingerprint.TYPES)) {
      const label = h('label', 'checkbox fp-type');
      const input = h('input');
      input.type = 'checkbox';
      input.value = key;
      input.checked = key !== 'point';
      const dot = h('span', 'fp-dot');
      dot.style.background = `rgb(${t.color.r}, ${t.color.g}, ${t.color.b})`;
      label.append(input, dot, ` ${t.label} (CN = ${key === 'crossing' ? '≥ 4' : t.cn})`);
      el.types.append(label);
    }

    function options() {
      const num = (input, min, max, def) => {
        const v = Number(input.value);
        return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
      };
      return {
        binarization: el.binarization.value,
        smoothing: Math.round(num(el.smoothing, 0, 3, 1)),
        algorithm: el.algorithm.value,
        minDistance: num(el.minDistance, 0, 50, 6),
        types: [...el.types.querySelectorAll('input:checked')].map((i) => i.value),
      };
    }

    /** Tabela: typ minucji × kolumny (A, B…). columns: [{ title, counts }] */
    function countsTable(columns, types) {
      const t = h('table', 'ks-table fp-table');
      const head = h('tr');
      head.append(h('th', null, 'Typ minucji'));
      for (const c of columns) head.append(h('th', null, c.title));
      t.append(head);
      for (const type of types) {
        const tr = h('tr');
        tr.append(h('th', null, Fingerprint.TYPES[type].label));
        for (const c of columns) tr.append(h('td', null, String(c.counts[type])));
        t.append(tr);
      }
      const total = h('tr', 'fp-total');
      total.append(h('th', null, 'Razem'));
      for (const c of columns) total.append(h('td', null, String(types.reduce((s, k) => s + c.counts[k], 0))));
      t.append(total);
      return t;
    }

    // ---------- Odcisk A (obraz w edytorze) ----------

    el.skeletonBtn.addEventListener('click', () => {
      const o = options();
      applyOperation((src) => {
        const W = src.width, H = src.height;
        const gray = Fingerprint.smooth(Fingerprint.toGray(src), W, H, o.binarization === 'binary' ? 0 : o.smoothing);
        const bin = Fingerprint.binarize(gray, W, H, { method: o.binarization });
        return Fingerprint.binaryToImage(Skeleton.skeletonize(bin, W, H, o.algorithm), W, H);
      }, `szkieletyzacja: ${Skeleton.ALGORITHMS[o.algorithm].label}`);
    });

    el.minutiaeBtn.addEventListener('click', () => {
      const o = options();
      let result = null;
      applyOperation((src) => {
        result = Fingerprint.analyze(src, o);
        return Fingerprint.visualize(src, result);
      }, () => `minucje (Crossing Number, ${Skeleton.ALGORITHMS[o.algorithm].label}): ${result.minutiae.length}`);
      if (result) el.resultA.replaceChildren(countsTable([{ title: 'Odcisk A', counts: result.counts }], o.types));
    });

    // ---------- Odcisk B i porównanie ----------

    el.loadBBtn.addEventListener('click', () => el.fileB.click());
    el.fileB.addEventListener('change', async () => {
      const file = el.fileB.files[0];
      if (!file) return;
      try {
        imageB = await ImageIO.loadImageData(file);
        nameB = file.name;
        ImageIO.drawImageData(el.previewB, imageB);
        el.previewB.hidden = false;
        el.infoB.textContent = `Odcisk B: ${file.name} (${imageB.width}×${imageB.height})`;
        el.compareBtn.disabled = !getImage();
      } catch (err) {
        el.infoB.textContent = 'Błąd: ' + err.message;
      }
      el.fileB.value = '';
    });

    el.compareBtn.addEventListener('click', () => {
      const imageA = getImage();
      if (!imageA || !imageB) return;
      const o = options();
      const t0 = performance.now();
      const a = Fingerprint.analyze(imageA, o);
      const b = Fingerprint.analyze(imageB, o);
      const threshold = Math.min(1, Math.max(0, Number(el.threshold.value) || 0.35));
      const m = Fingerprint.match(a.minutiae, b.minutiae, { threshold });
      const ms = (performance.now() - t0).toFixed(0);

      ImageIO.drawImageData(el.previewB, Fingerprint.visualize(imageB, b));
      const box = el.compareResult;
      box.replaceChildren();
      box.append(countsTable([{ title: 'Odcisk A', counts: a.counts }, { title: 'Odcisk B', counts: b.counts }], o.types));
      const verdict = h('div', m.same ? 'fp-verdict ok' : 'fp-verdict no',
        m.same ? '✔ Ten sam odcisk palca' : '✘ Różne odciski palców');
      box.append(verdict);
      box.append(h('p', 'hint', `Dopasowane minucje: ${m.matched} · podobieństwo ${(m.score * 100).toFixed(0)}% `
        + `(próg ${(threshold * 100).toFixed(0)}%) · obrót B względem A ≈ ${(m.rotation * 180 / Math.PI).toFixed(0)}°, `
        + `przesunięcie (${m.tx.toFixed(0)}, ${m.ty.toFixed(0)}) px · ${ms} ms`));
      setStatus(`porównanie odcisków z ${nameB}: ${m.same ? 'ten sam' : 'różne'}, podobieństwo ${(m.score * 100).toFixed(0)}% – ${ms} ms`);
    });

    return {
      /** Wywoływane przez main.js po zmianie obrazu – włącza/wyłącza przyciski. */
      update(hasImage) {
        el.skeletonBtn.disabled = !hasImage;
        el.minutiaeBtn.disabled = !hasImage;
        el.compareBtn.disabled = !hasImage || !imageB;
      },
    };
  }

  BioEditor.FingerprintPanel = { create };
})(window);

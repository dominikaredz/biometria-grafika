/**
 * colorRegionsPanel.js – panel "Tereny": ile procent obrazu to tereny
 * zielone (albo inny wybrany kolor). Obliczenia: colorRegions.js.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});
  const { ColorRegions } = BioEditor;

  /**
   * @param {object} el elementy panelu (patrz main.js)
   * @param {{getImage: () => ImageData|null,
   *          applyOperation: (op: (src: ImageData) => ImageData, label: string) => void,
   *          setStatus: (text: string) => void}} hooks
   */
  function create(el, { getImage, applyOperation, setStatus }) {
    for (const [key, p] of Object.entries(ColorRegions.PRESETS)) el.preset.add(new Option(p.label, key));
    el.preset.add(new Option('Własne ustawienia (HSV)', 'custom'));

    /** Wpisuje ustawienia gotowego wariantu do pól (procenty dla S i V). */
    function loadPreset() {
      const p = ColorRegions.PRESETS[el.preset.value];
      if (p) {
        el.method.value = p.method;
        if (p.method === 'hsv') {
          el.hMin.value = p.hMin;
          el.hMax.value = p.hMax;
          el.sMin.value = Math.round(p.sMin * 100);
          el.sMax.value = Math.round((p.sMax === undefined ? 1 : p.sMax) * 100);
          el.vMin.value = Math.round(p.vMin * 100);
          el.vMax.value = Math.round(p.vMax * 100);
        } else {
          el.exg.value = p.exg;
        }
      }
      showFields();
    }

    function showFields() {
      const hsv = el.method.value === 'hsv';
      el.hsvFields.hidden = !hsv;
      el.exgFields.hidden = hsv;
    }

    /** Odczyt pól z kontrolą zakresu; błędne pole podświetla się na czerwono. */
    function read() {
      const num = (input, min, max) => {
        const v = Number(input.value);
        const ok = input.value.trim() !== '' && Number.isFinite(v) && v >= min && v <= max;
        input.classList.toggle('invalid', !ok);
        return ok ? v : null;
      };
      const smoothing = num(el.smoothing, 0, 5);
      if (smoothing === null) return null;
      if (el.method.value === 'exg') {
        const exg = num(el.exg, -1, 2);
        return exg === null ? null : { method: 'exg', exg, smoothing };
      }
      const p = {
        method: 'hsv',
        hMin: num(el.hMin, 0, 360),
        hMax: num(el.hMax, 0, 360),
        sMin: num(el.sMin, 0, 100),
        sMax: num(el.sMax, 0, 100),
        vMin: num(el.vMin, 0, 100),
        vMax: num(el.vMax, 0, 100),
      };
      if (Object.values(p).some((v) => v === null)) return null;
      return { ...p, sMin: p.sMin / 100, sMax: p.sMax / 100, vMin: p.vMin / 100, vMax: p.vMax / 100, smoothing };
    }

    function describe(p) {
      return (p.smoothing ? `wygładzenie ${p.smoothing}, ` : '') + (p.method === 'exg'
        ? `ExG > ${p.exg}`
        : `H ${p.hMin}°–${p.hMax}°, S ${Math.round(p.sMin * 100)}–${Math.round(p.sMax * 100)}%, `
          + `V ${Math.round(p.vMin * 100)}–${Math.round(p.vMax * 100)}%`);
    }

    el.preset.addEventListener('change', loadPreset);
    el.method.addEventListener('change', () => { el.preset.value = 'custom'; showFields(); });
    for (const input of [el.hMin, el.hMax, el.sMin, el.sMax, el.vMin, el.vMax, el.exg]) {
      input.addEventListener('input', () => { el.preset.value = 'custom'; });
    }

    /** Wynik w panelu: duży procent + liczba pikseli, warunek i czas. */
    function showResult(r, p, ms) {
      el.result.replaceChildren();
      const big = document.createElement('div');
      big.className = 'cr-percent';
      big.textContent = `${r.percent.toFixed(2)}%`;
      const info = document.createElement('p');
      info.className = 'hint';
      info.textContent = `${r.count.toLocaleString('pl-PL')} z ${r.total.toLocaleString('pl-PL')} pikseli `
        + `(${describe(p)}) · ${ms} ms`;
      el.result.append(big, info);
    }

    el.compute.addEventListener('click', () => {
      const img = getImage();
      const p = read();
      if (!img || !p) return;
      const t0 = performance.now();
      const r = ColorRegions.analyze(img, p);
      const ms = (performance.now() - t0).toFixed(1);
      showResult(r, p, ms);
      setStatus(`udział koloru: ${r.percent.toFixed(2)}% (${describe(p)}) – ${ms} ms`);
    });

    el.show.addEventListener('click', () => {
      const p = read();
      if (!getImage() || !p) return;
      let r = null;
      const t0 = performance.now();
      applyOperation((src) => {
        r = ColorRegions.analyze(src, p);
        return ColorRegions.visualize(src, r.mask);
      }, () => `zaznaczono obszary (${describe(p)}): ${r.percent.toFixed(2)}%`);
      if (r) showResult(r, p, (performance.now() - t0).toFixed(1));
    });

    el.preset.value = 'green';
    loadPreset();

    return {
      update(hasImage) {
        el.compute.disabled = !hasImage;
        el.show.disabled = !hasImage;
      },
    };
  }

  BioEditor.ColorRegionsPanel = { create };
})(window);

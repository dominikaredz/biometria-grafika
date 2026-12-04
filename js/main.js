/**
 * main.js – "klej" aplikacji: stan, obsługa zdarzeń, łączenie modułów.
 *
 * Dokument składa się z dwóch warstw:
 *   - current – obraz rastrowy (ImageData), na nim działają operacje
 *               z biometrii (binaryzacja itd.),
 *   - shapes  – lista kształtów wektorowych rysowanych NAD obrazem.
 * Na ekranie i w zapisanym pliku widać ich złożenie (Shapes.composite).
 *
 * Ponieważ ani funkcje przetwarzania, ani operacje na kształtach nie
 * modyfikują danych wejściowych (zwracają nowe obiekty), historia Cofnij
 * to po prostu stos par { image, shapes } – bez klonowania.
 *   - original  – obraz po wczytaniu (nigdy się nie zmienia),
 *   - undoStack – poprzednie stany (max MAX_UNDO),
 *   - preview   – niezatwierdzony podgląd (suwaki jasności/kontrastu);
 *                 gdy jest ustawiony, wyświetlamy go zamiast current.
 */
(function () {
  'use strict';

  const {
    ImageIO, ImageProcessing, Histogram, Shapes, UI, ColorPicker, DrawingTool, ShapeForm, ColorSpaces,
    Filters, Thresholding, StructuringElementEditor, Convolution, KeystrokePanel, FingerprintPanel, Transform2D,
    ColorRegionsPanel,
  } = window.BioEditor;

  const MAX_UNDO = 30;
  const BLANK_SIZE = { width: 800, height: 600 };

  const state = {
    fileName: 'obraz',
    original: null,
    current: null,
    shapes: [],
    undoStack: [],
    preview: null,
    histogram: null, // zbuforowany wynik Histogram.compute dla wyświetlanego obrazu
  };

  // ---------- Elementy DOM ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    fileInput: $('file-input'),
    btnOpen: $('btn-open'),
    btnNew: $('btn-new'),
    btnSave: $('btn-save'),
    btnUndo: $('btn-undo'),
    btnReset: $('btn-reset'),
    btnBinarize: $('btn-binarize'),
    btnOtsu: $('btn-otsu'),
    btnStretch: $('btn-stretch'),
    btnEqualize: $('btn-equalize'),
    stretchLow: $('stretch-low'),
    stretchHigh: $('stretch-high'),
    imageRange: $('image-range'),
    brightness: $('brightness'),
    brightnessValue: $('brightness-value'),
    contrast: $('contrast'),
    contrastValue: $('contrast-value'),
    btnAdjustApply: $('btn-adjust-apply'),
    btnAdjustCancel: $('btn-adjust-cancel'),
    btnInvert: $('btn-invert'),
    thrMethod: $('thr-method'),
    thrHint: $('thr-hint'),
    thrParams: $('thr-params'),
    btnThrApply: $('btn-thr-apply'),
    blurSize: $('blur-size'),
    btnBlur: $('btn-blur'),
    medianSize: $('median-size'),
    btnMedian: $('btn-median'),
    btnSobel: $('btn-sobel'),
    convPreset: $('conv-preset'),
    convGauss: $('conv-gauss'),
    convGaussSize: $('conv-gauss-size'),
    convGaussSigma: $('conv-gauss-sigma'),
    convKernel: $('conv-kernel'),
    convInfo: $('conv-info'),
    convDivisor: $('conv-divisor'),
    convOffset: $('conv-offset'),
    convAbs: $('conv-abs'),
    btnConv: $('btn-conv'),
    medW: $('med-w'),
    medH: $('med-h'),
    btnMedRect: $('btn-med-rect'),
    pixW: $('pix-w'),
    pixH: $('pix-h'),
    btnPixelate: $('btn-pixelate'),
    kuwSize: $('kuw-size'),
    btnKuwahara: $('btn-kuwahara'),
    predSize: $('pred-size'),
    predAmount: $('pred-amount'),
    btnPredator: $('btn-predator'),
    btnFlatten: $('btn-flatten'),
    threshold: $('threshold'),
    thresholdValue: $('threshold-value'),
    imageCanvas: $('image-canvas'),
    placeholder: $('placeholder'),
    histCanvas: $('histogram'),
    histLog: $('hist-log'),
    shapeWidth: $('shape-width'),
    shapeToolHint: $('shape-tool-hint'),
    bezierDegree: $('bezier-degree'),
    bezierDegreeField: $('bezier-degree-field'),
    polygonVertices: $('polygon-vertices'),
    polygonVerticesField: $('polygon-vertices-field'),
    trSelected: $('tr-selected'),
    trModeHint: $('tr-mode-hint'),
    trPx: $('tr-px'),
    trPy: $('tr-py'),
    trDx: $('tr-dx'),
    trDy: $('tr-dy'),
    trAngle: $('tr-angle'),
    trFactor: $('tr-factor'),
    trMatrix: $('tr-matrix'),
    shapesFile: $('shapes-file'),
    shapesIoInfo: $('shapes-io-info'),
    status: $('status'),
  };

  const TOOL_HINTS = {
    select: 'Kliknij krawędź kształtu, aby go zaznaczyć. Przeciągnij krawędź – przesunięcie, '
      + 'uchwyt (kwadracik) – zmiana kształtu. Delete – usuń.',
    line: 'Kliknij początek i koniec linii (albo przeciągnij). Esc – anuluj.',
    rect: 'Kliknij dwa przeciwległe rogi (albo przeciągnij). Esc – anuluj.',
    circle: 'Kliknij środek, potem punkt na okręgu (albo przeciągnij). Esc – anuluj.',
    bezier: 'Klikaj kolejne punkty kontrolne – po n + 1 punktach (n = stopień) krzywa jest gotowa. '
      + 'Niebieska łamana to łamana kontrolna. Esc – anuluj.',
    polygon: 'Klikaj kolejne wierzchołki. Zamknij: kliknij pierwszy wierzchołek, kliknij dwukrotnie '
      + 'albo naciśnij Enter. Esc – anuluj.',
  };

  const TRANSFORM_HINTS = {
    move: 'Przeciągnij krawędź figury, żeby ją przesunąć; uchwyty zmieniają kształt.',
    rotate: 'Przeciągnij krawędź figury – obraca się wokół różowego punktu odniesienia.',
    scale: 'Przeciągnij krawędź figury od/do punktu odniesienia – skaluje się względem niego.',
    pivot: 'Kliknij na obrazie, żeby ustawić punkt odniesienia obrotu i skalowania.',
  };

  const binChannel = UI.createSegmented($('bin-channel'));
  const histView = UI.createSegmented($('hist-channel'), redrawHistogram);
  const histOpsMode = UI.createSegmented($('hist-ops-mode'));
  const sobelMode = UI.createSegmented($('sobel-mode'));
  const seEditor = StructuringElementEditor.create($('se-editor'));
  const morphButtons = Array.from(document.querySelectorAll('[data-morph]'));
  /**
   * Zakładka „Klasyfikacja” nie pracuje na obrazie – w obszarze roboczym
   * pokazujemy wtedy tabele wyników zamiast kanwy.
   */
  function showWorkspaceFor(tab) {
    const classify = tab === 'classify';
    $('ks-view').hidden = !classify;
    document.querySelector('.canvas-wrap').hidden = classify;
    // Zakładka „Przekształć”: narzędzie Zaznacz + tryb myszy z panelu; poza nią mysz tylko przesuwa.
    // (Przy pierwszym wywołaniu narzędzie rysowania jeszcze nie istnieje.)
    if (!drawingReady) return;
    const transforming = tab === 'transform';
    if (transforming && drawing.tool !== 'select') {
      toolSelector.select('select');
      drawing.setTool('select');
      el.shapeToolHint.textContent = TOOL_HINTS.select;
      syncShapeForm();
    }
    drawing.setTransformMode(transforming ? trMode.value : 'move');
    drawing.setShowPivot(transforming);
  }
  let drawingReady = false;

  const tabs = UI.createTabs($('tool-tabs'), document.querySelector('.sidebar'), {
    storageKey: 'bioEditor.tab',
    onChange: showWorkspaceFor,
  });
  showWorkspaceFor(tabs.value);

  const fingerprintPanel = FingerprintPanel.create({
    binarization: $('fp-binarization'),
    smoothing: $('fp-smoothing'),
    algorithm: $('fp-algorithm'),
    minDistance: $('fp-min-distance'),
    types: $('fp-types'),
    skeletonBtn: $('btn-fp-skeleton'),
    minutiaeBtn: $('btn-fp-minutiae'),
    resultA: $('fp-result-a'),
    loadBBtn: $('btn-fp-load-b'),
    fileB: $('fp-file-b'),
    infoB: $('fp-info-b'),
    previewB: $('fp-preview-b'),
    threshold: $('fp-threshold'),
    compareBtn: $('btn-fp-compare'),
    compareResult: $('fp-compare-result'),
  }, {
    getImage: () => state.current,
    applyOperation,
    setStatus: (text) => UI.setStatus(el.status, text),
  });

  const regionsPanel = ColorRegionsPanel.create({
    preset: $('cr-preset'),
    method: $('cr-method'),
    hsvFields: $('cr-hsv-fields'),
    exgFields: $('cr-exg-fields'),
    hMin: $('cr-hmin'),
    hMax: $('cr-hmax'),
    sMin: $('cr-smin'),
    sMax: $('cr-smax'),
    vMin: $('cr-vmin'),
    vMax: $('cr-vmax'),
    exg: $('cr-exg'),
    smoothing: $('cr-smoothing'),
    compute: $('btn-cr-compute'),
    show: $('btn-cr-show'),
    result: $('cr-result'),
  }, {
    getImage: () => state.current,
    applyOperation,
    setStatus: (text) => UI.setStatus(el.status, text),
  });

  KeystrokePanel.create({
    folderBtn: $('btn-ks-folder'),
    filesBtn: $('btn-ks-files'),
    folderInput: $('ks-folder-input'),
    filesInput: $('ks-files-input'),
    summary: $('ks-summary'),
    labelRule: $('ks-label-rule'),
    features: $('ks-features'),
    kMin: $('ks-kmin'),
    kMax: $('ks-kmax'),
    centroids: $('ks-centroids'),
    treeDepth: $('ks-tree-depth'),
    weighted: $('ks-weighted'),
    tree: $('ks-tree'),
    run: $('btn-ks-run'),
    results: $('ks-results'),
  }, {
    setStatus: (text) => UI.setStatus(el.status, text),
  });
  const colorPicker = ColorPicker.create($('panel-color'), { onChange: showDrawingColor });

  /** Próbka bieżącego koloru w panelu Kształty (kliknięcie otwiera zakładkę Kolor). */
  function showDrawingColor({ r, g, b }) {
    $('shape-color-swatch').style.background = `rgb(${r}, ${g}, ${b})`;
    $('shape-color-hex').textContent = ColorSpaces.rgbToHex(r, g, b);
  }
  $('shape-color').addEventListener('click', () => tabs.select('color'));

  /** Styl nowych kształtów: kolor z selektora + grubość z pola. */
  function currentStyle() {
    const width = Math.round(Number(el.shapeWidth.value));
    return { color: colorPicker.rgb, width: Number.isFinite(width) ? Math.min(Math.max(width, 1), 50) : 1 };
  }

  const drawing = DrawingTool.create(el.imageCanvas, {
    getShapes: () => state.shapes,
    getStyle: currentStyle,
    getBezierDegree: () => Math.min(20, Math.max(1, Math.round(Number(el.bezierDegree.value)) || 3)),
    isEnabled: () => state.current !== null,
    requestRender: scheduleRender,
    onCommit: (shapes, { select, label, matrix }) => {
      if (matrix) showMatrix(matrix, label);
      commitShapes(shapes, select, label);
    },
    onSelectionChange: syncShapeForm,
    onPivotChange: showPivotFields,
  });

  const toolSelector = UI.createSegmented($('shape-tool'), (tool) => {
    drawing.setTool(tool);
    el.shapeToolHint.textContent = TOOL_HINTS[tool];
    syncShapeForm();
  });
  const trMode = UI.createSegmented($('tr-mode'), (mode) => {
    drawing.setTransformMode(mode);
    el.trModeHint.textContent = TRANSFORM_HINTS[mode];
  });
  el.trModeHint.textContent = TRANSFORM_HINTS.move;
  el.bezierDegree.addEventListener('change', syncShapeForm);
  el.polygonVertices.addEventListener('change', syncShapeForm);

  const shapeForm = ShapeForm.create($('shape-form'), {
    onAdd(type, params) {
      const shapes = state.shapes.concat(Shapes.create(type, params, currentStyle()));
      commitShapes(shapes, shapes.length - 1, 'dodano: ' + Shapes.TYPES[type].label.toLowerCase());
    },
    onApply(params) {
      replaceSelected((s) => Shapes.withParams(s, params), 'zmieniono parametry kształtu');
    },
    onRestyle() {
      replaceSelected((s) => Shapes.withStyle(s, currentStyle()), 'zmieniono kolor i grubość');
    },
    onDelete: () => drawing.deleteSelected(),
  });

  // ---------- Renderowanie ----------

  /** Rysuje histogram z zapamiętanych danych (bez ponownego liczenia). */
  function redrawHistogram() {
    Histogram.draw(el.histCanvas, state.histogram, histView.value, {
      logScale: el.histLog.checked,
    });
  }

  /**
   * Wyświetla obraz złożony z warstwy rastrowej i kształtów.
   * Histogram liczymy z obrazu z kształtami, ale PRZED dorysowaniem
   * uchwytów zaznaczenia (te są tylko pomocą na ekranie).
   *
   * @param {{histogram?: boolean}} [options] histogram: false – szybkie
   *   odświeżenie w trakcie przeciągania myszą (histogram liczymy na końcu)
   */
  function render({ histogram = true } = {}) {
    if (!state.current) return;
    const img = Shapes.composite(state.preview || state.current, drawing.getVisibleShapes());
    if (histogram) {
      state.histogram = Histogram.compute(img);
      redrawHistogram();
      showImageRange();
    }
    drawing.drawOverlay(img);
    ImageIO.drawImageData(el.imageCanvas, img);
  }

  /**
   * Odświeżenie "przy najbliższej klatce". Zdarzeń pointermove może być
   * kilkaset na sekundę, a ekran odświeża się ~60 razy – requestAnimationFrame
   * łączy je w jedno rysowanie na klatkę.
   */
  let renderQueued = false;
  let renderHistogramQueued = false;
  function scheduleRender(withHistogram = false) {
    renderHistogramQueued = renderHistogramQueued || withHistogram;
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      const histogram = renderHistogramQueued;
      renderQueued = false;
      renderHistogramQueued = false;
      render({ histogram });
    });
  }

  /** Wypisuje zakres wartości (min–max) kanałów wyświetlanego obrazu. */
  function showImageRange() {
    const parts = ['r', 'g', 'b'].map((k) => {
      const range = ImageProcessing.histogramRange(state.histogram[k]);
      return range ? `${k.toUpperCase()} ${range.min}–${range.max}` : '';
    });
    el.imageRange.textContent = 'Zakres w obrazie: ' + parts.join(' · ');
  }

  /** Włącza/wyłącza przyciski zależnie od stanu aplikacji. */
  function updateControls() {
    const hasImage = state.current !== null;
    UI.setEnabled([
      el.btnSave, el.btnBinarize, el.btnOtsu, el.btnStretch, el.btnEqualize,
      el.btnInvert, el.brightness, el.contrast,
      el.btnThrApply, el.btnBlur, el.btnMedian, el.btnSobel, ...morphButtons,
      el.btnConv, el.btnMedRect, el.btnPixelate, el.btnKuwahara, el.btnPredator,
    ], hasImage);
    UI.setEnabled([el.btnAdjustApply, el.btnAdjustCancel], state.preview !== null);
    UI.setEnabled([el.btnUndo], state.undoStack.length > 0);
    UI.setEnabled([el.btnReset], hasImage && (state.current !== state.original || state.shapes.length > 0));
    UI.setEnabled([el.btnFlatten], state.shapes.length > 0);
    fingerprintPanel.update(hasImage);
    regionsPanel.update(hasImage);
    el.imageCanvas.hidden = !hasImage;
    el.placeholder.hidden = hasImage;
  }

  /** Pokazuje w polach tekstowych parametry zaznaczonego albo nowego kształtu. */
  function syncShapeForm() {
    if (!state.current) {
      shapeForm.show(null, 'Otwórz obraz albo utwórz nową kanwę, aby rysować.');
      return;
    }
    const shape = state.shapes[drawing.selected];
    const tool = drawing.tool;
    el.bezierDegreeField.hidden = tool !== 'bezier';
    el.polygonVerticesField.hidden = tool !== 'polygon';
    showTransformInfo(shape);
    if (shape) {
      shapeForm.show({ type: shape.type, values: Shapes.params(shape), selected: true, count: Shapes.pointCount(shape) });
    } else if (tool !== 'select') {
      const { width, height } = state.current;
      const count = tool === 'bezier'
        ? Math.min(20, Math.max(1, Math.round(Number(el.bezierDegree.value)) || 3)) + 1
        : Math.min(50, Math.max(3, Math.round(Number(el.polygonVertices.value)) || 5));
      const values = Shapes.defaultParams(tool, width, height, count);
      shapeForm.show({ type: tool, values, selected: false, count: Shapes.TYPES[tool].pointBased ? count : 0 });
    } else {
      shapeForm.show(null, 'Zaznacz kształt myszą albo wybierz narzędzie, aby dodać nowy.');
    }
  }

  function describe(extra) {
    const { width, height } = state.current;
    const shapes = state.shapes.length ? ` • kształty: ${state.shapes.length}` : '';
    return `${state.fileName} • ${width}×${height} px${shapes}` + (extra ? ' • ' + extra : '');
  }

  /** Odrzuca niezatwierdzony podgląd jasności/kontrastu i zeruje suwaki. */
  function clearPreview() {
    state.preview = null;
    el.brightness.value = '0';
    el.contrast.value = '0';
    el.brightnessValue.textContent = '0';
    el.contrastValue.textContent = '0';
  }

  /** Zapisuje nowy stan dokumentu, odkładając poprzedni na stos Cofnij. */
  function commit(image, shapes = state.shapes) {
    clearPreview();
    state.undoStack.push({ image: state.current, shapes: state.shapes });
    if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
    state.current = image;
    state.shapes = shapes;
  }

  // ---------- Przekształcenia figur (Grafika, zad. 4) ----------

  /** Opis zaznaczonej figury w panelu „Przekształć”. */
  function showTransformInfo(shape) {
    if (!shape) {
      el.trSelected.textContent = 'Zaznacz figurę, klikając jej krawędź na obrazie (narzędzie Zaznacz).';
      return;
    }
    const n = Shapes.pointCount(shape);
    el.trSelected.textContent = `Zaznaczona: ${Shapes.TYPES[shape.type].label.toLowerCase()}`
      + (shape.type === 'polygon' ? ` (${n} wierzchołki)` : shape.type === 'bezier' ? ` stopnia ${n - 1}` : '');
  }

  function showPivotFields() {
    const p = drawing.pivot;
    el.trPx.value = p ? String(Math.round(p.x * 100) / 100) : '';
    el.trPy.value = p ? String(Math.round(p.y * 100) / 100) : '';
  }

  /** Macierz 3×3 jako tekst (trzy wiersze), do podglądu w panelu. */
  function showMatrix(M, title) {
    const f = (v) => (Math.abs(v) < 1e-10 ? 0 : v).toFixed(3).padStart(9);
    el.trMatrix.textContent = `${title}\n`
      + `⎡${f(M[0])}${f(M[1])}${f(M[2])} ⎤\n⎢${f(M[3])}${f(M[4])}${f(M[5])} ⎥\n⎣${f(M[6])}${f(M[7])}${f(M[8])} ⎦`;
  }

  /** Przekształca zaznaczoną figurę macierzą M (operacja z pól tekstowych). */
  function transformSelected(M, label) {
    if (!state.shapes[drawing.selected]) {
      UI.setStatus(el.status, 'Najpierw zaznacz figurę (narzędzie Zaznacz, kliknij jej krawędź).');
      return;
    }
    showMatrix(M, label);
    replaceSelected((s) => Shapes.transform(s, M), label);
  }

  function readField(input) {
    const v = Number(input.value);
    const ok = input.value.trim() !== '' && Number.isFinite(v) && Math.abs(v) <= 1e5;
    input.classList.toggle('invalid', !ok);
    return ok ? v : null;
  }

  /** Punkt odniesienia; gdy nie ustawiony – środek zaznaczonej figury. */
  function currentPivot() {
    if (!drawing.pivot) {
      const s = state.shapes[drawing.selected];
      if (s) drawing.setPivot(Shapes.center(s));
    }
    return drawing.pivot;
  }

  $('btn-tr-pivot').addEventListener('click', () => {
    const x = readField(el.trPx);
    const y = readField(el.trPy);
    if (x !== null && y !== null) drawing.setPivot({ x, y });
  });
  $('btn-tr-center').addEventListener('click', () => {
    const s = state.shapes[drawing.selected];
    if (s) drawing.setPivot(Shapes.center(s));
  });
  $('btn-tr-move').addEventListener('click', () => {
    const dx = readField(el.trDx);
    const dy = readField(el.trDy);
    if (dx !== null && dy !== null) transformSelected(Transform2D.translation(dx, dy), `przesunięcie o [${dx}, ${dy}]`);
  });
  $('btn-tr-rotate').addEventListener('click', () => {
    const deg = readField(el.trAngle);
    const p = currentPivot();
    if (deg !== null && p) {
      transformSelected(Transform2D.rotationAbout(p.x, p.y, (deg * Math.PI) / 180),
        `obrót o ${deg}° wokół (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    }
  });
  $('btn-tr-scale').addEventListener('click', () => {
    const k = readField(el.trFactor);
    const p = currentPivot();
    if (k !== null && k !== 0 && p) {
      transformSelected(Transform2D.scalingAbout(p.x, p.y, k), `skalowanie ×${k} względem (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    }
  });

  // ---------- Zapis i odczyt figur (serializacja) ----------

  const SHAPES_STORAGE_KEY = 'bioEditor.shapes';

  /** Autozapis figur w pamięci przeglądarki (localStorage) po każdej zmianie. */
  function autosaveShapes() {
    if (!state.current) return;
    try {
      localStorage.setItem(SHAPES_STORAGE_KEY, Shapes.serialize(state.shapes, state.current.width, state.current.height));
    } catch (e) { /* brak dostępu do localStorage – pomijamy */ }
  }

  /** Wczytuje figury z tekstu JSON; bez obrazu tworzy pustą kanwę zapisanego rozmiaru. */
  function loadShapesText(text, source) {
    try {
      const { shapes, width, height } = Shapes.deserialize(text);
      if (!state.current) openDocument(ImageIO.createBlankImage(width, height), 'kanwa');
      commitShapes(shapes, -1, `wczytano ${shapes.length} figur (${source})`);
      el.shapesIoInfo.textContent = `Wczytano ${shapes.length} figur.`;
    } catch (err) {
      el.shapesIoInfo.textContent = 'Błąd: ' + err.message;
    }
  }

  $('btn-shapes-save').addEventListener('click', () => {
    if (!state.current) return;
    const text = Shapes.serialize(state.shapes, state.current.width, state.current.height);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = state.fileName + '_figury.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    el.shapesIoInfo.textContent = `Zapisano ${state.shapes.length} figur do pliku.`;
  });
  $('btn-shapes-load').addEventListener('click', () => el.shapesFile.click());
  el.shapesFile.addEventListener('change', async () => {
    const file = el.shapesFile.files[0];
    if (file) loadShapesText(await file.text(), file.name);
    el.shapesFile.value = '';
  });
  $('btn-shapes-restore').addEventListener('click', () => {
    let text = null;
    try { text = localStorage.getItem(SHAPES_STORAGE_KEY); } catch (e) { /* jw. */ }
    if (text) loadShapesText(text, 'poprzednia sesja');
    else el.shapesIoInfo.textContent = 'Brak zapisanych figur z poprzedniej sesji.';
  });

  /** Zmiana listy kształtów (z myszy lub z pól tekstowych). */
  function commitShapes(shapes, selectIndex, label) {
    commit(state.current, shapes);
    autosaveShapes();
    drawing.select(selectIndex);
    render();
    updateControls();
    UI.setStatus(el.status, describe(label));
  }

  function replaceSelected(transform, label) {
    const i = drawing.selected;
    if (!state.shapes[i]) return;
    const shapes = state.shapes.slice();
    shapes[i] = transform(shapes[i]);
    commitShapes(shapes, i, label);
  }

  /** Ustawia nowy dokument (wczytany plik lub pusta kanwa). */
  function openDocument(imageData, fileName) {
    state.fileName = fileName;
    state.original = imageData;
    state.current = imageData;
    state.shapes = [];
    state.undoStack = [];
    clearPreview();
    drawing.cancel();
    drawing.select(-1);
    render();
    updateControls();
    UI.setStatus(el.status, describe());
  }

  // ---------- Obsługa zdarzeń ----------

  el.btnOpen.addEventListener('click', () => el.fileInput.click());

  el.fileInput.addEventListener('change', async () => {
    const file = el.fileInput.files[0];
    if (!file) return;

    try {
      const imageData = await ImageIO.loadImageData(file);
      openDocument(imageData, file.name.replace(/\.[^.]+$/, '') || 'obraz');
    } catch (err) {
      UI.setStatus(el.status, 'Błąd: ' + err.message);
    }
    el.fileInput.value = ''; // pozwala wczytać ten sam plik ponownie
  });

  el.btnNew.addEventListener('click', () => {
    openDocument(ImageIO.createBlankImage(BLANK_SIZE.width, BLANK_SIZE.height), 'kanwa');
  });

  el.btnSave.addEventListener('click', () => {
    // Zapisujemy obraz z kształtami (i podglądem), ale bez uchwytów zaznaczenia
    const img = Shapes.composite(state.preview || state.current, state.shapes);
    ImageIO.saveImageDataAsPng(img, state.fileName + '_edit.png');
  });

  el.threshold.addEventListener('input', () => {
    el.thresholdValue.textContent = el.threshold.value;
  });

  /**
   * Wykonuje operację na warstwie obrazu (kształty zostają nad nim),
   * zapisuje wynik w historii i wypisuje czas na pasku statusu.
   *
   * @param {(src: ImageData) => ImageData} operation
   * @param {string | (() => string)} label opis do paska statusu
   */
  function applyOperation(operation, label) {
    const t0 = performance.now();
    const result = operation(state.current);
    commit(result);
    render();
    updateControls();
    const ms = (performance.now() - t0).toFixed(1);
    UI.setStatus(el.status, describe(`${typeof label === 'function' ? label() : label}: ${ms} ms`));
  }

  /** Odczytuje liczbę 0–255 z pola; przy błędzie podświetla pole i zwraca null. */
  function readLevel(input) {
    const v = Number(input.value);
    const ok = input.value.trim() !== '' && Number.isFinite(v) && v >= 0 && v <= 255;
    input.classList.toggle('invalid', !ok);
    return ok ? Math.round(v) : null;
  }

  el.btnBinarize.addEventListener('click', () => {
    const channel = binChannel.value;
    const threshold = Number(el.threshold.value);
    applyOperation(
      (src) => ImageProcessing.binarize(src, { channel, threshold }),
      `binaryzacja (${channel}, próg ${threshold})`
    );
  });

  el.btnOtsu.addEventListener('click', () => {
    const channel = binChannel.value;
    let threshold;
    applyOperation((src) => {
      // Histogram liczymy z warstwy obrazu (bez kształtów), tak jak binaryzację
      threshold = ImageProcessing.otsuThreshold(Histogram.compute(src)[channel]);
      return ImageProcessing.binarize(src, { channel, threshold });
    }, () => `binaryzacja Otsu (${channel}, wyznaczony próg ${threshold})`);
    el.threshold.value = String(threshold);
    el.thresholdValue.textContent = String(threshold);
  });

  el.btnStretch.addEventListener('click', () => {
    const low = readLevel(el.stretchLow);
    const high = readLevel(el.stretchHigh);
    if (low === null || high === null) return;
    const mode = histOpsMode.value;
    applyOperation(
      (src) => ImageProcessing.stretchHistogram(src, { low, high, mode }),
      `rozciąganie histogramu do ${low}–${high} (${mode === 'joint' ? 'wspólnie' : 'kanały osobno'})`
    );
  });

  el.btnEqualize.addEventListener('click', () => {
    const mode = histOpsMode.value;
    applyOperation(
      (src) => ImageProcessing.equalizeHistogram(src, { mode }),
      `wyrównanie histogramu (${mode === 'joint' ? 'wspólnie' : 'kanały osobno'})`
    );
  });

  // ---------- Binaryzacja – metody (Biometria, zad. 3) ----------

  const THRESHOLD_HINTS = {
    kapur: 'Próg globalny maksymalizujący sumę entropii tła i obiektu.',
    niblack: 'T = m + k·s (m, s – średnia i odchylenie w oknie). k < 0 dla ciemnego tekstu na jasnym tle.',
    sauvola: 'T = m·(1 + k·(s/R − 1)). Mniej szumu w tle niż Niblack – dobra dla dokumentów.',
    phansalkar: 'T = m·(1 + p·e^(−q·m) + k·(s/R − 1)) na wartościach 0–1. Dla obrazów o niskim kontraście.',
    bernsen: 'T = (min + max)/2 w oknie, gdy kontrast max − min ≥ L; jednolite okna wg progu globalnego.',
    compensated: 'Usuwa nierówne oświetlenie (średnia z dużego okna), potem jeden próg Otsu.',
  };

  for (const [key, m] of Object.entries(Thresholding.METHODS)) {
    el.thrMethod.add(new Option(m.label, key));
  }
  let thrFields = null;
  function showThresholdParams() {
    const method = el.thrMethod.value;
    thrFields = UI.createParamFields(el.thrParams, Thresholding.METHODS[method].params, 'thr');
    el.thrHint.textContent = THRESHOLD_HINTS[method];
  }
  el.thrMethod.addEventListener('change', showThresholdParams);
  showThresholdParams();

  el.btnThrApply.addEventListener('click', () => {
    const params = thrFields.read();
    if (!params) return;
    const method = el.thrMethod.value;
    let info = '';
    applyOperation((src) => {
      const result = Thresholding.binarize(src, method, params);
      info = result.info;
      return result.image;
    }, () => `${Thresholding.METHODS[method].label} (${info})`);
  });

  // ---------- Filtry i morfologia (Grafika, zad. 2) ----------

  /** Rozmiar okna z pola: liczba nieparzysta 3–51; przy błędzie podświetla pole. */
  function readWindowSize(input) {
    const v = Number(input.value);
    const ok = input.value.trim() !== '' && Number.isInteger(v) && v >= 3 && v <= 51 && v % 2 === 1;
    input.classList.toggle('invalid', !ok);
    return ok ? v : null;
  }

  el.btnBlur.addEventListener('click', () => {
    const size = readWindowSize(el.blurSize);
    if (size === null) return;
    applyOperation((src) => Filters.meanFilter(src, { size }), `filtr uśredniający ${size}×${size}`);
  });

  el.btnMedian.addEventListener('click', () => {
    const size = readWindowSize(el.medianSize);
    if (size === null) return;
    applyOperation((src) => Filters.medianFilter(src, { size }), `filtr medianowy ${size}×${size}`);
  });

  el.btnSobel.addEventListener('click', () => {
    const mode = sobelMode.value;
    const name = { magnitude: '|G|', x: 'Gx', y: 'Gy' }[mode];
    applyOperation((src) => Filters.sobel(src, { mode }), `Sobel (${name})`);
  });

  const MORPH_LABELS = { dilate: 'dylatacja', erode: 'erozja', open: 'otwarcie', close: 'zamknięcie' };
  morphButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const operation = btn.dataset.morph;
      const element = seEditor.element;
      applyOperation(
        (src) => Filters.morphology(src, { operation, element }),
        `${MORPH_LABELS[operation]} (element ${element.width}×${element.height})`
      );
    });
  });

  // ---------- Splot i efekty (Biometria, zad. 4) ----------

  /**
   * Odczytuje liczbę z pola i sprawdza zakres (opcjonalnie: całkowita,
   * nieparzysta). Przy błędzie podświetla pole na czerwono i zwraca null.
   */
  function readNumber(input, { min, max, integer = false, odd = false }) {
    const v = Number(input.value);
    const ok = input.value.trim() !== '' && Number.isFinite(v) && v >= min && v <= max
      && (!integer || Number.isInteger(v)) && (!odd || v % 2 === 1);
    input.classList.toggle('invalid', !ok);
    return ok ? v : null;
  }

  el.convPreset.add(new Option('Własna maska', 'custom'));
  for (const [key, preset] of Object.entries(Convolution.PRESETS)) {
    el.convPreset.add(new Option(preset.label, key));
  }

  /** Opis maski pod polem tekstowym: rozmiar, suma wag i użyty dzielnik. */
  function showKernelInfo() {
    const { kernel, error } = Convolution.parseKernel(el.convKernel.value);
    el.convKernel.classList.toggle('invalid', Boolean(error));
    if (error) {
      el.convInfo.textContent = error;
      return null;
    }
    const sum = Math.round(Convolution.kernelSum(kernel) * 1e4) / 1e4;
    const div = el.convDivisor.value.trim() === '' ? `auto = ${sum !== 0 ? sum : 1}` : el.convDivisor.value;
    el.convInfo.textContent = `Maska ${kernel.width}×${kernel.height}, suma wag ${sum}, dzielnik ${div}.`;
    return kernel;
  }

  /** Wstawia gotową maskę (dla Gaussa – z rozmiaru i σ z pól). */
  function loadPreset() {
    const key = el.convPreset.value;
    const preset = Convolution.PRESETS[key];
    el.convGauss.hidden = !(preset && preset.gaussian);
    if (!preset) return; // „Własna maska” – zostawiamy to, co jest w polu
    let rows = preset.rows;
    if (preset.gaussian) {
      const size = readNumber(el.convGaussSize, { min: 3, max: 25, integer: true, odd: true });
      const sigma = readNumber(el.convGaussSigma, { min: 0.3, max: 10 });
      if (size === null || sigma === null) return;
      rows = Convolution.gaussianKernel(size, sigma);
    }
    el.convKernel.value = Convolution.formatKernel(rows);
    el.convDivisor.value = '';
    el.convOffset.value = '0';
    el.convAbs.checked = Boolean(preset.absolute);
    showKernelInfo();
  }

  el.convPreset.addEventListener('change', loadPreset);
  el.convGaussSize.addEventListener('change', loadPreset);
  el.convGaussSigma.addEventListener('change', loadPreset);
  el.convKernel.addEventListener('input', () => {
    el.convPreset.value = 'custom'; // ręczna zmiana = własna maska
    el.convGauss.hidden = true;
    showKernelInfo();
  });
  el.convDivisor.addEventListener('input', showKernelInfo);
  el.convPreset.value = 'gauss';
  loadPreset();

  el.btnConv.addEventListener('click', () => {
    const kernel = showKernelInfo();
    const divisorText = el.convDivisor.value.trim();
    const divisor = divisorText === '' ? undefined : readNumber(el.convDivisor, { min: -1e9, max: 1e9 });
    const offset = readNumber(el.convOffset, { min: -255, max: 255 });
    if (!kernel || divisor === null || divisor === 0 || offset === null) {
      if (divisor === 0) el.convDivisor.classList.add('invalid');
      return;
    }
    const absolute = el.convAbs.checked;
    const name = el.convPreset.value === 'custom' ? 'własna maska' : Convolution.PRESETS[el.convPreset.value].label;
    applyOperation(
      (src) => Convolution.convolve(src, { kernel, divisor, offset, absolute }),
      `splot: ${name} ${kernel.width}×${kernel.height}`
    );
  });

  el.btnMedRect.addEventListener('click', () => {
    const width = readNumber(el.medW, { min: 1, max: 51, integer: true });
    const height = readNumber(el.medH, { min: 1, max: 51, integer: true });
    if (width === null || height === null) return;
    applyOperation((src) => Filters.medianFilter(src, { width, height }), `filtr medianowy ${width}×${height}`);
  });

  el.btnPixelate.addEventListener('click', () => {
    const blockW = readNumber(el.pixW, { min: 1, max: 256, integer: true });
    const blockH = readNumber(el.pixH, { min: 1, max: 256, integer: true });
    if (blockW === null || blockH === null) return;
    applyOperation((src) => Filters.pixelate(src, { blockW, blockH }), `pikselizacja ${blockW}×${blockH}`);
  });

  el.btnKuwahara.addEventListener('click', () => {
    const size = readNumber(el.kuwSize, { min: 3, max: 51, integer: true, odd: true });
    if (size === null) return;
    applyOperation((src) => Filters.kuwahara(src, { size }), `filtr Kuwahary ${size}×${size}`);
  });

  el.btnPredator.addEventListener('click', () => {
    const pixelSize = readNumber(el.predSize, { min: 1, max: 64, integer: true });
    const amount = readNumber(el.predAmount, { min: 0.5, max: 10 });
    if (pixelSize === null || amount === null) return;
    applyOperation(
      (src) => Filters.predator(src, { pixelSize, amount }),
      `filtr Predatora (piksel ${pixelSize}, siła ${amount})`
    );
  });

  el.btnInvert.addEventListener('click', () => {
    applyOperation(ImageProcessing.invert, 'negatyw');
  });

  /** Podgląd na żywo: liczymy obraz z suwaków, ale nie zapisujemy go w historii. */
  function updateAdjustPreview() {
    const brightness = Number(el.brightness.value);
    const contrast = Number(el.contrast.value);
    el.brightnessValue.textContent = String(brightness);
    el.contrastValue.textContent = String(contrast);
    state.preview = brightness === 0 && contrast === 0
      ? null
      : ImageProcessing.adjustBrightnessContrast(state.current, { brightness, contrast });
    scheduleRender(true);
    updateControls();
    UI.setStatus(el.status, describe(state.preview
      ? `podgląd: jasność ${brightness}, kontrast ${contrast}% (niezatwierdzone)` : ''));
  }

  el.brightness.addEventListener('input', updateAdjustPreview);
  el.contrast.addEventListener('input', updateAdjustPreview);

  el.btnAdjustApply.addEventListener('click', () => {
    if (!state.preview) return;
    const label = `jasność ${el.brightness.value}, kontrast ${el.contrast.value}%`;
    const preview = state.preview;
    applyOperation(() => preview, label);
  });

  el.btnAdjustCancel.addEventListener('click', () => {
    clearPreview();
    render();
    updateControls();
  });

  el.btnFlatten.addEventListener('click', () => {
    if (state.shapes.length === 0) return;
    commit(Shapes.composite(state.current, state.shapes), []);
    drawing.select(-1);
    render();
    updateControls();
    UI.setStatus(el.status, describe('kształty wtopione w obraz'));
  });

  el.btnUndo.addEventListener('click', () => {
    if (state.undoStack.length === 0) return;
    const prev = state.undoStack.pop();
    state.current = prev.image;
    state.shapes = prev.shapes;
    clearPreview();
    drawing.cancel();
    drawing.select(-1);
    render();
    updateControls();
    UI.setStatus(el.status, describe('cofnięto'));
  });

  el.btnReset.addEventListener('click', () => {
    if (state.current === state.original && state.shapes.length === 0) return;
    commit(state.original, []); // reset też można cofnąć
    drawing.select(-1);
    render();
    updateControls();
    UI.setStatus(el.status, describe('przywrócono oryginał'));
  });

  el.histLog.addEventListener('change', redrawHistogram);

  // Skróty klawiszowe kanwy (pomijamy, gdy użytkownik pisze w polu tekstowym)
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'Enter' && drawing.pendingCount) {
      e.preventDefault(); // bez tego Enter "kliknąłby" też przycisk, który ma fokus
      drawing.finishPending();
    } else if (e.key === 'Escape') {
      drawing.cancel();
      if (drawing.selected !== -1) drawing.select(-1);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && drawing.selected !== -1) {
      e.preventDefault();
      drawing.deleteSelected();
    }
  });

  // ---------- Start ----------
  el.shapeToolHint.textContent = TOOL_HINTS[toolSelector.value];
  drawingReady = true;
  showWorkspaceFor(tabs.value);
  redrawHistogram(); // pusty wykres z osią, zanim wczytamy obraz
  syncShapeForm();
  updateControls();
})();

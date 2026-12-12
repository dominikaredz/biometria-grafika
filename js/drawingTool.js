/**
 * drawingTool.js – interakcja myszą z kształtami na kanwie obrazu.
 *
 * Narzędzia:
 *   'select'                 – zaznaczanie i przekształcanie myszą (patrz niżej)
 *                              oraz zmiana kształtu (chwyt za uchwyt),
 *   'line' | 'rect' | 'circle' – tworzenie kształtu dwoma kliknięciami
 *                              (albo przeciągnięciem: wciśnij – przeciągnij – puść),
 *   'bezier'                 – kolejne kliknięcia to punkty kontrolne; po n + 1
 *                              punktach (n – stopień) krzywa jest gotowa,
 *   'polygon'                – kolejne kliknięcia to wierzchołki; koniec:
 *                              kliknięcie w pierwszy wierzchołek, podwójne
 *                              kliknięcie albo Enter.
 *
 * Tryb myszy dla narzędzia 'select' (transformMode):
 *   'move'   – chwyć kontur i przeciągnij (przesunięcie),
 *   'rotate' – chwyć kontur i obracaj wokół punktu odniesienia,
 *   'scale'  – chwyć kontur i skaluj względem punktu odniesienia,
 *   'pivot'  – kliknięcie ustawia punkt odniesienia (obrotu/skalowania).
 *
 * Moduł NIE przechowuje listy kształtów – czyta ją przez hooks.getShapes(),
 * a gotową zmianę zgłasza przez hooks.onCommit(noweKształty, ...).
 * Właścicielem stanu (i historii Cofnij) pozostaje main.js.
 * Sam trzyma tylko stan "w trakcie": zaznaczenie, przeciąganie, podgląd.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});
  const { Shapes, Raster, Transform2D: T } = BioEditor;

  /** Tolerancja trafienia i rozmiar uchwytów – w pikselach EKRANU. */
  const HIT_TOLERANCE = 6;
  const HANDLE_HALF = 4;
  /** Minimalne przesunięcie (px ekranu), od którego wciśnij-przeciągnij-puść tworzy kształt. */
  const DRAG_THRESHOLD = 4;

  const HANDLE_BORDER = { r: 79, g: 140, b: 255 }; // --accent
  const HANDLE_FILL = { r: 255, g: 255, b: 255 };
  const GUIDE = { r: 79, g: 140, b: 255 };
  const PIVOT = { r: 255, g: 64, b: 160 };

  /** Typy tworzone z dwóch punktów (reszta – z listy punktów). */
  const TWO_POINT = new Set(['line', 'rect', 'circle']);

  /**
   * @param {HTMLCanvasElement} canvas  kanwa, na której wyświetlany jest obraz
   * @param {object} hooks
   * @param {() => object[]} hooks.getShapes
   * @param {() => {color: object, width: number}} hooks.getStyle  styl nowych kształtów
   * @param {() => number} hooks.getBezierDegree  stopień nowej krzywej Béziera
   * @param {() => boolean} hooks.isEnabled  czy jest obraz, na którym można rysować
   * @param {() => void} hooks.requestRender  odśwież widok (podgląd w trakcie ruchu)
   * @param {(shapes: object[], info: {select: number, label: string, matrix?: number[]}) => void} hooks.onCommit
   *   matrix – macierz przekształcenia myszą (przesunięcie/obrót/skalowanie), jeśli było
   * @param {() => void} hooks.onSelectionChange
   * @param {() => void} [hooks.onPivotChange]
   */
  function create(canvas, hooks) {
    let tool = 'select';
    let transformMode = 'move';
    let pivot = null;
    let showPivot = false;
    let selected = -1;
    /** Kliknięte punkty tworzonego kształtu (pusta tablica = nic nie tworzymy). */
    let pending = [];
    /** Bieżąca pozycja kursora (do podglądu). */
    let cursor = null;
    /** Podgląd tworzonego kształtu, podążający za kursorem. */
    let preview = null;
    /** Przeciąganie: { kind: 'move'|'handle'|'rotate'|'scale', index, origin, start, handle?, current } */
    let drag = null;

    // ---------- Współrzędne ----------

    /**
     * Ile pikseli obrazu przypada na piksel ekranu. Kanwa może być
     * przeskalowana (CSS, zoom przeglądarki, ekran HiDPI), więc współrzędne
     * myszy (clientX/Y – piksele ekranu) przeliczamy przez stosunek
     * rozmiaru bufora (canvas.width) do rozmiaru na ekranie (rect.width).
     */
    function scale() {
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 ? canvas.width / rect.width : 1;
    }

    /** Pozycja kursora w pikselach obrazu (liczby całkowite). */
    function toImage(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.floor(((e.clientX - rect.left) * canvas.width) / rect.width),
        y: Math.floor(((e.clientY - rect.top) * canvas.height) / rect.height),
      };
    }

    // ---------- Stan ----------

    function select(index) {
      selected = index;
      hooks.onSelectionChange();
      hooks.requestRender();
    }

    function cancel() {
      pending = [];
      preview = null;
      drag = null;
      hooks.requestRender();
    }

    function setTool(next) {
      tool = next;
      cancel();
      // Nowe narzędzie rysujące = nowy kształt, więc zdejmujemy zaznaczenie
      if (tool !== 'select' && selected !== -1) select(-1);
      canvas.style.cursor = tool === 'select' ? '' : 'crosshair';
    }

    function setPivot(p) {
      pivot = p ? { x: p.x, y: p.y } : null;
      if (hooks.onPivotChange) hooks.onPivotChange();
      hooks.requestRender();
    }

    /** Ile punktów potrzeba do zakończenia kształtu (polygon – bez limitu). */
    function pointsNeeded() {
      if (TWO_POINT.has(tool)) return 2;
      if (tool === 'bezier') return hooks.getBezierDegree() + 1;
      return Infinity;
    }

    /** Podgląd tworzonego kształtu: kliknięte punkty + kursor. */
    function buildPreview() {
      const pts = cursor ? pending.concat(cursor) : pending.slice();
      if (!pts.length) return null;
      if (TWO_POINT.has(tool)) return Shapes.fromPoints(tool, pts[0], pts[pts.length - 1], hooks.getStyle());
      return Shapes.fromPointList(tool, pts, hooks.getStyle());
    }

    /** Kształty do wyświetlenia: z uwzględnieniem przeciąganego i podglądu. */
    function getVisibleShapes() {
      let shapes = hooks.getShapes();
      if (drag && drag.current) {
        shapes = shapes.slice();
        shapes[drag.index] = drag.current;
      }
      if (preview) shapes = shapes.concat(preview);
      return shapes;
    }

    /**
     * Dorysowuje na buforze img elementy pomocnicze (niezapisywane do pliku):
     * uchwyty zaznaczonego kształtu, łamaną kontrolną krzywej Béziera,
     * kliknięte punkty tworzonego kształtu i punkt odniesienia przekształceń.
     */
    function drawOverlay(img) {
      const k = scale();
      const half = Math.max(2, Math.round(HANDLE_HALF * k));
      const drawHandle = (x, y) => {
        x = Math.round(x);
        y = Math.round(y);
        Raster.fillRect(img, x - half, y - half, x + half, y + half, HANDLE_BORDER);
        Raster.fillRect(img, x - half + 1, y - half + 1, x + half - 1, y + half - 1, HANDLE_FILL);
      };
      const shapes = getVisibleShapes();
      const sel = selected >= 0 ? shapes[selected] : null;
      if (sel) {
        if (sel.type === 'bezier') Shapes.drawPolyline(img, sel.points, false, { color: GUIDE, width: 1 });
        for (const h of Shapes.getHandles(sel)) drawHandle(h.x, h.y);
      }
      if (pending.length) {
        if (tool === 'bezier') Shapes.drawPolyline(img, cursor ? pending.concat(cursor) : pending, false, { color: GUIDE, width: 1 });
        for (const p of pending) drawHandle(p.x, p.y);
      }
      if (pivot && (showPivot || drag?.kind === 'rotate' || drag?.kind === 'scale')) {
        const r = Math.max(5, Math.round(7 * k));
        const x = Math.round(pivot.x), y = Math.round(pivot.y);
        Raster.drawLine(img, x - r, y, x + r, y, { color: PIVOT, width: 2 });
        Raster.drawLine(img, x, y - r, x, y + r, { color: PIVOT, width: 2 });
        Raster.drawCircle(img, x, y, r, { color: PIVOT, width: 1 });
      }
    }

    function commit(shapes, select, label) {
      hooks.onCommit(shapes, { select, label });
    }

    function deleteSelected() {
      if (selected < 0) return;
      const shapes = hooks.getShapes().filter((_, i) => i !== selected);
      commit(shapes, -1, 'usunięto kształt');
    }

    // ---------- Tworzenie kształtu ----------

    /** Kończy tworzony kształt z bieżących punktów (np. Enter dla wielokąta). */
    function finishPending() {
      // Podwójne kliknięcie dodaje ten sam punkt dwa razy – usuwamy powtórzenia
      pending = pending.filter((p, i) => i === 0 || Math.hypot(p.x - pending[i - 1].x, p.y - pending[i - 1].y) >= 1);
      const min = TWO_POINT.has(tool) ? 2 : Shapes.TYPES[tool]?.minPoints || 2;
      if (pending.length < min) return false;
      const shape = TWO_POINT.has(tool)
        ? Shapes.fromPoints(tool, pending[0], pending[1], hooks.getStyle())
        : Shapes.fromPointList(tool, pending, hooks.getStyle());
      pending = [];
      preview = null;
      const shapes = hooks.getShapes().concat(shape);
      commit(shapes, shapes.length - 1, 'dodano: ' + Shapes.TYPES[shape.type].label.toLowerCase());
      return true;
    }

    /** Kliknięcie w trybie rysowania: dodaje punkt; kończy kształt, gdy to ostatni potrzebny. */
    function addPoint(p) {
      const tol = HIT_TOLERANCE * scale();
      // Wielokąt: kliknięcie w pierwszy wierzchołek zamyka figurę
      if (tool === 'polygon' && pending.length >= 3
        && Math.abs(p.x - pending[0].x) <= tol && Math.abs(p.y - pending[0].y) <= tol) {
        finishPending();
        return;
      }
      if (pending.length >= Shapes.MAX_POINTS) return;
      pending.push(p);
      if (pending.length >= pointsNeeded()) finishPending();
      else {
        preview = buildPreview();
        hooks.requestRender();
      }
    }

    // ---------- Zaznaczanie i przekształcanie ----------

    /** Indeks kształtu, którego kontur jest pod kursorem (od wierzchu), albo -1. */
    function shapeAt(p) {
      const tol = HIT_TOLERANCE * scale();
      const shapes = hooks.getShapes();
      for (let i = shapes.length - 1; i >= 0; i--) if (Shapes.hitTest(shapes[i], p.x, p.y, tol)) return i;
      return -1;
    }

    function startSelectDrag(p) {
      const tol = HIT_TOLERANCE * scale();
      const shapes = hooks.getShapes();

      if (transformMode === 'pivot') {
        setPivot(p);
        return;
      }
      // 1. Uchwyt zaznaczonego kształtu -> zmiana kształtu (tylko w trybie przesuwania)
      if (transformMode === 'move' && selected >= 0) {
        const handle = Shapes.handleAt(shapes[selected], p.x, p.y, tol);
        if (handle) {
          drag = { kind: 'handle', handle, index: selected, origin: shapes[selected], start: p, current: null };
          return;
        }
      }
      // 2. Kontur kształtu -> zaznaczenie + przesuwanie / obrót / skalowanie
      const i = shapeAt(p);
      if (i >= 0) {
        if (i !== selected) select(i);
        if ((transformMode === 'rotate' || transformMode === 'scale') && !pivot) setPivot(Shapes.center(shapes[i]));
        drag = { kind: transformMode, index: i, origin: shapes[i], start: p, current: null };
        return;
      }
      // 3. Puste miejsce -> odznaczenie
      if (selected !== -1) select(-1);
    }

    /**
     * Przekształcenie myszą względem stanu z początku przeciągania:
     *  - przesunięcie: wektor (kursor − start),
     *  - obrót: kąt między wektorami (start − P) i (kursor − P), P – punkt odniesienia,
     *  - skalowanie: stosunek odległości |kursor − P| / |start − P|.
     * Każdy krok to jedna macierz w współrzędnych jednorodnych (transform2d.js).
     */
    function dragTransform(d, p) {
      if (d.kind === 'handle') return Shapes.dragHandle(d.origin, d.handle, p.x, p.y);
      if (d.kind === 'move') {
        d.matrix = T.translation(p.x - d.start.x, p.y - d.start.y);
      } else {
        const ax = d.start.x - pivot.x, ay = d.start.y - pivot.y;
        const bx = p.x - pivot.x, by = p.y - pivot.y;
        if (d.kind === 'rotate') {
          d.angle = Math.atan2(by, bx) - Math.atan2(ay, ax);
          d.matrix = T.rotationAbout(pivot.x, pivot.y, d.angle);
        } else {
          const r0 = Math.hypot(ax, ay);
          d.factor = r0 > 0 ? Math.max(0.01, Math.hypot(bx, by) / r0) : 1;
          d.matrix = T.scalingAbout(pivot.x, pivot.y, d.factor);
        }
      }
      return Shapes.transform(d.origin, d.matrix);
    }

    function dragLabel(d) {
      if (d.kind === 'move') return 'przesunięto kształt';
      if (d.kind === 'handle') return 'zmieniono kształt';
      if (d.kind === 'rotate') return `obrócono o ${((d.angle * 180) / Math.PI).toFixed(1)}°`;
      return `przeskalowano ×${d.factor.toFixed(2)}`;
    }

    function updateCursor(p) {
      if (tool !== 'select') return;
      const tol = HIT_TOLERANCE * scale();
      const shapes = hooks.getShapes();
      let c = transformMode === 'pivot' ? 'crosshair' : '';
      if (transformMode === 'move' && selected >= 0 && Shapes.handleAt(shapes[selected], p.x, p.y, tol)) c = 'crosshair';
      else if (transformMode !== 'pivot' && shapeAt(p) >= 0) c = { move: 'move', rotate: 'grab', scale: 'nwse-resize' }[transformMode];
      canvas.style.cursor = c;
    }

    // ---------- Zdarzenia wskaźnika ----------

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !hooks.isEnabled()) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const p = toImage(e);
      cursor = p;
      if (tool === 'select') startSelectDrag(p);
      else addPoint(p);
    });

    canvas.addEventListener('dblclick', () => {
      if (tool === 'polygon') finishPending();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!hooks.isEnabled()) return;
      const p = toImage(e);
      cursor = p;
      if (drag) {
        drag.current = dragTransform(drag, p);
        hooks.requestRender();
      } else if (pending.length) {
        preview = buildPreview();
        hooks.requestRender();
      } else {
        updateCursor(p);
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (drag) {
        const d = drag;
        drag = null;
        if (d.current && !Shapes.equals(d.current, d.origin)) {
          const shapes = hooks.getShapes().slice();
          shapes[d.index] = d.current;
          hooks.onCommit(shapes, { select: d.index, label: dragLabel(d), matrix: d.matrix });
        } else {
          hooks.requestRender();
        }
        return;
      }
      // Wciśnij – przeciągnij – puść (tylko kształty dwupunktowe): jeśli kursor
      // odjechał od pierwszego punktu, kończymy kształt od razu.
      if (TWO_POINT.has(tool) && pending.length === 1) {
        const p = toImage(e);
        if (Math.hypot(p.x - pending[0].x, p.y - pending[0].y) > DRAG_THRESHOLD * scale()) addPoint(p);
      }
    });

    canvas.addEventListener('pointercancel', cancel);

    return {
      get tool() { return tool; },
      get selected() { return selected; },
      get pivot() { return pivot; },
      get transformMode() { return transformMode; },
      get pendingCount() { return pending.length; },
      setTool,
      setPivot,
      setTransformMode(mode) {
        transformMode = mode;
        canvas.style.cursor = mode === 'pivot' ? 'crosshair' : '';
        hooks.requestRender();
      },
      setShowPivot(v) {
        showPivot = v;
        hooks.requestRender();
      },
      select,
      cancel,
      finishPending,
      deleteSelected,
      getVisibleShapes,
      drawOverlay,
    };
  }

  BioEditor.DrawingTool = { create };
})(window);

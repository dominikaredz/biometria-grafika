/**
 * shapeForm.js – pola tekstowe parametrów kształtu.
 *
 * Dwa zastosowania tego samego formularza:
 *   - nic nie jest zaznaczone -> parametry NOWEGO kształtu (przycisk „Dodaj”),
 *   - kształt jest zaznaczony -> jego parametry; „Zastosuj zmiany” modyfikuje
 *     zaznaczony kształt, a „Dodaj jako nowy” tworzy kopię z wpisanymi wartościami.
 *
 * Pola generujemy dynamicznie z opisu Shapes.TYPES[typ].fields, więc nowy
 * typ kształtu nie wymaga zmian w HTML.
 */
(function (global) {
  'use strict';

  const BioEditor = (global.BioEditor = global.BioEditor || {});
  const { Shapes } = BioEditor;

  /**
   * @param {HTMLElement} root  kontener z elementami data-role
   * @param {object} handlers
   * @param {(type: string, params: object) => void} handlers.onAdd
   * @param {(params: object) => void} handlers.onApply
   * @param {() => void} handlers.onRestyle
   * @param {() => void} handlers.onDelete
   */
  function create(root, handlers) {
    const ref = (name) => root.querySelector(`[data-role="${name}"]`);
    const el = {
      title: ref('title'),
      hint: ref('hint'),
      body: ref('body'),
      fields: ref('fields'),
      add: ref('add'),
      apply: ref('apply'),
      restyle: ref('restyle'),
      remove: ref('delete'),
    };

    let type = null;
    /** Klucz układu pól: typ + liczba punktów (krzywa / wielokąt mają zmienną liczbę pól). */
    let layout = null;
    let hasSelection = false;
    /** key -> <input> dla bieżącego typu */
    let inputs = {};

    function numberInput(id, f) {
      const input = document.createElement('input');
      input.id = id;
      input.type = 'number';
      input.step = 'any';
      input.className = 'input';
      if (f.min !== undefined) input.min = String(f.min);
      input.setAttribute('aria-label', f.label);
      input.addEventListener('input', () => input.classList.remove('invalid'));
      inputs[f.key] = input;
      return input;
    }

    /**
     * Buduje pola dla danego typu. Zwykłe kształty: siatka etykieta + pole.
     * Krzywa / wielokąt: wiersz na punkt – "P₀" + pola x i y (tyle wierszy,
     * ile punktów; pola z opisu Shapes.fields(typ, liczba)).
     */
    function buildFields(nextType, count) {
      el.fields.replaceChildren();
      inputs = {};
      const pointBased = Shapes.TYPES[nextType].pointBased;
      el.fields.classList.toggle('point-grid', Boolean(pointBased));
      const list = Shapes.fields(nextType, count);
      if (pointBased) {
        for (let i = 0; i < list.length; i += 2) {
          const label = document.createElement('label');
          label.className = 'label';
          label.htmlFor = `shape-field-${list[i].key}`;
          label.textContent = list[i].label.replace(' x', '');
          el.fields.append(label, numberInput(`shape-field-${list[i].key}`, list[i]),
            numberInput(`shape-field-${list[i + 1].key}`, list[i + 1]));
        }
      } else {
        for (const f of list) {
          const id = `shape-field-${f.key}`;
          const label = document.createElement('label');
          label.className = 'label';
          label.htmlFor = id;
          label.textContent = f.label;
          el.fields.append(label, numberInput(id, f));
        }
      }
      type = nextType;
      layout = `${nextType}:${count}`;
    }

    /**
     * Pokazuje formularz.
     * @param {{type: string, values: object, selected: boolean, count?: number}|null} view
     *   count – liczba punktów (krzywa Béziera, wielokąt)
     *   null -> brak formularza, tylko podpowiedź (hint)
     * @param {string} [hint]
     */
    function show(view, hint = '') {
      el.hint.textContent = hint;
      el.hint.hidden = !hint;
      el.body.hidden = !view;
      if (!view) {
        el.title.textContent = 'Parametry';
        type = null;
        layout = null;
        hasSelection = false;
        return;
      }

      // Wpisane ręcznie wartości nowego kształtu zostawiamy, dopóki
      // użytkownik nie zmieni typu / liczby punktów ani nie zaznaczy obiektu.
      const nextLayout = `${view.type}:${view.count || 0}`;
      const keepTyped = !view.selected && !hasSelection && nextLayout === layout;
      if (nextLayout !== layout) buildFields(view.type, view.count || 0);
      if (!keepTyped) {
        for (const key in inputs) {
          inputs[key].value = view.values[key];
          inputs[key].classList.remove('invalid');
        }
      }

      hasSelection = view.selected;
      let label = Shapes.TYPES[view.type].label.toLowerCase();
      if (view.type === 'bezier') label += ` stopnia ${view.count - 1}`;
      if (view.type === 'polygon') label += ` (${view.count} wierzchołki)`;
      el.title.textContent = view.selected ? `Zaznaczony: ${label}` : `Nowy: ${label}`;
      el.add.textContent = view.selected ? 'Dodaj jako nowy' : 'Dodaj';
      el.apply.hidden = !view.selected;
      el.restyle.hidden = !view.selected;
      el.remove.hidden = !view.selected;
    }

    /** Odczytuje pola; przy błędnej wartości podświetla pole i zwraca null. */
    function read() {
      const params = {};
      let ok = true;
      for (const key in inputs) {
        const input = inputs[key];
        const v = Number(input.value);
        const valid = input.value.trim() !== '' && Number.isFinite(v);
        input.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
        params[key] = v;
      }
      return ok ? params : null;
    }

    function submit(apply) {
      const params = read();
      if (!params) return;
      if (apply) handlers.onApply(params);
      else handlers.onAdd(type, params);
    }

    el.add.addEventListener('click', () => submit(false));
    el.apply.addEventListener('click', () => submit(true));
    el.restyle.addEventListener('click', () => handlers.onRestyle());
    el.remove.addEventListener('click', () => handlers.onDelete());
    // Enter w polu = zatwierdzenie (zmiana zaznaczonego albo dodanie nowego)
    el.fields.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit(hasSelection);
    });

    return { show };
  }

  BioEditor.ShapeForm = { create };
})(window);

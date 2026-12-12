# Grafika Komputerowa – Zadanie 3: krzywa Béziera

**Status:** ✅ zrealizowane

**Jak pokazać działanie:** [`testy/grafika-03-bezier.md`](../testy/grafika-03-bezier.md) – co kliknąć i co powinno być widać.

## Treść zadania

Aby projekt został oceniony maksymalnie, powinien posiadać następujące funkcjonalności:

- Rysowanie krzywej Béziera,
- Program może rysować krzywą Béziera o dowolnym stopniu; stopień rysowanej krzywej powinien
  zostać podany przez użytkownika,
- Punkty charakterystyczne krzywej Béziera można podać podczas tworzenia za pomocą myszy lub
  przy pomocy pól tekstowych,
- Punkty charakterystyczne krzywej Béziera można modyfikować za pomocą myszy (chwytanie
  i przeciąganie) oraz przy pomocy pól tekstowych,
- Przy modyfikacji krzywej Béziera przy pomocy myszy zmiany na ekranie można obserwować na
  bieżąco – krzywa jest przeliczana w czasie rzeczywistym i zmiany są na bieżąco rysowane.

## Stan przed realizacją

| Wymaganie | Stan |
|-----------|------|
| System kształtów: zaznaczanie, uchwyty, pola tekstowe, podgląd na żywo | ✅ było (Grafika 1a) – rozszerzone |
| Krzywa Béziera | ❌ brak |
| Tworzenie kształtu z więcej niż 2 punktów | ❌ brak (tylko 2 punkty) |

## Checklista wymagań

- [x] Krzywa Béziera dowolnego stopnia n (1–20) – pole „Stopień krzywej Béziera”
- [x] Tworzenie myszą: n + 1 kliknięć (podgląd krzywej i łamanej kontrolnej na bieżąco)
- [x] Tworzenie z pól tekstowych: pola P₀…Pₙ (x, y) i przycisk „Dodaj”
- [x] Edycja myszą: przeciąganie punktów kontrolnych (uchwytów) zaznaczonej krzywej
- [x] Edycja polami tekstowymi: współrzędne punktów zaznaczonej krzywej i „Zastosuj zmiany”
- [x] Podgląd w czasie rzeczywistym: krzywa przeliczana przy każdym ruchu myszy
  (requestAnimationFrame – jedno przerysowanie na klatkę ekranu)

## Algorytm

Krzywa stopnia n z punktów kontrolnych P₀…Pₙ:

```
B(t) = Σ_{i=0..n} C(n, i) · tⁱ · (1 − t)ⁿ⁻ⁱ · Pᵢ,   t ∈ [0, 1]   (wielomiany Bernsteina)
```

Liczona **algorytmem de Casteljau**: dla danego t dzielimy każdy odcinek łamanej
kontrolnej w proporcji t : (1 − t) i powtarzamy na nowych punktach, aż zostanie jeden.
Wynik jest identyczny ze wzorem Bernsteina, co sprawdza test dla stopni 1–10. Używa jednak
tylko interpolacji liniowej (bez współczynników dwumianowych C(n, i), które dla dużych n
rosną szybko), więc jest stabilny numerycznie dla dowolnego stopnia.

Rysowanie: punkty B(t) dla t = 0, 1/s, …, 1 łączone odcinkami Bresenhama (własna
rasteryzacja z Grafiki 1). Liczba odcinków s jest dopasowana do długości łamanej
kontrolnej (ok. 1 odcinek na 3 px, min. 16), więc krzywa jest gładka niezależnie od rozmiaru.

## Obsługa

- **Kształty → Bézier**, ustaw stopień, klikaj punkty kontrolne. Po n + 1 punktach krzywa
  jest gotowa. Niebieska łamana to łamana kontrolna, Esc przerywa.
- **Bez zaznaczenia:** pola P₀…Pₙ z przykładową „falą” i przycisk „Dodaj”.
- **Zaznaczenie krzywej** (narzędzie Zaznacz, klik w krzywą): uchwyty na punktach
  kontrolnych, łamana kontrolna i pola z ich współrzędnymi.
- Krzywą można też przesuwać, obracać i skalować w zakładce „Przekształć” (Grafika 4).

## Realizacja

| Element | Gdzie |
|---------|-------|
| Model krzywej, de Casteljau, łamana, trafienie myszą | `js/shapes.js` – `bezierPoint`, `bezierPolyline` |
| Tworzenie wieloma kliknięciami, łamana kontrolna na podglądzie | `js/drawingTool.js` |
| Pola P₀…Pₙ (dynamiczne) | `js/shapeForm.js` |
| Instrukcja pokazu | `testy/grafika-03-bezier.md` |

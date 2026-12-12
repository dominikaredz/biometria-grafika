# Grafika Komputerowa – Zadanie 4: wielokąty i przekształcenia 2D

**Status:** ✅ zrealizowane

**Jak pokazać działanie:** [`testy/grafika-04-przeksztalcenia.md`](../testy/grafika-04-przeksztalcenia.md) – co kliknąć i co powinno być widać.

## Treść zadania

Aby projekt został oceniony maksymalnie, powinien posiadać następujące funkcjonalności:

- Definiowanie i rysowanie dowolnych figur – wielokątów przy użyciu myszy lub pól tekstowych,
- Wykonywanie następujących przekształceń na stworzonych figurach:
  1. Przesunięcie o zadany wektor,
  2. Obrót względem zadanego punktu o zadany kąt,
  3. Skalowanie względem zadanego punktu o zadany współczynnik,
- Figury powinny być chwytane przy użyciu myszy,
- Wszystkie operacje powinny móc być wykonywane zarówno przy pomocy myszy, jak i za pomocą pól tekstowych:
  1. Przesunięcie – przy użyciu myszy oraz po podaniu wektora i zatwierdzeniu,
  2. Obrót – definiowanie punktu obrotu przy użyciu myszy oraz za pomocą pól tekstowych,
     wykonywanie obrotu przy użyciu myszy (chwytanie i obracanie) oraz poprzez podanie
     i zatwierdzenie kąta obrotu w polu tekstowym,
  3. Skalowanie – definiowanie punktu skalowania przy użyciu myszy oraz za pomocą pól
     tekstowych, wykonywanie skalowania przy użyciu myszy (chwytanie i skalowanie) oraz
     poprzez podanie i zatwierdzenie współczynnika skalowania w polu tekstowym,
- Możliwość serializacji i deserializacji (zapisywanie i wczytywanie), tak aby za każdym
  uruchomieniem programu nie było konieczności rysowania figur od nowa.

Uwaga: zadanie wykonujemy zakładając transformacje przy użyciu współrzędnych jednorodnych.

## Stan przed realizacją

| Wymaganie | Stan |
|-----------|------|
| Chwytanie figur myszą, przesuwanie myszą | ✅ było dla linii, prostokąta i okręgu (Grafika 1a) |
| Wielokąty | ❌ brak |
| Obrót, skalowanie, punkt odniesienia | ❌ brak |
| Przesunięcie z pól tekstowych o wektor | ❌ brak (tylko edycja współrzędnych) |
| Współrzędne jednorodne, macierze | ❌ brak |
| Zapis i odczyt figur | ❌ brak |

## Checklista wymagań

- [x] Wielokąt myszą: kolejne kliknięcia; zamknięcie kliknięciem w pierwszy wierzchołek,
  dwuklikiem albo Enterem
- [x] Wielokąt z pól tekstowych: liczba wierzchołków (3–50), współrzędne, „Dodaj”
- [x] Przesunięcie: myszą (tryb „Przesuń”, chwyć krawędź) i wektorem [dx, dy] z pól
- [x] Obrót: punkt odniesienia myszą (tryb „Punkt”) lub z pól (x, y / „Środek figury”);
  obrót myszą (tryb „Obróć”, chwyć krawędź i obracaj) i kątem z pola
- [x] Skalowanie: ten sam punkt odniesienia; skalowanie myszą (tryb „Skaluj”) i współczynnikiem z pola
- [x] Wszystkie przekształcenia jako macierze 3×3 we współrzędnych jednorodnych;
  ostatnia macierz wyświetlana w panelu (także po operacji myszą)
- [x] Zapis do pliku JSON i wczytanie z pliku; automatyczny zapis w przeglądarce
  i przycisk „Przywróć figury z poprzedniej sesji”
- [x] Przekształcenia działają też dla krzywych Béziera, linii, prostokątów i okręgów

## Współrzędne jednorodne

Punkt (x, y) → wektor [x, y, 1]. Każde przekształcenie to macierz 3×3:

```
T(tx, ty) = ⎡1 0 tx⎤    R(θ) = ⎡cos θ  −sin θ  0⎤    S(k) = ⎡k 0 0⎤
            ⎢0 1 ty⎥           ⎢sin θ   cos θ  0⎥           ⎢0 k 0⎥
            ⎣0 0 1 ⎦           ⎣  0       0    1⎦           ⎣0 0 1⎦
```

Obrót / skalowanie względem punktu P: **M = T(P) · R(θ) · T(−P)** (najpierw przesunięcie P
do początku układu, potem obrót, potem przesunięcie z powrotem). Dzięki trzeciej
współrzędnej także przesunięcie jest mnożeniem macierzy, więc dowolne złożenie przekształceń
to jedna macierz. Przykład z panelu – obrót o 90° wokół (636, 256):

```
⎡ 0  −1   892⎤
⎢ 1   0  −380⎥
⎣ 0   0     1⎦
```

**Mysz:**
- **obrót:** kąt = atan2(kursor − P) − atan2(start − P),
- **skalowanie:** k = |kursor − P| / |start − P|.

Liczone zawsze względem figury z początku przeciągania, więc błędy zaokrągleń się nie
kumulują. Na ekranie widać zmianę na bieżąco.

**Prostokąt i okrąg** nie mają własnej reprezentacji obrotu:
- obrócony prostokąt staje się wielokątem o 4 wierzchołkach,
- okrąg obraca się środkiem, a promień skaluje się o √|det M|.

## Zapis (serializacja)

Format JSON: `{ "format": "bioeditor-shapes", "version": 1, "width", "height", "shapes": [...] }`.
Wczytany plik jest traktowany jako niezaufany:
- każda figura przechodzi przez tę samą funkcję tworzenia co z pól tekstowych,
- znany jest tylko zestaw typów, a liczby są przycinane do dozwolonego zakresu,
- zły plik daje komunikat po polsku.

Jeśli nie ma otwartego obrazu, wczytanie tworzy pustą kanwę zapisanego rozmiaru.

## Realizacja

| Element | Gdzie |
|---------|-------|
| Macierze 3×3: przesunięcie, obrót, skala, złożenie, względem punktu | `js/transform2d.js` |
| Wielokąt, przekształcenie figury macierzą, środek, zapis/odczyt | `js/shapes.js` – `transform`, `center`, `serialize`, `deserialize` |
| Mysz: tryby Przesuń / Obróć / Skaluj / Punkt, punkt odniesienia | `js/drawingTool.js` |
| Panel „Przekształć”, autozapis, macierz w panelu | `index.html`, `js/main.js` |
| Instrukcja pokazu, przykładowe figury | `testy/grafika-04-przeksztalcenia.md`, `testy/dane/figury-przyklad.json` |

Sprawdzenie: kwadrat 300–500 przeskalowany ×2 względem (400, 300) myszą i obrócony myszą
o 90° ma wierzchołki dokładnie (600, 100), (600, 500), (200, 500), (200, 100).

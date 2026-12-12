# Pokaz: Grafika 1a – prymitywy (linia, prostokąt, okrąg)

Treść zadania: [`../zadania/grafika-01a-prymitywy.md`](../zadania/grafika-01a-prymitywy.md)

**Pliki:** nie trzeba – **Nowa kanwa** (albo dowolny obraz, kształty rysują się na nim).

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Przygotowanie | **Nowa kanwa** → zakładka **Kształty** | Biała kanwa 800×600 |
| 2 | Rysowanie myszą | Narzędzie **Linia** → klik w punkt początkowy, klik w końcowy; tak samo **Prostokąt** (dwa rogi) i **Okrąg** (środek, punkt na obwodzie) | Trzy kształty; między kliknięciami podgląd podąża za myszą. Działa też przeciągnięcie |
| 3 | Własny algorytm | Narysuj długą linię pod małym kątem i duży okrąg, grubość **1** | Linia i okrąg bez dziur, „schodki” pikseli – to Bresenham i midpoint, nie funkcje Canvas |
| 4 | Pola tekstowe | Odznacz wszystko (**Esc**) → wybierz **Okrąg** → wpisz środek x, y i promień → **Dodaj** | Okrąg w podanym miejscu |
| 5 | Przesuwanie myszą | **Zaznacz** → chwyć krawędź kształtu i przeciągnij | Kształt się przesuwa, pola tekstowe pokazują nowe współrzędne |
| 6 | Zmiana rozmiaru myszą | Przeciągnij niebieski kwadracik (uchwyt) na rogu prostokąta / obwodzie okręgu / końcu linii | Kształt zmienia rozmiar na żywo |
| 7 | Zmiana parametrów polem | Zaznaczony kształt → zmień liczbę w polu → **Zastosuj zmiany** (albo Enter) | Kształt się zmienia |
| 8 | Styl | Zmień **Grubość linii** i kolor (zakładka **Kolor**) → **Nadaj bieżący styl** | Zaznaczony kształt dostaje nową grubość i kolor |
| 9 | Usuwanie, historia | **Usuń** (albo Delete), **Cofnij** | Kształt znika / wraca |

## Co powiedzieć prowadzącemu

- **Bresenham:** idziemy wzdłuż dłuższej osi o 1 piksel, a zmienna błędu (same liczby
  całkowite) decyduje, kiedy zrobić krok w drugiej osi.
- **Midpoint (okrąg):** liczymy 1/8 okręgu, resztę z symetrii; decyzja na podstawie tego,
  czy punkt środkowy między kandydatami leży wewnątrz okręgu.
- Kształty są obiektami (parametry), a piksele generowane przy każdym odświeżeniu – dzięki
  temu można je zaznaczać i edytować.

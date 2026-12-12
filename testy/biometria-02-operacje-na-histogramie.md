# Pokaz: Biometria 2 – rozciąganie, wyrównanie, Otsu, jasność

Treść zadania: [`../zadania/biometria-02-operacje-na-histogramie.md`](../zadania/biometria-02-operacje-na-histogramie.md)

**Pliki:** `testy/dane/niski-kontrast.png` (wyblakły), `testy/dane/dokument-cien.png`, `testy/dane/kolory.png`.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Obraz + histogram | **Otwórz obraz…** → `niski-kontrast.png` | Szary, wyblakły obraz; histogram ściśnięty w środku |
| 2 | Rozciąganie histogramu | Zakładka **Histogram** → zostaw **od 0, do 255** → **Rozciągnij** | Napis „Zakres w obrazie” zmienia się z ok. „R 99–148…” na „R 0–255…”; kolory żywe, histogram na całej szerokości |
| 3 | Rozciąganie do dowolnego zakresu | **Cofnij** → wpisz **od 50, do 200** → **Rozciągnij** | Zakres w obrazie 50–200 |
| 4 | Wyrównanie histogramu | **Cofnij** → **Wyrównaj** | Histogram rozłożony w miarę równomiernie (płaski) |
| 5 | Tryb kanałów | Przełącz **Osobno R, G, B** / **Wspólnie** i powtórz 2 lub 4 | „Wspólnie” zachowuje odcienie, „Osobno” może zmienić kolory |
| 6 | Binaryzacja Otsu | **Otwórz obraz…** → `kolory.png` → **Progowanie** → **Metoda Otsu** | Suwak ustawia się sam na wyznaczony próg, pasek statusu: „binaryzacja Otsu (…, wyznaczony próg N)” |
| 7 | Dodatkowe: jasność i kontrast | Zakładka **Korekta** → ruszaj suwakami | Obraz i histogram zmieniają się na żywo (podgląd) |
| 8 | | **Zastosuj** / **Wyzeruj** | „Zastosuj” zapisuje zmianę (da się cofnąć), „Wyzeruj” porzuca podgląd |
| 9 | Dodatkowe: negatyw | **Negatyw** dwa razy | Po drugim kliknięciu obraz wraca do oryginału |

Uwaga: Otsu klikaj na obrazie kolorowym / szarym. Na obrazie już zbinaryzowanym
wynik to próg 1 (są tylko dwie wartości).

## Co powiedzieć prowadzącemu

- **Rozciąganie:** `v' = (v − min) · (b − a) / (max − min) + a` – liniowe przeskalowanie zakresu.
- **Wyrównanie:** nowa wartość z dystrybuanty (CDF) – ile pikseli jest ciemniejszych.
- **Otsu:** sprawdza wszystkie 256 progów i wybiera ten, który najlepiej rozdziela dwie
  grupy (maksymalna wariancja międzyklasowa); liczone z samego histogramu, więc szybkie.
- Wszystkie te operacje to tablice LUT + jedna pętla po pikselach.

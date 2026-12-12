# Pokaz: Biometria 1 – wczytanie, zapis, binaryzacja, histogram

Treść zadania: [`../zadania/biometria-01-binaryzacja-histogram.md`](../zadania/biometria-01-binaryzacja-histogram.md)

**Pliki:** `testy/dane/kolory.png`, `testy/dane/przezroczystosc.png` (albo dowolne własne zdjęcie).

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wczytanie i wyświetlenie | **Otwórz obraz…** → `kolory.png` | Obraz na środku, histogram na dole panelu, na pasku statusu „kolory • 512×512 px” |
| 2 | Histogram każdego kanału | W panelu **Histogram**: **R**, **G**, **B**, **Średnia**, **Wszystkie** | Wykres zmienia się dla każdego kanału; „Wszystkie” – trzy kolorowe wykresy naraz |
| 3 | Histogram – szczegóły | Zaznacz **Skala logarytmiczna** | Małe słupki stają się widoczne (oś pionowa logarytmiczna) |
| 4 | Binaryzacja progowa | Zakładka **Progowanie** → kanał **Średnia** → suwak np. 128 → **Zastosuj próg** | Obraz tylko czarno-biały; histogram ma dwa słupki: 0 i 255 |
| 5 | Binaryzacja kanałów R, G, B | **Cofnij** → kanał **R** → **Zastosuj próg**; potem **Cofnij** → **G** → **Zastosuj próg** | Czerwone koło jest białe dla kanału R, a czarne dla G (zielone koło – odwrotnie) |
| 6 | Szybkość | Patrz na pasek statusu po każdym kliknięciu | Czas operacji kilka ms (np. „binaryzacja (r, próg 128): 4 ms”) |
| 7 | Zapis | **Zapisz jako PNG** → otwórz pobrany plik | Plik wygląda tak samo jak obraz na ekranie |
| 8 | Przezroczystość | **Otwórz obraz…** → `przezroczystosc.png` | Koło z miękką krawędzią, poza nim przezroczystość (szachownica / tło); po zapisie PNG przezroczystość zostaje |
| 9 | Historia | **Cofnij**, **Przywróć oryginał** | Powrót o krok / do obrazu zaraz po wczytaniu |

## Co powiedzieć prowadzącemu

- Binaryzacja to jedna pętla po pikselach z tablicą LUT (256 gotowych wyników) – stąd kilka ms.
- Histogram jest liczony samodzielnie i rysowany ręcznie na Canvas, bez bibliotek.
- Średnia kanałów = `(R + G + B) / 3`, ta sama definicja wszędzie w programie.

# Pokaz: Biometria 4 – splot, mediana, pikselizacja, Kuwahara, Predator

Treść zadania: [`../zadania/biometria-04-filtry.md`](../zadania/biometria-04-filtry.md)

**Pliki:** `testy/dane/kolory.png`, `testy/dane/szum-sol-pieprz.png`, `testy/dane/ksztalty.png`.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Splot – Gauss | **Otwórz obraz…** → `kolory.png` → **Splot** → Gotowa maska **Rozmycie Gaussa**, rozmiar np. 9, σ 2 → **Zastosuj splot** | Obraz rozmyty; maska Gaussa wpisana w pole tekstowe |
| 2 | Splot – Prewitt, Sobel | **Otwórz obraz…** → `ksztalty.png` → **Prewitt – krawędzie pionowe (X)** → **Zastosuj splot**; potem **Cofnij** i **Sobel – krawędzie poziome (Y)** | Widoczne tylko krawędzie w jednym kierunku |
| 3 | Splot – Laplasjany | **Cofnij** → **Laplasjan (8-sąsiedztwo)** (z zaznaczoną wartością bezwzględną) → **Zastosuj splot** | Kontury wszystkich figur |
| 4 | Dowolny filtr | **Cofnij** → wpisz własną maskę, np. `0 -1 0` / `-1 5 -1` / `0 -1 0` → **Zastosuj splot** | Lista przełącza się na „Własna maska”, pod polem rozmiar i suma wag; obraz wyostrzony |
| 5 | Filtr medianowy | **Otwórz obraz…** → `szum-sol-pieprz.png` → **Efekty** → mediana **szer. 3, wys. 3** → **Zastosuj medianę** | Czarne i białe kropki znikają, krawędzie figur zostają ostre |
| 6 | Maska dowolnego rozmiaru | **Cofnij** → mediana **szer. 9, wys. 3** → **Zastosuj medianę** | Działa dla prostokątnej maski (rozmycie bardziej w poziomie) |
| 7 | Pikselizacja | **Otwórz obraz…** → `kolory.png` → Pikselizacja np. **16 × 16** → **Pikselizuj** | Duże kwadratowe bloki |
| 8 | Kuwahara (dodatkowy) | **Cofnij** → Filtr Kuwahary okno 7 → **Zastosuj** | Efekt „malarski”: płaskie plamy koloru, ostre krawędzie |
| 9 | Predator (dodatkowy) | **Cofnij** → Filtr Predatora → **Predator** | Pikselizacja → MinRGB → Sobel: ciemny obraz z kolorowymi krawędziami bloków |
| 10 | Szybkość | Pasek statusu po każdym filtrze | Kilkadziesiąt ms dla 512×512 |

## Co powiedzieć prowadzącemu

- **Splot:** piksel = ważona suma sąsiadów, wagi w masce; dzielnik normalizuje (suma wag).
- **Mediana** usuwa szum „sól i pieprz”, bo pojedynczy skrajny piksel nigdy nie jest wartością
  środkową. Liczona histogramem okna przesuwanym w poziomie (metoda Huanga) – nie sortujemy
  całego okna przy każdym pikselu.
- **Kuwahara:** okno dzielone na 4 kwadraty, wynik = średnia kwadratu o najmniejszej wariancji.
- **Predator:** kolejność ma znaczenie – pikselizacja przed Sobelem daje grube, schodkowe krawędzie.

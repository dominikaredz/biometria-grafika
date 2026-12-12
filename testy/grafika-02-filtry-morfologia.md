# Pokaz: Grafika 2 – filtry i morfologia

Treść zadania: [`../zadania/grafika-02-filtry-morfologia.md`](../zadania/grafika-02-filtry-morfologia.md)

**Pliki:** `testy/dane/szum-sol-pieprz.png`, `testy/dane/ksztalty.png` (obraz binarny:
czarne figury, czarne kropki w tle, białe dziurki w figurach).

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wczytanie | **Otwórz obraz…** → `szum-sol-pieprz.png` → zakładka **Filtry** | – |
| 2 | Uśredniający | Wygładzający, okno 5 → **Zastosuj** | Obraz rozmyty, kropki rozmazane (nie znikają) |
| 3 | Medianowy | **Cofnij** → Medianowy, okno 3 → **Zastosuj** | Kropki znikają, krawędzie ostre – porównanie z uśredniającym |
| 4 | Sobel | **Otwórz obraz…** → `ksztalty.png` → Sobel **\|G\|** → **Zastosuj**; potem **Cofnij** i **Gx**, **Gy** | Kontury figur; Gx – tylko krawędzie pionowe, Gy – poziome |
| 5 | Element strukturyzujący | **Cofnij** → zakładka **Morfologia** → rozmiar np. 5 × 5, kształt **Krzyż** albo klikaj pola w edytorze | Własny element dowolnego rozmiaru |
| 6 | Dylatacja | Element **Kwadrat 3 × 3** → **Dylatacja** | Białe tło rośnie: czarne figury cieńsze, czarne kropki w tle znikają |
| 7 | Erozja | **Cofnij** → **Erozja** | Białe tło maleje: figury grubsze, kropki w tle rosną |
| 8 | Otwarcie (dodatkowe) | **Cofnij** → **Otwarcie** | Znikają białe dziurki w czarnych figurach, kształt figur bez zmian |
| 9 | Zamknięcie (dodatkowe) | **Cofnij** → **Zamknięcie** | Znika prawie cały szum (czarne kropki) w tle |
| 10 | Element w kształcie linii | Element 1 × 9 (wys. 1) → **Erozja** | Działanie tylko w poziomie |

Morfologia działa na **białych** obiektach (tak jak w literaturze), dlatego na czarnych
figurach na białym tle dylatacja „zjada” figury, a erozja je pogrubia.

## Co powiedzieć prowadzącemu

- **Dylatacja:** piksel biały, jeśli którykolwiek piksel pod elementem jest biały (maksimum);
  **erozja:** biały tylko, jeśli wszystkie są białe (minimum).
- Otwarcie = erozja + dylatacja, zamknięcie = dylatacja + erozja.
- Dla prostokątnego elementu min/max liczone monotoniczną kolejką – koszt nie zależy od
  rozmiaru elementu.

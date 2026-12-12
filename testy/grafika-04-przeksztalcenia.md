# Pokaz: Grafika 4 – wielokąty i przekształcenia 2D

Treść zadania: [`../zadania/grafika-04-przeksztalcenia.md`](../zadania/grafika-04-przeksztalcenia.md)

**Plik:** `testy/dane/figury-przyklad.json` – zapisane figury (2 wielokąty, krzywa Béziera,
prostokąt, okrąg) na kanwie 800×600.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wielokąt myszą | **Nowa kanwa** → **Kształty** → **Wielokąt** → kilka kliknięć → klik w pierwszy wierzchołek (albo dwuklik, albo Enter) | Zamknięty wielokąt |
| 2 | Wielokąt z pól | **Esc** → Wielokąt, **Wierzchołki** = 5 → popraw współrzędne → **Dodaj** | Pięciokąt z podanych punktów |
| 3 | Chwytanie myszą | Zakładka **Przekształć** → tryb **Przesuń** → chwyć krawędź figury i przeciągnij | Figura się przesuwa; w panelu macierz przesunięcia |
| 4 | Przesunięcie wektorem | Zaznaczona figura → dx **100**, dy **0** → **Przesuń** | Figura o 100 px w prawo; macierz `[1 0 100; 0 1 0; 0 0 1]` |
| 5 | Punkt obrotu myszą | Tryb **Punkt** → klik na obrazie | Różowy znacznik, jego x, y w polach |
| 6 | Punkt obrotu z pól | Wpisz x, y → **Ustaw punkt** (albo **Środek figury**) | Znacznik się przenosi |
| 7 | Obrót myszą | Tryb **Obróć** → chwyć krawędź i obracaj | Figura obraca się wokół różowego punktu; po puszczeniu macierz obrotu |
| 8 | Obrót kątem | Kąt **90** → **Obróć** (4 razy) | Po 4 obrotach figura wraca na miejsce |
| 9 | Skalowanie myszą | Tryb **Skaluj** → chwyć krawędź, ciągnij od / do punktu | Figura rośnie / maleje względem punktu |
| 10 | Skalowanie współczynnikiem | Współczynnik **2** → **Skaluj**, potem **0,5** → **Skaluj** | Dwa razy większa, potem z powrotem |
| 11 | Inne figury | To samo na prostokącie, okręgu i krzywej | Obrócony prostokąt staje się wielokątem; okrąg obraca się środkiem |
| 12 | Serializacja | **Zapisz (JSON)** → odśwież stronę (**Ctrl + F5**) → **Przekształć** → **Wczytaj…** → zapisany plik | Te same figury wracają |
| 13 | Deserializacja gotowego pliku | **Nowa kanwa** → **Wczytaj…** → `testy/dane/figury-przyklad.json` | „Wczytano 5 figur.” – 2 wielokąty, krzywa, prostokąt, okrąg |
| 14 | Autozapis | Odśwież stronę → **Przywróć figury z poprzedniej sesji** | Figury wracają bez pliku |
| 15 | Zły plik | **Wczytaj…** → dowolny obraz PNG | Komunikat „Błąd: Plik nie jest poprawnym JSON-em.”, figury bez zmian |

**Kontrola dokładności (opcjonalnie):** prostokąt z pól (x 300, y 100, szerokość 200,
wysokość 200) → punkt (400, 200) → skala ×2 → obrót 90° → zaznacz figurę: wierzchołki
dokładnie (600, 0), (600, 400), (200, 400), (200, 0).

## Co powiedzieć prowadzącemu

- **Współrzędne jednorodne:** punkt (x, y) → [x, y, 1]; wtedy także przesunięcie jest mnożeniem
  przez macierz 3×3, a złożenie przekształceń to jedna macierz.
- Obrót wokół punktu P: **M = T(P) · R(θ) · T(−P)** (przesuń P do początku, obróć, przesuń z powrotem).
- Myszą: kąt = `atan2(kursor − P) − atan2(start − P)`, skala = `|kursor − P| / |start − P|`,
  zawsze od figury z początku przeciągania – błędy się nie kumulują.
- Wczytany plik traktujemy jako niezaufany: każda figura przechodzi tę samą kontrolę co z pól.

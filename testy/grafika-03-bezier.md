# Pokaz: Grafika 3 – krzywa Béziera

Treść zadania: [`../zadania/grafika-03-bezier.md`](../zadania/grafika-03-bezier.md)

**Pliki:** nie trzeba.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Przygotowanie | **Nowa kanwa** → **Kształty** → narzędzie **Bézier** | Pole „Stopień krzywej Béziera (n)” |
| 2 | Stopień od użytkownika | Wpisz stopień **3** | – |
| 3 | Punkty myszą | Kliknij 4 punkty | Po każdym kliknięciu niebieska łamana kontrolna i podgląd krzywej do kursora; po 4. kliknięciu krzywa gotowa |
| 4 | Dowolny stopień | Stopień **6** → 7 kliknięć; stopień **1** → 2 kliknięcia | Krzywa zawsze zaczyna się w pierwszym i kończy w ostatnim punkcie, środkowe tylko ją „przyciągają”; stopień 1 = odcinek |
| 5 | Punkty z pól tekstowych | **Esc** (nic nie zaznaczone), Bézier stopnia 4 → pola **P₀…P₄** (x, y) → **Dodaj** | Krzywa z podanych punktów |
| 6 | Modyfikacja myszą na żywo | **Zaznacz** → klik w krzywą → przeciągaj uchwyt punktu kontrolnego | Krzywa zmienia się płynnie w trakcie ruchu myszy, nie dopiero po puszczeniu |
| 7 | Modyfikacja polami | Zmień np. y punktu P₂ → **Zastosuj zmiany** | Krzywa się przesuwa |
| 8 | Przerwanie | W trakcie klikania punktów naciśnij **Esc** | Rysowanie przerwane |

## Co powiedzieć prowadzącemu

- `B(t) = Σ C(n, i) · tⁱ · (1 − t)ⁿ⁻ⁱ · Pᵢ` – wielomiany Bernsteina.
- Liczymy **algorytmem de Casteljau**: dzielimy każdy odcinek łamanej kontrolnej w proporcji
  t : (1 − t) i powtarzamy, aż zostanie jeden punkt. Wynik taki sam jak ze wzoru, ale bez
  dużych współczynników dwumianowych – stabilny dla każdego stopnia.
- Krzywa = łamana z ok. 1 odcinkiem na 3 px, rysowana Bresenhamem (własna rasteryzacja).
- Podczas przeciągania przerysowanie najwyżej raz na klatkę ekranu (`requestAnimationFrame`).

# Pokaz: Grafika 5 – procent terenów zielonych

Treść zadania: [`../zadania/grafika-05-tereny.md`](../zadania/grafika-05-tereny.md)

**Plik:** `testy/dane/teren-lotniczy.png` – syntetyczny „widok z góry” 600×400:
12 pól (las, trawa, łąka, woda, asfalt, dachy, beton, piasek) z szumem.
**Prawdziwy udział zieleni: 41,67%** (5 z 12 pól), wody: 8,33%. Warto też pokazać
prawdziwe zdjęcie lotnicze / satelitarne.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wczytanie | **Otwórz obraz…** → `teren-lotniczy.png` → zakładka **Tereny** | – |
| 2 | Procent zieleni | **Co liczymy: Tereny zielone (HSV)** → **Oblicz** | Duży wynik **41,79%**, „100 300 z 240 000 pikseli”, czas ok. 20 ms |
| 3 | Dokładność | Porównaj z prawdą 41,67% | Błąd ok. 0,1 punktu procentowego |
| 4 | Podgląd | **Pokaż na obrazie** | Pola zielone w kolorze, reszta szara i przyciemniona (można cofnąć) |
| 5 | Inna metoda | **Cofnij** → **Tereny zielone (indeks ExG)** → **Oblicz** | 41,86% – podobnie |
| 6 | Wpływ szumu | Wygładzenie **0** → **Oblicz** | Wynik trochę gorszy – szum na szarych polach udaje zieleń |
| 7 | Inne kolory | **Woda / niebieski (HSV)** → **Oblicz** | 8,31% (prawda 8,33%) |
| 8 | Własne parametry | Zmień np. **H od** / **do** albo S, V | Lista przełącza się na „Własne ustawienia (HSV)”, wynik się zmienia |
| 9 | Wydajność | Duże zdjęcie (np. 4000×3000) → **Oblicz** | Czas poniżej 1 s |

## Co powiedzieć prowadzącemu

- **HSV:** zieleń w różnych odcieniach i jasnościach to jeden zakres odcienia H
  (domyślnie 65°–170°). Nasycenie S ≥ 15% odrzuca szary asfalt i beton, jasność V ≥ 10% –
  głębokie cienie.
- **ExG = (2G − R − B) / (R + G + B)** – wskaźnik roślinności niezależny od jasności.
- **Wygładzenie 3×3** przed liczeniem usuwa szum matrycy.
- Wydajnie: jedna pętla; najpierw tanie testy V i S, odcień liczony tylko dla pikseli, które
  je przeszły.

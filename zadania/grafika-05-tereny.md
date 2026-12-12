# Grafika Komputerowa – Zadanie 5: tereny zielone

**Status:** ✅ zrealizowane

**Jak pokazać działanie:** [`testy/grafika-05-tereny.md`](../testy/grafika-05-tereny.md) – co kliknąć i co powinno być widać.

## Treść zadania

Aby projekt został oceniony maksymalnie, powinien posiadać następujące funkcjonalności:
- wczytanie obrazu (np. w analogiczny sam sposób, jaki był wykonany w ramach Projektu 2),
- obliczenie, ile procent wczytanego obrazu stanowią tereny zielone,
- wykonywanie obliczeń powinno odbywać się w sposób wydajny,
- wyniki obliczeń powinny być możliwie dokładne,
- wykorzystana metoda obliczeń jest w pełni dowolna; należy wykorzystać materiały
  i podpowiedzi z wykładów.

Mile widziana możliwość parametryzacji programu, tak aby nie brał pod uwagę wyłącznie terenów
zielonych, a także inne kolory / warunki wejściowe.

## Stan przed realizacją

| Wymaganie | Stan |
|-----------|------|
| Wczytanie obrazu | ✅ było (Biometria 1) |
| Konwersja RGB → HSV | ✅ było (`colorSpaces.js`, Grafika 1b) – ta sama formuła wpisana w pętlę |
| Filtr uśredniający (wygładzenie) | ✅ było (`filters.js`, Grafika 2) – użyty do redukcji szumu |
| Udział koloru w obrazie | ❌ brak |

## Checklista wymagań

- [x] Procent terenów zielonych (wynik w panelu + liczba pikseli + czas)
- [x] Wydajnie: jedna pętla po pikselach, 12 Mpx ≈ 0,2 s (bez wygładzenia)
- [x] Dokładnie: klasyfikacja w HSV + wygładzenie szumu (błąd ≤ 0,3 p.p. na obrazach testowych)
- [x] Parametryzacja: gotowe warianty (zieleń HSV, zieleń ExG, woda, czerwony, żółty,
  jasna zabudowa) i własne zakresy H, S, V
- [x] Podgląd: „Pokaż na obrazie” – policzone piksele w kolorze, reszta przyciemniona

## Metoda

**HSV (domyślna, dowolny kolor).** W RGB ciemna i jasna zieleń mają zupełnie różne liczby.
W HSV kolor opisuje jedna liczba – **odcień H** (kąt na kole barw: 0° czerwony, 60° żółty,
120° zielony, 240° niebieski), a nasycenie S i jasność V są osobno. Piksel należy do klasy,
gdy:
- H ∈ [hMin, hMax] – zakres może przechodzić przez 0°, np. czerwień 340°–20°,
- S ≥ sMin – odrzuca szarości, w których odcień nic nie znaczy,
- vMin ≤ V ≤ vMax – odrzuca czarne cienie i prześwietlenia.

Domyślnie dla zieleni: **H 65°–170°, S ≥ 15%, V ≥ 10%**. To obejmuje jasną trawę, ciemny
las, żółtawą łąkę i zacienioną zieleń.

**ExG – Excess Green** (wskaźnik roślinności, alternatywa tylko dla zieleni). Liczony na
współrzędnych chromatycznych r = R/(R+G+B) itd., czyli niezależnych od jasności:

```
ExG = 2g − r − b = (2G − R − B) / (R + G + B)
```

Piksel jest zielony, gdy ExG > 0,1.

**Wygładzenie przed klasyfikacją** (domyślnie promień 1 = okno 3×3). Szum matrycy sprawia,
że część szarych pikseli (asfalt, dachy) przypadkowo dostaje „zielony” odcień i nasycenie.
Uśrednienie 3×3 likwiduje ten szum, a duże jednolite obszary nie zmieniają koloru.

**Wydajność:**
- jedna pętla, a odcień liczony jest tylko wtedy, gdy S i V przeszły test (tanie odrzucenie
  większości pikseli),
- wygładzenie to suma krocząca, koszt nie zależy od promienia,
- piksele całkowicie przezroczyste nie liczą się do obrazu.

## Wyniki (obrazy syntetyczne z szumem ±15, prawda = 50% zieleni)

| Wariant | Bez wygładzenia | Wygładzenie 3×3 |
|---------|-----------------|-----------------|
| HSV, obraz „lotniczy” 600×400 (8 typów pokrycia) | 50,74% | **50,09%** |
| ExG, ten sam obraz | 51,25% | 50,26% |
| HSV, obraz z dużą powierzchnią asfaltu | 52,76% | **50,03%** |

Na obrazie bez szumu z ostrymi granicami bloków wygładzenie daje błąd ok. 0,04 p.p., bo
miesza kolory tylko na granicach.

## Realizacja

| Element | Gdzie |
|---------|-------|
| Klasyfikacja HSV / ExG, wygładzenie, wizualizacja, gotowe warianty | `js/colorRegions.js` |
| Panel „Tereny” | `js/colorRegionsPanel.js`, `index.html`, `js/main.js` |
| Instrukcja pokazu, obraz testowy | `testy/grafika-05-tereny.md`, `testy/dane/teren-lotniczy.png` |

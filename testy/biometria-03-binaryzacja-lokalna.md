# Pokaz: Biometria 3 – binaryzacja lokalna

Treść zadania: [`../zadania/biometria-03-binaryzacja-lokalna.md`](../zadania/biometria-03-binaryzacja-lokalna.md)

**Plik:** `testy/dane/dokument-cien.png` – „tekst” na kartce z mocnym cieniem w prawym dolnym rogu.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Problem do rozwiązania | **Otwórz obraz…** → `dokument-cien.png` → **Progowanie** → **Metoda Otsu** | Próg globalny: zacieniony róg zamienia się w czarną plamę, tekst tam ginie |
| 2 | Niblack | **Cofnij** → zakładka **Metody** → **Niblack (lokalna)** → **Binaryzuj** | Tekst widoczny także w cieniu; w pustych miejscach trochę szumu (typowe dla Niblacka) |
| 3 | Sauvola | **Cofnij** → **Sauvola (lokalna)** → **Binaryzuj** | Czysty tekst na białym tle w całym obrazie |
| 4 | Phansalkar | **Cofnij** → **Phansalkar (lokalna)** → **Binaryzuj** | Podobnie jak Sauvola, dobrze radzi sobie przy niskim kontraście |
| 5 | Bernsen (dodatkowy) | **Cofnij** → **Bernsen (kontrast lokalny)** → **Binaryzuj** | Tekst czytelny, próg z min/max okna |
| 6 | Kapur (dodatkowy) | **Cofnij** → **Kapur (entropia, globalna)** → **Binaryzuj** | Próg globalny (na pasku statusu), cień przeszkadza jak w Otsu – dla porównania |
| 7 | Własny algorytm | **Cofnij** → **Własny: Otsu z kompensacją oświetlenia** → **Binaryzuj** | Cień usunięty, tekst czytelny |
| 8 | Parametry | Zmień **window** (np. 15 → 41) lub **k** i powtórz | Wynik się zmienia; pod listą opis wzoru metody |
| 9 | Kontrola błędów | Wpisz okno parzyste (np. 14) albo zostaw puste pole → **Binaryzuj** | Pole podświetla się na czerwono, obraz bez zmian |

## Co powiedzieć prowadzącemu

- Metody lokalne liczą **osobny próg dla każdego piksela** ze średniej m i odchylenia s w oknie:
  - Niblack: `T = m + k·s`,
  - Sauvola: `T = m·(1 + k·(s/R − 1))`,
  - Phansalkar: Sauvola + człon `p·e^(−q·m)` dla ciemnych obrazów.
- Średnia i odchylenie w oknie z **obrazów całkowych** – koszt nie zależy od rozmiaru okna
  (4 odczyty na piksel), dlatego okno 41×41 jest tak samo szybkie jak 15×15.
- Własna metoda: oszacowanie tła (oświetlenia), podzielenie obrazu przez tło, potem Otsu.

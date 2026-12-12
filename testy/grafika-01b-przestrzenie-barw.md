# Pokaz: Grafika 1b – przestrzenie barw RGB i CMYK

Treść zadania: [`../zadania/grafika-01b-przestrzenie-barw.md`](../zadania/grafika-01b-przestrzenie-barw.md)

**Pliki:** nie trzeba.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wybór myszą | Zakładka **Kolor** → kliknij / przeciągnij w kwadracie i na pasku odcienia | Próbka koloru zmienia się na żywo |
| 2 | RGB z pól | Model **RGB** → wpisz R 255, G 128, B 0 (albo ruszaj suwakami) | „Wybrany”: RGB 255, 128, 0; „Po konwersji”: CMYK 0%, 49,8%, 100%, 0%; HEX #FF8000 |
| 3 | CMYK z pól | Model **CMYK** → wpisz C 100, M 0, Y 100, K 0 | Zielony; „Po konwersji”: RGB 0, 255, 0; HEX #00FF00 |
| 4 | | Wpisz K 50 | RGB 0, 128, 0 (ciemniejsza zieleń) |
| 5 | Kontrola zakresu | W modelu RGB wpisz 300 w pole R i wyjdź z pola | Wartość poprawia się na 255 |
| 6 | Wykorzystanie koloru | Zakładka **Kształty** → narysuj linię | Linia ma wybrany kolor (próbka „Kolor rysowania”) |

## Co powiedzieć prowadzącemu

- **RGB → CMYK:** `K = 1 − max(R', G', B')`, `C = (1 − R' − K) / (1 − K)` (analogicznie M, Y),
  gdzie R' = R / 255.
- **CMYK → RGB:** `R = 255 · (1 − C) · (1 − K)` (analogicznie G, B).
- Panel pamięta kolor jednocześnie w RGB i CMYK – inaczej wpisane CMYK „rozjeżdżałoby się”
  (wiele kombinacji CMYK daje ten sam kolor RGB).

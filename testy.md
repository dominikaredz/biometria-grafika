# Jak pokazać działanie zadań

Każde zadanie ma w folderze [`testy/`](testy/) instrukcję pokazu: **co kliknąć, co powinno
być widać i co powiedzieć prowadzącemu**. Pliki do wczytania (obrazy, dane) są gotowe
w [`testy/dane/`](testy/dane/).

## Instrukcje pokazu

| Zadanie | Instrukcja |
|---------|------------|
| Biometria 1 – wczytanie, zapis, binaryzacja, histogram | [testy/biometria-01-binaryzacja-histogram.md](testy/biometria-01-binaryzacja-histogram.md) |
| Biometria 2 – rozciąganie, wyrównanie, Otsu, jasność | [testy/biometria-02-operacje-na-histogramie.md](testy/biometria-02-operacje-na-histogramie.md) |
| Biometria 3 – binaryzacja lokalna | [testy/biometria-03-binaryzacja-lokalna.md](testy/biometria-03-binaryzacja-lokalna.md) |
| Biometria 4 – splot, mediana, pikselizacja, Kuwahara, Predator | [testy/biometria-04-filtry.md](testy/biometria-04-filtry.md) |
| Biometria 5 – Keystroke Dynamics | [testy/biometria-05-klasyfikacja.md](testy/biometria-05-klasyfikacja.md) |
| Biometria 6 – szkieletyzacja i minucje | [testy/biometria-06-szkieletyzacja-minucje.md](testy/biometria-06-szkieletyzacja-minucje.md) |
| Grafika 1a – linia, prostokąt, okrąg | [testy/grafika-01a-prymitywy.md](testy/grafika-01a-prymitywy.md) |
| Grafika 1b – RGB i CMYK | [testy/grafika-01b-przestrzenie-barw.md](testy/grafika-01b-przestrzenie-barw.md) |
| Grafika 2 – filtry i morfologia | [testy/grafika-02-filtry-morfologia.md](testy/grafika-02-filtry-morfologia.md) |
| Grafika 3 – krzywa Béziera | [testy/grafika-03-bezier.md](testy/grafika-03-bezier.md) |
| Grafika 4 – wielokąty i przekształcenia | [testy/grafika-04-przeksztalcenia.md](testy/grafika-04-przeksztalcenia.md) |
| Grafika 5 – tereny zielone | [testy/grafika-05-tereny.md](testy/grafika-05-tereny.md) |

## Pliki do pokazu (`testy/dane/`)

| Plik | Do czego |
|------|----------|
| `kolory.png` | kolorowy obraz 512×512 (tęczowe tło, czerwone i zielone koło, niebieski kwadrat, żółty pierścień) – binaryzacja kanałów, histogram, splot, pikselizacja, Kuwahara, Predator |
| `przezroczystosc.png` | koło z przezroczystym tłem – czy kanał alfa nie ginie |
| `niski-kontrast.png` | wyblakły obraz (wartości ok. 99–148) – rozciąganie i wyrównanie histogramu |
| `dokument-cien.png` | „tekst” na kartce z mocnym cieniem – Otsu zawodzi, metody lokalne działają |
| `szum-sol-pieprz.png` | `kolory.png` z szumem „sól i pieprz” – filtr medianowy |
| `ksztalty.png` | czarne figury na białym tle z drobnym szumem i dziurkami – Sobel, morfologia |
| `keystroke/` | syntetyczne dane klawiatury: 10 użytkowników × 6 próbek (`user01/proba1.txt` …) |
| `odciski/` | syntetyczne odciski 4 palców: `palecN_a.png` i `palecN_b.png` (ten sam palec obrócony o 15°, przesunięty, z innym szumem) |
| `figury-przyklad.json` | zapisane figury (wielokąty, krzywa Béziera, prostokąt, okrąg) do wczytania w zakładce „Przekształć” |
| `teren-lotniczy.png` | „widok z góry” 600×400 o znanym udziale zieleni: 41,67% (wody 8,33%) |

Prawdziwy zbiór Keystroke Dynamics z CEZ trzymaj u siebie – **nie wrzucaj go do
repozytorium** (to pomiary pisania prawdziwych osób).

## Zanim zaczniesz pokaz

1. Pobierz najnowszą wersję: `git checkout main` i `git pull`.
2. Otwórz `index.html` z dysku (podwójne kliknięcie – bez serwera).
3. Odśwież stronę **Ctrl + F5**, żeby przeglądarka nie użyła starych plików.
4. Otwórz konsolę (F12 → Console) – nie może być czerwonych błędów.
5. Po każdej operacji pasek statusu na dole pokazuje, co zrobiono i ile to trwało –
   wymóg „bez widocznego opóźnienia” dla 512×512 to zwykle kilka–kilkadziesiąt ms.

## Lista kontrolna po zmianach w kodzie

- [ ] Instrukcja pokazu zmienionego zadania przechodzi krok po kroku (wyniki jak w tabeli).
- [ ] Konsola przeglądarki bez błędów po Ctrl + F5.
- [ ] Cofnij i „Przywróć oryginał” działają po nowej operacji.
- [ ] Błędne dane w polach (puste, poza zakresem, parzyste okno) → pole podświetla się
      na czerwono, nic się nie psuje.
- [ ] Szybki przegląd starych zakładek (binaryzacja, histogram, kształty, kolor, filtry).
- [ ] Zaktualizowane: `zadania/<zadanie>.md`, `testy/<zadanie>.md`, `docs/pliki-js.md`,
      `docs/przewodnik-po-kodzie.md`.

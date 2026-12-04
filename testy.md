# Jak testować kolejne zadania

Ten plik opisuje, jak sprawdzać, że nowe zadanie działa poprawnie i niczego nie
zepsuło. Test ma trzy poziomy: **automatyczne testy w Node** (algorytmy),
**przeglądarka** (interfejs) i **lista kontrolna** przed oddaniem.

---

## 1. Testy automatyczne (Node, bez instalowania czegokolwiek)

```
node testy/uruchom.js              # wszystkie testy
node testy/uruchom.js filtry       # tylko pliki z "filtry" w nazwie
```

Wymagany jest tylko Node.js (dowolna aktualna wersja). Nie ma npm ani bibliotek –
testy ładują pliki z `js/` tak samo jak przeglądarka (moduły bez DOM).

| Plik | Co sprawdza |
|------|-------------|
| `testy/obraz.test.js` | histogram, binaryzacja, Otsu, rozciąganie, wyrównanie, jasność/kontrast, negatyw |
| `testy/binaryzacja.test.js` | Kapur, Niblack, Sauvola, Phansalkar, Bernsen, własna metoda, obraz całkowy |
| `testy/filtry.test.js` | uśredniający, mediana (dowolna maska), Sobel, pikselizacja, Kuwahara, MinRGB, morfologia, wydajność 512×512 |
| `testy/splot.test.js` | splot ze wszystkimi gotowymi maskami, maska parzysta, Gauss, parsowanie maski |
| `testy/grafika.test.js` | RGB ↔ CMYK ↔ HSV, Bresenham, okrąg, kształty (trafienie, uchwyty) |
| `testy/klasyfikacja.test.js` | parser próbek, etykiety, metryki, k-NN, Naive Bayes, centroid, drzewo, leave-one-out |
| `testy/odciski.test.js` | szkieletyzacja (Zhang-Suen, Guo-Hall, K3M): grubość 1, spójność, końce; Crossing Number; maska odcisku przy szumie; porównanie odcisków (ten sam / inny palec) |
| `testy/krzywe-przeksztalcenia.test.js` | de Casteljau = wzór Bernsteina (stopnie 1–10), macierze 3×3, obrót / skala względem punktu, prostokąt → wielokąt po obrocie, zapis i odczyt JSON (także zły plik) |
| `testy/tereny.test.js` | procent zieleni (HSV i ExG) na obrazie o znanej odpowiedzi, szum z wygładzeniem, zakres odcienia przez 0°, przezroczystość, 12 Mpx < 1 s |

Generatory danych testowych (nie są testami, uruchamiane ręcznie):

| Plik | Co tworzy |
|------|-----------|
| `testy/generuj-keystroke.js` | syntetyczne próbki Keystroke Dynamics (`node testy/generuj-keystroke.js <folder> [użytkownicy] [próbki] [szum]`) |
| `testy/generuj-odcisk.js` | syntetyczne odciski palców; w testach – funkcja `fingerprint(...)`, z wiersza poleceń – pliki PNG (`node testy/generuj-odcisk.js <folder> [palce]`: `palecN_a.png` i `palecN_b.png` = ten sam palec obrócony o 15°, przesunięty, z innym szumem) |

Wspólne narzędzia są w `testy/pomocnicze.js`: klasa `ImageData` dla Node,
generatory obrazów i porównywanie buforów.

### Jak pisać test do nowego zadania

Nowy plik `testy/<temat>.test.js` eksportuje obiekt z funkcjami testów:

```js
const { BioEditor, assert, image, noise, maxDiff } = require('./pomocnicze');

module.exports = {
  'opis tego, co ma być prawdą'() {
    const out = BioEditor.Filters.medianFilter(noise(20, 20), { size: 3 });
    assert.strictEqual(out.width, 20);
  },
};
```

Najskuteczniejsze rodzaje testów (od najważniejszego):

1. **Porównanie z implementacją wzorcową.** Szybki algorytm (suma krocząca,
   obraz całkowy, histogram okna…) porównujemy z wolnym, „oczywistym” liczeniem
   wprost z definicji, na małym losowym obrazie, np. 23×17. Nieparzyste,
   „krzywe” wymiary wyłapują błędy przy brzegach. Przykład: `filtry.test.js`
   (`reference`).
2. **Znane wartości.** Ręcznie policzony przykład, np. odległość
   Euklidesowa (0,0,0)–(3,4,0) = 5, Bresenham po przekątnej 20×20 = 20 pikseli.
3. **Własności, które zawsze muszą zachodzić:**
   - funkcja nie zmienia obrazu wejściowego (porównaj kopię przed i po),
   - wynik binaryzacji zawiera tylko 0 i 255,
   - d(a, a) = 0 i d(a, b) = d(b, a) dla każdej metryki,
   - operacja odwracalna: negatyw dwa razy = oryginał, RGB → CMYK → RGB = to samo,
   - przypadki graniczne: obraz 1×1, maska 1×1, okno większe niż obraz,
     obraz jednolity (dzielenie przez zero!).
4. **Obrazy syntetyczne z jasną odpowiedzią.** Np. krawędź pionowa → Sobel Gx
   silny, Gy = 0; pojedynczy biały piksel → mediana go usuwa; ciemne znaki na
   tle z gradientem → metoda lokalna ≥ 99% poprawnych pikseli.
5. **Wydajność.** Operacja na 512×512 mierzona `performance.now()`. Wymóg
   prowadzącego to „brak widocznego opóźnienia”, przyjmujemy < 300 ms w Node.

### Czy test w ogóle coś sprawdza?

Po napisaniu testu warto **celowo zepsuć kod** (np. zmienić `>=` na `>` albo
`+ 1` w indeksie), uruchomić test i zobaczyć, że nie przechodzi. Potem cofnąć
zmianę (`git checkout -- js/plik.js`). Test, który przechodzi zawsze, jest
bezwartościowy. Tak sprawdzono np. test mediany: zmiana pozycji mediany o 1
od razu go oblewa.

---

## 2. Testy w przeglądarce (interfejs)

### Ręcznie

1. Otwórz `index.html` (podwójne kliknięcie – bez serwera).
2. Otwórz konsolę przeglądarki (F12 → Console) – **nie może być czerwonych błędów**.
3. Po zmianie CSS/JS odśwież stronę z pominięciem pamięci podręcznej:
   **Ctrl + F5** (inaczej przeglądarka może użyć starego `style.css`).
4. Sprawdź nowe funkcje oraz – skrótowo – stare (patrz lista kontrolna niżej).

### Obrazy testowe

Najlepiej mieć zestaw stałych obrazów:

| Obraz | Do czego |
|-------|----------|
| zdjęcie kolorowe 512×512 (np. Lena, peppers, baboon) | wymóg szybkości, filtry, kolory |
| skan dokumentu z cieniem / nierównym oświetleniem | binaryzacja lokalna (Niblack, Sauvola…) |
| obraz z szumem „sól i pieprz” | filtr medianowy |
| obraz o niskim kontraście (wyblakły) | rozciąganie, wyrównanie histogramu |
| proste kształty: czarne figury na białym tle | Sobel, Laplasjan, morfologia |
| PNG z przezroczystością | czy kanał alfa nie ginie |

### Automatycznie (Playwright)

W środowisku chmurowym Claude Code jest Chromium z Playwrightem. Skrypt
otwiera `index.html`, wczytuje obraz testowy, klika przyciski, czyta pasek
statusu i robi zrzuty ekranu. Tak sprawdzano każde zadanie. Wzór:

```js
const { chromium } = require('playwright');
const page = await (await chromium.launch()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('file:///…/index.html');
await page.setInputFiles('#file-input', 'obraz.png');
await page.click('#tool-tabs [data-tab=effects]');
await page.click('#btn-kuwahara');
console.log(await page.textContent('#status'), errors); // np. "filtr Kuwahary 5×5: 40 ms", []
await page.screenshot({ path: 'wynik.png' });
```

Panel jest widoczny tylko w swojej zakładce, więc przed kliknięciem w jego
przycisk trzeba przełączyć zakładkę.


## 3. Zadanie po zadaniu – co sprawdzić

Każde zadanie: najpierw `node testy/uruchom.js <temat>` (kolumna „Node”), potem
kroki w przeglądarce. Przy każdej operacji zerknij na pasek statusu (czas)
i konsolę (bez błędów). Treść i wyniki zadań: folder [`zadania/`](zadania/README.md).

### Biometria 1 – wczytanie, zapis, binaryzacja, histogram

- **Node:** `node testy/uruchom.js obraz`
- **Przeglądarka:**
  1. „Otwórz obraz…” → JPG i PNG (także z przezroczystością) – obraz widoczny,
     histogram się rysuje, pasek statusu pokazuje nazwę i rozmiar.
  2. „Progowanie” → kanał Średnia, suwak 128 → „Zastosuj próg”: tylko czerń
     i biel; histogram ma dwa słupki (0 i 255).
  3. Kanał R / G / B – na zdjęciu z czerwonym obiektem wynik różni się między
     kanałami.
  4. Histogram: przełącz R / G / B / Średnia, „Skala logarytmiczna”.
  5. „Zapisz jako PNG” → otwórz zapisany plik: to samo co na ekranie.
  6. „Cofnij”, „Przywróć oryginał”.

### Biometria 2 – operacje na histogramie, Otsu, jasność

- **Node:** `node testy/uruchom.js obraz`
- **Przeglądarka:**
  1. Obraz o niskim kontraście → „Histogram” → „Rozciągnij” (0–255):
     histogram rozciąga się na cały zakres, napis „Zakres w obrazie” się zmienia.
  2. „Wyrównaj” – histogram „płaski”, ciemne szczegóły widoczne. Porównaj tryb
     „Osobno R, G, B” (może zmienić kolory) i „Wspólnie”.
  3. „Progowanie” → „Metoda Otsu”: suwak ustawia się na wyznaczony próg (dla
     obrazu z wyraźnym tłem i obiektem – między dwoma „garbami” histogramu).
  4. „Korekta” → suwaki jasności i kontrastu: podgląd na żywo; „Wyzeruj”
     wraca, „Zastosuj” zapisuje (da się cofnąć). „Negatyw” dwa razy = oryginał.

### Biometria 3 – binaryzacja lokalna

- **Node:** `node testy/uruchom.js binaryzacja`
- **Przeglądarka:** skan dokumentu z cieniem → „Metody” → po kolei Niblack,
  Sauvola, Phansalkar, Bernsen, Kapur, własna metoda. Lokalne metody powinny
  zachować tekst w cieniu, gdzie Otsu go gubi. Zmień okno (np. 15 → 51) i k:
  pola parametrów budują się same; okno parzyste lub puste pole → czerwone
  podświetlenie, nic się nie dzieje.

### Biometria 4 – splot i filtry

- **Node:** `node testy/uruchom.js splot` i `node testy/uruchom.js filtry`
- **Przeglądarka:**
  1. „Splot” → gotowe maski: Gauss (rozmyty), Sobel / Prewitt (krawędzie),
     Laplasjan (krawędzie we wszystkich kierunkach, warto z „wartością
     bezwzględną”), wyostrzanie. Ręczna edycja maski → lista przełącza się na
     „Własna maska”, pod polem widać rozmiar i sumę wag.
  2. „Efekty” → mediana 3×3 na obrazie z szumem „sól i pieprz” (szum znika),
     maska prostokątna np. 7×3; pikselizacja; Kuwahara (krawędzie zostają
     ostre); Predator.
  3. Obraz 512×512 – każda operacja bez widocznego opóźnienia (czas na pasku).

### Biometria 5 – Keystroke Dynamics

- **Node:** `node testy/uruchom.js klasyfikacja`
- **Przeglądarka:** szczegóły w punkcie 4 niżej (dane syntetyczne, kontrola
  wycieku etykiet, zbiór CEZ).

### Biometria 6 – szkieletyzacja i minucje

- **Node:** `node testy/uruchom.js odciski`
- **Obrazy:** prawdziwe odciski z zajęć albo syntetyczne:
  ```
  node testy/generuj-odcisk.js odciski-testowe 4
  ```
  (folder `odciski-testowe/` nie trafia do repozytorium – usuń go po teście
  albo utwórz poza projektem).
- **Przeglądarka:**
  1. Otwórz `palec1_a.png` → zakładka „Odciski”.
  2. „Szkieletyzuj” dla każdego algorytmu (Zhang-Suen, Guo-Hall, K3M): linie
     o grubości 1 piksela, bez przerw; „Cofnij” między próbami.
  3. „Wykryj minucje”: czerwone kółka (zakończenia), błękitne kwadraty
     (rozwidlenia); brak znaczników w tle i na brzegu odcisku; tabela z liczbą
     minucji każdego typu. Odznacz typ → jego znaczniki znikają.
  4. „Wczytaj odcisk B…” → `palec1_b.png` → „Porównaj A z B”:
     **✔ ten sam odcisk**, podobieństwo zwykle 60–95%, obrót ok. 15°;
     tabela z liczbą minucji A i B.
  5. Odcisk B = `palec2_b.png` → **✘ różne odciski**, podobieństwo < 35%.
  6. Sprawdź wszystkie pary 1–4 (16 porównań): oczekiwane 4 × ✔ na przekątnej,
     12 × ✘ poza nią.
  7. Prawdziwe odciski: jeśli werdykty są złe, zmień okno Sauvoli / wygładzenie
     / min. odległość minucji / próg i zapisz w `zadania/biometria-06-…md`,
     które ustawienia działają.

### Grafika 1a – prymitywy i kanwa

- **Node:** `node testy/uruchom.js grafika`
- **Przeglądarka:** „Nowa kanwa” → „Kształty”:
  1. Linia, prostokąt, okrąg myszą (dwa kliknięcia albo przeciągnięcie)
     i z pól tekstowych („Dodaj”).
  2. „Zaznacz” → klik w krawędź → uchwyty; przeciąganie uchwytów zmienia
     rozmiar, przeciąganie krawędzi przesuwa; pola pokazują parametry,
     „Zastosuj zmiany” je zmienia.
  3. Linia po przekątnej i okrąg o dużym promieniu: bez dziur (Bresenham,
     midpoint). Grubość 1 i 10.
  4. Delete usuwa zaznaczony kształt, Esc odznacza; Cofnij działa.

### Grafika 1b – przestrzenie barw

- **Node:** `node testy/uruchom.js grafika`
- **Przeglądarka:** „Kolor” → kwadrat i pasek odcienia, suwaki RGB; przełącz
  na CMYK i wpisz np. C 100 M 0 Y 100 K 0 → zielony, „Po konwersji” pokazuje
  RGB 0, 255, 0, HEX #00FF00. Wpisz 300 w pole R → poprawia się na 255.
  Wybrany kolor jest kolorem rysowania nowych kształtów.

### Grafika 2 – filtry i morfologia

- **Node:** `node testy/uruchom.js filtry`
- **Przeglądarka:** „Filtry” → uśredniający, medianowy, Sobel (|G|, Gx, Gy)
  z różnymi oknami. „Morfologia” → obraz binarny (najpierw „Progowanie”) →
  dylatacja / erozja / otwarcie / zamknięcie z elementem Kwadrat, Krzyż,
  Koło i własnym (klikanie pól w edytorze).

### Grafika 3 – krzywa Béziera

- **Node:** `node testy/uruchom.js krzywe`
- **Przeglądarka:** „Nowa kanwa” → „Kształty” → „Bézier”:
  1. Stopień 3 → 4 kliknięcia: po każdym widać łamaną kontrolną i podgląd
     krzywej; po 4. kliknięciu krzywa jest gotowa. Esc w trakcie przerywa.
  2. Stopień 1 (odcinek), 2, 6 i np. 12 – krzywa zawsze przechodzi przez
     pierwszy i ostatni punkt, a pozostałe tylko ją „przyciągają”.
  3. Bez zaznaczenia: pola P₀…Pₙ → „Dodaj” (krzywa z pól tekstowych).
  4. „Zaznacz” → klik w krzywą → przeciągaj punkt kontrolny: krzywa zmienia
     się płynnie w trakcie ruchu (nie dopiero po puszczeniu myszy).
  5. Zmień współrzędną w polu → „Zastosuj zmiany” → krzywa się przesuwa.

### Grafika 4 – wielokąty i przekształcenia

- **Node:** `node testy/uruchom.js przeksztalcenia`
- **Przeglądarka:**
  1. „Kształty” → „Wielokąt” → kilka kliknięć; zamknięcie: klik w pierwszy
     wierzchołek, dwuklik albo Enter. Z pól: „Wierzchołki” = 5 → „Dodaj”.
  2. „Przekształć” → zaznacz wielokąt (klik w krawędź).
  3. **Przesunięcie:** tryb „Przesuń” i przeciągnięcie; potem dx = 100,
     dy = 0 → „Przesuń” – figura przesuwa się o 100 px w prawo.
  4. **Punkt odniesienia:** tryb „Punkt” i klik na obrazie (różowy znacznik,
     współrzędne w polach) albo wpisanie x, y → „Ustaw punkt”; „Środek figury”.
  5. **Obrót:** kąt 90 → „Obróć”; w panelu macierz
     `[cos −sin tx; sin cos ty; 0 0 1]` z 0 i ±1. Obrót 4 × 90° = figura
     wraca na miejsce. Myszą: tryb „Obróć”, chwyć krawędź i obracaj.
  6. **Skalowanie:** współczynnik 2 → „Skaluj” (odległości od punktu
     odniesienia × 2), potem 0,5 → figura wraca. Myszą: tryb „Skaluj”.
  7. Przekształcenia działają też na prostokącie (po obrocie staje się
     wielokątem), okręgu i krzywej Béziera.
  8. **Zapis:** „Zapisz (JSON)” → odśwież stronę (Ctrl + F5) → „Wczytaj…”
     → te same figury. „Przywróć figury z poprzedniej sesji” działa bez pliku.
     Wczytanie dowolnego innego pliku (np. obrazka) → komunikat błędu, figury
     bez zmian.
  9. Kontrola dokładności: prostokąt z pól (x 300, y 100, szerokość 200,
     wysokość 200), skala ×2 względem
     (400, 200), potem obrót o 90° wokół tego samego punktu → wierzchołki
     dokładnie w (600, 0), (600, 400), (200, 400), (200, 0) (pola tekstowe
     po zaznaczeniu).

### Grafika 5 – tereny zielone

- **Node:** `node testy/uruchom.js tereny`
- **Przeglądarka:**
  1. Obraz o znanej odpowiedzi: np. w programie graficznym połowa obrazu
     zielona (trawa, las – różne odcienie), połowa szara / czerwona →
     „Tereny” → „Oblicz” ≈ 50%.
  2. Zdjęcie lotnicze / satelitarne → wynik w %, „Pokaż na obrazie”:
     policzone piksele w kolorze, reszta przyciemniona – oceń wzrokowo, czy
     zaznaczone są tylko tereny zielone (cienie, woda, dachy – nie).
  3. Porównaj HSV i ExG oraz wygładzenie 0 i 1.
  4. Inne kolory: „Woda / niebieski”, „Czerwony” (zakres przez 0°), własne
     zakresy H, S, V (lista przełącza się na „Własne ustawienia (HSV)”).
  5. Duże zdjęcie (np. 4000×3000): czas na pasku statusu poniżej 1 s.

---

## 4. Klasyfikacja (Keystroke Dynamics) – jak testować

1. **Najpierw dane syntetyczne** – sprawdzają, czy program działa, zanim
   dojdą prawdziwe dane:
   ```
   node testy/generuj-keystroke.js dane-testowe 12 8      # 12 użytkowników × 8 próbek
   node testy/generuj-keystroke.js dane-trudne 20 6 3     # więcej szumu
   ```
   Potem w aplikacji: zakładka „Klasyfikacja” → „Wczytaj folder…” → wybierz
   folder → „Uruchom testy leave-one-out”.
2. **Kontrola wycieku odpowiedzi:** przy losowo przypisanych etykietach wynik
   LOO musi być bliski przypadkowi (1 / liczba użytkowników). Jeśli jest dużo
   wyższy, to gdzieś test „podgląda” etykietę próbki testowej (test w
   `klasyfikacja.test.js`).
3. **Prawdziwy zbiór (CEZ, `Keystrokes.zip`):** nie commituj go do repozytorium –
   to pomiary pisania prawdziwych osób. Oczekiwane podsumowanie: 42 próbki,
   14 użytkowników, 8988 pomiarów; najlepszy wynik LOO 100%, k-NN k = 1
   z metryką Bray-Curtis lub Manhattan ok. 95–98%. Sprawdź podsumowanie po wczytaniu (liczba próbek,
   użytkowników, pomiarów). Jeśli liczba użytkowników = liczbie próbek, to
   źle dobrana reguła etykiety (folder / początek nazwy / nazwa bez numeru).
   Użytkownik z jedną próbką nigdy nie zostanie rozpoznany w LOO – podsumowanie
   o tym ostrzega.
4. **Szukanie najlepszej kombinacji:** wybierz „Wszystkie zestawy (porównanie)”,
   zakres k np. 1–15. Patrz na całe tabele, nie tylko na jeden najlepszy wynik:
   wynik stabilny dla kilku sąsiednich k jest bardziej wiarygodny niż pojedynczy
   „szczyt”.
5. **Wektor cech:** zmieniaj po jednym elemencie (np. dołóż flight, potem
   digrafy) i porównuj – tak widać, co naprawdę pomaga.

---

## 5. Lista kontrolna przed oddaniem zadania / PR

- [ ] `node testy/uruchom.js` – wszystkie testy zaliczone (także stare).
- [ ] Nowa funkcja ma test w `testy/` (najlepiej porównanie ze wzorcem).
- [ ] Konsola przeglądarki bez błędów; odświeżenie Ctrl + F5.
- [ ] Obraz 512×512: operacja bez widocznego opóźnienia (czas na pasku statusu).
- [ ] Cofnij i „Przywróć oryginał” działają po nowej operacji.
- [ ] Błędne dane w polach (puste, poza zakresem, parzyste okno) → pole
      podświetla się na czerwono, nic się nie psuje.
- [ ] Stare zakładki działają (szybki przegląd: binaryzacja, histogram, kształty,
      kolor, filtry).
- [ ] Zaktualizowane: `zadania/<zadanie>.md` (status, realizacja, wyniki),
      `docs/pliki-js.md`, `docs/przewodnik-po-kodzie.md`.

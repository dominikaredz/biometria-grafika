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

---

## 3. Klasyfikacja (Keystroke Dynamics) – jak testować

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

## 4. Lista kontrolna przed oddaniem zadania / PR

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

# Przewodnik po kodzie – dla osób, które nie znają JavaScriptu

Ten dokument tłumaczy **krok po kroku**, jak działa edytor graficzny: co jest
w każdym pliku, co robi każda funkcja, skąd bierze dane i co zwraca.
Nie zakłada znajomości JavaScriptu. Krótsze podsumowanie plików:
[pliki-js.md](pliki-js.md).

Spis treści:

1. [Minimum wiedzy o HTML, CSS i JavaScripcie](#1-minimum-wiedzy-o-html-css-i-javascripcie)
2. [Jak zapisany jest obraz w pamięci](#2-jak-zapisany-jest-obraz-w-pamięci)
3. [Jak działa aplikacja jako całość](#3-jak-działa-aplikacja-jako-całość)
4. [Opis plików i funkcji](#4-opis-plików-i-funkcji)
   - [imageIO.js](#41-imageiojs--wczytanie-wyświetlenie-zapis)
   - [imageProcessing.js](#42-imageprocessingjs--algorytmy-przetwarzania-obrazu)
   - [histogram.js](#43-histogramjs--liczenie-i-rysowanie-histogramu)
   - [filters.js](#412-filtersjs--filtry-sąsiedztwa-i-morfologia)
   - [thresholding.js](#413-thresholdingjs--zaawansowana-binaryzacja)
   - [convolution.js](#415-convolutionjs--filtry-splotowe)
   - [keystroke.js](#416-keystrokejs--próbki-i-wektory-cech)
   - [classifiers.js](#417-classifiersjs--metryki-klasyfikatory-leave-one-out)
   - [keystrokePanel.js](#418-keystrokepaneljs--interfejs-klasyfikacji)
   - [skeleton.js](#419-skeletonjs--szkieletyzacja)
   - [fingerprint.js](#420-fingerprintjs--minucje-i-porównanie-odcisków)
   - [fingerprintPanel.js](#421-fingerprintpaneljs--panel-odciski)
   - [transform2d.js](#422-transform2djs--macierze-we-współrzędnych-jednorodnych)
   - [colorRegions.js i colorRegionsPanel.js](#423-colorregionsjs-i-colorregionspaneljs--udział-koloru-w-obrazie)
   - [colorSpaces.js](#44-colorspacesjs--przeliczanie-kolorów)
   - [raster.js](#45-rasterjs--rysowanie-linii-okręgów-i-prostokątów)
   - [shapes.js](#46-shapesjs--kształty-jako-obiekty)
   - [ui.js](#47-uijs--drobne-elementy-interfejsu)
   - [colorPicker.js](#48-colorpickerjs--panel-wyboru-koloru)
   - [drawingTool.js](#49-drawingtooljs--mysz-na-obrazie)
   - [shapeForm.js](#410-shapeformjs--pola-tekstowe-kształtu)
   - [structuringElementEditor.js](#414-structuringelementeditorjs--edytor-elementu-strukturyzującego)
   - [main.js](#411-mainjs--serce-aplikacji)
5. [Scenariusze: co się dzieje po kliknięciu](#5-scenariusze-co-się-dzieje-po-kliknięciu)
6. [Słowniczek pojęć](#6-słowniczek-pojęć)

---

## 1. Minimum wiedzy o HTML, CSS i JavaScripcie

Aplikacja działa w przeglądarce i składa się z trzech rodzajów plików:

| Rodzaj | Plik | Rola (porównanie do domu) |
|--------|------|---------------------------|
| HTML | `index.html` | **Konstrukcja** – jakie są przyciski, suwaki, panele, gdzie leżą. |
| CSS | `css/style.css` | **Wystrój** – kolory, odstępy, zaokrąglenia, rozmiary. |
| JavaScript | `js/*.js` | **Instalacje** – co się dzieje po kliknięciu, jak liczone są piksele. |

Układ ekranu: u góry pasek z operacjami na pliku i historią, po lewej
pionowy pasek **zakładek** (Biometria: Progowanie, Metody, Histogram, Korekta,
Splot, Efekty, Klasyfikacja, Odciski; Grafika: Kolor, Kształty, Filtry, Morfologia,
Przekształć, Tereny),
obok panel wybranej zakładki z **histogramem przypiętym na dole**, a w środku
obraz. Motyw jest ciemny.

Przeglądarka otwiera `index.html`, rysuje elementy strony, nakłada style
z CSS, a na końcu wczytuje i uruchamia pliki JavaScript (w kolejności
podanej na dole `index.html`).

### 1.1. Podstawowe pojęcia JavaScriptu użyte w kodzie

**Komentarze** – tekst dla człowieka, komputer go pomija:

```js
// komentarz w jednej linii
/** komentarz w wielu liniach (tzw. JSDoc – opis funkcji) */
```

W komentarzach JSDoc zapis `@param {number} x` znaczy „parametr x jest liczbą”,
a `@returns {ImageData}` – „funkcja zwraca obraz”.

**Zmienne** – nazwane „pudełka” na wartości:

```js
const MAX_UNDO = 30;   // const – wartość, której nie zmieniamy
let selected = -1;     // let – wartość, która będzie się zmieniać
```

**Rodzaje wartości:**

| Zapis | Znaczenie |
|-------|-----------|
| `42`, `0.5`, `-3` | liczba |
| `'tekst'`, `` `Próg: ${t}` `` | tekst; w odwrotnych apostrofach `${...}` wstawia wartość do tekstu |
| `true` / `false` | prawda / fałsz |
| `null` | „nic” – celowo pusta wartość (np. brak obrazu) |
| `{ r: 255, g: 0, b: 0 }` | **obiekt** – zestaw nazwanych pól (jak rekord / struktura) |
| `[1, 2, 3]` | **tablica** – lista wartości numerowana od 0 |

Do pola obiektu sięga się kropką: `kolor.r` → `255`.
Do elementu tablicy – nawiasem: `lista[0]` → pierwszy element.

**Funkcje** – nazwane „przepisy”, które dostają dane (parametry), wykonują
kroki i zwykle zwracają wynik (`return`):

```js
function dodaj(a, b) {
  return a + b;
}
dodaj(2, 3); // wynik: 5
```

Krótszy zapis tej samej funkcji (tzw. **funkcja strzałkowa**):

```js
const dodaj = (a, b) => a + b;
```

**Obiekt opcji i „rozpakowanie” (destrukturyzacja)** – zamiast wielu
parametrów przekazujemy jeden obiekt z nazwanymi polami:

```js
binarize(obraz, { channel: 'r', threshold: 128 });

function binarize(src, { channel, threshold }) { ... }
//                     ^ od razu wyjmuje pola channel i threshold
```

**Trzy kropki `...` (spread)** – „skopiuj wszystkie pola / elementy”:

```js
const nowy = { ...stary, r: 0 }; // kopia obiektu stary, ale z r = 0
```

**Warunki i pętle:**

```js
if (warunek) { ... } else { ... }
const x = warunek ? 'gdy prawda' : 'gdy fałsz';   // skrócony if

for (let i = 0; i < 10; i++) { ... }   // powtórz 10 razy, i = 0, 1, ..., 9
```

**Zdarzenia** – „gdy użytkownik kliknie przycisk, zrób to”:

```js
przycisk.addEventListener('click', () => { /* co zrobić */ });
```

Rodzaje zdarzeń użyte w kodzie: `click` (kliknięcie), `input` (zmiana suwaka
lub pola w trakcie), `change` (zatwierdzenie zmiany), `keydown` (wciśnięcie
klawisza), `pointerdown` / `pointermove` / `pointerup` (wciśnięcie, ruch
i puszczenie przycisku myszy).

**DOM** – przeglądarka udostępnia elementy strony jako obiekty.
`document.getElementById('btn-save')` zwraca przycisk z `id="btn-save"`
z pliku HTML. W kodzie skrócono to do `$('btn-save')`.

### 1.2. Jak pliki „rozmawiają” ze sobą

Każdy plik JS ma taką budowę:

```js
(function (global) {
  'use strict';
  const BioEditor = (global.BioEditor = global.BioEditor || {});

  function cośPożytecznego() { ... }

  BioEditor.NazwaModułu = { cośPożytecznego };
})(window);
```

Co tu się dzieje:

1. `(function (global) { ... })(window);` – funkcja, która **od razu się
   uruchamia** (tzw. IIFE). Dzięki temu zmienne w środku nie „wyciekają”
   i nie mieszają się z innymi plikami (ważne przy łączeniu z projektem
   drugiej osoby).
2. `'use strict'` – tryb ścisły: przeglądarka zgłasza więcej błędów, zamiast
   je przemilczać.
3. `global.BioEditor = global.BioEditor || {}` – „weź wspólny obiekt
   `BioEditor`, a jeśli go jeszcze nie ma, utwórz pusty”.
4. `BioEditor.NazwaModułu = { ... }` – plik „wystawia” swoje funkcje pod
   wspólną nazwą. Inne pliki używają ich jako `BioEditor.NazwaModułu.funkcja()`.

Niektóre pliki mają na końcu `(typeof window !== 'undefined' ? window : globalThis)`
zamiast `(window)`. To znaczy: „w przeglądarce użyj `window`, a poza nią
(np. w Node przy testach) użyj `globalThis`”.

### 1.3. Kilka rzeczy wbudowanych w przeglądarkę

| Nazwa | Co to jest |
|-------|------------|
| `Uint8ClampedArray` | Tablica liczb 0–255. Wpisanie 300 zapisze 255, wpisanie −5 zapisze 0 („przycinanie”). Idealna na piksele. |
| `Uint32Array` | Tablica dużych liczb całkowitych (do ~4 mld) – na liczniki w histogramie. |
| `ImageData` | Obraz w pamięci: `width` (szerokość), `height` (wysokość), `data` (piksele jako `Uint8ClampedArray`). |
| `<canvas>` | Element strony, na którym można rysować piksele. |
| `getImageData` / `putImageData` | Odczyt pikseli z kanwy / wpisanie pikseli na kanwę. |
| `canvas.toBlob` | Zamiana zawartości kanwy na plik (u nas PNG). |
| `Promise`, `async`, `await` | Sposób czekania na coś, co trwa (np. wczytanie pliku), bez zamrażania strony. |
| `requestAnimationFrame` | „Wywołaj tę funkcję tuż przed następnym odświeżeniem ekranu” (~60 razy na sekundę). |
| `performance.now()` | Bardzo dokładny zegar – używany do mierzenia czasu operacji. |

---

## 2. Jak zapisany jest obraz w pamięci

Obraz to prostokąt pikseli. Każdy piksel ma 4 liczby 0–255:

- **R** – ilość czerwonego,
- **G** – ilość zielonego,
- **B** – ilość niebieskiego,
- **A** – nieprzezroczystość (255 = pełna, 0 = przezroczysty).

Wszystkie piksele leżą w **jednej długiej tablicy**, wiersz po wierszu,
od lewego górnego rogu:

```
data = [R, G, B, A,  R, G, B, A,  R, G, B, A, ...]
        piksel 0     piksel 1     piksel 2
```

Piksel o współrzędnych (x, y) zaczyna się pod indeksem `(y · szerokość + x) · 4`.

Dlatego prawie każdy algorytm wygląda tak:

```js
for (let i = 0; i < data.length; i += 4) {
  // data[i] = R, data[i+1] = G, data[i+2] = B, data[i+3] = A
}
```

Jest to **jedna pętla po całym buforze** – najszybszy sposób w przeglądarce.
Obraz 512×512 to 262 144 piksele, czyli ponad milion liczb.

---

## 3. Jak działa aplikacja jako całość

### 3.1. Dokument = obraz + kształty

To, co widać na ekranie, składa się z dwóch warstw:

1. **Obraz** (`state.current`) – zdjęcie lub pusta kanwa. Na nim działają
   operacje z biometrii (binaryzacja, histogram, jasność…).
2. **Kształty** (`state.shapes`) – lista linii, prostokątów, okręgów, krzywych
   Béziera i wielokątów „unoszących się” nad obrazem. Można je zaznaczać,
   edytować, przesuwać, obracać, skalować, zapisać do pliku i wczytać.

Przy każdym odświeżeniu program robi **kopię obrazu**, rysuje na niej kształty
i wyświetla wynik. Oryginalny obraz pozostaje nietknięty.

Przycisk **„Spłaszcz kształty”** na stałe wtapia kształty w obraz.

### 3.2. Zasada „nie zmieniaj, zwróć nowe”

Funkcje przetwarzania **nie modyfikują** obrazu, który dostają – zawsze
tworzą nowy. Podobnie kształty: przesunięcie linii tworzy nową linię.

Dzięki temu historia „Cofnij” jest prosta: wystarczy zapamiętać poprzedni
obraz i poprzednią listę kształtów (stare wersje nigdy się nie zmieniają).

### 3.3. Cykl życia jednej operacji

Prawie każda akcja przechodzi tę samą drogę:

```
kliknięcie przycisku
   → funkcja z imageProcessing.js liczy NOWY obraz
   → commit(): stary stan trafia na stos Cofnij, nowy staje się aktualnym
   → render(): kopia obrazu + kształty → histogram → uchwyty → ekran
   → updateControls(): które przyciski mają być aktywne
   → pasek statusu: co zrobiono i ile to trwało
```

### 3.4. Kolejność wczytywania skryptów

W `index.html` skrypty są wczytywane w tej kolejności:

1. `imageIO.js`, `imageProcessing.js`, `histogram.js` – biometria,
2. `filters.js`, `thresholding.js`, `convolution.js` – filtry, morfologia,
   metody binaryzacji i splot; `keystroke.js`, `classifiers.js` – klasyfikacja;
   `skeleton.js`, `fingerprint.js` – odciski palców; `colorRegions.js` – udział koloru,
3. `colorSpaces.js`, `raster.js`, `transform2d.js`, `shapes.js` – algorytmy grafiki,
4. `ui.js`, `colorPicker.js`, `drawingTool.js`, `shapeForm.js`,
   `structuringElementEditor.js`, `keystrokePanel.js`, `fingerprintPanel.js`,
   `colorRegionsPanel.js` – interfejs,
5. `main.js` – na końcu, bo korzysta ze wszystkich poprzednich.

Używamy zwykłych `<script src>`, a nie „modułów ES”, bo moduły nie działają
przy otwieraniu pliku `index.html` prosto z dysku (blokada bezpieczeństwa
przeglądarki).

---

## 4. Opis plików i funkcji

Przy każdej funkcji podano:
- **Wejście** – co funkcja dostaje,
- **Wyjście** – co zwraca,
- **Jak działa** – kroki,
- **Gdzie używana** – kto ją wywołuje.

---

### 4.1. `imageIO.js` – wczytanie, wyświetlenie, zapis

Moduł: `BioEditor.ImageIO`. Odpowiada za kontakt z „zewnętrznym światem”:
plikami na dysku i kanwą na ekranie. Używa wyłącznie dozwolonych mechanizmów
przeglądarki.

#### `loadImageData(file)`

- **Wejście:** `file` – plik wybrany przez użytkownika w oknie „Otwórz”.
- **Wyjście:** `Promise<ImageData>` – „obietnica”, że za chwilę dostaniemy
  obraz (wczytanie pliku chwilę trwa).
- **Jak działa:**
  1. `URL.createObjectURL(file)` tworzy tymczasowy adres do pliku
     (coś jak `blob:...`), który przeglądarka umie otworzyć.
  2. Tworzy niewidoczny obrazek `new Image()` i każe mu wczytać ten adres.
     Przeglądarka sama rozpoznaje format (PNG, JPG…) i dekoduje go.
  3. Gdy obrazek się wczyta (`img.onload`): tworzy niewidoczną kanwę o tym
     samym rozmiarze, rysuje na niej obrazek i odczytuje piksele przez
     `getImageData`.
  4. Zwalnia tymczasowy adres (`revokeObjectURL`) i zwraca piksele.
  5. Jeśli plik nie jest obrazem (`img.onerror`) – zgłasza błąd
     „Nie udało się wczytać pliku jako obrazu.”
- **Gdzie używana:** `main.js`, po wybraniu pliku.

#### `drawImageData(canvas, imageData)`

- **Wejście:** kanwa na stronie i obraz w pamięci.
- **Wyjście:** nic (rysuje na ekranie).
- **Jak działa:** jeśli kanwa ma inny rozmiar niż obraz, zmienia jej rozmiar,
  a potem jednym poleceniem `putImageData` wpisuje wszystkie piksele.
- **Gdzie używana:** `main.js` w `render()` oraz `saveImageDataAsPng`.

#### `saveCanvasAsPng(canvas, filename)`

- **Wejście:** kanwa i nazwa pliku.
- **Wyjście:** nic – przeglądarka pobiera plik.
- **Jak działa:**
  1. `canvas.toBlob(...)` koduje zawartość kanwy do formatu PNG.
  2. Tworzy niewidoczny link `<a download="nazwa.png">` wskazujący na ten
     plik i programowo go „klika” – przeglądarka zaczyna pobieranie.
  3. Usuwa link i po sekundzie zwalnia tymczasowy adres.

#### `saveImageDataAsPng(imageData, filename)`

- **Wejście:** obraz w pamięci i nazwa pliku.
- **Jak działa:** tworzy pomocniczą, niewidoczną kanwę, rysuje na niej obraz
  (`drawImageData`) i zapisuje ją (`saveCanvasAsPng`).
- **Po co:** żeby zapisać dokładnie obraz z kształtami, ale **bez** niebieskich
  uchwytów zaznaczenia widocznych na ekranie.
- **Gdzie używana:** przycisk „Zapisz jako PNG”.

#### `createBlankImage(width, height)`

- **Wejście:** szerokość i wysokość.
- **Wyjście:** nowy, biały obraz.
- **Jak działa:** `new ImageData(w, h)` daje obraz z samymi zerami
  (przezroczysta czerń), więc cały bufor wypełniamy liczbą 255 – wtedy
  R = G = B = 255 (biały) i A = 255 (nieprzezroczysty).
- **Gdzie używana:** przycisk „Nowa kanwa” (800×600).

---

### 4.2. `imageProcessing.js` – algorytmy przetwarzania obrazu

Moduł: `BioEditor.ImageProcessing`. Same obliczenia na pikselach – bez
przycisków i bez kanwy. Każda funkcja dostaje obraz i zwraca **nowy** obraz.

#### `CHANNEL_OFFSET` (stała)

Tabelka: który z czterech bajtów piksela odpowiada kanałowi:
`r → 0`, `g → 1`, `b → 2`, `avg → -1` (−1 oznacza „licz średnią z R, G, B”).

#### `binarize(src, { channel, threshold })` – binaryzacja progowa

- **Wejście:** obraz, kanał (`'r'`, `'g'`, `'b'` lub `'avg'`) i próg 0–255.
- **Wyjście:** nowy obraz czarno-biały.
- **Jak działa:**
  1. Buduje tablicę LUT o 256 polach: dla każdej możliwej wartości `v`
     od razu zapisuje wynik – 255 (biały), gdy `v ≥ próg`, inaczej 0 (czarny).
  2. Przechodzi raz po wszystkich pikselach. Dla każdego bierze wartość
     wybranego kanału albo średnią `(R + G + B) / 3` (zaokrągloną w dół
     przez `| 0`), sprawdza ją w LUT i wpisuje wynik do R, G i B.
     Przezroczystość A przepisuje bez zmian.
- **Dlaczego LUT:** zamiast porównywać z progiem milion razy, odczytujemy
  gotową odpowiedź z tabelki.

#### `identityLut()`

Zwraca LUT „bez zmian”: `lut[v] = v`. Używana, gdy operacji nie da się
wykonać (np. cały kanał ma jedną wartość) – obraz zostaje taki sam.

#### `applyLut(src, { r, g, b })` – zastosowanie tablic LUT

- **Wejście:** obraz i trzy tablice LUT (osobna dla R, G i B).
- **Wyjście:** nowy obraz.
- **Jak działa:** jedna pętla po pikselach: nowe R = `r[stare R]`,
  nowe G = `g[stare G]`, nowe B = `b[stare B]`, A bez zmian.
- **Dlaczego ważna:** wszystkie **operacje punktowe** (wynik piksela zależy
  tylko od jego wartości – nie od sąsiadów) da się sprowadzić do LUT.
  Rozciąganie, wyrównanie, jasność, kontrast i negatyw różnią się tylko
  tym, jak wypełniamy tablicę – sama pętla po obrazie jest wspólna.

#### `sameLut(lut)`

Skrót: ta sama tablica dla wszystkich trzech kanałów → `{ r: lut, g: lut, b: lut }`.

#### `histogramRange(hist)`

- **Wejście:** histogram (256 liczników).
- **Wyjście:** `{ min, max }` – najmniejsza i największa wartość, która
  w ogóle występuje w obrazie; `null`, gdy histogram jest pusty.
- **Jak działa:** idzie od 0 w górę, aż trafi na niezerowy licznik (to `min`),
  i od 255 w dół (to `max`).
- **Gdzie używana:** rozciąganie, wyrównanie, napis „Zakres w obrazie”.

#### `stretchHistogram(src, { low, high, mode })` – rozciąganie histogramu

- **Wejście:** obraz, zakres docelowy `[low, high]` (np. 0–255) i tryb
  (`'separate'` – kanały osobno, `'joint'` – wspólnie).
- **Wyjście:** nowy obraz.
- **Idea:** obraz o niskim kontraście ma wartości np. tylko od 60 do 180.
  Rozciągamy ten przedział, żeby zajął cały zakres 0–255:

  ```
  nowa = low + (stara − min) · (high − low) / (max − min)
  ```

  Przykład: min = 60, max = 180, zakres 0–255. Wartość 60 → 0,
  120 → 127,5 ≈ 128, 180 → 255.
- **Jak działa:**
  1. Liczy histogramy obrazu (`Histogram.compute`).
  2. Dla każdego kanału znajduje `min` i `max` (`histogramRange`).
  3. Tryb **osobno**: każdy kanał dostaje własną LUT z własnym min/max.
     Tryb **wspólnie**: bierze najmniejsze min i największe max ze wszystkich
     kanałów i robi jedną LUT dla wszystkich (barwy się nie przesuwają).
  4. Jeśli `min = max` (kanał ma jedną wartość) – LUT „bez zmian”
     (inaczej byłoby dzielenie przez zero).
  5. Stosuje LUT (`applyLut`).
- **Ciekawostka:** gdy `low > high` (np. od 255 do 0), obraz wychodzi
  dodatkowo w negatywie.

#### `equalizationLut(hist)` – LUT wyrównania dla jednego kanału

- **Wejście:** histogram jednego kanału.
- **Wyjście:** tablica LUT.
- **Idea – dystrybuanta (CDF):** `cdf[v]` = ile pikseli ma wartość **≤ v**
  (suma liczników od 0 do v). Rośnie od 0 do N (liczba wszystkich pikseli).
  Jeśli nowa wartość piksela będzie proporcjonalna do `cdf[v]`, to piksele
  rozłożą się możliwie równo na cały zakres:

  ```
  nowa = round( (cdf[v] − cdf_min) / (N − cdf_min) · 255 )
  ```

  `cdf_min` to wartość CDF dla najciemniejszego występującego koloru –
  odejmujemy ją, żeby najciemniejszy piksel trafił dokładnie w 0.
- **Jak działa:** liczy N, znajduje `cdf_min`, a potem w jednej pętli
  0..255 sumuje liczniki (to jest CDF) i od razu wpisuje wynik do LUT.
  Jeśli cały obraz ma jedną wartość – LUT „bez zmian”.

#### `equalizeHistogram(src, { mode })` – wyrównanie histogramu

- **Wejście:** obraz i tryb.
- **Wyjście:** nowy obraz.
- **Jak działa:** liczy histogramy, a potem:
  - tryb **osobno**: osobna LUT z CDF dla R, G i B,
  - tryb **wspólnie**: jedna LUT z CDF histogramu średniej, użyta dla
    wszystkich kanałów (wyrównuje głównie jasność, barwy zmieniają się mniej).
- **Efekt:** ciemne lub wyblakłe zdjęcia zyskują kontrast, histogram staje
  się bardziej „płaski”.

#### `otsuThreshold(hist)` – automatyczny próg metodą Otsu

- **Wejście:** histogram jednego kanału.
- **Wyjście:** próg 0–255 do użycia w `binarize`.
- **Idea:** próg k dzieli piksele na dwie grupy: ciemne `[0..k]` i jasne
  `[k+1..255]`. Szukamy k, przy którym grupy są **najbardziej od siebie
  różne**. Miarą jest wariancja międzyklasowa:

  ```
  σ²(k) = ω₀ · ω₁ · (μ₀ − μ₁)²
  ```

  - ω₀, ω₁ – ile pikseli jest w grupie ciemnej i jasnej,
  - μ₀, μ₁ – średnia wartość w każdej grupie.

  Wartość jest duża, gdy obie grupy są liczne **i** mają bardzo różne średnie.
- **Jak działa:**
  1. Liczy łączną liczbę pikseli i sumę wszystkich wartości.
  2. Idzie po k od 0 do 255, za każdym razem **dokładając** piksele z wartości
     k do grupy ciemnej (nie liczy wszystkiego od nowa – stąd szybkość).
  3. Liczy średnie obu grup i σ²(k); zapamiętuje k z największym wynikiem.
  4. Zwraca `k + 1`, bo `binarize` robi biały piksel, gdy `v ≥ próg`
     (czyli wartości ≤ k idą do czerni).
- **Koszt:** tylko 256 kroków (plus jedno przejście po obrazie, żeby policzyć
  histogram).

#### `adjustBrightnessContrast(src, { brightness, contrast })`

- **Wejście:** obraz, jasność (−255..255) i kontrast w procentach (−100..100).
- **Wyjście:** nowy obraz.
- **Wzór:**

  ```
  nowa = F · (stara − 128) + 128 + jasność
  F = 259 · (C + 255) / (255 · (259 − C)),   C = 2,55 · kontrast
  ```

  - **Jasność** po prostu dodaje lub odejmuje stałą.
  - **Kontrast** „rozsuwa” wartości od środka skali (128): przy F > 1 jasne
    stają się jaśniejsze, ciemne ciemniejsze; przy F < 1 wszystko zbliża się
    do szarości. Dla kontrastu 0 jest F = 1 (bez zmian).
- **Jak działa:** buduje jedną LUT według wzoru (wyniki poza 0–255 są
  automatycznie przycinane) i stosuje ją do wszystkich kanałów.

#### `invert(src)` – negatyw

LUT `nowa = 255 − stara` dla wszystkich kanałów: biały ↔ czarny, każdy kolor
zamienia się na „przeciwny”.

---

### 4.3. `histogram.js` – liczenie i rysowanie histogramu

Moduł: `BioEditor.Histogram`. **Histogram** to 256 liczników: `hist[v]` mówi,
ile pikseli ma wartość `v`. Na wykresie: oś pozioma to wartości 0–255,
wysokość słupka to liczba pikseli.

#### `CHANNELS`, `THEME_DEFAULTS` i `PAD` (stałe)

`CHANNELS` – etykiety i kolory słupków (R czerwony, G zielony, B niebieski,
średnia jasnoszara). `THEME_DEFAULTS` – zapasowe kolory tła, osi i opisów
wykresu. `PAD` – marginesy wykresu (miejsce na podpisy osi).

#### `readTheme(canvas)`

Odczytuje kolory wykresu ze zmiennych CSS (`--chart-bg`, `--chart-axis`,
`--chart-text`, `--chart-avg` w `css/style.css`) przez `getComputedStyle` –
funkcję przeglądarki, która zwraca końcowe style elementu. Gdy zmiennej
nie ma, bierze wartość z `THEME_DEFAULTS`. Dzięki temu zmiana motywu
(np. z ciemnego na jasny) to tylko zmiana w CSS.

#### `compute(imageData)`

- **Wejście:** obraz.
- **Wyjście:** obiekt z czterema histogramami: `{ r, g, b, avg }`
  (każdy to `Uint32Array` z 256 licznikami).
- **Jak działa:** jedna pętla po pikselach; dla każdego zwiększa o 1 licznik
  swojej wartości R w histogramie R, G w histogramie G, B w histogramie B
  i średniej `(R+G+B)/3` w histogramie średniej. Cztery histogramy za jednym
  przejściem.
- **Gdzie używana:** `render()` w `main.js` (po każdej zmianie obrazu),
  rozciąganie, wyrównanie, Otsu.

#### `draw(canvas, hist, view, { logScale })`

- **Wejście:** kanwa wykresu, histogramy (albo `null` = pusty wykres), który
  widok (`'r'`, `'g'`, `'b'`, `'avg'` lub `'all'`) i czy skala logarytmiczna.
- **Wyjście:** nic – rysuje wykres.
- **Jak działa:**
  1. Odczytuje kolory motywu (`readTheme`) i zamalowuje tło.
  2. Wybiera kanały do narysowania (dla „Wszystkie” – R, G i B naraz,
     półprzezroczyste, żeby było widać nakładanie).
  3. Szuka największego licznika – on wyznacza pełną wysokość wykresu.
  4. Dla każdej z 256 wartości rysuje prostokątny słupek o wysokości
     proporcjonalnej do licznika.
  5. W skali logarytmicznej wysokość to `log(1 + licznik)` – dzięki temu
     jeden ogromny słupek (np. białe tło) nie „spłaszcza” reszty wykresu.
  6. Rysuje oś poziomą z podziałką 0, 64, 128, 192, 255 i napis
     „maks. N” (największa liczba pikseli).
- **Uwaga:** wykres jest rysowany ręcznie (prostokąty i tekst), bez bibliotek
  do wykresów – zgodnie z wymaganiami.

---

### 4.4. `colorSpaces.js` – przeliczanie kolorów

Moduł: `BioEditor.ColorSpaces`. Czyste wzory matematyczne.

Zakresy: RGB – liczby 0–255; CMYK – ułamki 0–1 (na ekranie jako 0–100%);
HSV – odcień 0–360°, nasycenie i jasność 0–1.

**RGB** opisuje światło (monitor) – składowe się dodają: wszystkie na maksimum
dają biel. **CMYK** opisuje farbę (drukarka) – tusze pochłaniają światło:
cyjan (C) pochłania czerwony, magenta (M) zielony, żółty (Y) niebieski,
a czarny (K) przyciemnia wszystko.

#### `rgbToCmyk(R, G, B)`

```
r = R/255, g = G/255, b = B/255
K = 1 − max(r, g, b)
C = (1 − r − K) / (1 − K)
M = (1 − g − K) / (1 − K)
Y = (1 − b − K) / (1 − K)
```

Najpierw liczymy czarny tusz K (ile brakuje najjaśniejszej składowej do
bieli), a C, M, Y opisują już tylko odcień. Dla czystej czerni (K = 1)
mianownik byłby zerem – wtedy zwracamy C = M = Y = 0, K = 1.

Przykład: RGB(200, 100, 50) → K ≈ 21,6%, C = 0%, M = 50%, Y = 75%.

#### `cmykToRgb(c, m, y, k)`

```
R = 255 · (1 − C) · (1 − K)
G = 255 · (1 − M) · (1 − K)
B = 255 · (1 − Y) · (1 − K)
```

`(1 − C)` to część czerwonego światła, którą przepuszcza tusz cyjan;
`(1 − K)` – ile przepuszcza czarny. Wynik zaokrąglamy do liczby całkowitej.

#### `hsvToRgb(h, s, v)`

Pomocnicza – potrzebna do kwadratu wyboru koloru. Koło barw dzielimy na
6 części po 60° (czerwony, żółty, zielony, cyjan, niebieski, magenta).
W każdej części jedna składowa RGB jest największa (= v), jedna najmniejsza
(= v·(1−s)), a trzecia zmienia się płynnie między nimi.

#### `rgbToHsv(R, G, B)`

Odwrotność: jasność `v` = największa składowa, nasycenie `s` = (max − min) / max,
odcień `h` zależy od tego, która składowa jest największa. Dla szarości
odcień jest nieokreślony – zwracamy 0.

#### `rgbToHex(r, g, b)`

Zapis szesnastkowy, np. (255, 8, 0) → `#FF0800`. Każda liczba 0–255 zamienia
się na dwa znaki 00–FF.

---

### 4.5. `raster.js` – rysowanie linii, okręgów i prostokątów

Moduł: `BioEditor.Raster`. **Rasteryzacja** to zamiana opisu matematycznego
(„odcinek od A do B”) na konkretne piksele. Robimy to sami – bez gotowych
funkcji przeglądarki do rysowania linii.

**Ważne:** te funkcje **rysują bezpośrednio w podanym obrazie** (zmieniają go).
Dlatego wywołuje się je tylko na kopii (patrz `Shapes.composite`).

#### `createPlotter(img, color, width)`

- **Wejście:** obraz, kolor `{ r, g, b }`, grubość w pikselach.
- **Wyjście:** funkcja `plot(x, y)`, która „stawia kropkę” w punkcie (x, y).
- **Jak działa:**
  - Wewnętrzna `setPixel(x, y)` sprawdza, czy punkt jest wewnątrz obrazu
    (jeśli nie – nic nie robi; dzięki temu kształty mogą wychodzić poza
    kanwę), oblicza indeks `(y · szerokość + x) · 4` i wpisuje kolor.
  - Dla grubości 1 zwraca po prostu `setPixel`.
  - Dla większej grubości zwraca funkcję, która stawia **kwadrat**
    grubość × grubość pikseli wokół punktu – to nasz „pędzel”.
- **Uwaga:** to tzw. **domknięcie** (closure) – zwrócona funkcja „pamięta”
  obraz, kolor i grubość, z którymi została utworzona.

#### `drawLine(img, x0, y0, x1, y1, { color, width })` i `plotLine(plot, ...)`

**Algorytm Bresenhama.** `drawLine` tworzy „pędzel” i wywołuje `plotLine`.

- **Problem:** idealna prosta przechodzi zwykle *między* pikselami.
  Trzeba zdecydować, które piksele zamalować, żeby linia była ciągła i prosta.
- **Idea:** idziemy od początku do końca piksel po pikselu. W każdym kroku
  przesuwamy się o 1 w poziomie, o 1 w pionie albo po skosie. Decyzję
  podejmuje **zmienna błędu** `err` – mówi, jak daleko bieżący piksel jest
  od idealnej prostej.
- **Kroki:**
  1. `dx = |x1 − x0|`, `dy = −|y1 − y0|`, kierunki kroków `sx`, `sy` (±1).
  2. `err = dx + dy`.
  3. Powtarzaj: postaw piksel; jeśli doszliśmy do końca – stop;
     `e2 = 2·err`; jeśli `e2 ≥ dy` → krok w poziomie (`err += dy`);
     jeśli `e2 ≤ dx` → krok w pionie (`err += dx`).
- **Dlaczego tak:** używa **tylko dodawania liczb całkowitych** – bez ułamków,
  bez zaokrągleń, bardzo szybko. Działa dla linii w każdym kierunku.
- **Koszt:** tyle kroków, ile pikseli ma linia.

#### `drawCircle(img, cx, cy, r, { color, width })`

**Algorytm punktu środkowego (midpoint).**

- **Symetria:** okrąg jest symetryczny, więc liczymy tylko **1/8** okręgu
  (łuk od góry do przekątnej), a każdy wyliczony punkt (x, y) odbijamy
  na 8 sposobów: (±x, ±y) i (±y, ±x). Jeden krok = 8 pikseli.
- **Decyzja w każdym kroku:** x zawsze rośnie o 1, a y czasem maleje o 1.
  Sprawdzamy punkt **w połowie** między dwoma kandydatami: czy jest wewnątrz
  okręgu (`x² + y² − r² < 0`), czy na zewnątrz. Zmienna `d` przechowuje tę
  wartość i jest aktualizowana tylko dodawaniami:
  - start: `d = 1 − r`,
  - jeśli `d < 0`: zostajemy na tym samym y, `d += 2x + 3`,
  - w przeciwnym razie: schodzimy na `y − 1`, `d += 2(x − y) + 5`.
- **Koszt:** około r / 1,41 kroków.

#### `drawRect(img, x, y, w, h, { color, width })`

Prostokąt to cztery odcinki Bresenhama między rogami
(x, y) → (x+w, y) → (x+w, y+h) → (x, y+h) → (x, y).

#### `fillRect(img, x0, y0, x1, y1, color)`

Wypełniony prostokąt – używany do rysowania małych kwadracików (uchwytów
zaznaczenia). Najpierw przycina zakres do granic obrazu, potem dwie
zagnieżdżone pętle (wiersze i kolumny) wpisują kolor.

---

### 4.6. `shapes.js` – kształty jako obiekty

Moduł: `BioEditor.Shapes`.

**Dlaczego kształty są obiektami, a nie od razu pikselami?** Zamalowany piksel
„nie wie”, że należy do linii – nie dałoby się jej później zaznaczyć ani
przesunąć. Dlatego pamiętamy **opis** kształtu, np.:

```js
{ type: 'line',   x1: 10, y1: 20, x2: 200, y2: 80, color: {r:255,g:0,b:0}, width: 2 }
{ type: 'rect',   x: 50, y: 50, w: 100, h: 60, color: {...}, width: 1 }
{ type: 'circle', cx: 300, cy: 200, r: 40, color: {...}, width: 3 }
{ type: 'bezier',  points: [{x:50,y:300}, {x:150,y:100}, {x:300,y:300}], color: {...}, width: 2 }
{ type: 'polygon', points: [{x:100,y:100}, {x:200,y:80}, {x:180,y:200}], color: {...}, width: 2 }
```

Krzywa Béziera i wielokąt (Grafika 3 i 4) to kształty **oparte na liście
punktów** (`pointBased` w `TYPES`): liczba punktów jest zmienna (Bézier stopnia
n ma n + 1 punktów kontrolnych, wielokąt ≥ 3 wierzchołki, najwyżej
`MAX_POINTS = 50`). Ich współrzędne mogą być ułamkowe (zaokrąglane do 0,01) –
po obrocie o 30° wierzchołek rzadko trafia w całkowity piksel, a zaokrąglanie
przy każdym obrocie kumulowałoby błąd.

a piksele generujemy przy każdym odświeżeniu.

Kształty są **niezmienne** – każda zmiana tworzy nowy obiekt.

#### `COORD_LIMIT`, `TYPES` (stałe)

- `COORD_LIMIT = 20000` – współrzędne są ograniczone do ±20000. Bez tego
  wpisanie np. 1000000000 w pole kazałoby pętli rysującej wykonać miliard
  kroków i strona by się zawiesiła.
- `TYPES` – opis każdego typu: nazwa po polsku i lista pól do edycji
  w formularzu (np. okrąg: „Środek x”, „Środek y”, „Promień”).

#### `clamp(v, min, max)` i `toCoord(v)`

`clamp` przycina liczbę do przedziału. `toCoord` zamienia dowolną wartość
na liczbę całkowitą w dozwolonym zakresie (puste/niepoprawne → 0).

#### `create(type, params, { color, width })`

- **Wejście:** typ, parametry (np. z pól tekstowych) i styl.
- **Wyjście:** nowy kształt.
- **Jak działa:** zaokrągla wszystkie parametry; grubość ogranicza do 1–50;
  dla prostokąta z ujemną szerokością/wysokością przestawia punkt startowy
  (żeby `w` i `h` były zawsze dodatnie); dla okręgu bierze wartość bezwzględną
  promienia.

#### `fields(type, count)` i `pointCount(shape)`

`fields` zwraca listę pól formularza dla typu; dla Béziera i wielokąta – pola
x, y dla każdego z `count` punktów (P₀…Pₙ). `pointCount` – ile punktów ma
kształt (dla zwykłych typów 2).

#### `fromPointList(type, points, style)`

Tworzy krzywą / wielokąt z listy punktów `[{x, y}, …]` (z kliknięć myszą albo
po przekształceniu macierzą).

#### `fromPoints(type, a, b, style)`

Tworzy kształt z **dwóch kliknięć** myszą:
- linia – początek `a` i koniec `b`,
- prostokąt – dwa przeciwległe rogi,
- okrąg – środek `a`; promień to odległość do `b` (twierdzenie Pitagorasa,
  `Math.hypot`).

#### `params(shape)`

Wyciąga z kształtu same parametry geometryczne (bez koloru i grubości) –
do wpisania w pola tekstowe. Dla krzywej i wielokąta: `x0, y0, x1, y1, …`.

#### `defaultParams(type, W, H)`

Domyślne wartości nowego kształtu dopasowane do obrazu W×H, np. okrąg na
środku z promieniem 1/4 krótszego boku. Dla krzywej Béziera (`count` punktów)
– „fala” przez szerokość obrazu, dla wielokąta – wielokąt foremny.

#### `withParams(shape, p)` i `withStyle(shape, style)`

Nowy kształt z innymi parametrami (ten sam kolor) / z innym stylem
(te same parametry).

#### `bezierPoint(points, t)` – punkt krzywej (algorytm de Casteljau)

- **Wejście:** punkty kontrolne P₀…Pₙ i parametr t ∈ [0, 1].
- **Wyjście:** punkt krzywej B(t).
- **Jak działa:** kopiuje punkty, a potem n razy zastępuje każdy odcinek
  łamanej punktem dzielącym go w proporcji t : (1 − t)
  (`P'ᵢ = (1 − t)·Pᵢ + t·Pᵢ₊₁`). Z n + 1 punktów zostaje n, potem n − 1…
  aż jeden – to B(t). Koszt O(n²) na punkt.
- **Dlaczego nie wzór Bernsteina** `Σ C(n,i)·tⁱ·(1−t)ⁿ⁻ⁱ·Pᵢ`: wynik jest ten sam
  (sprawdza to test), ale de Casteljau używa tylko średnich ważonych –
  nie liczy dużych współczynników dwumianowych i potęg, więc jest stabilny
  numerycznie dla każdego stopnia. To ten sam algorytm, którego używają
  programy graficzne.

#### `bezierPolyline(points)` – krzywa jako łamana

Liczy B(t) dla `s + 1` równych kroków t. Liczba odcinków `s` zależy od
długości łamanej kontrolnej (ok. 1 odcinek na 3 piksele, od 16 do 3000), więc
mała krzywa nie marnuje czasu, a duża jest gładka. Łamaną rysujemy potem
Bresenhamem (`drawPolyline`).

#### `translate(shape, dx, dy)` – przesunięcie

Przesunięcie o wektor – wywołuje `transform` z macierzą przesunięcia.

#### `transform(shape, M)` – przekształcenie macierzą 3×3

- **Wejście:** kształt i macierz z `transform2d.js`.
- **Jak działa:**
  - linia, krzywa, wielokąt – każdy punkt mnożony przez macierz,
  - prostokąt – jeśli macierz nie obraca (tylko przesunięcie / skala),
    przekształca rogi i zostaje prostokątem; jeśli obraca – staje się
    **wielokątem** o 4 wierzchołkach (obrócony prostokąt nie ma już boków
    równoległych do osi, a model `x, y, w, h` tego nie opisze),
  - okrąg – przekształca środek, a promień mnoży przez `√|det M|`
    (o tyle skala zmienia długości).

#### `center(shape)`

Środek figury – domyślny punkt obrotu i skalowania: średnia wierzchołków,
środek prostokąta, środek okręgu.

#### `getHandles(shape)` – uchwyty

Zwraca listę punktów, za które można chwycić myszą:
- linia: oba końce (`p1`, `p2`),
- prostokąt: cztery rogi (`nw`, `ne`, `se`, `sw` – jak strony świata),
- okrąg: cztery punkty na obwodzie (`n`, `e`, `s`, `w`),
- krzywa Béziera / wielokąt: każdy punkt kontrolny / wierzchołek (`p0`, `p1`…).

#### `handleAt(shape, x, y, tol)`

Sprawdza, czy punkt (x, y) leży w odległości `tol` od któregoś uchwytu;
zwraca jego nazwę albo `null`.

#### `dragHandle(origin, handleId, x, y)` – przeciąganie uchwytu

- **Wejście:** kształt **z chwili rozpoczęcia przeciągania**, nazwa uchwytu
  i bieżąca pozycja myszy.
- **Jak działa:**
  - linia: przesuwa wybrany koniec do pozycji myszy,
  - prostokąt: róg **przeciwległy** do chwyconego zostaje w miejscu
    („kotwica”), a prostokąt rozpina się między kotwicą a myszą,
  - okrąg: nowy promień = odległość myszy od środka,
  - krzywa / wielokąt: przesuwa chwycony punkt; krzywa przeliczana jest przy
    każdym ruchu myszy (podgląd w czasie rzeczywistym).
- **Dlaczego od kształtu początkowego:** liczenie zawsze od tego samego punktu
  startowego sprawia, że błędy zaokrągleń się nie sumują.

#### `distanceToSegment(px, py, ax, ay, bx, by)`

Odległość punktu P od odcinka AB. Rzutujemy P na prostą AB (parametr `t`
mówi, w którym miejscu odcinka wypada rzut), przycinamy `t` do 0–1, żeby
zostać na odcinku, i liczymy odległość.

#### `distanceToOutline(shape, x, y)`

Odległość punktu od **obrysu** kształtu:
- linia – od odcinka,
- prostokąt – najmniejsza z odległości od czterech boków,
- okrąg – `|odległość od środka − promień|`,
- krzywa – od łamanej przybliżającej krzywą, wielokąt – od łamanej zamkniętej
  (`distanceToPolyline`).

#### `hitTest(shape, x, y, tol)`

Czy kliknięcie trafiło w kształt? Tak, gdy odległość od obrysu ≤ tolerancja
+ połowa grubości linii.

#### `equals(a, b)`

Czy dwa kształty są identyczne (porównuje ich zapis tekstowy). Używane, żeby
nie zapisywać w historii „przesunięcia o 0”.

#### `draw(shape, img)`

Wybiera właściwą funkcję z `raster.js` (linia / prostokąt / okrąg) i rysuje
kształt w obrazie. Krzywa i wielokąt to łamane rysowane odcinkami Bresenhama
(`drawPolyline`; wielokąt – z odcinkiem zamykającym ostatni wierzchołek
z pierwszym).

#### `composite(base, shapes)` – nałożenie kształtów na obraz

- **Wejście:** obraz bazowy i lista kształtów.
- **Wyjście:** **nowy** obraz z narysowanymi kształtami.
- **Jak działa:** kopiuje cały bufor pikseli (`new Uint8ClampedArray(...)` –
  jedna szybka operacja), a potem rysuje na kopii każdy kształt po kolei.
  Obraz bazowy pozostaje nietknięty.

#### `serialize(shapes, width, height)` i `deserialize(text)` – zapis i odczyt

- `serialize` zamienia listę kształtów na tekst JSON:
  `{ "format": "bioeditor-shapes", "version": 1, "width", "height", "shapes": [...] }`.
- `deserialize` czyta taki tekst i zwraca `{ shapes, width, height }`.
  Plik traktuje jako **niezaufany**: każdy kształt przechodzi przez `create`
  (nieznany typ jest pomijany, liczby są przycinane do dozwolonego zakresu),
  a zły plik daje wyjątek z komunikatem po polsku („Plik nie jest poprawnym
  JSON-em.”, „To nie jest plik z figurami edytora.”).

---

### 4.7. `ui.js` – drobne elementy interfejsu

Moduł: `BioEditor.UI`.

#### `createSegmented(container, onChange)`

Obsługuje **przełącznik segmentowy** – rząd przycisków, z których aktywny
jest dokładnie jeden (np. R | G | B | Średnia).
- Każdemu przyciskowi podpina kliknięcie: kliknięty dostaje klasę `active`
  (niebieskie tło), pozostałe ją tracą; potem wywołuje `onChange(wartość)`.
- Wartość przycisku pochodzi z atrybutu HTML `data-value`.
- Zwraca obiekt z polem `value` – zawsze aktualnie wybrana wartość – i funkcją
  `select(wartość)` do przełączania z kodu (np. tryb przekształcenia).

#### `createTabs(tablist, root, { storageKey, onChange })`

Obsługuje **zakładki narzędzi** (pionowy pasek po lewej).
- Przyciski mają atrybut `data-tab="nazwa"`, a panele `data-tab-panel="nazwa"`.
- Kliknięcie zakładki: przycisk dostaje klasę `active`, widoczny zostaje tylko
  panel o tej samej nazwie (pozostałe dostają atrybut `hidden`).
- `storageKey` – pod tą nazwą wybór jest zapisywany w `localStorage`
  (pamięć przeglądarki, która przetrwa odświeżenie strony). Po ponownym
  otwarciu aplikacji wraca ostatnio używana zakładka. Dostęp jest w `try/catch`,
  bo przeglądarka może go zablokować (np. tryb prywatny) – wtedy wybór po prostu
  nie jest pamiętany.
- Zwraca obiekt z polem `value` (bieżąca zakładka) i funkcją `select(nazwa)`
  do przełączania z kodu.

#### `createParamFields(container, params, idPrefix)`

Buduje formularz z **opisu parametrów** – tablicy obiektów
`{ key, label, min, max, step, value }`. Dla każdego parametru tworzy etykietę
i pole liczbowe z ustawionym zakresem i wartością domyślną.
- Zwraca obiekt z funkcją `read()`. Ta odczytuje wszystkie pola i zwraca obiekt
  `{ key: liczba }` albo `null`, gdy któreś pole jest puste lub poza zakresem
  (takie pole podświetla się na czerwono).
- Dzięki temu dodanie nowej metody binaryzacji z innymi parametrami nie wymaga
  zmian w HTML – wystarczy wpis w `Thresholding.METHODS`.

#### `setEnabled(elements, enabled)`

Włącza lub wyłącza (szarzy) listę przycisków / suwaków przez atrybut `disabled`.

#### `setStatus(element, text)`

Wpisuje tekst do paska statusu na dole ekranu.

---

### 4.8. `colorPicker.js` – panel wyboru koloru

Moduł: `BioEditor.ColorPicker`. Panel „Kolor” w stylu programów graficznych.

**Stan panelu** przechowuje kolor jednocześnie w RGB i w CMYK oraz pomocniczo
w HSV. W trybie RGB źródłem jest RGB (CMYK jest wyliczane), w trybie CMYK –
odwrotnie. Gdybyśmy pamiętali tylko RGB, wpisane CMYK „rozjeżdżałoby się”
(wiele kombinacji CMYK daje ten sam kolor RGB).

#### Funkcje pomocnicze

- `clamp` – przycinanie do zakresu,
- `toPercent(v)` – ułamek → procent z jednym miejscem po przecinku (0,2157 → 21,6),
- `fmt(n)` – liczba po polsku (przecinek dziesiętny),
- `css({r,g,b})` – tekst `rgb(r, g, b)` zrozumiały dla CSS.

#### `renderSaturationValue(canvas, h)` – kwadrat koloru

Rysuje kwadrat: w poziomie nasycenie (od szarości do czystej barwy), w pionie
jasność (od pełnej na górze do czerni na dole), dla wybranego odcienia `h`.
Zamiast liczyć `hsvToRgb` dla każdego z ~40 tys. pikseli, liczy czystą barwę
raz i korzysta z prostego wzoru `kolor = v · ((1 − s)·biały + s·barwa)`.

#### `renderHueBar(canvas)` – pasek odcieni

Rysuje tęczowy pasek 0–360°. Kanwa ma wysokość 1 piksela, a CSS rozciąga
ją do 14 px – wystarczy więc policzyć jeden wiersz.

#### `bindPointerDrag(el, onPick)` – przeciąganie myszą

Podpina mysz do elementu: przy wciśnięciu i przy każdym ruchu (dopóki
przycisk jest wciśnięty) wywołuje `onPick(fx, fy)`, gdzie fx, fy to pozycja
kursora jako ułamek 0–1 szerokości/wysokości elementu.
`setPointerCapture` sprawia, że przeciąganie działa nawet po wyjechaniu
kursorem poza kwadrat.

#### `create(root, { onChange, initial })` – utworzenie panelu

Wyszukuje elementy panelu po atrybutach `data-role` i `data-channel`,
tworzy stan i podpina zdarzenia. Wewnątrz:

- `syncHsvFromRgb()` – przelicza HSV z RGB, ale dla szarości zachowuje
  poprzedni odcień (żeby znacznik na pasku nie skakał na czerwony).
- `setRgb(rgb, skip)` – ustawia RGB, przelicza CMYK i HSV, odświeża.
- `setCmyk(cmyk, skip)` – ustawia CMYK, przelicza RGB i HSV, odświeża.
- `setHsv(hsv)` – wybór z kwadratu/paska: HSV → RGB → CMYK, odświeża.
- `update(skip)` – odświeża cały panel: rysuje kwadrat (tylko gdy zmienił się
  odcień), ustawia znaczniki, suwaki i pola, gradienty na suwakach (pokazują,
  jak zmieni się kolor po przesunięciu danego suwaka), pokazuje właściwe pola
  (RGB albo CMYK), próbkę koloru, wartości „Wybrany” i „Po konwersji” oraz HEX.
  Parametr `skip` to pole, w którym użytkownik właśnie pisze – nie nadpisujemy
  go, żeby nie przeszkadzać w pisaniu.
- `setField(...)` – wpisuje wartość do suwaka i pola liczbowego.
- `bindChannel(key, max, apply)` – podpina suwak i pole jednej składowej:
  zdarzenie `input` zmienia kolor na żywo, `change` (Enter / wyjście z pola)
  poprawia wpisaną wartość, np. 300 → 255.

Zwraca obiekt z polem `rgb` – aktualny kolor, z którego korzystają kształty.

---

### 4.9. `drawingTool.js` – mysz na obrazie

Moduł: `BioEditor.DrawingTool`. Obsługuje rysowanie i edycję kształtów myszą.
**Nie przechowuje** listy kształtów – pobiera ją od `main.js` i zgłasza mu
zmiany. Sam pamięta tylko stan „w trakcie”:

| Zmienna | Znaczenie |
|---------|-----------|
| `tool` | wybrane narzędzie: `'select'`, `'line'`, `'rect'`, `'circle'`, `'bezier'`, `'polygon'` |
| `selected` | numer zaznaczonego kształtu (−1 = brak) |
| `pending` | lista klikniętych już punktów rysowanego kształtu |
| `transformMode` | co robi przeciąganie figury: `'move'`, `'rotate'`, `'scale'`, `'pivot'` (Grafika 4) |
| `pivot` | punkt odniesienia obrotu / skalowania `{x, y}` albo `null` |
| `preview` | podgląd rysowanego kształtu (podąża za myszą) |
| `drag` | trwające przeciąganie: co, od którego punktu, kształt początkowy |

#### Stałe

`HIT_TOLERANCE = 6` (jak blisko trzeba kliknąć), `HANDLE_HALF = 4` (połowa
rozmiaru uchwytu), `DRAG_THRESHOLD = 4` (od ilu pikseli przeciągnięcie liczy
się jako rysowanie) – wszystkie w pikselach ekranu. Kolory uchwytów:
niebieska ramka i białe wnętrze.

#### `create(canvas, hooks)`

`hooks` to „telefony” do `main.js`: `getShapes` (daj listę kształtów),
`getStyle` (daj kolor i grubość), `isEnabled` (czy jest obraz),
`requestRender` (odśwież ekran), `onCommit` (zapisz zmianę; dostaje też
macierz przekształcenia, żeby pokazać ją w panelu), `onSelectionChange`
(zaznaczenie się zmieniło), `getBezierDegree` (stopień krzywej z pola),
`onPivotChange` (punkt odniesienia się zmienił). Wewnątrz:

- `scale()` – ile pikseli obrazu przypada na piksel ekranu (kanwa może być
  pomniejszona/powiększona).
- `toImage(e)` – zamienia pozycję myszy na ekranie na współrzędne piksela
  w obrazie.
- `select(index)` – zmienia zaznaczenie, powiadamia `main.js`, odświeża.
- `cancel()` – przerywa rysowanie/przeciąganie (np. klawisz Esc).
- `setTool(next)` – zmienia narzędzie; przy narzędziu rysującym zdejmuje
  zaznaczenie i zmienia kursor na krzyżyk.
- `getVisibleShapes()` – lista kształtów do wyświetlenia: z podmienionym
  kształtem, który właśnie jest przeciągany, i z doklejonym podglądem.
- `drawOverlay(img)` – dorysowuje na obrazie ekranowym uchwyty zaznaczonego
  kształtu i znacznik pierwszego kliknięcia (nie trafiają do zapisu PNG).
- `commit(shapes, select, label)` – przekazuje nową listę kształtów do `main.js`.
- `deleteSelected()` – usuwa zaznaczony kształt (nowa lista bez niego).
- `pointsNeeded()` – ile kliknięć potrzeba: 2 dla linii / prostokąta / okręgu,
  stopień + 1 dla krzywej Béziera, „bez limitu” dla wielokąta.
- `addPoint(p)` – dodaje kliknięty punkt do `pending`; gdy to ostatni potrzebny
  punkt – kończy kształt. Dla wielokąta kliknięcie w pierwszy wierzchołek
  zamyka figurę.
- `finishPending()` – kończy rysowanie: usuwa powtórzone punkty (dwuklik
  dodaje ten sam punkt dwa razy), tworzy kształt (`fromPoints` albo
  `fromPointList`), dokleja go do listy i zgłasza zmianę. Wołana też
  z `main.js` po Enterze i przy dwukliku (zamknięcie wielokąta).
- `buildPreview()` – podgląd rysowanej figury z dotychczasowych punktów
  i pozycji kursora; dla krzywej widać też niebieską łamaną kontrolną.
- `setTransformMode(mode)`, `setPivot(p)`, `setShowPivot(on)` – tryb
  przeciągania i punkt odniesienia (różowy znacznik na obrazie).
- `startSelectDrag(p)` – narzędzie „Zaznacz” po wciśnięciu myszy:
  0. tryb „Punkt” → kliknięcie ustawia punkt odniesienia,
  1. trafiono w uchwyt zaznaczonego kształtu (tryb „Przesuń”) → zaczyna zmianę
     kształtu,
  2. trafiono w obrys jakiegoś kształtu (szuka od ostatniego, bo ten leży
     na wierzchu) → zaznacza go i zaczyna przesuwanie / obrót / skalowanie
     (dla obrotu i skali bez ustawionego punktu odniesienia bierze środek figury),
  3. puste miejsce → odznacza.
- `dragTransform(d, p)` – przekształcenie podczas przeciągania, zawsze
  liczone od figury **z początku przeciągania** (błędy się nie kumulują):
  - przesunięcie: macierz `T(kursor − start)`,
  - obrót: kąt = `atan2(kursor − P) − atan2(start − P)` (P – punkt odniesienia),
    macierz `T(P)·R(kąt)·T(−P)`,
  - skalowanie: k = `|kursor − P| / |start − P|`, macierz `T(P)·S(k)·T(−P)`.
- `updateCursor(p)` – zmienia kursor: krzyżyk nad uchwytem, strzałki „przesuń”
  nad obrysem.

**Zdarzenia myszy:**

- `pointerdown` (wciśnięcie): w trybie „Zaznacz” → `startSelectDrag`;
  w trybie rysowania → `addPoint` (kolejny punkt; ostatni kończy kształt).
- `dblclick` – kończy wielokąt.
- `pointermove` (ruch): podczas przeciągania liczy nowy kształt
  (`translate` albo `dragHandle`) i odświeża; podczas rysowania aktualizuje
  podgląd; w pozostałych przypadkach zmienia kursor.
- `pointerup` (puszczenie): kończy przeciąganie i zapisuje zmianę (jeśli
  kształt naprawdę się zmienił); w trybie rysowania – jeśli mysz odjechała
  od pierwszego punktu – od razu kończy kształt (rysowanie przeciągnięciem).
- `pointercancel` – przerwanie (np. utrata kursora) → `cancel()`.

---

### 4.10. `shapeForm.js` – pola tekstowe kształtu

Moduł: `BioEditor.ShapeForm`. Formularz ma dwa tryby:

- **nic nie zaznaczono** → pola dla **nowego** kształtu i przycisk „Dodaj”,
- **zaznaczono kształt** → jego parametry oraz przyciski „Zastosuj zmiany”,
  „Dodaj jako nowy”, „Nadaj bieżący styl”, „Usuń”.

#### `create(root, handlers)`

`handlers` to funkcje z `main.js`: `onAdd`, `onApply`, `onRestyle`, `onDelete`.
Wewnątrz:

- `buildFields(type, count)` – buduje pola (etykieta + pole liczbowe) na
  podstawie `Shapes.fields` – nowy typ kształtu nie wymaga zmian w HTML. Dla
  krzywej i wielokąta jeden wiersz na punkt: „P₀ x [ ] y [ ]” (klasa
  `point-grid`). Pola są budowane od nowa tylko, gdy zmieni się typ albo liczba
  punktów (klucz `typ:liczba`) – inaczej tylko podmienia wartości.
- `show(view, hint)` – pokazuje formularz dla danego typu i wartości albo
  (gdy `view` = `null`) samą podpowiedź. Wartości wpisane ręcznie dla nowego
  kształtu zostają, dopóki użytkownik nie zmieni typu ani nie zaznaczy obiektu.
  Ustawia tytuł („Nowy: okrąg” / „Zaznaczony: krzywa béziera stopnia 3” /
  „… wielokąt (5 wierzchołki)”) i widoczność przycisków. `view.count` to liczba
  punktów.
- `read()` – odczytuje pola; niepoprawne (puste, nie-liczba) podświetla na
  czerwono i zwraca `null`.
- `submit(apply)` – odczytuje pola i wywołuje `onApply` (zmień zaznaczony)
  albo `onAdd` (dodaj nowy).

Podpięte zdarzenia: kliknięcia przycisków oraz **Enter** w polu
(= zatwierdzenie).

---

### 4.11. `main.js` – serce aplikacji

Ten plik nie wystawia modułu – od razu uruchamia aplikację. Łączy wszystkie
moduły, trzyma stan dokumentu i obsługuje przyciski.

#### Stałe i stan

- `MAX_UNDO = 30` – ile kroków pamięta „Cofnij”.
- `BLANK_SIZE` – rozmiar nowej kanwy (800×600).
- `state` – stan aplikacji:

| Pole | Znaczenie |
|------|-----------|
| `fileName` | nazwa pliku (do nazwy przy zapisie) |
| `original` | obraz zaraz po wczytaniu (nigdy się nie zmienia) |
| `current` | aktualny obraz (warstwa rastrowa) |
| `shapes` | aktualna lista kształtów |
| `undoStack` | poprzednie stany `{ image, shapes }` do cofania |
| `preview` | niezatwierdzony podgląd jasności/kontrastu (albo `null`) |
| `histogram` | ostatnio policzony histogram (żeby nie liczyć go przy każdej zmianie widoku wykresu) |

- `el` – zebrane w jednym miejscu elementy strony (przyciski, suwaki, kanwy).
- `TOOL_HINTS` – teksty podpowiedzi dla każdego narzędzia rysowania.
- `sobelMode` – przełącznik trybu Sobela, `seEditor` – edytor elementu
  strukturyzującego, `morphButtons` – przyciski operacji morfologicznych.
- `binChannel`, `histView`, `histOpsMode`, `toolSelector` – przełączniki
  segmentowe (kanał binaryzacji, widok histogramu, tryb operacji, narzędzie).
- `tabs` – zakładki narzędzi (`UI.createTabs`, zapamiętywane w przeglądarce).
  Przy każdej zmianie zakładki `showWorkspaceFor(zakładka)` decyduje, co widać
  w obszarze roboczym: w zakładce „Klasyfikacja” tabele wyników zamiast obrazu.
- `KeystrokePanel.create(...)` – panel klasyfikacji; dostaje elementy strony
  i funkcję do pisania na pasku statusu.
- `fingerprintPanel`, `regionsPanel` – panele „Odciski” i „Tereny”
  (`FingerprintPanel.create`, `ColorRegionsPanel.create`); dostają
  `getImage` (bieżący obraz), `applyOperation` (operacje na obrazie idą przez
  wspólny schemat z historią) i `setStatus`. `updateControls` woła ich
  `update(czyJestObraz)`.
- `TRANSFORM_HINTS` – podpowiedzi dla trybów Przesuń / Obróć / Skaluj / Punkt.
- `showWorkspaceFor(zakładka)` – w „Klasyfikacji” tabele zamiast obrazu;
  w „Przekształć” włącza narzędzie Zaznacz, tryb z przełącznika i pokazuje
  punkt odniesienia; w pozostałych zakładkach wraca do zwykłego przesuwania.
- `colorPicker`, `drawing`, `shapeForm` – utworzone panele i narzędzia.

#### Funkcje

- **`showDrawingColor(rgb)`** – wywoływana przez panel „Kolor” po każdej
  zmianie koloru; aktualizuje próbkę „Kolor rysowania” w zakładce Kształty.
  Kliknięcie tej próbki przełącza na zakładkę „Kolor”.
- **`currentStyle()`** – styl nowych kształtów: kolor z panelu „Kolor”
  i grubość z pola „Grubość linii” (ograniczona do 1–50).
- **`redrawHistogram()`** – rysuje wykres z zapamiętanego histogramu (np. po
  przełączeniu R/G/B) bez ponownego liczenia.
- **`render({ histogram })`** – najważniejsza funkcja wyświetlania:
  1. bierze podgląd (jeśli jest) albo aktualny obraz,
  2. nakłada kształty (`Shapes.composite`),
  3. jeśli trzeba – liczy histogram, rysuje go i wypisuje zakres wartości,
  4. dorysowuje uchwyty zaznaczenia,
  5. wyświetla wynik na kanwie.
- **`scheduleRender(withHistogram)`** – „odśwież przy najbliższej klatce”.
  Mysz potrafi zgłosić kilkaset ruchów na sekundę, a ekran odświeża się ~60
  razy – ta funkcja łączy wiele próśb w jedno rysowanie.
- **`showImageRange()`** – napis „Zakres w obrazie: R 12–240 · G … · B …”.
- **`updateControls()`** – włącza/wyłącza przyciski zależnie od stanu
  (np. „Cofnij” tylko gdy jest co cofać; operacje tylko gdy jest obraz)
  i pokazuje kanwę albo napis „Otwórz obraz, aby zacząć pracę”.
- **`syncShapeForm()`** – decyduje, co pokazać w formularzu kształtu:
  parametry zaznaczonego, domyślne dla nowego, albo podpowiedź.
- **`showTransformInfo(shape)`, `showPivotFields()`** – opis zaznaczonej
  figury i współrzędne punktu odniesienia w panelu „Przekształć”.
- **`showMatrix(M, opis)`** – wypisuje macierz 3×3 ostatniego przekształcenia
  (z pól albo z myszy).
- **`transformSelected(M, opis)`** – przekształca zaznaczoną figurę macierzą
  (`Shapes.transform`) i zapisuje w historii.
- **`readField(input)`** – liczba z pola (|v| ≤ 100000) albo `null`
  i czerwone pole.
- **`currentPivot()`** – punkt odniesienia; gdy nie ustawiony – środek
  zaznaczonej figury.
- **`autosaveShapes()`** – po każdej zmianie figur zapisuje je (JSON)
  w `localStorage` pod kluczem `bioEditor.shapes`.
- **`loadShapesText(text, źródło)`** – `Shapes.deserialize` + `commitShapes`;
  bez otwartego obrazu najpierw tworzy pustą kanwę zapisanego rozmiaru.
- **`describe(extra)`** – tekst paska statusu: nazwa, rozmiar, liczba kształtów
  i opis ostatniej akcji.
- **`clearPreview()`** – porzuca podgląd jasności/kontrastu i zeruje suwaki.
- **`commit(image, shapes)`** – zapisuje nowy stan dokumentu: obecny stan
  odkłada na stos „Cofnij” (najstarszy usuwa po przekroczeniu 30),
  a nowy obraz i kształty stają się aktualne. Porzuca podgląd.
- **`commitShapes(shapes, selectIndex, label)`** – zapis zmiany kształtów:
  `commit`, zaznaczenie, odświeżenie, status.
- **`replaceSelected(transform, label)`** – podmienia zaznaczony kształt na
  jego zmienioną wersję (np. z nowymi parametrami z formularza).
- **`openDocument(imageData, fileName)`** – nowy dokument (wczytany plik albo
  pusta kanwa): czyści kształty, historię i podgląd, odświeża.
- **`applyOperation(operation, label)`** – wspólny schemat operacji na
  obrazie: mierzy czas, liczy nowy obraz, `commit`, `render`,
  `updateControls`, status „opis: X ms”.
- **`readLevel(input)`** – odczytuje liczbę 0–255 z pola (rozciąganie);
  niepoprawne pole podświetla na czerwono.
- **`readNumber(input, { min, max, integer, odd })`** – ogólny odczyt liczby
  z pola z kontrolą zakresu (opcjonalnie: całkowita, nieparzysta); przy błędzie
  podświetla pole i zwraca `null`.
- **`loadPreset()`** – po wyborze gotowej maski wpisuje ją do pola tekstowego
  (dla Gaussa – liczy ją z rozmiaru i σ), zeruje dzielnik i stałą, ustawia
  opcję wartości bezwzględnej.
- **`showKernelInfo()`** – parsuje maskę z pola; pokazuje jej rozmiar, sumę wag
  i dzielnik albo komunikat błędu. Ręczna edycja maski przełącza listę na
  „Własna maska”.
- **`showThresholdParams()`** – po wyborze metody w zakładce „Metody” buduje
  pola jej parametrów (`UI.createParamFields`) i pokazuje krótki opis wzoru
  (`THRESHOLD_HINTS`).
- **`readWindowSize(input)`** – odczytuje rozmiar okna filtra: liczba
  nieparzysta 3–51; inaczej podświetla pole na czerwono i zwraca `null`.
- **`updateAdjustPreview()`** – po ruchu suwaka jasności/kontrastu liczy
  podgląd (bez zapisywania w historii) i odświeża obraz razem z histogramem.

#### Obsługa przycisków (zdarzenia)

| Element | Co robi |
|---------|---------|
| „Otwórz obraz…” | otwiera okno wyboru pliku; po wyborze `loadImageData` → `openDocument` |
| „Nowa kanwa” | `createBlankImage(800, 600)` → `openDocument` |
| „Zapisz jako PNG” | obraz (lub podgląd) + kształty → `saveImageDataAsPng` |
| suwak „Próg” | aktualizuje liczbę obok suwaka |
| „Zastosuj próg” | `binarize` z wybranym kanałem i progiem |
| „Metoda Otsu” | histogram obrazu → `otsuThreshold` → `binarize`; ustawia suwak na wyznaczony próg |
| „Rozciągnij” | `stretchHistogram` z zakresem z pól „od”/„do” i wybranym trybem |
| „Wyrównaj” | `equalizeHistogram` z wybranym trybem |
| „Negatyw” | `invert` |
| suwaki jasności i kontrastu | `updateAdjustPreview` (podgląd na żywo) |
| „Zastosuj” (jasność) | zapisuje podgląd jako nowy obraz w historii |
| „Wyzeruj” | porzuca podgląd |
| „Spłaszcz kształty” | wtapia kształty w obraz (`composite`), lista kształtów pusta |
| „Cofnij” | zdejmuje ostatni stan ze stosu i przywraca go |
| „Przywróć oryginał” | wraca do obrazu po wczytaniu, bez kształtów (też można cofnąć) |
| lista „Gotowa maska” (Splot) | `loadPreset` – wstawia maskę do pola tekstowego |
| „Zastosuj splot” | `Convolution.convolve` z maską z pola, dzielnikiem, stałą i opcją wartości bezwzględnej |
| „Zastosuj medianę” (Efekty) | `Filters.medianFilter` z maską szer. × wys. |
| „Pikselizuj” | `Filters.pixelate` z blokiem szer. × wys. |
| „Zastosuj” – Kuwahara | `Filters.kuwahara` z oknem z pola |
| „Predator” | `Filters.predator` z rozmiarem piksela i siłą |
| „Binaryzuj” (Metody) | `Thresholding.binarize` wybraną metodą z parametrami z pól; status pokazuje parametry lub wyznaczony próg |
| „Zastosuj” – uśredniający / medianowy | `Filters.meanFilter` / `Filters.medianFilter` z oknem z pola |
| „Zastosuj” – Sobel | `Filters.sobel` w trybie \|G\|, Gx albo Gy |
| „Dylatacja”, „Erozja”, „Otwarcie”, „Zamknięcie” | `Filters.morphology` z elementem z edytora |
| „Skala logarytmiczna” | przerysowuje histogram |
| „Ustaw punkt” / „Środek figury” (Przekształć) | punkt odniesienia z pól / środek zaznaczonej figury |
| „Przesuń” (Przesunięcie o wektor) | `Transform2D.translation(dx, dy)` → `transformSelected` |
| „Obróć” | `Transform2D.rotationAbout(P, kąt)` → `transformSelected` |
| „Skaluj” | `Transform2D.scalingAbout(P, k)` → `transformSelected` |
| „Zapisz (JSON)” | `Shapes.serialize` → pobranie pliku `nazwa_figury.json` |
| „Wczytaj…” (zapis i odczyt figur) | wybór pliku → `loadShapesText` |
| „Przywróć figury z poprzedniej sesji” | tekst z `localStorage` → `loadShapesText` |
| klawisz Enter (podczas rysowania wielokąta) | `finishPending` – zamyka wielokąt |
| klawisz Esc | przerywa rysowanie / odznacza kształt |
| klawisz Delete / Backspace | usuwa zaznaczony kształt |

Skróty klawiszowe są ignorowane, gdy kursor jest w polu tekstowym (żeby
Backspace kasował znaki, a nie kształt).

#### Start aplikacji

Na końcu pliku: ustawienie podpowiedzi narzędzia, narysowanie pustego
histogramu z osią, przygotowanie formularza kształtów i stanu przycisków.

---

### 4.12. `filters.js` – filtry sąsiedztwa i morfologia

Moduł: `BioEditor.Filters`. Grafika, zadanie 2.

**Czym różni się filtr od operacji punktowej?** W operacji punktowej
(np. jasność) nowy piksel zależy tylko od swojej starej wartości – wystarczy
tablica LUT. W **filtrze** nowy piksel zależy od **sąsiedztwa**: okna k × k
pikseli wokół niego (np. 3×3 = piksel + 8 sąsiadów). To kosztowniejsze, więc
każdy filtr ma swój sposób na przyspieszenie.

**Brzeg obrazu.** Piksel w rogu nie ma sąsiadów z lewej i z góry. Brakujących
sąsiadów zastępuje najbliższy piksel brzegowy („powielenie brzegu”) – dzięki
temu okno zawsze ma pełny rozmiar, a brzeg nie ciemnieje.

#### `toGray(src)` i `fromGray(gray, src)`

Pomocnicze: `toGray` liczy obraz szarości (średnia R, G, B) jako tablicę
jednej liczby na piksel; `fromGray` zamienia ją z powrotem na obraz
(R = G = B), przepisując przezroczystość z oryginału.

#### `meanFilter(src, { size })` – filtr uśredniający (wygładzający)

- **Co robi:** każdy piksel zastępuje średnią z okna size × size wokół niego.
  Obraz się rozmywa, a drobny szum „rozpływa się” w otoczeniu.
- **Problem:** liczone wprost to size² dodawań na piksel (dla okna 15×15 – 225).
- **Sztuczka 1 – rozdzielność:** średnia w kwadracie = średnia w pionie ze
  średnich w poziomie. Robimy dwa przebiegi z oknem jednowymiarowym:
  najpierw każdy wiersz, potem każda kolumna.
- **Sztuczka 2 – suma krocząca:** gdy okno przesuwa się o 1 piksel, do sumy
  dodajemy wartość, która weszła, i odejmujemy tę, która wypadła – zamiast
  sumować wszystko od nowa.
- **Koszt:** stały na piksel, niezależny od rozmiaru okna (15×15 liczy się
  tak samo szybko jak 3×3).
- Działa na każdym kanale R, G, B osobno.

#### `windowExtent(n)`

Dla okna o długości n zwraca, ile pól leży przed pikselem (na lewo / w górę),
a ile za nim. Dla n nieparzystego okno jest symetryczne (5 → 2 + piksel + 2),
a dla parzystego przesunięte o pół piksela (4 → 1 + piksel + 2). Dzięki temu
mediana działa z maską o dowolnych wymiarach.

#### `medianFilter(src, { size } | { width, height })` – filtr medianowy

- **Rozmiar maski:** `size` daje okno kwadratowe, a `width` i `height` –
  prostokątne o **dowolnych** wymiarach (1–51, także parzystych). Np. 9×1 usuwa
  zakłócenia tylko w poziomie. Przy parzystej liczbie pól są dwie wartości
  środkowe – bierzemy górną.
- **Co robi:** każdy piksel zastępuje **medianą** z okna – wartością środkową
  po posortowaniu. Np. dla wartości 10, 12, 11, 255, 13 mediana to 12.
- **Po co:** świetnie usuwa szum typu „sól i pieprz” (pojedyncze białe i czarne
  kropki). Skrajna wartość 255 trafia na koniec listy i nie wpływa na wynik,
  podczas gdy średnia by ją „rozsmarowała”. Mediana nie rozmywa też krawędzi.
- **Problem:** sortowanie okna w każdym pikselu jest drogie.
- **Algorytm Huanga:** dla okna trzymamy **histogram** jego wartości
  (256 liczników). Przy przesunięciu okna w prawo zmniejszamy liczniki wartości
  z kolumny, która wypadła, i zwiększamy dla kolumny, która weszła. Medianę
  śledzimy wskaźnikiem `med` oraz licznikiem `lt` – ile wartości w oknie jest
  mniejszych od `med`. Mediana to taka wartość, przed którą jest mniej niż
  połowa elementów, a razem z nią – więcej niż połowa. Po każdym przesunięciu
  wskaźnik przesuwa się tylko o kilka pozycji w górę lub w dół.
- **Koszt:** ok. 2·wysokość okna operacji na piksel zamiast sortowania
  wszystkich wartości okna.

#### `sobel(src, { mode })` – wykrywanie krawędzi

- **Krawędź** to miejsce, gdzie jasność gwałtownie się zmienia. Matematycznie –
  gdzie pochodna (gradient) jest duża.
- Sobel przybliża pochodne dwiema maskami 3×3 (każdy sąsiad mnożony przez wagę,
  wyniki sumowane):

  ```
        Gx                Gy
   -1  0  +1        -1  -2  -1
   -2  0  +2         0   0   0
   -1  0  +1        +1  +2  +1
  ```

  Gx = (prawa kolumna) − (lewa kolumna) → wykrywa krawędzie **pionowe**,
  Gy = (dolny wiersz) − (górny wiersz) → krawędzie **poziome**.
  Waga 2 w środku to lekkie wygładzenie – Sobel jest przez to mniej czuły na szum.
- **Siła krawędzi:** |G| = √(Gx² + Gy²), przycięta do 0–255.
- `mode`: `'magnitude'` – |G|, `'x'` – |Gx|, `'y'` – |Gy|.
- Działa na obrazie szarości; wynik jest szary: czarne tło, jasne krawędzie.

#### `pixelate(src, { blockW, blockH })` – pikselizacja

- **Co robi:** dzieli obraz na prostokątne bloki blockW × blockH (od lewego
  górnego rogu) i każdy blok wypełnia **średnim kolorem** jego pikseli. Obraz
  wygląda jak złożony z dużych kwadratów, jak w starych grach albo przy
  ukrywaniu twarzy.
- **Jak:** dwa przejścia po obrazie. W pierwszym sumujemy R, G, B w każdym bloku
  i liczymy jego piksele. W drugim wpisujemy każdemu pikselowi średnią
  jego bloku. Numer bloku dla piksela to `⌊y / blockH⌋ · liczba_bloków_w_wierszu
  + ⌊x / blockW⌋`.
- Bloki przy prawym i dolnym brzegu mogą być mniejsze – średnia liczy się
  z faktycznej liczby pikseli.
- **Koszt:** stały na piksel, niezależny od rozmiaru bloku.

#### `kuwahara(src, { size })` – filtr Kuwahary

- **Co robi:** wygładza obraz, ale **zachowuje krawędzie** (efekt obrazu
  malowanego farbą olejną). Zwykłe rozmycie rozmazuje krawędź, bo uśrednia piksele
  z obu jej stron. Kuwahara bierze średnią tylko z „jednej strony”.
- **Jak:** okno size × size wokół piksela (size = 2r + 1) dzielimy na 4 nakładające
  się kwadraty (r + 1) × (r + 1): lewy górny, prawy górny, lewy dolny, prawy
  dolny. Każdy zawiera piksel środkowy. Dla każdego kwadratu liczymy średnią
  i **wariancję jasności** (jak bardzo piksele się różnią). Wynik to średni
  kolor kwadratu o **najmniejszej wariancji**, czyli najbardziej jednolitego.
- **Dlaczego zachowuje krawędzie:** kwadrat leżący w poprzek krawędzi zawiera
  piksele jasne i ciemne, więc ma dużą wariancję i nie zostanie wybrany.
  Wygrywa kwadrat leżący w całości po jednej stronie.
- **Szybkość:** pięć **obrazów całkowych** (sumy R, G, B, jasności i kwadratów
  jasności). Sumę dowolnego prostokąta liczymy z 4 odczytów (zob. `localStats`
  w `thresholding.js`), więc koszt nie zależy od rozmiaru okna.

#### `minRgb(src)` – MinRGB

W każdym pikselu zostaje tylko kanał o **najmniejszej** wartości, a pozostałe są
zerowane: (200, 50, 120) → (0, 50, 0). Przy remisie zostają wszystkie
najmniejsze kanały, więc szary piksel się nie zmienia. W GIMP-ie to filtr
„Maximum RGB” w trybie minimum. Efekt: obraz złożony z czystych, ciemnych
barw – czerwonej, zielonej lub niebieskiej.

#### `sobelRgb(src, { amount })`

Operator Sobela (maski jak w `sobel`) policzony **osobno dla każdego kanału**
R, G, B, więc krawędzie zostają kolorowe. Siła krawędzi jest mnożona przez
`amount` i przycinana do 255.

#### `predator(src, { pixelSize, amount })` – filtr Predatora

Efekt „widzenia termowizyjnego” z filmu „Predator” (skrypt z GIMP-a). Trzy
kroki nałożone na siebie w tej kolejności:
1. **pikselizacja** (bloki pixelSize × pixelSize) – upraszcza obraz do dużych plam
   koloru (pixelSize = 1 pomija ten krok),
2. **MinRGB** – plamy dostają czyste barwy (zostaje tylko najsłabszy kanał),
3. **Sobel na każdym kanale** – zostają świecące, kolorowe krawędzie plam na
   czarnym tle, wzmocnione `amount` razy.

Kolejność ma znaczenie: pikselizacja przed Sobelem daje „schodkowe”, grube
kontury, a MinRGB przed Sobelem sprawia, że krawędzie mają czyste kolory.

#### `createStructuringElement(width, height, shape)`

Tworzy **element strukturyzujący** – maskę width × height z polami aktywnymi
(1) i nieaktywnymi (0), zapisaną jako `{ width, height, data }`.
Kształty: `'square'` (wszystkie pola), `'cross'` (środkowy wiersz i kolumna),
`'disk'` (elipsa wpisana w prostokąt), `'empty'` (żadne). Środek elementu
(punkt odniesienia) to pole (⌊w/2⌋, ⌊h/2⌋).

#### `elementOffsets(element)`

Zamienia maskę na listę przesunięć (dx, dy) aktywnych pól względem środka,
np. krzyż 3×3 → (0,−1), (−1,0), (0,0), (1,0), (0,1). Pętla morfologii
przechodzi potem tylko po aktywnych polach.

#### `toBinary(src)` i `binaryToImage(bin, src)`

Morfologia działa na obrazie **binarnym**: obiekt (1) = biały, tło (0) = czarny.
`toBinary` progowo zamienia obraz (średnia ≥ 128 → obiekt). Obraz już
zbinaryzowany przechodzi bez zmian. `binaryToImage` zamienia wynik z powrotem
na obraz 0/255.

#### `morph(bin, W, H, offsets, isDilation)` – rdzeń dylatacji i erozji

- **Dylatacja (A ⊕ B):** piksel staje się obiektem, jeśli element przyłożony
  w tym miejscu trafia w **choć jeden** piksel obiektu.
  Efekt: obiekty się **rozrastają**, małe dziury i przerwy się zamykają.
  Wzór: wynik(p) = max po b ∈ B z A(p − b).
- **Erozja (A ⊖ B):** piksel zostaje obiektem tylko, jeśli element przyłożony
  w tym miejscu mieści się **cały** w obiekcie.
  Efekt: obiekty się **kurczą**, drobne elementy i szum znikają.
  Wzór: wynik(p) = min po b ∈ B z A(p + b).
- **Odbicie elementu** (p − b w dylatacji) ma znaczenie tylko dla elementów
  niesymetrycznych. Np. element z jednym polem po prawej stronie środka
  przesuwa przy dylatacji obiekt o 1 piksel w prawo. Tak wynika z definicji
  A ⊕ B = { a + b }.
- **Wcześniejsze wyjście:** dylatacja przerywa pętlę po pierwszym trafionym
  pikselu obiektu, erozja – po pierwszym pikselu tła.
- Piksele spoza obrazu są pomijane.

#### `morphology(src, { operation, element })`

Operacja na obrazie: zamiana na binarny → `morph` → obraz 0/255.
- `'dilate'` – dylatacja, `'erode'` – erozja,
- `'open'` – **otwarcie** = erozja, potem dylatacja: usuwa drobny szum, a duże
  obiekty zostawia prawie bez zmian,
- `'close'` – **zamknięcie** = dylatacja, potem erozja: zamyka małe dziury
  i przerwy w obiektach.

---

### 4.13. `thresholding.js` – zaawansowana binaryzacja

Moduł: `BioEditor.Thresholding`. Biometria, zadanie 3.

Wszystkie metody działają na obrazie szarości (średnia kanałów). Wynik: biały,
gdy wartość piksela ≥ próg T, inaczej czarny.

**Dwie rodziny metod:**
- **globalne** – jeden próg dla całego obrazu (tu: Kapur; wcześniej Otsu),
- **lokalne** – osobny próg dla każdego piksela, liczony z jego otoczenia
  (okna w × w). Radzą sobie z **nierównym oświetleniem**, np. cieniem na
  zdjęciu kartki: tam ta sama „biel” papieru ma w różnych miejscach inną
  wartość, więc jeden próg nie wystarczy.

#### `toGray`, `grayHistogram`, `applyThreshold`

Pomocnicze: obraz szarości, jego histogram oraz zamiana na obraz binarny
według funkcji progu `threshold(p)` (p – numer piksela).

#### `localStats(gray, W, H, size)` – lokalna średnia i odchylenie

Większość metod lokalnych potrzebuje dla każdego piksela **średniej m**
i **odchylenia standardowego s** (jak bardzo wartości w oknie różnią się
od średniej) w oknie wokół niego.

- **Obraz całkowy (integral image):** tablica, w której pole (x, y) zawiera
  sumę **wszystkich** pikseli w prostokącie od lewego górnego rogu do (x, y).
  Sumę **dowolnego** prostokąta liczymy wtedy z 4 odczytów:
  `S = I(dół-prawo) − I(góra-prawo) − I(dół-lewo) + I(góra-lewo)`.
  Rysunkowo: duży prostokąt minus pas u góry, minus pas po lewej, plus róg,
  który odjęliśmy dwa razy.
- Robimy dwa obrazy całkowe: z wartości v i z kwadratów v². Wtedy:
  - średnia `m = S / n` (n – liczba pikseli w oknie),
  - wariancja `σ² = S² / n − m²` (średnia kwadratów minus kwadrat średniej),
  - odchylenie `s = √σ²`.
- **Koszt:** stały na piksel, niezależnie od rozmiaru okna (okno 151×151
  liczy się tak samo szybko jak 3×3).
- Przy brzegu okno jest przycinane do obrazu.

#### `extreme1D(...)` i `localExtreme(gray, W, H, size, isMax)` – min/max w oknie

Bernsen potrzebuje najmniejszej i największej wartości w oknie.
- **Rozdzielność:** maksimum w kwadracie = maksimum w kolumnach z maksimów
  w wierszach.
- **Monotoniczna kolejka:** idąc wzdłuż wiersza, trzymamy listę kandydatów
  na maksimum w kolejności malejącej. Nowa wartość usuwa z końca listy
  wszystkie mniejsze od siebie – one nigdy już nie będą maksimum, bo nowa
  jest większa i dłużej zostanie w oknie. Z początku listy usuwamy indeksy,
  które wypadły z okna. Maksimum to zawsze pierwszy element listy.
- Każdy piksel raz wchodzi do listy i raz z niej wychodzi → koszt stały na piksel.

#### `niblack` – T = m + k·s

Próg to lokalna średnia przesunięta o k odchyleń standardowych. Typowo
k = −0,2: próg trochę niższy od średniej, więc ciemny tekst na jasnym tle
zostaje czarny. **Wada:** w jednolitym tle (s ≈ 0) próg ≈ średnia, więc
każdy drobny szum tła daje czarne plamki.

#### `sauvola` – T = m·(1 + k·(s/R − 1))

Poprawka Niblacka dla dokumentów; R = 128 (największe możliwe odchylenie dla
obrazu 8-bitowego). W gładkim tle s jest małe, nawias jest ujemny, więc próg
spada wyraźnie **poniżej** średniej → tło zostaje białe, szum znika. Przy
tekście (s duże) próg rośnie w stronę średniej. Typowo k = 0,5.

#### `phansalkar` – T = m·(1 + p·e^(−q·m) + k·(s/R − 1))

Rozwinięcie Sauvoli dla obrazów o **niskim kontraście** (np. zdjęcia
mikroskopowe komórek). Liczone na wartościach znormalizowanych do 0–1
(R = 0,5). Dodatkowy składnik p·e^(−q·m) jest duży, gdy m jest małe – podnosi
próg w **ciemnych** obszarach, gdzie Sauvola gubi obiekty.
Domyślnie p = 2, q = 10, k = 0,25.

#### `bernsen` – próg z lokalnego kontrastu

- W oknie: zmin, zmax; kontrast C = zmax − zmin; środek T = (zmin + zmax)/2.
- Jeśli C ≥ L (okno zawiera krawędź), próg piksela = T.
- Jeśli C < L (okno jednolite – sam obiekt albo samo tło), cały piksel trafia
  do jednej klasy: biały, gdy środek ≥ próg globalny, inaczej czarny.

#### `kapurThreshold(hist)` – Kapur (entropia)

- Próg t dzieli histogram na dwie klasy: tło [0..t] i obiekt [t+1..255].
- Każdą klasę traktujemy jak osobny rozkład prawdopodobieństwa i liczymy
  jego **entropię** – miarę „nieprzewidywalności” (ile informacji niesie):
  `H = −Σ (p_i / P) · ln(p_i / P)`, gdzie p_i = (liczba pikseli o wartości i)/N,
  a P = łączne prawdopodobieństwo klasy.
- Kapur wybiera t, dla którego **H_tła + H_obiektu jest największa**.
- Przekształcenie `H = ln P − (Σ p_i ln p_i) / P` pozwala liczyć entropie
  z sum narastających – wystarcza jedna pętla po 256 wartościach.
- Zwraca t + 1 – ta sama konwencja co Otsu („biały, gdy v ≥ próg”).

#### `compensatedOtsu` – własny algorytm „Otsu z kompensacją oświetlenia”

- **Problem:** Otsu (jeden próg) zawodzi przy nierównym oświetleniu. Metody
  lokalne radzą sobie z oświetleniem, ale „wydrążają” duże obiekty – wnętrze
  obiektu większego niż okno wygląda dla nich jak jednolite tło.
- **Pomysł:** najpierw usunąć z obrazu oświetlenie, potem użyć jednego progu:
  1. B(x, y) – średnia w **dużym** oknie (61×61) – szacunek oświetlenia,
  2. G – średnia jasność całego obrazu,
  3. obraz wyrównany: `v' = v − β·(B − G)` – miejsca jaśniejsze od przeciętnej
     przyciemniamy, ciemniejsze rozjaśniamy,
  4. T = Otsu(histogram v'); piksel biały, gdy v' ≥ T.
- β < 1 (domyślnie 0,8) zostawia część lokalnego kontrastu, więc duży ciemny
  obiekt (który też obniża B) nie zostaje „wyrównany” do koloru tła.
- Na obrazach testowych: 100% poprawnych pikseli zarówno przy silnym gradiencie
  oświetlenia, jak i przy dużym ciemnym obiekcie (Niblack: 87% i 62%).

#### `METHODS` i `binarize(src, method, params)`

- `METHODS` – **rejestr metod**: dla każdej nazwa w interfejsie i lista
  parametrów (`{ key, label, min, max, step, value }`). Interfejs buduje
  z niej pola (`UI.createParamFields`), więc dodanie metody nie wymaga zmian
  w HTML.
- `binarize` – wykonuje wybraną metodę i zwraca `{ image, info }`, gdzie `info`
  to tekst na pasek statusu (wyznaczony próg albo użyte parametry). Rozmiar
  okna zaokrągla do liczby nieparzystej (okno musi mieć środek).

---

### 4.14. `structuringElementEditor.js` – edytor elementu strukturyzującego

Moduł: `BioEditor.StructuringElementEditor`. Panel w zakładce „Morfologia”.

#### `create(root)`

- Pola **szer.** i **wys.** (1–31) ustalają rozmiar elementu; po zmianie element
  jest tworzony od nowa w ostatnio wybranym kształcie.
- Przyciski **Kwadrat / Krzyż / Koło / Pusty** wczytują gotowy kształt
  (`Filters.createStructuringElement`).
- **Siatka pól** (zwykłe elementy `<div>` w układzie CSS grid): kliknięcie
  przełącza pole, a przeciąganie „maluje” kolejne pola tą samą wartością
  (włącz albo wyłącz – zależnie od pierwszego klikniętego pola). Podczas
  przeciągania `setPointerCapture` kieruje zdarzenia do siatki, a pole pod
  kursorem znajduje `document.elementFromPoint`.
- Pole środkowe (punkt odniesienia) ma białą ramkę; pod siatką widać rozmiar
  i liczbę aktywnych pól.
- Rozmiar pól dopasowuje się, żeby siatka zmieściła się w panelu.
- Zwraca obiekt z polem `element` – **kopią** aktualnego elementu, przekazywaną
  do `Filters.morphology`.

---

### 4.15. `convolution.js` – filtry splotowe

Moduł: `BioEditor.Convolution`. Biometria, zadanie 4.

**Splot (konwolucja)** to najogólniejszy filtr liniowy. Każdy piksel wyniku jest
**ważoną sumą** sąsiadów, a wagi zapisane są w małej tabeli – **masce** (jądrze,
ang. *kernel*):

```
wynik(x, y) = Σ_i Σ_j  K(i, j) · I(x − i, y − j)  /  dzielnik  +  stała
```

(i, j) przebiega pola maski liczone od jej środka. Ten sam kod daje zupełnie
różne filtry – zmieniają się tylko liczby w masce:

| Maska | Wagi | Efekt |
|-------|------|-------|
| uśredniająca | wszystkie 1 | rozmycie |
| Gaussa | „dzwon”: duże w środku, małe na brzegach | łagodne, naturalne rozmycie |
| Prewitt, Sobel | ujemne z jednej strony, dodatnie z drugiej (suma 0) | krawędzie pionowe / poziome |
| Laplasjan | duży ujemny środek, dodatnie otoczenie (suma 0) | krawędzie we wszystkich kierunkach |
| wyostrzanie | duży dodatni środek, ujemne otoczenie (suma 1) | ostrzejsze szczegóły |

**Dlaczego „x − i”, a nie „x + i”?** To odwrócenie maski odróżnia splot od
**korelacji**. Dla masek symetrycznych (Gauss, Laplasjan) wynik jest taki sam,
a dla Sobela i Prewitta zmienia się tylko znak. Przy włączonej wartości
bezwzględnej nie ma więc różnicy.

**Maski o sumie 0** (detektory krawędzi) dają w jednolitych obszarach 0 (czerń),
a na krawędziach wartości dodatnie albo ujemne, zależnie od kierunku zmiany.
Dlatego dla nich włączamy **wartość bezwzględną**: obie strony krawędzi są
wtedy jasne. Można też zamiast tego dodać **stałą** 128, żeby zero wyglądało
jak szarość.

#### `makeKernel(rows)` i `kernelSum(kernel)`

`makeKernel` zamienia tablicę wierszy (np. `[[0,1,0],[1,-4,1],[0,1,0]]`) na obiekt
`{ width, height, data }`. `kernelSum` liczy sumę wag – domyślny dzielnik. Dzięki
niemu rozmycie nie zmienia średniej jasności obrazu.

#### `convolve(src, { kernel, divisor, offset, absolute })` – splot

- **Dzielnik:** domyślnie suma wag; gdy suma wynosi 0 (detektory krawędzi) – 1.
- **Optymalizacja 1:** najpierw zbieramy listę **niezerowych** wag z ich
  przesunięciem. Laplasjan „+” 3×3 kosztuje wtedy 5 mnożeń na piksel zamiast 9.
- **Optymalizacja 2:** dla pikseli, wokół których cała maska mieści się
  w obrazie, nie sprawdzamy granic. Przycinanie współrzędnych jest tylko przy
  brzegu, gdzie brakującego sąsiada zastępuje najbliższy piksel brzegowy.
- Działa na kanałach R, G, B osobno. Wynik jest automatycznie przycinany do
  0–255 przez `Uint8ClampedArray`.
- **Maska może być dowolna:** prostokątna i parzysta też. Jej środek to pole
  (⌊(w−1)/2⌋, ⌊(h−1)/2⌋).
- **Koszt:** W·H·(liczba niezerowych wag). Duże maski są więc wolniejsze –
  Gauss 15×15 to 225 mnożeń na piksel.

#### `gaussianKernel(size, sigma)`

Maska Gaussa: `G(x, y) = e^(−(x² + y²) / (2σ²))`, gdzie (x, y) to odległość od
środka. σ (sigma) decyduje, jak szybko wagi maleją, czyli jak mocne jest
rozmycie. Stałą normalizującą pomijamy, bo i tak dzielimy przez sumę wag.
Rozsądny rozmiar maski to ok. 6σ – dalej wagi są praktycznie zerowe. Wagi
zaokrąglamy do 4 miejsc po przecinku, żeby były czytelne w polu tekstowym.

#### `PRESETS` (stała)

Gotowe maski z nazwą do listy: uśredniająca, Gauss, Prewitt X i Y, Sobel X i Y,
Laplasjan dla 4- i 8-sąsiedztwa, Laplasjan Gaussa (LoG) 5×5, wyostrzanie,
płaskorzeźba. Detektory krawędzi mają `absolute: true`, a Gauss `gaussian: true`
(interfejs pokazuje wtedy pola rozmiaru i σ).

#### `formatKernel(rows)` i `parseKernel(text)`

Zamiana maski na tekst i z powrotem. W tekście wiersze są w osobnych liniach,
a wagi rozdziela się spacjami, przecinkami lub średnikami; ułamki można wpisać
jako `1/16`. `parseKernel` sprawdza, czy wszystkie wiersze mają tyle samo wag
i czy maska nie przekracza 51×51. Zwraca `{ kernel }` albo `{ error }`
z opisem po polsku, np. „Wiersz 2 ma 1 wag, a pierwszy 2.”.
---

### 4.16. `keystroke.js` – próbki i wektory cech

Moduł: `BioEditor.Keystroke`. Biometria, zadanie 5 (Keystroke Dynamics –
rozpoznawanie osoby po sposobie pisania na klawiaturze).

**Dane.** Jedna **próbka** = jeden plik = jedno przepisanie tekstu przez jednego
użytkownika. Każdy wiersz pliku to **pomiar**: klawisz, czas wciśnięcia
(liczony od wciśnięcia poprzedniego klawisza – to **flight time**, czas
„przelotu” palca) i czas puszczenia (liczony od wciśnięcia bieżącego – to
**dwell time**, czas trzymania klawisza).

#### `parseSample(text)` – wczytanie próbki

- Zamienia tekst pliku na listę `{ key, flight, dwell }`.
- **Separator** wykrywa sam: średnik, tabulator, przecinek – ten, który występuje
  w większości wierszy; jeśli żaden, dzieli po spacjach.
- **Dwie ostatnie kolumny** to liczby, a wszystko przed nimi to klawisz. Dzięki
  temu klawiszem może być nawet przecinek albo spacja.
- Wiersze, w których ostatnie kolumny nie są liczbami (np. nagłówek), pomija.
- Nazwy klawiszy ujednolica (`normalizeKey`): małe litery, „Space” i „ ” → `space`.

#### `labelFromPath(path, rule)` – kto napisał próbkę

Etykieta (użytkownik) z nazwy pliku, według reguły wybranej w panelu:
`'folder'` – nazwa folderu (`user01/proba3.txt` → `user01`), `'prefix'` – początek
nazwy do `_`, `-`, `.` (`user01_3.txt` → `user01`), `'letters'` – nazwa bez końcowego
numeru (`anna12.txt` → `anna`).

#### `copiedFlightKeys(samples)` – wykrywanie artefaktu w danych

Sprawdza, czy dla któregoś klawisza flight time nie jest prawdziwym pomiarem,
tylko **kopią** wartości z poprzedniego wiersza. W zbiorze z CEZ tak jest dla
spacji: `O, 301, 62` → `Space, 301, 964` w 100% przypadków. Gdyby zrobić z tego
cechę, „flight spacji” mierzyłby w rzeczywistości poprzednią literę – podwójnie
i w złym miejscu. Kryterium: klawisz wystąpił ≥ 20 razy i w ≥ 90% przypadków
jego flight = flight poprzednika. Prawdziwe pomiary trafiają w tę samą liczbę
milisekund tylko sporadycznie. Takie klawisze nie dostają cech flight,
a `buildFeatures` zwraca ich listę w `ignoredFlight`.

#### `FEATURE_SETS` – zestawy cech

Cztery zestawy, każdy kolejny dokłada jeden rodzaj cech – porównanie wyników
pokazuje, co naprawdę pomaga:

| Zestaw | Cechy |
|--------|-------|
| `dwell` | średni dwell każdej litery (standard z treści zadania) |
| `dwellFlight` | + średni flight do każdej litery |
| `digraphs` | + średni flight dla najczęstszych **digrafów** (par liter, np. „a→l”) – czas dojścia do litery zależy od tego, skąd przychodzi palec |
| `full` | mediany zamiast średnich + zmienność dwell liter + tempo globalne (mediany, rozrzut, udział długich przerw) |

#### `buildFeatures(samples, { set, minShare, maxFlight, digraphs, standardize })`

Zamienia próbki na **wektory cech** (tablice liczb tej samej długości –
klasyfikator porównuje tylko takie). Kroki:
1. **Wybór liter:** tylko te, które występują w co najmniej połowie próbek
   (`minShare = 0,5`) – rzadkie litery dawałyby głównie braki danych.
2. **Statystyka** czasów dla każdej litery (średnia albo mediana). Flight dłuższy
   niż `maxFlight` = 1500 ms to przerwa / zamyślenie, a nie cecha pisania –
   pomijamy go.
3. **Braki** (litery nie było w próbce) – wstawiamy średnią tej cechy z całego
   zbioru, czyli wartość „neutralną”, która nie przybliża próbki do nikogo.
4. **Standaryzacja (z-score):** każda cecha → (x − średnia) / odchylenie. Bez
   tego cechy w setkach milisekund (flight) przytłoczyłyby w odległości cechy
   w dziesiątkach (dwell, odchylenia).

Kroki 3–4 używają statystyk całego zbioru, ale **bez etykiet** – nie wiedzą,
kto jest kim, więc nie zdradzają odpowiedzi w teście leave-one-out.

Zwraca `{ vectors, names }` – wektory i nazwy cech (np. `dwell(a)`, `flight(a→l)`).

---

### 4.17. `classifiers.js` – metryki, klasyfikatory, leave-one-out

Moduł: `BioEditor.Classifiers`.

#### `METRICS` – metryki odległości

Metryka mówi, jak bardzo dwa wektory cech się różnią (0 = identyczne).
Dla a = (0, 0, 0), b = (3, 4, 0):

| Metryka | Wzór | Wynik | Charakter |
|---------|------|-------|-----------|
| Euklidesowa | √Σ (aᵢ − bᵢ)² | 5 | odległość „w linii prostej” |
| Manhattan | Σ \|aᵢ − bᵢ\| | 7 | suma różnic; mniej czuła na jedną dużą różnicę |
| Czebyszewa | max \|aᵢ − bᵢ\| | 4 | liczy się tylko największa różnica |
| Minkowskiego (p = 3) | (Σ \|aᵢ − bᵢ\|³)^(1/3) | 4,50 | uogólnienie: p = 1 Manhattan, p = 2 Euklides |
| kosinusowa | 1 − cos(kąt) | – | porównuje „kształt” profilu, nie skalę (ktoś pisze wolniej, ale z tymi samymi proporcjami) |
| Bray-Curtis | Σ \|aᵢ − bᵢ\| / Σ (aᵢ + bᵢ) | – | różnica względna, wynik 0–1 |
| Canberra | Σ \|aᵢ − bᵢ\| / (\|aᵢ\| + \|bᵢ\|) | – | każda cecha waży tyle samo |
| Hamminga | liczba cech różniących się o > 0,5σ | 2 | „ile cech się nie zgadza” |

Bray-Curtis i Canberra zakładają wartości nieujemne, więc dostają cechy
przeskalowane do [0, 1] (`metricVectors`, skalowanie min-max), a nie
standaryzowane (te bywają ujemne).

#### `distanceMatrix` / `metricDistanceMatrix` – macierz odległości

Tablica N × N z odległościami między wszystkimi parami próbek. Liczona **raz**
na metrykę i potem używana przez wszystkie wartości k i klasyfikatory – to
najdroższa część (N² · liczba cech), więc nie warto jej powtarzać.

#### `looKnn(D, labels, ks, { weighted })` – k-NN z leave-one-out

- **k-NN:** próbkę testową przypisujemy do użytkownika, który najczęściej
  występuje wśród jej **k najbliższych** próbek.
- **Remis** (np. k = 2: jeden głos na Annę, jeden na Piotra): wygrywa klasa,
  której przedstawiciel jest bliżej.
- **weighted:** głos sąsiada ma wagę 1 / odległość – bliższy sąsiad waży więcej.
- **Leave-one-out:** każda próbka po kolei jest testowa, reszta treningowa.
  Sąsiadów sortujemy raz na próbkę, a potem liczymy głosy dla wszystkich k
  naraz – dlatego cała tabela k = 1…15 kosztuje niewiele więcej niż jedno k.
- Zwraca skuteczność (0–1) dla każdego k.

#### `naiveBayesPredict` i `looNaiveBayes` – Naive Bayes

- **Twierdzenie Bayesa:** P(użytkownik | cechy) ∝ P(użytkownik) · P(cechy | użytkownik).
  Wybieramy użytkownika z największym prawdopodobieństwem.
- **„Naiwne” założenie:** cechy są od siebie niezależne, więc
  P(cechy | użytkownik) = iloczyn rozkładów normalnych (Gaussa) każdej cechy.
  Każdy rozkład ma średnią μ i wariancję σ² z próbek treningowych tego
  użytkownika.
- **Różnica względem k-NN:** Bayes „wie”, które cechy są u danej osoby stałe
  (mała wariancja) – różnica w takiej cesze bardzo obniża prawdopodobieństwo.
  Różnica w cesze, która u tej osoby i tak się waha, prawie nic nie zmienia.
- **Logarytmy:** mnożenie wielu małych prawdopodobieństw dałoby liczby zbyt małe
  dla komputera, więc sumujemy ich logarytmy.
- **Kurczenie wariancji:** użytkownik z 1–2 próbkami miałby wariancję ≈ 0
  i absurdalnie pewne wyniki. Wariancję klasy mieszamy więc z wariancją całego
  zbioru: σ² = (Σ (x − μ)² + λ · σ²_global) / (n + λ).
- **„Dla k najbliższych sąsiadów”** (treść zadania): Bayesa trenujemy tylko na
  k najbliższych próbkach (wg metryki) – lokalny Naive Bayes. `k = 'all'` –
  klasyczny Bayes na całym zbiorze (metryka nie ma wtedy znaczenia).

#### `kMeans(points, m)` i `looCentroid(vectors, labels, metric, m)` – dodatkowy klasyfikator

- **k-Means** dzieli punkty na m grup: start z m punktów jako środków →
  przypisanie każdego punktu do najbliższego środka → środek = średnia jego
  punktów → powtarzanie, aż nic się nie zmienia.
- **Najbliższy centroid:** próbki każdego użytkownika streszczamy m środkami
  (m = 1 → po prostu średni wektor użytkownika), a próbkę testową przypisujemy
  do użytkownika z najbliższym środkiem. Szybkie i odporne na pojedyncze
  nietypowe próbki.

#### `buildTree`, `treePredict`, `looTree` – drzewo decyzyjne (dodatkowy klasyfikator)

- Drzewo zadaje pytania typu „czy cecha j ≤ próg?” i schodzi w lewo lub w prawo,
  aż do liścia z odpowiedzią (użytkownikiem).
- **Budowa (CART):** w każdym węźle sprawdzamy wszystkie cechy i progi i wybieramy
  pytanie, które najlepiej rozdziela użytkowników – najmniejszy **współczynnik
  Giniego** w gałęziach (Gini = 1 − Σ p²; 0 = w gałęzi tylko jedna osoba).
  Rekurencyjnie, aż gałąź jest „czysta” albo osiągniemy maksymalną głębokość.
- **Uwaga:** przy płytkim drzewie liście zawierają kilka osób i LOO potrafi dać
  wynik gorszy niż losowanie. Po usunięciu próbki testowej jej osoba ma w liściu
  o jedną próbkę mniej i przegrywa głosowanie. Dlatego domyślna głębokość to 20.

---

### 4.18. `keystrokePanel.js` – interfejs klasyfikacji

Moduł: `BioEditor.KeystrokePanel`. Panel w zakładce „Klasyfikacja” i tabele
wyników w obszarze roboczym.

#### `create(el, { setStatus })`

- **Wczytywanie:** „Wczytaj folder…” (`<input webkitdirectory>` – przeglądarka
  pozwala wybrać cały folder; ścieżki plików są w `webkitRelativePath`) albo
  „Wczytaj pliki…” (zaznaczenie wielu plików). Tekst plików czyta `file.text()`.
- **Reguła etykiety ustawia się sama (`guessRule()`):** dla każdej reguły liczy,
  ilu użytkowników ma co najmniej 2 próbki (tylko takich da się rozpoznać w LOO),
  i wybiera regułę z największą liczbą. Zbiór z CEZ (`#01_1.txt` w jednym
  folderze) → „początek nazwy pliku” (14 użytkowników), podfoldery na użytkowników
  → „nazwa folderu”. Można ją zmienić ręcznie.
- **`showSummary()`** – liczba próbek, użytkowników i pomiarów po wczytaniu.
  Gdy przycisk testów jest wyłączony (mniej niż 3 próbki albo 1 użytkownik),
  dopisuje powód i podpowiedź, którą regułę etykiety wybrać;
  ostrzega, gdy użytkownik ma tylko jedną próbkę (nie da się go rozpoznać w LOO)
  i gdy reguła etykiety jest zła (np. każdy plik to „inny użytkownik”).
- **`run()`** – dla każdego wybranego zestawu cech (z uwagą o pominiętym
  skopiowanym flight, jeśli wystąpił) i każdej metryki: macierz
  odległości → k-NN dla wszystkich k → Naive Bayes dla k ≥ 2 → najbliższy
  centroid. Do tego Naive Bayes na całym zbiorze i drzewo decyzyjne. Na końcu
  karta z najlepszą kombinacją i wpis na pasku statusu.
- **Responsywność:** między metrykami `await yieldToBrowser()` (setTimeout 0)
  oddaje na chwilę sterowanie przeglądarce, żeby odświeżył się napis z postępem
  i strona nie „zamarzła”.
- **`table(...)`** – tabela metryka × k; kolor komórki zależy od skuteczności
  (zmienna CSS `--level`, „mapa ciepła”), najlepsza komórka ma żółtą ramkę.
  Teksty wstawiane przez `textContent` – nazwy plików nie mogą „wstrzyknąć” HTML.

---

### 4.19. `skeleton.js` – szkieletyzacja

Moduł: `BioEditor.Skeleton`. Biometria, zadanie 6. Bez DOM.

**Co to jest szkielet?** Linia środkowa obiektu o grubości **1 piksela**,
zachowująca jego kształt i spójność (jeden obiekt → jeden szkielet, bez
przerw). Z grubych linii papilarnych zostają cienkie linie, na których łatwo
policzyć zakończenia i rozwidlenia.

**Wspólna idea algorytmów:** wielokrotnie „obieramy” obiekt z pikseli
brzegowych, ale tylko takich, których usunięcie (a) nie przerwie obiektu,
(b) nie skróci końca linii. Pętla kończy się, gdy w całym przebiegu nic nie
usunięto. Algorytmy różnią się tylko regułą „czy wolno usunąć ten piksel”.

Dane: `Uint8Array` o długości W·H, 1 = obiekt, 0 = tło. Funkcje zwracają
**nową** tablicę. Sąsiedzi piksela P1:

```
P9 P2 P3
P8 P1 P4
P7 P6 P5
```

#### `neighbours(b, W, H, x, y)`

Zwraca `[P2, P3, …, P9]` – sąsiadów od góry zgodnie z ruchem wskazówek zegara.
Poza obrazem = tło. Używa jej też Crossing Number.

#### `zhangSuen(bin, W, H)` – Zhang-Suen (1984)

Algorytm **równoległy**: w jednym podkroku najpierw zbieramy wszystkie piksele
do usunięcia, a dopiero potem je zerujemy (decyzje zapadają na tym samym
„zdjęciu” obrazu). Piksel usuwamy, gdy:
- `2 ≤ B ≤ 6` – B to liczba sąsiadów-obiektów (B = 1 to koniec linii –
  zostawiamy; B > 6 – piksel jest wewnątrz obiektu),
- `A = 1` – A to liczba przejść 0 → 1 przy obchodzeniu P2…P9…P2; A = 1
  znaczy, że sąsiedzi tworzą jeden spójny łuk, więc usunięcie P1 niczego nie
  rozspójni,
- podkrok 1: `P2·P4·P6 = 0` i `P4·P6·P8 = 0` (zdejmujemy brzeg
  południowo-wschodni), podkrok 2: `P2·P4·P8 = 0` i `P2·P6·P8 = 0`
  (północno-zachodni).

Dwa podkroki o „przeciwnych” warunkach sprawiają, że obiekt cienieje z obu
stron po równo i szkielet leży pośrodku.

#### `guoHall(bin, W, H)` – Guo-Hall (1989)

Też równoległy i dwupodkrokowy, ale z innym warunkiem, który daje cieńsze
linie po skosie (Zhang-Suen zostawia czasem „schodki” grubości 2):
- `C(P1) = 1` – liczba 8-spójnych składowych wśród sąsiadów (nie rozspójnimy),
- `2 ≤ N ≤ 3`, gdzie `N = min(N1, N2)` liczone z par sąsiadów – P1 leży na
  brzegu i nie jest końcem linii,
- `m = 0`, gdzie m to warunek kierunku zależny od podkroku.

#### `k3m(bin, W, H)` – K3M (Saeed i in., 2010) – algorytm dodatkowy

Algorytm **sekwencyjny** oparty na tablicach. Każdy piksel ma **wagę
sąsiedztwa** – sumę potęg dwójki za sąsiadów-obiekty:

```
128   1   2
 64   ·   4
 32  16   8
```

Waga (0–255) jednoznacznie opisuje układ sąsiadów, więc „czy wolno usunąć”
to odczyt z gotowej listy wag (LUT). Jedna iteracja:
- faza 0: zaznacz piksele brzegowe (waga w liście A0),
- fazy 1–5: kolejno usuwaj brzegowe piksele mające 3, 3–4, 3–5, 3–6, 3–7
  sąsiadów ułożonych w ciągły łuk (listy A1…A5); usuwanie od razu zmienia
  obraz (sekwencyjnie), dlatego sprawdzamy wagę na bieżąco,
- powtarzaj, dopóki coś się zmienia; na końcu faza A1pix ścienia miejsca
  o grubości 2 do 1 piksela.

#### `zhangWang(bin, W, H)` – Zhang-Wang (1988) – algorytm dodatkowy

Modyfikacja równoległego algorytmu Rutovitza: **jeden** krok na iterację
(Zhang-Suen ma dwa). Piksel usuwamy, gdy `2 ≤ B ≤ 6`, `A = 1` (jak w Zhang-Suen) oraz:
- `P2·P4·P8 = 0` lub `A(P2) ≠ 1`,
- `P2·P4·P6 = 0` lub `A(P4) ≠ 1`.

`A(P2)` i `A(P4)` liczy funkcja `transitions` dla sąsiada z góry i z prawej –
okno ma więc 4×4 piksele. Dzięki temu z dwóch pikseli linii grubości 2 znika
tylko jeden, choć oba „wyglądają” na brzegowe. Uzupełnienie (nasze):
`isolatedBlock` – z samotnego bloku 2×2 zostaje lewy górny piksel (bez tego
kwadrat o parzystym boku znikał cały).

#### `kmm(bin, W, H)` – KMM (Saeed i in., 2001) – algorytm dodatkowy

Poprzednik K3M, **sekwencyjny**, z tymi samymi wagami sąsiedztwa (`k3mWeight`).
Jedna iteracja:
1. etykieta 2 – piksel stykający się z tłem bokiem; 3 – tylko narożnikiem,
2. etykieta 4 – piksel konturu z 2, 3 lub 4 sąsiadami w ciągłym łuku
   (tablica `KMM_STICKING` – budowana w kodzie: ciągi 2–4 bitów w 8 obrotach),
3. usuń piksele 4, potem 2, potem 3 – każdy tylko, gdy jego **bieżąca** waga
   jest w „tablicy wycięć” `KMM_DELETION`.

Powtarzamy, dopóki coś się usuwa. Sprawdzenie wagi przy pikselach 4 to nasze
uzupełnienie (bez niego blok 2×2 znikał cały).

#### `ALGORITHMS`, `skeletonize(bin, W, H, algorytm)`

Rejestr algorytmów (`zhangSuen`, `zhangWang`, `guoHall`, `kmm`, `k3m` z nazwą do listy w panelu)
i funkcja wybierająca algorytm po nazwie.

**Złożoność:** każda iteracja to przejście po całym obrazie, a iteracji jest
tyle, ile wynosi połowa grubości najgrubszej linii (dla odcisku – kilka).
Odcisk 256×320: 16–75 ms.

---

### 4.20. `fingerprint.js` – minucje i porównanie odcisków

Moduł: `BioEditor.Fingerprint`. Biometria, zadanie 6. Bez DOM.

**Minucje** to charakterystyczne punkty linii papilarnych: zakończenie linii
i rozwidlenie. Ich położenie i kierunek są cechą, po której porównuje się
odciski.

#### `TYPES` – typy minucji

| Typ | CN | Znacznik |
|-----|----|----------|
| `ending` – zakończenie | 1 | czerwone kółko |
| `bifurcation` – rozwidlenie | 3 | błękitny kwadrat |
| `crossing` – skrzyżowanie | ≥ 4 | żółty |
| `point` – punkt (kropka, wysepka) | 0 | fioletowy |

#### Przygotowanie obrazu

- `toGray(src)` – szarość `(R+G+B)/3` (wspólna definicja kanału „średnia”).
- `smooth(gray, W, H, r)` – filtr uśredniający (2r+1)×(2r+1) sumą kroczącą
  (najpierw wiersze, potem kolumny; koszt nie zależy od r). Szum skanera daje
  po binaryzacji „wyspy” i „dziury”, a z nich fałszywe minucje.
- `binarize(gray, W, H, { method, window, k })` – linie papilarne są
  **ciemne**, więc obiekt (1) to piksele ciemniejsze od progu. Domyślnie
  Sauvola (próg lokalny z `Thresholding.localStats` – obraz całkowy), bo
  odcisk ma nierówny docisk; opcjonalnie Otsu albo „obraz już binarny”.
- `roiMask(gray, W, H)` – **maska odcisku**: dzieli obraz na bloki 16×16 i za
  odcisk uznaje bloki z dużym odchyleniem jasności (są tam linie); tło jest
  jednolite. Próg dopasowuje się do szumu: odchylenie najspokojniejszych
  bloków (10. percentyl) to poziom szumu tła, a blok odcisku musi mieć 1,5 raza
  więcej – ale nie więcej niż połowę odchylenia bloków z liniami (90. percentyl;
  na wypadek odcisku bez tła) i nie mniej niż 12. Ze stałym progiem 12 szum
  skanera ≥ 13 sprawiał, że tło „udawało” odcisk. Maska jest zwężana o 1 blok,
  bo na brzegu odcisku linie „urywają się” sztucznie i dawałyby fałszywe
  zakończenia.
- `orientationField(gray, W, H, okno = 17)` – **pole kierunków** linii.
  Gradient Sobela (gx, gy) jest prostopadły do linii, ale po dwóch stronach
  linii ma przeciwne zwroty – zwykła średnia by się wyzerowała. Dlatego
  uśredniamy **tensor struktury** `Gxx = Σgx², Gyy = Σgy², Gxy = Σgx·gy`
  (iloczyny nie zależą od zwrotu) i liczymy
  `θ = ½·atan2(2·Gxy, Gxx − Gyy) + 90°` (mod 180°). Sumy w oknach – trzy
  obrazy całkowe, koszt O(W·H).

#### `crossingNumber(skel, W, H, x, y)` – algorytm Crossing Number

```
CN = ½ · Σ_{i=1..8} |Pᵢ − Pᵢ₊₁|,   P₉ = P₁
```

Obchodzimy 8 sąsiadów dookoła i liczymy zmiany 0 ↔ 1. Każda gałąź szkieletu
wychodząca z piksela daje dwie zmiany (wejście i wyjście), więc **CN = liczba
gałęzi**: 0 – samotny punkt, 1 – zakończenie, 2 – zwykły punkt linii,
3 – rozwidlenie, ≥ 4 – skrzyżowanie. Działa tylko na szkielecie (grubość 1),
dlatego szkieletyzacja jest potrzebna.

#### `extractMinutiae(skel, W, H, { mask, margin, minDistance, types, orientation })`

1. CN dla każdego piksela szkieletu wewnątrz maski i z dala od brzegu obrazu.
2. **Filtrowanie fałszywych minucji:** pary bliżej niż `minDistance` (6 px)
   usuwamy obie. To typowe artefakty: krótka „ostroga” przy linii
   (zakończenie + rozwidlenie), przerwa w linii (dwa zakończenia naprzeciw
   siebie), mostek między liniami (dwa rozwidlenia).
3. Kąt minucji = kierunek linii z pola kierunków.

Zwraca listę `{ x, y, type, angle }`.

#### `analyze(src, opcje)` – cały potok

szarość → wygładzenie → binaryzacja → szkielet → maska → pole kierunków →
minucje → liczby minucji każdego typu (`counts`). Zwraca wszystkie etapy
(`gray, binary, skeleton, mask, minutiae, counts, W, H`), żeby panel mógł
pokazać np. sam szkielet.

#### `match(A, B, opcje)` – porównanie dwóch odcisków

Drugi obraz tego samego palca jest **przesunięty i obrócony**, więc nie można
porównać minucji po współrzędnych.

1. **Głosowanie (uogólniona transformata Hougha).** Dla każdej pary minucji
   tego samego typu (a z A, b z B) zakładamy, że to ten sam punkt. Wtedy obrót
   `Δθ = θb − θa`, a przesunięcie `t = b − R(Δθ)·a`. Każda para „głosuje” na
   swoje (Δθ, tx, ty) w siatce przedziałów (10°, 8 px). Prawdziwe
   przekształcenie dostaje najwięcej głosów, bo zgadza się na nie wiele par,
   a pary przypadkowe rozkładają głosy po całej siatce. Kierunek linii jest
   znany modulo 180°, więc każda para głosuje na dwie hipotezy: Δθ i Δθ + 180°.
2. **Parowanie.** Minucje A przekształcamy zwycięskim (Δθ, t) i łączymy
   z najbliższą wolną minucją B tego samego typu, jeśli jest bliżej niż 12 px,
   a kierunki różnią się o mniej niż 22,5°.
3. **Wynik:** `podobieństwo = pary / średnia liczba minucji A i B`;
   ≥ 0,35 → ten sam palec.

Złożoność: głosowanie O(|A|·|B|), dla ~50–100 minucji to ułamki milisekundy.

#### `visualize(src, result)` i `binaryToImage(bin, W, H)`

`visualize` – rozjaśniony oryginał, szkielet na ciemnoszaro i kolorowe
znaczniki minucji z kreską kierunku, rysowane własną rasteryzacją (`Raster`).
`binaryToImage` – szkielet / obraz binarny jako czarne linie na białym tle.

---

### 4.21. `fingerprintPanel.js` – panel „Odciski”

Moduł: `BioEditor.FingerprintPanel`.

#### `create(el, { getImage, applyOperation, setStatus })`

- **Ustawienia:** binaryzacja (Sauvola / Otsu / obraz już binarny),
  wygładzenie, algorytm szkieletyzacji, minimalna odległość minucji,
  pola wyboru typów minucji i próg podobieństwa (`options()` zbiera je
  w obiekt opcji).
- **„Szkieletyzuj”** – `applyOperation`: obraz zamienia się na szkielet
  (czarne linie); można cofnąć.
- **„Wykryj minucje”** – `applyOperation`: obraz z zaznaczonymi minucjami;
  pod spodem tabela liczby minucji każdego typu dla odcisku A.
- **„Wczytaj odcisk B…”** – drugi obraz wczytany do pamięci panelu (nie
  zastępuje obrazu w edytorze); podgląd B z minucjami w małej kanwie.
- **„Porównaj A z B”** – `analyze` dla obu, `match`, tabela liczby minucji
  A i B obok siebie, werdykt ✔ / ✘, podobieństwo w %, liczba par i wykryty obrót.
- `update(hasImage)` – włącza / wyłącza przyciski zależnie od tego, czy jest
  obraz A i odcisk B.

Tabele budowane są przez `document.createElement` + `textContent` (bez
wstawiania HTML).

---

### 4.22. `transform2d.js` – macierze we współrzędnych jednorodnych

Moduł: `BioEditor.Transform2D`. Grafika, zadanie 4. Bez DOM.

**Po co trzecia współrzędna?** Obrót i skalowanie to mnożenie przez macierz
2×2, ale przesunięcie (`x + tx`) już nie – to dodawanie. Jeśli punkt (x, y)
zapiszemy jako `[x, y, 1]`, to przesunięcie też staje się mnożeniem przez
macierz 3×3:

```
⎡x'⎤   ⎡1 0 tx⎤ ⎡x⎤
⎢y'⎥ = ⎢0 1 ty⎥ ⎢y⎥   →  x' = x + tx,  y' = y + ty
⎣1 ⎦   ⎣0 0 1 ⎦ ⎣1⎦
```

Wtedy **każde złożenie** przekształceń to jedna macierz (iloczyn). Macierz
trzymamy jako tablicę 9 liczb wierszami `[a, b, c, d, e, f, 0, 0, 1]`
(w C# byłoby to jak `double[9]` albo `Matrix3x2` z `System.Numerics`).

| Funkcja | Co zwraca |
|---------|-----------|
| `identity()` | macierz jednostkowa |
| `translation(tx, ty)` | przesunięcie |
| `rotation(θ)` | obrót wokół (0, 0); oś y ekranu rośnie w dół, więc dodatni kąt obraca zgodnie z ruchem wskazówek zegara |
| `scaling(sx, sy = sx)` | skalowanie wokół (0, 0) |
| `multiply(A, B)` | A · B (najpierw działa B) |
| `compose(M1, M2, …)` | M1 · M2 · … (działa od prawej) |
| `about(px, py, M)` | `T(P) · M · T(−P)` – przekształcenie względem punktu P |
| `rotationAbout`, `scalingAbout` | obrót / skala względem punktu |
| `apply(M, {x, y})` | przekształcony punkt |
| `hasRotation(M)` | czy macierz obraca (prostokąt przestaje być osiowy) |
| `lengthScale(M)` | `√|det M|` – o ile zmieniają się długości (promień okręgu) |

**Obrót wokół punktu P** czytamy od prawej: przesuń P do początku układu,
obróć, przesuń z powrotem. Przykład: obrót o 90° wokół (636, 256) daje
macierz `[0 −1 892; 1 0 −380; 0 0 1]`.

---

### 4.23. `colorRegions.js` i `colorRegionsPanel.js` – udział koloru w obrazie

Moduły: `BioEditor.ColorRegions` (bez DOM) i `BioEditor.ColorRegionsPanel`.
Grafika, zadanie 5.

#### `PRESETS` – gotowe warianty

| Klucz | Co liczy | Warunek |
|-------|----------|---------|
| `green` | tereny zielone (domyślny) | H 65°–170°, S ≥ 15%, V ≥ 10% |
| `greenExg` | zieleń wskaźnikiem ExG | ExG > 0,1 |
| `water` | woda | H 180°–250° |
| `red` | czerwień | H 340°–20° (przez 0°) |
| `yellow` | żółty | H 40°–65° |
| `bright` | jasna zabudowa | S ≤ 20%, V ≥ 75% |

#### `analyze(src, p)` – klasyfikacja pikseli

- **Wejście:** obraz i parametry: `method` (`'hsv'` albo `'exg'`), zakresy
  `hMin, hMax, sMin, sMax, vMin, vMax`, próg `exg`, `smoothing` (promień
  wygładzenia).
- **Wyjście:** `{ count, total, percent, mask }` – liczba pikseli w klasie,
  liczba pikseli obrazu (bez całkowicie przezroczystych), procent i maska.
- **Dlaczego HSV:** w RGB ciemna i jasna zieleń to zupełnie różne liczby,
  a w HSV kolor opisuje jedna liczba – odcień H (kąt na kole barw). Nasycenie
  S odrzuca szarości (asfalt, beton), w których odcień nic nie znaczy,
  a jasność V – czarne cienie.
- **ExG** = `(2G − R − B) / (R + G + B)` – wskaźnik roślinności liczony na
  współrzędnych chromatycznych (niezależnych od jasności).
- **Zakres przez 0°:** gdy `hMin > hMax` (np. 340°–20°), warunek to
  `H ≥ hMin lub H ≤ hMax`.
- **Wydajność:** jedna pętla; najpierw tanie testy V i S (max, min), a odcień
  liczony tylko dla pikseli, które je przeszły. Wygładzenie (`Filters.meanFilter`,
  suma krocząca) usuwa szum matrycy, przez który szary piksel przypadkowo
  dostaje „zielony” odcień. 12 Mpx ≈ 0,2 s bez wygładzenia.

#### `visualize(src, mask)`

Piksele z klasy w oryginalnym kolorze, reszta szara i przyciemniona – od razu
widać, co zostało policzone.

#### Panel „Tereny” (`ColorRegionsPanel.create(el, { getImage, applyOperation, setStatus })`)

- lista wariantów (`loadPreset` wpisuje ich zakresy do pól) i „Własne
  ustawienia (HSV)”; ręczna zmiana pola przełącza listę na tę pozycję,
- metoda HSV / ExG (`showFields` pokazuje właściwe pola), pasek odcieni
  jako ściąga do wpisywania zakresu H,
- **„Oblicz”** – `analyze` i duży wynik w % + liczba pikseli i czas,
- **„Pokaż na obrazie”** – `applyOperation` z `visualize` (można cofnąć);
  wynik w panelu też się odświeża.

---

## 5. Scenariusze: co się dzieje po kliknięciu

### 5.1. Wczytanie zdjęcia

1. Klik „Otwórz obraz…” → `main.js` programowo klika ukryte pole wyboru pliku.
2. Użytkownik wybiera plik → zdarzenie `change`.
3. `ImageIO.loadImageData(file)` dekoduje plik i zwraca piksele.
4. `openDocument`: `original` = `current` = wczytany obraz, brak kształtów,
   pusta historia.
5. `render()`: kopia obrazu → `Histogram.compute` → wykres → kanwa.
6. `updateControls()` włącza przyciski; pasek statusu: „zdjecie • 512×512 px”.

### 5.2. Binaryzacja metodą Otsu

1. Wybór kanału (np. „Średnia”) i klik „Metoda Otsu”.
2. `applyOperation` uruchamia stoper.
3. `Histogram.compute(current)` → histogram średniej.
4. `otsuThreshold` sprawdza wszystkie progi 0–255 i wybiera najlepszy, np. 117.
5. `binarize(current, { channel: 'avg', threshold: 117 })` → nowy obraz.
6. `commit`: stary obraz na stos „Cofnij”, nowy jako aktualny.
7. `render` + `updateControls`; status: „binaryzacja Otsu (avg, wyznaczony
   próg 117): 9.3 ms”; suwak progu przesuwa się na 117.

### 5.3. Rysowanie linii myszą

1. Wybór narzędzia „Linia” → `drawing.setTool('line')`, kursor-krzyżyk,
   formularz pokazuje pola nowej linii.
2. Pierwsze kliknięcie → `pending` = punkt, `preview` = linia o długości 0.
3. Ruch myszy → `preview` = linia od `pending` do kursora → `scheduleRender`
   (płynny podgląd).
4. Drugie kliknięcie → `finishShape`: `Shapes.fromPoints('line', ...)`
   z kolorem z panelu „Kolor” → nowa lista kształtów → `main.js`
   `commitShapes` → linia zaznaczona, formularz pokazuje jej współrzędne.
5. `render` → `composite` → `Raster.drawLine` (Bresenham) maluje piksele.

### 5.4. Przesunięcie i zmiana rozmiaru okręgu

1. Narzędzie „Zaznacz”, wciśnięcie myszy na obrysie okręgu →
   `hitTest` = prawda → zaznaczenie i `drag = { kind: 'move', ... }`.
2. Ruch → `Shapes.translate(origin, dx, dy)` → podgląd.
3. Puszczenie → zapis zmiany w historii.
4. Wciśnięcie na kwadraciku po prawej (`e`) → `drag = { kind: 'handle' }`.
5. Ruch → `Shapes.dragHandle` → promień = odległość kursora od środka.

### 5.5. Wybór koloru w CMYK

1. Przełącznik „CMYK” → widać pola C, M, Y, K.
2. Wpisanie M = 100 → `setCmyk` → `cmykToRgb` → np. przy C = Y = K = 0 wychodzi RGB(255, 0, 255).
3. `update()` odświeża panel: próbka, „Wybrany (CMYK)”, „Po konwersji (RGB)”,
   HEX, gradienty na suwakach, położenie znacznika w kwadracie.
4. Następny rysowany kształt dostaje ten kolor (`currentStyle()`).

### 5.6. Suwak jasności

1. Przesunięcie suwaka → `updateAdjustPreview` → `state.preview` =
   `adjustBrightnessContrast(current, ...)`.
2. `scheduleRender(true)` → na ekranie i w histogramie widać podgląd;
   historia się nie zmienia.
3. „Zastosuj” → podgląd staje się nowym obrazem (`applyOperation`);
   „Wyzeruj” albo dowolna inna operacja → podgląd znika.

### 5.7. Cofnij

1. Klik „Cofnij” → zdjęcie ostatniego `{ image, shapes }` ze stosu.
2. Przywrócenie obrazu i kształtów, zdjęcie zaznaczenia, `render`.

---

### 5.8. Filtr medianowy

1. Zakładka „Filtry”, okno 3, klik „Zastosuj” przy filtrze medianowym.
2. `readWindowSize` sprawdza, że 3 jest nieparzyste i w zakresie.
3. `applyOperation` → `Filters.medianFilter(current, { size: 3 })`: dla każdego
   kanału i wiersza budowany jest histogram pierwszego okna, a potem okno
   przesuwa się w prawo z aktualizacją histogramu i wskaźnika mediany.
4. `commit` + `render`; status: „filtr medianowy 3×3: 35 ms”.

### 5.9. Dylatacja własnym elementem

1. Zakładka „Morfologia”: szer. 7, wys. 3, klik „Krzyż”, potem przeciągnięcie
   myszą po górnym wierszu siatki (pola się włączają).
2. Klik „Dylatacja” → `seEditor.element` (kopia maski) →
   `Filters.morphology(current, { operation: 'dilate', element })`.
3. Obraz jest zamieniany na binarny, maska na listę przesunięć, a każdy piksel
   staje się biały, jeśli któreś przesunięcie trafia w biały piksel.
4. Wynik w historii (można cofnąć); status: „dylatacja (element 7×3)”.

### 5.10. Binaryzacja Sauvoli

1. Zakładka „Metody”, wybór „Sauvola” → `showThresholdParams` buduje pola:
   okno 15, k 0,5, R 128.
2. Klik „Binaryzuj” → `read()` sprawdza pola → `Thresholding.binarize`:
   obraz szarości → obrazy całkowe → m i s dla każdego piksela →
   T = m·(1 + k·(s/R − 1)) → biały, gdy v ≥ T.
3. Status: „Sauvola (lokalna) (window=15, k=0.5, R=128): 33 ms”.

### 5.11. Splot z maską Laplasjanu

1. Zakładka „Splot”, z listy „Laplasjan (8-sąsiedztwo)” → `loadPreset` wpisuje
   maskę `1 1 1 / 1 -8 1 / 1 1 1` i zaznacza „Wartość bezwzględna”.
   Pod polem: „Maska 3×3, suma wag 0, dzielnik auto = 1”.
2. „Zastosuj splot” → `parseKernel` → `Convolution.convolve`: dla każdego piksela
   suma (8 sąsiadów − 8 × środek), wartość bezwzględna.
3. Jednolite obszary dają 0 (czerń), krawędzie są jasne.

### 5.12. Filtr Predatora

1. Zakładka „Efekty”, piksel 4, siła 2, klik „Predator”.
2. `Filters.predator` → `pixelate` (bloki 4×4) → `minRgb` → `sobelRgb` × 2.
3. Wynik: kolorowe, „schodkowe” kontury na czarnym tle; status:
   „filtr Predatora (piksel 4, siła 2): 44 ms”.

### 5.13. Klasyfikacja leave-one-out

1. Zakładka „Klasyfikacja” → obszar roboczy pokazuje widok wyników zamiast obrazu.
2. „Wczytaj folder…” → wybór folderu z podfolderami użytkowników →
   `parseSample` dla każdego pliku → podsumowanie: „Próbek: 96, użytkowników: 12…”.
3. „Uruchom testy leave-one-out” → dla zestawu cech `buildFeatures` → dla każdej
   z 8 metryk: macierz odległości → `looKnn` (k = 1…15) → `looNaiveBayes` →
   `looCentroid`; potem Naive Bayes na całym zbiorze i drzewo.
4. Tabele z wynikami i karta „Najlepszy wynik: …% – k-NN, k = …, metryka …,
   cechy: …”.

### 5.14. Porównanie dwóch odcisków palca

1. Otwórz obraz odcisku (A) → zakładka „Odciski”.
2. „Wykryj minucje” → `Fingerprint.analyze` (szarość → wygładzenie →
   Sauvola → szkielet → maska → pole kierunków → Crossing Number) →
   `visualize` → obraz z kolorowymi znacznikami, tabela liczby minucji.
3. „Wczytaj odcisk B…” → drugi obraz w podglądzie panelu.
4. „Porównaj A z B” → `analyze` dla A i B → `match` (głosowanie na obrót
   i przesunięcie, parowanie) → tabela A | B, werdykt „✔ ten sam palec”
   i podobieństwo, np. 72%.

### 5.15. Krzywa Béziera stopnia 3 myszą i jej edycja

1. Zakładka „Kształty” → „Bézier”, stopień 3.
2. Cztery kliknięcia → po każdym `addPoint`; podgląd pokazuje łamaną
   kontrolną i krzywą do kursora. Czwarte kliknięcie → `finishPending` →
   `Shapes.fromPointList('bezier', …)` → `commitShapes`.
3. Narzędzie „Zaznacz” → klik w krzywą → uchwyty P₀…P₃ i pola tekstowe.
4. Przeciąganie uchwytu → przy każdym ruchu `dragHandle` + `scheduleRender`
   (jedno przerysowanie na klatkę) → krzywa zmienia się na żywo.

### 5.16. Obrót wielokąta wokół punktu

1. Narysuj wielokąt (kliknięcia, zamknięcie Enterem lub klikiem w pierwszy
   wierzchołek) → zakładka „Przekształć”.
2. Tryb „Punkt” → klik na obrazie ustawia punkt odniesienia (różowy znacznik,
   współrzędne w polach) – albo wpisz x, y i „Ustaw punkt”.
3. Tryb „Obróć” → chwyć krawędź figury i obracaj; `dragTransform` liczy kąt
   i macierz `T(P)·R(θ)·T(−P)`; po puszczeniu macierz widać w panelu.
4. Albo wpisz kąt 45 → „Obróć” → `transformSelected(rotationAbout(...))`.

### 5.17. Procent terenów zielonych

1. Otwórz zdjęcie lotnicze → zakładka „Tereny”, wariant „Tereny zielone (HSV)”.
2. „Oblicz” → `ColorRegions.analyze` (wygładzenie 3×3, potem jedna pętla po
   pikselach) → „37,52% · 98 345 z 262 144 pikseli · 12 ms”.
3. „Pokaż na obrazie” → zieleń w kolorze, reszta przyciemniona (można cofnąć).

## 6. Słowniczek pojęć

| Pojęcie | Wyjaśnienie |
|---------|-------------|
| **Szkieletyzacja** | Ścienianie obiektu do linii o grubości 1 piksela z zachowaniem kształtu i spójności. |
| **Minucja** | Charakterystyczny punkt linii papilarnych: zakończenie, rozwidlenie… |
| **Crossing Number (CN)** | Połowa liczby zmian 0↔1 wokół piksela szkieletu = liczba wychodzących gałęzi. |
| **Pole kierunków** | Kierunek linii papilarnych w każdym miejscu obrazu (z tensora struktury). |
| **Transformata Hougha (uogólniona)** | Szukanie parametrów (tu: obrót i przesunięcie) przez głosowanie wielu par punktów. |
| **Krzywa Béziera** | Gładka krzywa wyznaczona przez punkty kontrolne; stopień = liczba punktów − 1. |
| **Algorytm de Casteljau** | Liczenie punktu krzywej Béziera przez wielokrotne dzielenie odcinków w proporcji t. |
| **Współrzędne jednorodne** | Zapis punktu (x, y) jako [x, y, 1] – wtedy przesunięcie też jest mnożeniem macierzy. |
| **Punkt odniesienia (pivot)** | Punkt, wokół którego obracamy lub względem którego skalujemy figurę. |
| **Serializacja** | Zapis obiektów (tu: figur) do tekstu / pliku i odczyt z powrotem. |
| **HSV** | Odcień (kąt 0–360°), nasycenie, jasność – wygodne do wybierania „wszystkich odcieni zieleni”. |
| **ExG (Excess Green)** | Wskaźnik roślinności 2g − r − b na współrzędnych chromatycznych. |
| **Keystroke Dynamics** | Rozpoznawanie osoby po rytmie pisania na klawiaturze. |
| **Dwell / flight time** | Czas trzymania klawisza / czas od wciśnięcia poprzedniego klawisza. |
| **Digraf** | Para kolejnych klawiszy, np. „a→l”. |
| **Wektor cech** | Tablica liczb opisująca próbkę; klasyfikator porównuje wektory. |
| **Standaryzacja (z-score)** | (x − średnia) / odchylenie – sprowadza cechy do wspólnej skali. |
| **Metryka odległości** | Sposób liczenia, jak bardzo różnią się dwa wektory. |
| **k-NN** | Klasyfikacja głosowaniem k najbliższych próbek. |
| **Naive Bayes** | Klasyfikator probabilistyczny zakładający niezależność cech. |
| **Leave-one-out** | Test: każda próbka po kolei testowa, reszta treningowa. |
| **Centroid** | Średni wektor grupy próbek. |
| **Drzewo decyzyjne** | Klasyfikator zadający kolejne pytania „cecha ≤ próg?”. |
| **Splot (konwolucja)** | Filtr liniowy: piksel = ważona suma sąsiadów, wagi w masce. |
| **Maska (jądro, kernel)** | Mała tabela wag używana w splocie. |
| **Rozmycie Gaussa** | Splot z maską o wagach w kształcie „dzwonu” (rozkład normalny). |
| **Laplasjan** | Maska przybliżająca drugą pochodną – wykrywa krawędzie we wszystkich kierunkach. |
| **Pikselizacja** | Zastąpienie bloków pikseli ich średnim kolorem. |
| **Filtr Kuwahary** | Wygładzanie zachowujące krawędzie: średnia z najbardziej jednolitego z 4 kwadratów. |
| **Wariancja** | Średni kwadrat odchylenia od średniej – miara zróżnicowania wartości. |
| **MinRGB** | Pozostawienie w pikselu tylko kanału o najmniejszej wartości. |
| **Filtr (sąsiedztwa)** | Przekształcenie, w którym nowy piksel zależy od okna pikseli wokół niego. |
| **Okno** | Kwadrat k × k pikseli wokół przetwarzanego piksela (k nieparzyste, żeby miał środek). |
| **Mediana** | Wartość środkowa po posortowaniu. |
| **Gradient / krawędź** | Szybkość zmiany jasności; krawędź to miejsce dużego gradientu. |
| **Morfologia** | Operacje na kształtach w obrazie binarnym za pomocą elementu strukturyzującego. |
| **Element strukturyzujący** | Mała maska (np. krzyż 3×3) przykładana do każdego piksela w dylatacji/erozji. |
| **Dylatacja / erozja** | Rozrastanie / kurczenie obiektów (białych). |
| **Otwarcie / zamknięcie** | Erozja+dylatacja (usuwa drobny szum) / dylatacja+erozja (zamyka dziury). |
| **Binaryzacja lokalna** | Osobny próg dla każdego piksela, liczony z jego okna. |
| **Odchylenie standardowe** | Miara rozrzutu wartości wokół średniej. |
| **Obraz całkowy** | Tablica sum narastających – suma dowolnego prostokąta z 4 odczytów. |
| **Entropia** | Miara nieprzewidywalności rozkładu; podstawa metody Kapura. |
| **Zakładka** | Przycisk w pionowym pasku po lewej; pokazuje jeden panel narzędzi. |
| **Zmienna CSS** | Nazwana wartość w stylach, np. `--accent: #4f8cff`; zmiana w jednym miejscu zmienia kolor w całej aplikacji. |
| **Piksel** | Najmniejszy punkt obrazu; ma kolor zapisany jako R, G, B (+ A). |
| **Kanał** | Jedna składowa koloru dla wszystkich pikseli (np. kanał R = same wartości czerwieni). |
| **Bufor** | Tablica w pamięci z liczbami pikseli. |
| **Kanwa (canvas)** | Element strony, na którym wyświetlamy piksele. |
| **Histogram** | Ile pikseli ma każdą z wartości 0–255. |
| **Binaryzacja** | Zamiana obrazu na dwa kolory: czarny i biały, według progu. |
| **Próg** | Wartość graniczna: powyżej (lub równo) – biały, poniżej – czarny. |
| **Metoda Otsu** | Automatyczny wybór progu, który najlepiej rozdziela ciemne i jasne piksele. |
| **Rozciąganie histogramu** | Liniowe przeskalowanie zakresu wartości obrazu na zadany zakres – poprawia kontrast. |
| **Wyrównanie histogramu** | Przekształcenie, po którym wartości są rozłożone możliwie równomiernie (na podstawie dystrybuanty). |
| **Dystrybuanta (CDF)** | Dla wartości v: ile pikseli ma wartość ≤ v. |
| **LUT** | Tabela 256 gotowych wyników – „dla wartości v wynik to lut[v]”. |
| **Operacja punktowa** | Przekształcenie, w którym nowy piksel zależy tylko od jego starej wartości. |
| **Rasteryzacja** | Zamiana opisu geometrycznego (linia, okrąg) na konkretne piksele. |
| **Algorytm Bresenhama** | Rysowanie odcinka tylko na liczbach całkowitych. |
| **Algorytm midpoint** | Rysowanie okręgu z decyzją na podstawie punktu środkowego i symetrii 8-krotnej. |
| **Uchwyt** | Kwadracik na kształcie, za który chwyta się myszą, żeby zmienić kształt. |
| **Hit-test** | Sprawdzenie, czy kliknięcie trafiło w obiekt. |
| **RGB / CMYK / HSV** | Sposoby opisu koloru: światło / farba / odcień-nasycenie-jasność. |
| **Stos Cofnij** | Lista poprzednich stanów; „Cofnij” zdejmuje ostatni. |
| **Podgląd (preview)** | Wynik pokazany na ekranie, ale jeszcze niezapisany w historii. |
| **Zdarzenie** | Sygnał od przeglądarki, że coś się stało (klik, ruch myszy, klawisz). |
| **Moduł** | Plik JS wystawiający zestaw funkcji pod jedną nazwą w `BioEditor`. |

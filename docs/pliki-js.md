# Pliki JavaScript – podsumowanie

Krótki przegląd: co jest w którym pliku i do czego służy.
Szczegółowy opis każdej funkcji (także dla osób, które nie znają JS):
[przewodnik-po-kodzie.md](przewodnik-po-kodzie.md).

## Jak pliki są ze sobą połączone

Każdy plik dopisuje swój moduł do jednego wspólnego obiektu `window.BioEditor`
(np. `BioEditor.Histogram`, `BioEditor.Shapes`). Pliki są wczytywane w `index.html`
po kolei, a na końcu `main.js` bierze z `BioEditor` wszystkie moduły i łączy je
z przyciskami w interfejsie.

```
index.html
  ├─ imageIO.js          ─┐
  ├─ imageProcessing.js   │  algorytmy i dane – nic nie wiedzą o przyciskach
  ├─ histogram.js         │
  ├─ filters.js           │
  ├─ thresholding.js      │
  ├─ convolution.js       │
  ├─ keystroke.js         │
  ├─ classifiers.js       │
  ├─ skeleton.js          │
  ├─ fingerprint.js       │
  ├─ colorRegions.js      │
  ├─ colorSpaces.js       │
  ├─ raster.js            │
  ├─ transform2d.js       │
  ├─ shapes.js           ─┘
  ├─ ui.js               ─┐
  ├─ colorPicker.js       │  elementy interfejsu (panele, mysz)
  ├─ drawingTool.js       │
  ├─ shapeForm.js         │
  ├─ structuringElementEditor.js │
  ├─ keystrokePanel.js   │
  ├─ fingerprintPanel.js │
  ├─ colorRegionsPanel.js─┘
  └─ main.js             ←  „klej”: stan aplikacji + obsługa przycisków
```

## Tabela plików

| Plik | Moduł | Przedmiot / zadanie | Do czego służy |
|------|-------|---------------------|----------------|
| `imageIO.js` | `BioEditor.ImageIO` | Biometria 1 | Wczytanie pliku obrazu, wyświetlenie na kanwie, zapis do PNG, pusta biała kanwa. |
| `imageProcessing.js` | `BioEditor.ImageProcessing` | Biometria 1, 2 | Algorytmy na pikselach: binaryzacja, tablice LUT, rozciąganie i wyrównanie histogramu, próg Otsu, jasność/kontrast, negatyw. |
| `histogram.js` | `BioEditor.Histogram` | Biometria 1, 2 | Liczenie histogramów (R, G, B, średnia) i ręczne rysowanie wykresu na kanwie (kolory wykresu z motywu CSS). |
| `filters.js` | `BioEditor.Filters` | Grafika 2, Biometria 4 | Filtry sąsiedztwa: uśredniający, medianowy (maska dowolnego rozmiaru), Sobel, pikselizacja, Kuwahara, MinRGB, Predator; morfologia: dylatacja, erozja, otwarcie, zamknięcie; tworzenie elementu strukturyzującego. |
| `convolution.js` | `BioEditor.Convolution` | Biometria 4 | Splot z dowolną maską; gotowe maski (Gauss, Prewitt, Sobel, Laplasjany, wyostrzanie, płaskorzeźba); maska Gaussa z rozmiaru i σ; zamiana maski na tekst i z powrotem. |
| `thresholding.js` | `BioEditor.Thresholding` | Biometria 3 | Zaawansowana binaryzacja: Kapur (entropia), Niblack, Sauvola, Phansalkar, Bernsen i własna „Otsu z kompensacją oświetlenia”; rejestr metod z parametrami. |
| `keystroke.js` | `BioEditor.Keystroke` | Biometria 5 | Keystroke Dynamics: wczytanie próbek (pomiary klawisz / flight / dwell), etykiety użytkowników z nazw plików, 4 zestawy wektorów cech. |
| `classifiers.js` | `BioEditor.Classifiers` | Biometria 5 | 8 metryk odległości, k-NN, Naive Bayes (lokalny na k sąsiadach i globalny), najbliższy centroid (k-Means), drzewo decyzyjne, testy leave-one-out. |
| `skeleton.js` | `BioEditor.Skeleton` | Biometria 6 | Szkieletyzacja obrazu binarnego: Zhang-Suen, Zhang-Wang, Guo-Hall, KMM, K3M; sąsiedzi P2…P9 piksela. |
| `fingerprint.js` | `BioEditor.Fingerprint` | Biometria 6 | Potok odcisku palca: wygładzenie, binaryzacja, szkielet, maska odcisku, pole kierunków, Crossing Number (typy minucji), filtrowanie, porównanie dwóch odcisków (głosowanie Hougha), podświetlenie minucji. |
| `colorRegions.js` | `BioEditor.ColorRegions` | Grafika 5 | Udział koloru w obrazie (tereny zielone i inne): klasyfikacja pikseli w HSV lub wskaźnikiem ExG, gotowe warianty, wizualizacja. |
| `transform2d.js` | `BioEditor.Transform2D` | Grafika 4 | Macierze 3×3 we współrzędnych jednorodnych: przesunięcie, obrót, skalowanie, złożenie, przekształcenie względem punktu. |
| `colorSpaces.js` | `BioEditor.ColorSpaces` | Grafika 1b | Przeliczanie kolorów: RGB ↔ CMYK, RGB ↔ HSV, RGB → HEX. |
| `raster.js` | `BioEditor.Raster` | Grafika 1a | Rysowanie pikseli: linia (Bresenham), okrąg (midpoint), prostokąt, wypełniony prostokąt. |
| `shapes.js` | `BioEditor.Shapes` | Grafika 1a, 3, 4 | Kształty jako obiekty z parametrami (linia, prostokąt, okrąg, krzywa Béziera dowolnego stopnia, wielokąt): tworzenie, uchwyty, trafienie myszą, przekształcenie macierzą, nakładanie na obraz, zapis i odczyt JSON. |
| `ui.js` | `BioEditor.UI` | wspólne | Małe pomocnicze elementy interfejsu: przełącznik segmentowy, zakładki narzędzi, pola parametrów z opisu, włączanie/wyłączanie przycisków, pasek statusu. |
| `colorPicker.js` | `BioEditor.ColorPicker` | Grafika 1b | Panel „Kolor”: kwadrat i pasek odcienia, suwaki, pola RGB/CMYK, podgląd i wartości po konwersji. |
| `drawingTool.js` | `BioEditor.DrawingTool` | Grafika 1a, 3, 4 | Obsługa myszy na obrazie: rysowanie kształtów (także wieloma kliknięciami – Bézier, wielokąt), zaznaczanie, uchwyty, tryby Przesuń / Obróć / Skaluj / Punkt odniesienia. |
| `shapeForm.js` | `BioEditor.ShapeForm` | Grafika 1a, 3, 4 | Pola tekstowe z parametrami kształtu (dla Béziera i wielokąta – zmienna liczba punktów): dodawanie nowego, edycja zaznaczonego, usuwanie. |
| `structuringElementEditor.js` | `BioEditor.StructuringElementEditor` | Grafika 2 | Edytor elementu strukturyzującego: rozmiar, gotowe kształty, zaznaczanie pól myszą. |
| `keystrokePanel.js` | `BioEditor.KeystrokePanel` | Biometria 5 | Panel „Klasyfikacja”: wczytanie folderu/plików, ustawienia testów, tabele wyników LOO w obszarze roboczym. |
| `fingerprintPanel.js` | `BioEditor.FingerprintPanel` | Biometria 6 | Panel „Odciski”: szkieletyzacja, wykrycie minucji, wczytanie odcisku B, porównanie, tabela liczby minucji A i B. |
| `colorRegionsPanel.js` | `BioEditor.ColorRegionsPanel` | Grafika 5 | Panel „Tereny”: wybór wariantu / własnych zakresów H, S, V, obliczenie procentu, podgląd na obrazie. |
| `main.js` | – | wszystkie | Stan aplikacji (obraz, kształty, historia Cofnij), odświeżanie widoku, zakładki, podpięcie wszystkich przycisków i suwaków, przekształcenia z pól tekstowych, zapis/odczyt figur (także autozapis w przeglądarce). |

## Podział odpowiedzialności

- **Algorytmy** (`imageProcessing.js`, `filters.js`, `thresholding.js`, `convolution.js`, `keystroke.js`, `classifiers.js`, `skeleton.js`, `fingerprint.js`, `colorRegions.js`, `colorSpaces.js`, `raster.js`, `transform2d.js`, `shapes.js`,
  część `histogram.js`) nie dotykają przycisków ani strony. Dostają dane
  i zwracają wynik, więc można je sprawdzić osobno, np. w Node.
- **Interfejs** (`ui.js`, `colorPicker.js`, `drawingTool.js`, `shapeForm.js`, `structuringElementEditor.js`, `keystrokePanel.js`, `fingerprintPanel.js`, `colorRegionsPanel.js`)
  obsługuje kliknięcia i pola, ale nie przechowuje dokumentu – zgłasza zmiany
  do `main.js`.
- **`main.js`** jest jedynym miejscem, które trzyma stan dokumentu i historię
  Cofnij.

## Interfejs

Po lewej pionowy pasek zakładek (Biometria: Progowanie, Metody, Histogram, Korekta, Splot, Efekty, Klasyfikacja, Odciski;
Grafika: Kolor, Kształty, Filtry, Morfologia, Przekształć, Tereny). Sidebar pokazuje tylko panel wybranej zakładki,
a histogram jest przypięty na dole i widoczny zawsze. Motyw jest ciemny;
wszystkie kolory to zmienne CSS w `:root` w `css/style.css`.

## Główne zasady w kodzie

- Funkcje przetwarzające obraz **nie zmieniają obrazu wejściowego** – zwracają
  nowy. Dzięki temu działa „Cofnij” i „Przywróć oryginał”.
- Wyjątek: funkcje z `raster.js` rysują bezpośrednio w podanym buforze
  (dlatego `Shapes.composite` zawsze najpierw robi kopię).
- Operacje punktowe (rozciąganie, wyrównanie, jasność, negatyw) liczą
  najpierw tablicę LUT (256 wyników), a potem przechodzą po obrazie jedną pętlą.
- Filtry sąsiedztwa i metody lokalne mają koszt niezależny (albo prawie) od
  rozmiaru okna: suma krocząca, obraz całkowy, histogram okna (mediana),
  monotoniczna kolejka (min/max).
- Dokument to **obraz** + **lista kształtów** nad nim. Operacje z biometrii
  zmieniają obraz, a kształty zostają na wierzchu.

## Testy

Folder `testy/` zawiera instrukcje pokazu każdego zadania (co kliknąć i co powinno być
widać) oraz gotowe pliki do wczytania w `testy/dane/`. Spis: [`../testy.md`](../testy.md).

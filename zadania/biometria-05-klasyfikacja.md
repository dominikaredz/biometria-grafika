# Biometria – Zadanie 5: klasyfikacja (Keystroke Dynamics)

**Status:** 🟡 zaimplementowane, sprawdzone na danych syntetycznych –
**czeka na testy na prawdziwym zbiorze z CEZ**

## Treść zadania

1. Zaimplementuj klasyfikatory:
   - [kNN](https://cez.wi.pb.edu.pl/mod/url/view.php?id=7474) dla dowolnej ilości najbliższych sąsiadów (20%),
   - [Naive Bayes](https://cez.wi.pb.edu.pl/mod/url/view.php?id=7475) dla dowolnej ilości najbliższych sąsiadów (20%).
2. W oparciu o co najmniej 6 różnych metryk odległości (30%). Przykładowe:
   Euklidesowa, Manhattan, Czebyszew, Bray-Curtis, Canberra, Minkowski, Hamming.
3. Przeprowadź testy skuteczności klasyfikacji metodą leave-one-out i znajdź
   najwyższe wyniki (30%). Co daje najlepszą kombinację?

Dodatkowe punkty: dodatkowe klasyfikatory, np. drzewa decyzyjne lub k-Means.
Na maksymalną ocenę wynik klasyfikacji powinien być jak najwyższy – **powyżej 80%**.
Wektor cech można wziąć dowolny (standard: średni czas naciśnięcia każdej
litery); należy wymyślić jak najlepszy wektor cech.

Zbiór: Keystroke Dynamics z CEZ albo – w sposób dowolny – obrazy CIFAR-10.

Terminologia:
- **próbka** – jeden plik (zestaw pomiarów od danego użytkownika),
- **pomiar** – jeden wiersz: klawisz, czas wciśnięcia (od wciśnięcia poprzedniego),
  czas puszczenia (od wciśnięcia bieżącego),
- **leave-one-out** – testujemy jedną próbkę na podstawie wszystkich pozostałych
  (także pozostałych próbek tego samego użytkownika), po kolei dla każdej,
- **dwell time** – czas, przez który klawisz jest wciśnięty,
- **flight time** – odstęp między naciśnięciami kolejnych klawiszy.

## Stan przed realizacją

Nic z tego zadania nie było zrobione: aplikacja dotąd przetwarzała tylko obrazy.
Nie ma też w repozytorium zbioru danych – zbiór z CEZ wymaga logowania,
więc trzeba go dostarczyć (patrz „Pytania otwarte”).

## Checklista wymagań

- [x] k-NN dla dowolnego k (zakres k ustawiany w panelu, 1–50), remis rozstrzygany
  na korzyść klasy z bliższym sąsiadem; opcjonalnie głos ważony 1/odległość
- [x] Naive Bayes dla dowolnej liczby najbliższych sąsiadów (patrz „Ustalenia”)
  oraz klasyczny Naive Bayes na całym zbiorze
- [x] 8 metryk: Euklidesowa, Manhattan, Czebyszewa, Minkowskiego (p = 3),
  kosinusowa, Bray-Curtis, Canberra, Hamminga
- [x] Leave-one-out dla wszystkich kombinacji (zestaw cech × metryka × k),
  tabele wyników i wskazanie najlepszej kombinacji
- [x] Dodatkowe klasyfikatory: najbliższy centroid z k-Means, drzewo decyzyjne (CART)
- [x] 4 zestawy cech (od standardowego do rozszerzonego)
- [ ] Wynik > 80% na zbiorze z CEZ – **do sprawdzenia, gdy dostanę dane**

## Ustalenia

- **„Naive Bayes dla dowolnej ilości najbliższych sąsiadów”** rozumiem jako
  *lokalny Naive Bayes*: dla próbki testowej bierzemy k najbliższych próbek
  (wg wybranej metryki) i tylko na nich trenujemy gaussowski Naive Bayes.
  Dzięki temu k i metryka mają znaczenie także dla Bayesa. Dla porównania jest też
  klasyczny Naive Bayes na całym zbiorze (bez k i metryki).
- **Hamming** dla liczb rzeczywistych: liczba cech, które różnią się o więcej niż
  0,5 odchylenia standardowego (na cechach standaryzowanych).
- **Bray-Curtis i Canberra** zakładają wartości nieujemne, więc dostają cechy
  przeskalowane do [0, 1] (min-max). Pozostałe metryki – cechy standaryzowane (z-score).
- **Flight > 1500 ms** (przerwa, zamyślenie) nie wchodzi do średnich.
- **Braki** (litera nie wystąpiła w próbce) uzupełniamy średnią cechy z całego zbioru.
- **Standaryzacja i uzupełnianie braków** używają statystyk całego zbioru, ale bez
  etykiet, więc nie zdradzają odpowiedzi. Test „losowe etykiety → wynik
  na poziomie przypadku” to potwierdza (`testy/klasyfikacja.test.js`).
- **Etykieta użytkownika** do wyboru: nazwa folderu (`user01/proba1.txt`),
  początek nazwy pliku (`user01_1.txt`) albo nazwa bez numeru (`anna3.txt`).

## Zestawy cech

| Zestaw | Cechy |
|--------|-------|
| Dwell (standard) | średni dwell każdej litery |
| Dwell + flight | + średni flight do każdej litery |
| + digrafy | + średni flight dla 30 najczęstszych par liter (np. „a→l”) |
| Rozszerzony | mediany zamiast średnich + zmienność dwell liter + tempo globalne (mediany, rozrzut, udział długich przerw) |

Litery/digrafy biorą udział tylko wtedy, gdy występują w co najmniej połowie próbek.

## Wyniki

### Dane syntetyczne (sprawdzenie działania programu)

Zbiór z generatora `testy/generuj-keystroke.js`: 20 użytkowników × 6 próbek,
duży szum (`szum = 3`). Szansa przy losowaniu = 5%.

| Zestaw cech | najlepszy k-NN | NB na 10 sąsiadach (najlepsza metryka) | NB (cały zbiór) | centroid | drzewo |
|-------------|----------------|----------------------------------------|-----------------|----------|--------|
| Dwell | 46% (Euklidesowa, k=3) | 46% (Manhattan) | 43% | 46% | 17% |
| Dwell + flight | 69% (kosinusowa, k=1) | **72% (Manhattan)** | 64% | 64% | 23% |
| + digrafy | 65% (Bray-Curtis, k=1) | 67% (kosinusowa) | 57% | 63% | 27% |
| Rozszerzony | 52% (Euklidesowa, k=5) | 62% (Euklidesowa) | 51% | 55% | 21% |

Wnioski z danych syntetycznych (w nich czasy zależą tylko od litery, nie od pary,
więc digrafy są tu szumem – na prawdziwych danych może być inaczej):
- flight time zdecydowanie pomaga (46% → ok. 70%),
- metryki Manhattan, Euklidesowa i kosinusowa wypadają najlepiej, Czebyszew
  i Hamming najgorzej (Czebyszew patrzy tylko na jedną, największą różnicę),
- drzewo decyzyjne jest słabe – dzieli dane po jednej cesze, a użytkownika
  wyróżnia drobna różnica wielu cech naraz.

### Zbiór z CEZ

_(do uzupełnienia po wczytaniu prawdziwych danych: najlepsza kombinacja,
tabela metryka × k, wnioski „co daje najlepszą kombinację”)_

## Pytania otwarte

- **Zbiór danych:** potrzebny zbiór Keystroke Dynamics z CEZ (np. jako .zip
  wrzucony do czatu albo dodany do repozytorium). Wtedy: uruchomienie testów,
  dostrojenie wektora cech pod > 80%, uzupełnienie sekcji „Wyniki”.
- **Format plików:** parser zakłada 3 kolumny (klawisz, wciśnięcie, puszczenie)
  z separatorem `;`, tabulatorem, przecinkiem lub spacjami; do potwierdzenia na
  prawdziwych plikach (również: jak w nazwie pliku/folderu zapisany jest użytkownik).

## Realizacja

| Element | Gdzie |
|---------|-------|
| Wczytanie próbek, etykiety, wektory cech | `js/keystroke.js` |
| Metryki, k-NN, Naive Bayes, centroid (k-Means), drzewo, leave-one-out | `js/classifiers.js` |
| Panel „Klasyfikacja” i tabele wyników w obszarze roboczym | `js/keystrokePanel.js`, `index.html`, `js/main.js` |
| Testy jednostkowe i generator danych | `testy/klasyfikacja.test.js`, `testy/generuj-keystroke.js` |

Szybkość: macierz odległości liczona raz na metrykę, sąsiedzi sortowani raz na
próbkę, potem wszystkie k liczone od razu. 96 próbek × 4 zestawy × 8 metryk ×
15 wartości k: ok. 2,5 s w przeglądarce. Drzewo decyzyjne jest najwolniejsze
(budowane od nowa dla każdej próbki) – przy dużym zbiorze można je wyłączyć.

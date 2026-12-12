# Biometria – Zadanie 5: klasyfikacja (Keystroke Dynamics)

**Status:** ✅ zrealizowane – na zbiorze z CEZ najlepszy wynik **100%** (42/42),
286 z 388 badanych kombinacji powyżej 80%

**Jak pokazać działanie:** [`testy/biometria-05-klasyfikacja.md`](../testy/biometria-05-klasyfikacja.md) – co kliknąć i co powinno być widać.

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
Zbioru danych nie ma w repozytorium (CEZ wymaga logowania) – został przekazany
w czacie jako `Keystrokes.zip` i **celowo nie jest commitowany** (to pomiary
pisania prawdziwych osób).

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
- [x] Wynik > 80% na zbiorze z CEZ – najlepszy 100%, typowy dla dobrych
  kombinacji 92–98%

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
- **Skopiowany flight jest pomijany.** W zbiorze z CEZ flight każdego wiersza
  `Space` równa się flight poprzedniego wiersza (100% przypadków), czyli to
  artefakt nagrania, a nie pomiar. Program wykrywa to automatycznie
  (`copiedFlightKeys`: klawisz, którego flight w ≥ 90% wystąpień jest kopią
  poprzedniego) i nie buduje z niego cech. W wynikach jest o tym uwaga.
- **Braki** (litera nie wystąpiła w próbce) uzupełniamy średnią cechy z całego zbioru.
- **Standaryzacja i uzupełnianie braków** używają statystyk całego zbioru, ale bez
  etykiet, więc nie zdradzają odpowiedzi. Test „losowe etykiety → wynik
  na poziomie przypadku” to potwierdzał.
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

Zbiór syntetyczny (generator danych): 20 użytkowników × 6 próbek,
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

### Zbiór z CEZ (`Keystrokes.zip`)

**Dane:** 42 pliki `#UU_N.txt` – 14 użytkowników × 3 próbki. Format wiersza:
`klawisz, flight, dwell` (przecinki, wyrównanie spacjami, końce linii Windows).
Wszyscy przepisują ten sam tekst (zdanie o Apollo 11, 214 naciśnięć; część plików
ma drobne różnice – inny Shift, literówki). Szansa przy losowaniu: 1/14 ≈ 7,1%.

**Najlepsze wyniki (leave-one-out, 42 próbki):**

| Wynik | Klasyfikator | Metryka | Cechy |
|-------|--------------|---------|-------|
| **100%** | Naive Bayes na k = 7 najbliższych | Bray-Curtis | dwell + flight |
| **100%** | Naive Bayes na k = 9 najbliższych | Euklidesowa | rozszerzony |
| 97,6% | k-NN, k = 1 | Bray-Curtis | dwell + flight |
| 97,6% | k-NN, k = 1 | Manhattan | rozszerzony |
| 97,6% | najbliższy centroid | Canberra | dwell + flight |

Stabilność: z 388 sprawdzonych kombinacji (4 zestawy cech × 8 metryk ×
k-NN k = 1–3 i Naive Bayes k = 3–15) **286 przekracza 80%, 163 – 90%, 49 – 95%**.
Najczęściej mylona próbka to `#13_2` (podobna do użytkownika `#12`).

**Zestaw dwell + flight** (najlepszy zestaw):

| Metryka | k-NN k=1 | k-NN k=3 | Naive Bayes (najlepsze k) | centroid |
|---------|----------|----------|---------------------------|----------|
| Euklidesowa | 85,7% | 81,0% | 97,6% (k=10) | 88,1% |
| Manhattan | 95,2% | 88,1% | 97,6% (k=12) | 92,9% |
| Czebyszewa | 38,1% | 33,3% | 83,3% (k=8) | 42,9% |
| Minkowskiego (p=3) | 73,8% | 69,0% | 95,2% (k=12) | 73,8% |
| kosinusowa | 83,3% | 76,2% | 95,2% (k=6) | 83,3% |
| **Bray-Curtis** | **97,6%** | **95,2%** | **100% (k=7)** | 92,9% |
| Canberra | 88,1% | 81,0% | 97,6% (k=9) | 97,6% |
| Hamminga | 88,1% | 85,7% | 97,6% (k=7) | 90,5% |

Naive Bayes na całym zbiorze: 88,1%; drzewo decyzyjne: 45,2%.

**Porównanie zestawów cech** (najlepszy wynik k-NN k = 1 / najlepszy ogółem):
dwell 92,9% / 97,6% · **dwell + flight 97,6% / 100%** · + digrafy 92,9% / 95,2% ·
rozszerzony 97,6% / 100%.

### Co daje najlepszą kombinację? – wnioski

1. **Cechy: dwell + flight liter.** Sam dwell (standard) daje do 93% przy k-NN;
   dodanie flight podnosi wynik do 97,6–100%. Digrafy (pary liter) nie pomagają –
   przy 3 próbkach na osobę każda para występuje rzadko i średnie są zaszumione.
   Rozszerzony zestaw (mediany, tempo) jest równie dobry, ale nie lepszy.
2. **Metryki „względne” i sumujące różnice: Bray-Curtis, Manhattan, Canberra.**
   Sumują różnice wszystkich cech, więc pojedyncza nietypowa litera nie decyduje
   o wyniku. **Czebyszew wypada najgorzej** (38%) – patrzy tylko na jedną,
   największą różnicę, czyli właśnie na szum.
3. **k-NN: k = 1 (lub 2).** Każdy użytkownik ma 3 próbki, więc w LOO zostają mu
   tylko 2 – przy k ≥ 4 większość głosów zawsze należy do innych osób i wynik
   spada do kilku procent. To ograniczenie zbioru, nie metody.
4. **Naive Bayes na k najbliższych (k ≈ 7–10) wygrywa:** najpierw metryka wybiera
   kilka podobnych próbek (w tym obie próbki właściwej osoby), a potem Bayes
   rozstrzyga, ważąc cechy ich zmiennością u każdej osoby. Klasyczny Bayes na
   całym zbiorze jest słabszy (88%) – przy 2 próbkach na osobę wariancje są
   niepewne, a lokalny wybór sąsiadów to łagodzi.
5. **Drzewo decyzyjne się nie sprawdza** (31–45%): dzieli dane po jednej cesze
   naraz, a osoby różnią się drobnymi przesunięciami wielu cech; przy 2 próbkach
   na osobę każdy liść opiera się na 1–2 próbkach.

Uwaga metodologiczna: przy 42 próbkach jedna próbka to 2,4 p.p., a „najlepszy”
wynik wybrany spośród setek kombinacji jest optymistyczny. Bardziej miarodajna
jest stabilność – wiele różnych kombinacji osiąga 95–98%, więc wynik > 80%
nie jest przypadkiem.

## Jak powtórzyć wyniki

1. Rozpakuj `Keystrokes.zip` (z CEZ) do dowolnego folderu.
2. Zakładka „Klasyfikacja” → „Wczytaj pliki…” → zaznacz wszystkie 42 pliki
   (albo „Wczytaj folder…”). Reguła etykiety ustawi się sama na „początek nazwy
   pliku” (`#01_1.txt` → `#01`).
3. Wektor cech: „Wszystkie zestawy”, k od 1 do 15 → „Uruchom testy leave-one-out”
   (ok. 1,5 s).

## Realizacja

| Element | Gdzie |
|---------|-------|
| Wczytanie próbek, etykiety, wektory cech | `js/keystroke.js` |
| Metryki, k-NN, Naive Bayes, centroid (k-Means), drzewo, leave-one-out | `js/classifiers.js` |
| Panel „Klasyfikacja” i tabele wyników w obszarze roboczym | `js/keystrokePanel.js`, `index.html`, `js/main.js` |
| Instrukcja pokazu i dane syntetyczne | `testy/biometria-05-klasyfikacja.md`, `testy/dane/keystroke/` |

Szybkość: macierz odległości liczona raz na metrykę, sąsiedzi sortowani raz na
próbkę, potem wszystkie k liczone od razu. 96 próbek × 4 zestawy × 8 metryk ×
15 wartości k: ok. 2,5 s w przeglądarce. Drzewo decyzyjne jest najwolniejsze
(budowane od nowa dla każdej próbki) – przy dużym zbiorze można je wyłączyć.

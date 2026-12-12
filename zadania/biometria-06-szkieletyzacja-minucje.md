# Biometria – Zadanie 6: szkieletyzacja i minucje (Crossing Number)

**Status:** ✅ zrealizowane – sprawdzone na syntetycznych odciskach; do potwierdzenia na
prawdziwych odciskach z zajęć

**Jak pokazać działanie:** [`testy/biometria-06-szkieletyzacja-minucje.md`](../testy/biometria-06-szkieletyzacja-minucje.md) – co kliknąć i co powinno być widać.

## Treść zadania

1. Zaimplementuj dowolne dwie metody szkieletyzacji (50%).
2. Zaimplementuj ekstrakcję cech za pomocą algorytmu Crossing Number. Różne obrazy tego
   samego odcisku palca powinny zostać rozpoznane jako prawidłowe (20%).
3. Podświetl na dowolny kolor wykryte minucje znajdujące się na obrazie (10%).
4. Wykorzystaj kilka typów minucji (10%).
5. Wyświetl ilości wykrytych minucji z obu porównywanych obrazów odcisku palca (10%).

Przykładowe algorytmy (można inne): KMM, K3M, Zhang-Suen, Zhang-Wang, Calibrated Thinning,
Guo-Hall, Davit Thinning, Boudaoud-Sider-Tari, Modified K3M, Boudaoud-Soleiman-Tari.
Dodatkowe 10 punktów za implementację dodatkowych algorytmów.

## Stan przed realizacją

| Wymaganie | Stan |
|-----------|------|
| Wczytanie obrazu, binaryzacja (Otsu, Sauvola) | ✅ było (Biometria 1–3) – wykorzystane w potoku |
| Szkieletyzacja, Crossing Number, porównanie odcisków | ❌ brak |
| Rysowanie znaczników (okrąg, prostokąt, linia) | ✅ było (`raster.js`, Grafika 1) – wykorzystane do podświetlania minucji |

## Checklista wymagań

- [x] Szkieletyzacja: **Zhang-Suen**, **Guo-Hall** oraz dodatkowo **K3M**, **KMM** i **Zhang-Wang**
- [x] Crossing Number – wykrywanie minucji na szkielecie
- [x] Porównanie dwóch odcisków: ten sam palec (obrót, przesunięcie, szum) rozpoznany, inny odrzucony
- [x] Podświetlenie minucji kolorem (kolor i kształt znacznika wg typu, kreska kierunku linii)
- [x] Typy minucji: zakończenie (CN = 1), rozwidlenie (CN = 3), skrzyżowanie (CN ≥ 4),
  punkt (CN = 0) – każdy można włączyć lub wyłączyć
- [x] Tabela liczby minucji każdego typu dla odcisku A i B

## Potok przetwarzania

1. Szarość → **wygładzenie** średnią 3×3 (szum skanera daje fałszywe minucje).
2. **Binaryzacja** – domyślnie lokalna Sauvola, bo odcisk ma nierówny docisk; linie
   papilarne (ciemne) = 1.
3. **Szkieletyzacja** wybranym algorytmem – linie o grubości 1 piksela.
4. **Maska odcisku**: bloki 16×16 z odchyleniem jasności powyżej progu, zwężone o 1 blok.
   Przy brzegu odcisku linie „urywają się” sztucznie, więc tam minucji nie szukamy. Próg
   dopasowuje się do szumu: 1,5 × odchylenie najspokojniejszych bloków (tło), ale nie więcej
   niż połowa odchylenia bloków z liniami i nie mniej niż 12.
5. **Crossing Number** dla każdego piksela szkieletu: CN = ½ Σ |Pᵢ − Pᵢ₊₁| po 8 sąsiadach.
6. **Filtrowanie fałszywych minucji:** pary bliżej niż 6 px usuwamy obie. To typowe
   artefakty: krótkie ostrogi, przerwy w linii, mostki między liniami.
7. **Kierunek minucji** – lokalny kierunek linii papilarnych z tensora struktury
   (gradienty Sobela uśrednione w oknie 17×17).
8. **Porównanie** – uogólniona transformata Hougha: każda para minucji tego samego typu
   głosuje na (obrót, przesunięcie); zwycięskie przekształcenie → parowanie minucji
   (≤ 12 px, kierunek ≤ 22,5°); podobieństwo = pary / średnia liczba minucji;
   ≥ 0,35 → ten sam palec.

## Ustalenia

- **Odcisk A** to obraz otwarty w edytorze, a **odcisk B** wczytuje się w panelu. B pokazuje
  się na podglądzie z zaznaczonymi minucjami.
- **Kierunek z pola kierunków, nie ze szkieletu.** Pierwsza wersja liczyła kierunek
  rozwidlenia ze szkieletu, ale w szkielecie K3M rozwidlenie często ma kształt „T”
  i trzon gałęzi był wybierany niepewnie. Kierunek z pola kierunków jest wspólny dla
  wszystkich algorytmów i stabilny. Jest określony modulo 180°, więc porównanie sprawdza
  dwie hipotezy obrotu.
- **Maska z progiem dopasowanym do szumu (poprawka).** Pierwsza wersja miała stały próg
  odchylenia 12. Przy szumie skanera o odchyleniu ≥ 13 całe tło przechodziło ten próg i
  na brzegu obrazu powstawało ok. 45 fałszywych zakończeń. Wyszło to przy teście plików
  PNG w przeglądarce. Teraz poziom szumu jest szacowany z samego obrazu, a test
  regresji pilnował, żeby róg obrazu (tło) nie trafiał do maski przy
  szumie 8–28 (test usunięty później razem z pozostałymi testami JS).
- **Syntetyczne odciski do testów** (`testy/dane/odciski/`) powstały z modelu fazowego
  linii papilarnych. Każdy punkt osobliwy `±atan2(y − yᵢ, x − xᵢ)` w fazie tworzy jedną
  minucję. Drugie „przyłożenie” palca to ten sam wzór w obróconych i przesuniętych
  współrzędnych, z innym szumem i dociskiem.

## Wyniki (syntetyczne odciski, 6 palców × 2 przyłożenia)

| Warunki drugiego przyłożenia | Ten sam palec (podobieństwo) | Różne palce (maks.) | Poprawne decyzje |
|------------------------------|------------------------------|---------------------|------------------|
| obrót 12°, przesunięcie, szum 12, docisk 0,8 – Zhang-Suen | 0,69–0,93 | 0,28 | 25/25 |
| to samo – Guo-Hall | 0,77–1,00 | 0,31 | 25/25 |
| to samo – K3M | 0,65–0,90 | 0,27 | 25/25 |
| obrót 25° / −40° (Zhang-Suen) | ≥ 0,58 | ≤ 0,28 | 72/72 |
| szum 20 | 0,51–0,97 | 0,27 | 36/36 |
| bardzo silny szum (30) i słaby docisk (0,6) | 0,32–0,62 | 0,23 | 35/36 |
| pliki PNG z `testy/dane/odciski/` w przeglądarce (4 palce) | 0,64–0,93 | 0,22 | 8/8 |
| te same pliki, każdy z 5 algorytmów (Zhang-Suen, Zhang-Wang, Guo-Hall, KMM, K3M) | 0,62–1,00 | 0,20 | 8/8 dla każdego |

Pierwsze trzy wiersze to 5 palców (5 porównań tego samego palca i 20 różnych palców),
kolejne – 6 palców. Ograniczenie: przy bardzo silnym szumie (odchylenie 30 przy kontraście
linii ok. 60) część minucji ginie lub powstają fałszywe; podobieństwo tego samego palca
spada wtedy blisko progu. Margines między „ten sam” (≥ 0,5) a „inny” (≤ 0,31) jest
wyraźny, ale próg 0,35 warto sprawdzić na prawdziwych odciskach.

## KMM i Zhang-Wang – skąd reguły

- **KMM** (Saeed, Niedzielski 1999; Saeed i in. 2001) – poprzednik K3M. Praca o K3M
  (Saeed i in., AMCS 2010) opisuje go tylko ogólnie (sekwencyjny, 4 fazy, jedna tablica
  wag). Kroki (etykiety 2/3/4) i „tablica wycięć” są wzięte z powszechnie używanego opisu
  algorytmu z materiałów dydaktycznych, nie z oryginalnej pracy z 2001 r. Nasze
  uzupełnienie: piksel „4” usuwamy tylko, gdy jego bieżąca waga jest w tablicy wycięć
  (inaczej blok 2×2 znikał w całości).
- **Zhang-Wang** (Zhang, Wang, ICPR 1988, „A modified parallel thinning algorithm”) –
  modyfikacja równoległego algorytmu Rutovitza: warunki Zhang-Suen (2 ≤ B ≤ 6, A = 1)
  + `P2·P4·P8 = 0 lub A(P2) ≠ 1` + `P2·P4·P6 = 0 lub A(P4) ≠ 1`, jeden krok na iterację.
  Pełnego tekstu pracy nie udało się pobrać – warunki według opisów w przeglądach.
  Nasze uzupełnienie: samotny blok 2×2 zostawia 1 piksel (inaczej kwadrat o parzystym
  boku znikał w całości).
- Sprawdzone skryptem (poza repozytorium): brak bloków 2×2 na prostych kształtach,
  liczba obiektów bez zmian (pasek, skos, pierścień, krzyż, „F”, obraz 512×512),
  2 końce paska, 0 końców pierścienia, 4 końce i 1 rozwidlenie krzyża (KMM: rozwidlenie
  w środku krzyża to kilka pikseli). Czas na 512×512: 25–45 ms.

## Pytania otwarte

- Prawdziwe odciski z zajęć – warto sprawdzić próg 0,35 i parametry (okno Sauvoli,
  minimalna odległość minucji) na kilku parach. Wystarczy wrzucić obrazy do czatu.

## Realizacja

| Element | Gdzie |
|---------|-------|
| Zhang-Suen, Zhang-Wang, Guo-Hall, KMM, K3M | `js/skeleton.js` |
| Potok, Crossing Number, maska, kierunki, porównanie, wizualizacja | `js/fingerprint.js` |
| Panel „Odciski” | `js/fingerprintPanel.js`, `index.html`, `js/main.js` |
| Instrukcja pokazu, odciski testowe | `testy/biometria-06-szkieletyzacja-minucje.md`, `testy/dane/odciski/` |

Czas dla odcisku 256×320: szkieletyzacja 16–75 ms, pełna analiza ok. 35–60 ms,
porównanie dwóch odcisków ok. 60 ms.

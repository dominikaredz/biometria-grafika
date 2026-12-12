# Pokaz: Biometria 6 – szkieletyzacja i minucje (Crossing Number)

Treść zadania: [`../zadania/biometria-06-szkieletyzacja-minucje.md`](../zadania/biometria-06-szkieletyzacja-minucje.md)

**Pliki:** `testy/dane/odciski/palec1_a.png` … `palec4_b.png` – syntetyczne odciski 4 palców.
`palecN_a` i `palecN_b` to **ten sam palec**, drugi raz obrócony o 15°, przesunięty,
z innym szumem i słabszym dociskiem. Można też użyć prawdziwych odcisków z zajęć.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wczytanie | **Otwórz obraz…** → `odciski/palec1_a.png` → zakładka **Odciski** | Odcisk w obszarze roboczym (to odcisk A) |
| 2 | Szkieletyzacja 1 | Szkieletyzacja **Zhang-Suen** → **Szkieletyzuj** | Czarne linie o grubości 1 piksela, bez przerw |
| 3 | Szkieletyzacja 2 | **Cofnij** → **Guo-Hall** → **Szkieletyzuj** | Podobny szkielet, cieńszy na skosach |
| 4 | Dodatkowe metody | **Cofnij** → **K3M** → **Szkieletyzuj**; tak samo **KMM** i **Zhang-Wang** | Pięć algorytmów na liście (punkty dodatkowe); każdy daje linie o grubości 1 piksela bez przerw, różnią się drobnymi szczegółami na zakrętach i rozwidleniach |
| 5 | Crossing Number + podświetlenie | **Cofnij** → **Wykryj minucje** | Czerwone kółka = zakończenia, błękitne kwadraty = rozwidlenia, z kreską kierunku; brak znaczników w tle i na brzegu odcisku. Pod przyciskami tabela, np. „Zakończenie 13, Rozwidlenie 2, Razem 15” |
| 6 | Kilka typów minucji | Zaznacz **Punkt (kropka)**, odznacz **Zakończenie** → **Cofnij** → **Wykryj minucje** | Znaczniki odznaczonego typu znikają, tabela się zmienia; potem przywróć domyślne zaznaczenie |
| 7 | Porównanie – ten sam palec | **Wczytaj odcisk B…** → `odciski/palec1_b.png` → **Porównaj A z B** | Podgląd B z minucjami; tabela liczby minucji **A i B obok siebie**; „✔ Ten sam odcisk palca”, podobieństwo ok. 90%, obrót ok. 15° |
| 8 | Porównanie – inny palec | **Wczytaj odcisk B…** → `odciski/palec2_b.png` → **Porównaj A z B** | „✘ Różne odciski palców”, podobieństwo poniżej 35% |
| 9 | Pełna kontrola (opcjonalnie) | A = `palecN_a`, B = `palecM_b` dla N, M = 1–4 | ✔ tylko gdy N = M (4 razy), ✘ w pozostałych 12 przypadkach |

## Co powiedzieć prowadzącemu

- **Szkieletyzacja:** wielokrotne „obieranie” brzegowych pikseli, ale tylko takich, których
  usunięcie nie przerwie linii i nie skróci jej końca. Zhang-Suen i Guo-Hall – równoległe,
  dwa podkroki; Zhang-Wang – równoległy w jednym kroku, ale z oknem 4×4 (patrzy też na
  sąsiedztwo pikseli nad i obok, żeby nie zjeść linii grubości 2); KMM i K3M – sekwencyjne,
  decyzja z tablicy wag sąsiedztwa (LUT); K3M to rozwinięcie KMM (6 faz zamiast 4).
- **Crossing Number:** `CN = ½·Σ|Pᵢ − Pᵢ₊₁|` po 8 sąsiadach = liczba gałęzi:
  1 – zakończenie, 3 – rozwidlenie, ≥ 4 – skrzyżowanie, 0 – punkt.
- **Fałszywe minucje:** pary bliżej niż 6 px usuwane (ostrogi, przerwy, mostki), maska
  odcisku pomija tło i brzeg.
- **Porównanie:** pary minucji głosują na obrót i przesunięcie (transformata Hougha),
  potem parowanie; podobieństwo = pary / średnia liczba minucji, próg 0,35.

# Pokaz: Biometria 5 – Keystroke Dynamics (k-NN, Naive Bayes, leave-one-out)

Treść zadania: [`../zadania/biometria-05-klasyfikacja.md`](../zadania/biometria-05-klasyfikacja.md)

**Pliki:**
- `testy/dane/keystroke/` – dane **syntetyczne**: 10 użytkowników × 6 próbek
  (folder `user01/proba1.txt` …). Do pokazania, że program działa.
- Prawdziwy zbiór z CEZ (`Keystrokes.zip`) – rozpakuj u siebie. **Nie wrzucaj go do
  repozytorium** – to pomiary pisania prawdziwych osób.

## Kroki

| # | Wymaganie | Co klikasz | Co powinno być widać |
|---|-----------|------------|----------------------|
| 1 | Wczytanie | Zakładka **Klasyfikacja** → **Wczytaj folder…** → `testy/dane/keystroke` | Podsumowanie: „Próbek: 60 …, użytkowników: 10, pomiarów: 5700”; reguła etykiety ustawia się sama na „nazwy folderu” |
| 2 | Ustawienia | Wektor cech **Dwell time liter (standard)**, **k od 1 do 15** | – |
| 3 | k-NN, Naive Bayes, metryki, LOO | **Uruchom testy leave-one-out** | Tabele: wiersze = 8 metryk, kolumny = k; kolor komórki zależy od skuteczności, najlepsza w żółtej ramce. Osobno Naive Bayes (k ≥ 2), centroid (k-Means) i drzewo decyzyjne |
| 4 | Najlepsza kombinacja | Patrz na kartę na górze wyników i pasek statusu | Na danych syntetycznych: „najlepiej 100.0% (k-NN, k = 1, metryka Euklidesowa…)” |
| 5 | Lepszy wektor cech | Wektor cech **Wszystkie zestawy (porównanie)** → **Uruchom…** | Tabele dla 4 zestawów cech obok siebie – widać, który wektor daje najwyższy wynik |
| 6 | Prawdziwe dane | **Wczytaj folder…** → rozpakowany zbiór z CEZ (pliki w jednym folderze: `#01_1.txt` …) | Reguła etykiety sama zmienia się na „początku nazwy pliku”; „Próbek: 42, użytkowników: 14, pomiarów: 8988” |
| 7 | | **Uruchom testy leave-one-out** | Najlepszy wynik 100% (wymóg: > 80%) |

**Przycisk „Uruchom testy” szary?** Spójrz na podsumowanie: przy „użytkowników: 1”
reguła etykiety nie pasuje do plików – wybierz w „Użytkownik (etykieta) brany z” opcję
**„początku nazwy pliku”** (zbiór z CEZ). Pod podsumowaniem pojawia się podpowiedź.

## Co powiedzieć prowadzącemu

- **Leave-one-out:** każda próbka po kolei jest testowa, pozostałe uczą – 42 testy dla 42 próbek.
- **k-NN:** głosowanie k najbliższych próbek wg wybranej metryki (Euklidesowa, Manhattan,
  Czebyszewa, Minkowskiego, kosinusowa, Bray-Curtis, Canberra, Hamminga).
- **Naive Bayes:** dla każdego użytkownika rozkład normalny każdej cechy, wybór największego
  prawdopodobieństwa; wariant „na k sąsiadach” liczy rozkłady tylko z k najbliższych próbek.
- Cechy są standaryzowane (z-score), żeby żadna cecha nie dominowała odległości.
- Macierz odległości liczona raz, potem wszystkie k sprawdzane na niej – stąd szybkość.

/**
 * generuj-keystroke.js – syntetyczny zbiór Keystroke Dynamics do testów.
 *
 * Każdy użytkownik ma własne "nawyki": bazowy czas trzymania klawisza
 * (dwell) i przelotu (flight) oraz losowe odchylenia dla każdej litery.
 * Każda próbka to ten sam tekst przepisany z szumem, wahaniem tempa
 * i rzadkimi długimi przerwami (jak zamyślenie przy pisaniu).
 *
 * To NIE są prawdziwe dane – służą do sprawdzenia, czy program działa
 * (wczytanie, cechy, klasyfikacja). Wyniki na prawdziwym zbiorze z CEZ
 * będą inne (zwykle niższe).
 *
 * Użycie z wiersza poleceń (tworzy folder: <folder>/user01/proba1.txt …):
 *   node testy/generuj-keystroke.js <folder> [użytkownicy=12] [próbki=8] [szum=1]
 */
'use strict';

const fs = require('fs');
const path = require('path');

const TEXT = 'ala ma kota a kot ma ale biometria jest ciekawa szybki brazowy lis przeskakuje nad leniwym psem';

/**
 * @param {{users?: number, perUser?: number, seed?: number, noise?: number}} options
 *   noise – mnożnik szumu (1 = umiarkowany, 2–3 = trudny zbiór)
 * @returns {{label: string, path: string, measurements: {key: string, flight: number, dwell: number}[]}[]}
 */
function generate({ users = 12, perUser = 8, seed = 11, noise = 1 } = {}) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const gauss = () => {
    let u = 0;
    while (!u) u = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };

  const keys = [...new Set(TEXT)];
  const samples = [];
  for (let u = 1; u <= users; u++) {
    const label = `user${String(u).padStart(2, '0')}`;
    const baseDwell = 70 + rnd() * 60;
    const baseFlight = 120 + rnd() * 140;
    const kd = {};
    const kf = {};
    for (const k of keys) {
      kd[k] = baseDwell + gauss() * 18;
      kf[k] = baseFlight + gauss() * 45;
    }
    for (let p = 1; p <= perUser; p++) {
      const drift = 1 + gauss() * 0.08 * noise; // wahanie tempa między sesjami
      const measurements = [];
      for (let i = 0; i < TEXT.length; i++) {
        const k = TEXT[i];
        let flight = i === 0 ? 0 : kf[k] * drift + gauss() * 35 * noise;
        if (rnd() < 0.03) flight += 1500 + rnd() * 3000; // długa przerwa
        const dwell = kd[k] * drift + gauss() * 14 * noise;
        measurements.push({
          key: k === ' ' ? 'space' : k,
          flight: Math.max(1, Math.round(flight)),
          dwell: Math.max(1, Math.round(dwell)),
        });
      }
      samples.push({ label, path: `${label}/proba${p}.txt`, measurements });
    }
  }
  return samples;
}

if (require.main === module) {
  const [folder, users = 12, perUser = 8, noise = 1] = process.argv.slice(2);
  if (!folder) {
    console.log('Użycie: node testy/generuj-keystroke.js <folder> [użytkownicy] [próbki] [szum]');
    process.exit(1);
  }
  const samples = generate({ users: Number(users), perUser: Number(perUser), noise: Number(noise) });
  for (const smp of samples) {
    const file = path.join(folder, smp.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const lines = smp.measurements.map((m) => `${m.key === 'space' ? 'Space' : m.key};${m.flight};${m.dwell}`);
    fs.writeFileSync(file, 'Klawisz;Wcisniecie;Puszczenie\n' + lines.join('\n') + '\n');
  }
  console.log(`Zapisano ${samples.length} próbek w ${folder}`);
}

module.exports = { generate };

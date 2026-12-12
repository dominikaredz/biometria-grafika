/**
 * uruchom.js – uruchamia wszystkie testy z folderu testy/ (pliki *.test.js).
 *
 *   node testy/uruchom.js            – wszystkie testy
 *   node testy/uruchom.js filtry     – tylko pliki, których nazwa zawiera "filtry"
 *
 * Każdy plik testów eksportuje obiekt { 'opis testu': () => { ... } }.
 * Test zaliczony = funkcja nie rzuciła wyjątku (np. z assert).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const filter = process.argv[2] || '';
const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js') && f.includes(filter)).sort();

let passed = 0;
let failed = 0;
for (const file of files) {
  console.log(`\n${file}`);
  const tests = require(path.join(__dirname, file));
  for (const [name, fn] of Object.entries(tests)) {
    const t0 = performance.now();
    try {
      fn();
      passed++;
      console.log(`  ✔ ${name} (${(performance.now() - t0).toFixed(0)} ms)`);
    } catch (err) {
      failed++;
      console.log(`  ✘ ${name}\n      ${String(err.message).split('\n').join('\n      ')}`);
    }
  }
}
console.log(`\nWynik: ${passed} zaliczonych, ${failed} niezaliczonych.`);
process.exit(failed ? 1 : 0);

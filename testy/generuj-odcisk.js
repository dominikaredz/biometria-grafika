/**
 * generuj-odcisk.js – syntetyczne odciski palców do testów.
 *
 * Model fazowy: jasność piksela = 128 + 105·cos(φ(x, y)), gdzie faza
 *   φ = 2π/λ · (x·cos α + y·sin α)          – równoległe linie co λ px,
 *     + κ · ((x − cx)² + (y − cy)²) / W      – lekkie zakrzywienie (jak na opuszce),
 *     + Σ sᵢ · atan2(y − yᵢ, x − xᵢ)          – punkty osobliwe.
 * Człon atan2 zmienia fazę o 2π przy obejściu punktu (xᵢ, yᵢ), więc
 * z jednej strony punktu jest o jedną linię więcej niż z drugiej – w tym
 * miejscu linia się kończy albo rozwidla. Każdy taki punkt = jedna minucja,
 * a ich położenie jest "odciskiem" palca (seed → inny palec).
 *
 * Drugie przyłożenie tego samego palca: ten sam wzór liczony we
 * współrzędnych obróconych o `rotate` i przesuniętych o `shift`,
 * z innym szumem i dociskiem – tak jak na skanerze.
 *
 * Użycie w testach: const img = fingerprint({ seed: 3 }); // obiekt ImageData-podobny
 * Z wiersza poleceń (pliki PNG do sprawdzenia w przeglądarce):
 *   node testy/generuj-odcisk.js <folder> [liczba palców = 4]
 * Dla każdego palca n zapisuje palecN_a.png (pierwsze przyłożenie)
 * i palecN_b.png (obrót 15°, przesunięcie, inny szum i słabszy docisk).
 */
'use strict';

function rng(seed) {
  let s = seed * 7919 + 13;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * @param {{W?: number, H?: number, seed?: number, rotate?: number, shift?: number[],
 *          noise?: number, pressure?: number, noiseSeed?: number, singular?: number}} o
 *   rotate – obrót w stopniach, shift – [dx, dy], noise – odchylenie szumu,
 *   pressure – kontrast (0–1, mniejszy = słabszy docisk), singular – liczba minucji
 * @returns {{width: number, height: number, data: Uint8ClampedArray, singular: number[][]}}
 */
function fingerprint({ W = 256, H = 320, seed = 1, rotate = 0, shift = [0, 0], noise = 12, pressure = 1,
  noiseSeed = 99, singular = 14 } = {}) {
  const r = rng(seed);
  const lambda = 8 + r() * 2;
  const alpha = r() * Math.PI;
  const kappa = 0.6 + r() * 0.6;
  const cx = W / 2, cy = H / 2;
  const pts = Array.from({ length: singular }, () => [cx + (r() - 0.5) * W * 0.6, cy + (r() - 0.5) * H * 0.6, r() < 0.5 ? 1 : -1]);
  const nr = rng(noiseSeed);
  const gauss = () => Math.sqrt(-2 * Math.log(nr() || 1e-9)) * Math.cos(2 * Math.PI * nr());

  const th = (rotate * Math.PI) / 180;
  const c = Math.cos(th), s = Math.sin(th);
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // Współrzędne w układzie palca: odwrotność obrotu wokół środka i przesunięcia
      const qx = x - cx - shift[0], qy = y - cy - shift[1];
      const ux = c * qx + s * qy + cx, uy = -s * qx + c * qy + cy;
      // Opuszka: elipsa; poza nią tło skanera (jasne)
      const inside = ((ux - cx) / (W * 0.46)) ** 2 + ((uy - cy) / (H * 0.47)) ** 2 <= 1;
      let v = 235;
      if (inside) {
        let phi = (2 * Math.PI / lambda) * (ux * Math.cos(alpha) + uy * Math.sin(alpha))
          + kappa * ((ux - cx) ** 2 + (uy - cy) ** 2) / W;
        for (const [px, py, sg] of pts) phi += sg * Math.atan2(uy - py, ux - px);
        v = 128 + 105 * pressure * Math.cos(phi);
      }
      v += gauss() * noise;
      const i = (y * W + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return { width: W, height: H, data, singular: pts };
}

/**
 * Minimalny zapis PNG (szarość 8 bitów) – tylko do wygenerowania plików
 * testowych w Node; zlib jest wbudowany w Node, więc nie potrzeba npm.
 * PNG = sygnatura + bloki [długość][typ][dane][CRC32]: IHDR (wymiary),
 * IDAT (wiersze z bajtem filtra 0, skompresowane deflate), IEND.
 */
function encodePngGray(img) {
  const zlib = require('zlib');
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const { width: W, height: H, data } = img;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bity na próbkę
  ihdr[9] = 0; // typ koloru: szarość
  const raw = Buffer.alloc((W + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W + 1)] = 0; // filtr wiersza: brak
    for (let x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = data[(y * W + x) * 4];
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const [folder, fingers = 4] = process.argv.slice(2);
  if (!folder) {
    console.log('Użycie: node testy/generuj-odcisk.js <folder> [liczba palców]');
    process.exit(1);
  }
  fs.mkdirSync(folder, { recursive: true });
  for (let n = 1; n <= Number(fingers); n++) {
    const a = fingerprint({ seed: n, noiseSeed: 100 + n });
    const b = fingerprint({ seed: n, rotate: 15, shift: [10, -8], noise: 14, pressure: 0.8, noiseSeed: 200 + n });
    fs.writeFileSync(path.join(folder, `palec${n}_a.png`), encodePngGray(a));
    fs.writeFileSync(path.join(folder, `palec${n}_b.png`), encodePngGray(b));
  }
  console.log(`Zapisano ${2 * fingers} odcisków w ${folder}`);
}

module.exports = { fingerprint, encodePngGray };

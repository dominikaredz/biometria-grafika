/**
 * pomocnicze.js – wspólne narzędzia testów (Node, bez npm).
 *
 * Ładuje moduły z js/ (te bez DOM), podstawia klasę ImageData, której
 * w Node nie ma, i daje proste asercje oraz generatory danych testowych.
 */
'use strict';

const path = require('path');
const assert = require('assert');

// W przeglądarce ImageData jest wbudowane – w Node wystarczy prosta klasa
globalThis.ImageData = class ImageData {
  constructor(data, width, height) {
    if (typeof data === 'number') { // new ImageData(w, h)
      height = width;
      width = data;
      data = new Uint8ClampedArray(width * height * 4);
    }
    this.data = data;
    this.width = width;
    this.height = height;
  }
};

const MODULES = [
  'histogram.js', 'imageProcessing.js', 'filters.js', 'thresholding.js', 'convolution.js', 'transform2d.js',
  'skeleton.js', 'fingerprint.js', 'colorRegions.js',
  'colorSpaces.js', 'raster.js', 'shapes.js', 'keystroke.js', 'classifiers.js',
];
for (const m of MODULES) require(path.join(__dirname, '..', 'js', m));

/** Generator liczb pseudolosowych z ziarnem – testy dają zawsze ten sam wynik. */
function rng(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Obraz W×H z funkcji f(x, y) → [r, g, b] albo jedna liczba (szarość). */
function image(W, H, f) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = f(x, y);
      const [r, g, b] = Array.isArray(v) ? v : [v, v, v];
      const i = (y * W + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  return new ImageData(d, W, H);
}

/** Losowy obraz kolorowy. */
function noise(W, H, seed = 1) {
  const r = rng(seed);
  return image(W, H, () => [r() * 256 | 0, r() * 256 | 0, r() * 256 | 0]);
}

/** Największa różnica kanałów R, G, B między dwoma buforami. */
function maxDiff(a, b) {
  let m = 0;
  for (let i = 0; i < a.length; i++) if (i % 4 !== 3) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
}

/** Wartość piksela z powieleniem brzegu (do implementacji wzorcowych). */
function at(img, x, y, c) {
  const xx = Math.min(img.width - 1, Math.max(0, x));
  const yy = Math.min(img.height - 1, Math.max(0, y));
  return img.data[(yy * img.width + xx) * 4 + c];
}

module.exports = { BioEditor: globalThis.BioEditor, assert, rng, image, noise, maxDiff, at };

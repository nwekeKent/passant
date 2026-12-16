// Draws the app icons in public/ from the brand mark: a 2×2 corner of a board.
// Run it after changing the mark: node scripts/build-icons.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const LIGHT = '#f0e3c8';
const DARK = '#b88a62';
const PAPER = '#f6f1e7';

/** `inset` is the paper around the mark, as a share of the icon. */
const svg = (size, inset) => {
  const at = size * inset;
  const half = (size - at * 2) / 2;
  const square = (x, y, fill) =>
    `<rect x="${at + x * half}" y="${at + y * half}" width="${half}" height="${half}" fill="${fill}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="${PAPER}"/>
    ${square(0, 0, LIGHT)}${square(1, 0, DARK)}${square(0, 1, DARK)}${square(1, 1, LIGHT)}
  </svg>`;
};

const ICONS = [
  ['icon-192.png', 192, 0.14],
  ['icon-512.png', 512, 0.14],
  // Phones cut this one to a circle, so the mark keeps to the middle.
  ['icon-maskable-512.png', 512, 0.24],
  ['apple-touch-icon.png', 180, 0.18],
];

const browser = await chromium.launch();
for (const [name, size, inset] of ICONS) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
  });
  await page.setContent(`<body style="margin:0">${svg(size, inset)}</body>`);
  writeFileSync(`public/${name}`, await page.screenshot());
  await page.close();
}
await browser.close();

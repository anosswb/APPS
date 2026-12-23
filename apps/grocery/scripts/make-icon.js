// Draws Snag's icon and opening-screen mark (look C: mint tile, deep green ink) and the three-option picture.
// Run from apps/grocery:  node scripts/make-icon.js   (needs Playwright with Chromium; it is not an app dependency)
// Everything is drawn here; the only outside part is the letter S from Geist (SIL OFL), see RIGHTS.md.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
// Same colors as light.win / light.winInk in src/theme/tokens.ts.
const MINT = '#CFF5D9';
const GREEN = '#0B3D1C';
const WHITE = '#FFFFFF';

const fontData = fs.readFileSync(path.join(root, 'node_modules/@expo-google-fonts/geist/700Bold/Geist_700Bold.ttf')).toString('base64');

const letter = (x, y, size, fill) =>
  `<text x="${x}" y="${y}" font-family="G" font-size="${size}" text-anchor="middle" fill="${fill}">S</text>`;

// Each mark is drawn in a 1024 box, centred on 512,512, and fits a circle of radius ~310 (Android's safe zone).
const marks = {
  // A: a price tag you can grab, with the S of Snag. (the pick)
  tag: ({ ink, paper }) => `
    <g transform="translate(512 512) rotate(-45) translate(-512 -512)">
      <path fill="${ink}" d="M512 222 Q532 222 546 236 L690 380 Q706 396 706 420 L706 730 Q706 778 658 778 L366 778 Q318 778 318 730 L318 420 Q318 396 334 380 L478 236 Q492 222 512 222 Z"/>
      <circle cx="512" cy="348" r="40" fill="${paper}"/>
    </g>
    ${letter(540, 659, 330, paper)}`,
  // B: the widgets of look C: one big winner tile with a tick, three small ones.
  tiles: ({ ink, paper }) => `
    <rect x="258" y="258" width="508" height="290" rx="76" fill="${ink}"/>
    <path d="M430 402 l60 60 L600 350" fill="none" stroke="${paper}" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="258" y="584" width="145" height="182" rx="48" fill="${ink}" opacity="0.55"/>
    <rect x="440" y="584" width="145" height="182" rx="48" fill="${ink}" opacity="0.4"/>
    <rect x="621" y="584" width="145" height="182" rx="48" fill="${ink}" opacity="0.25"/>`,
  // C: a hook that catches a price.
  hook: ({ ink, paper }) => `
    <path d="M590 330 L590 610 C590 710 525 770 440 770 C355 770 295 710 295 625" fill="none" stroke="${ink}" stroke-width="92" stroke-linecap="round"/>
    <rect x="514" y="262" width="240" height="190" rx="56" fill="${ink}"/>
    <circle cx="570" cy="316" r="27" fill="${paper}"/>`,
};
const PICK = 'tag';

const html = (inner, w, h) => `<!doctype html><style>@font-face{font-family:G;src:url(data:font/ttf;base64,${fontData})}
html,body{margin:0;background:transparent}svg{display:block}</style>
<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

async function shot(page, inner, w, h, file) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html(inner, w, h));
  await page.evaluate(() => document.fonts.load('100px G'));
  await page.screenshot({ path: path.join(root, file), omitBackground: true });
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const full = (name, size = 1024) => `<svg width="${size}" height="${size}" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${MINT}"/>${marks[name]({ ink: GREEN, paper: MINT })}</svg>`;
  const mark = (ink, paper) => marks[PICK]({ ink, paper });

  // iOS icon (no transparency) and Android adaptive layers (background color comes from app.json).
  await shot(page, full(PICK), 1024, 1024, 'assets/icon.png');
  await shot(page, mark(GREEN, MINT), 1024, 1024, 'assets/adaptive-foreground.png');
  // Themed icons: Android uses only the shape, so the holes must be real holes.
  const mono = `<mask id="m"><rect width="1024" height="1024" fill="#fff"/>${marks[PICK]({ ink: 'none', paper: '#000' })}</mask>
    <g mask="url(#m)">${marks[PICK]({ ink: WHITE, paper: 'none' })}</g>`;
  await shot(page, mono, 1024, 1024, 'assets/adaptive-monochrome.png');
  // Opening screen: the mark alone, on the app's own background (light and dark).
  await shot(page, mark(GREEN, MINT), 1024, 1024, 'assets/splash.png');
  await shot(page, mark(MINT, GREEN), 1024, 1024, 'assets/splash-dark.png');

  // The other two options, kept for later.
  for (const name of Object.keys(marks).filter((n) => n !== PICK)) await shot(page, full(name), 1024, 1024, `docs/icon-options/${name}.png`);

  // One picture: the three options big, then small like on a home screen, then the opening screens of the pick.
  const names = Object.keys(marks);
  const rounded = (name, x, y, s, r) =>
    `<clipPath id="c${name}${s}${x}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}"/></clipPath><g clip-path="url(#c${name}${s}${x})"><g transform="translate(${x} ${y})">${full(name, s)}</g></g>`;
  const title = (x, y, t, fill = '#111') => `<text x="${x}" y="${y}" font-family="G" font-size="28" text-anchor="middle" fill="${fill}">${t}</text>`;
  let sheet = `<rect width="1200" height="1000" fill="#F6F5F2"/>`;
  names.forEach((n, i) => {
    const x = 60 + i * 380;
    sheet += rounded(n, x, 60, 320, 72) + title(x + 160, 430, ['A  Price tag (my pick)', 'B  Tiles', 'C  Hook'][i]);
    sheet += rounded(n, x + 80, 465, 64, 32) + rounded(n, x + 176, 473, 48, 11);
  });
  sheet += title(600, 590, 'Opening screen with A: light and dark');
  [['#F6F5F2', GREEN, MINT, 330], ['#000000', MINT, GREEN, 640]].forEach(([bg, ink, paper, x]) => {
    sheet += `<rect x="${x}" y="620" width="230" height="340" rx="28" fill="${bg}" stroke="#E4E1DA"/>
      <g transform="translate(${x + 115 - 100} 690) scale(${200 / 1024})">${mark(ink, paper)}</g>`;
  });
  await shot(page, sheet, 1200, 1000, 'docs/icon-options/three-options.png');
  await browser.close();
})();

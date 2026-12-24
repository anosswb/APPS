/**
 * Makes the store pictures in docs/store-shots/ from the real app (web build) and the captions in store/listing.md.
 *   npx expo export --platform web            (no preview switches: no ads, no shop)
 *   node scripts/store-shots.js dist          (needs Playwright with Chromium)
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

// Let node read the game's TypeScript, to set up a board that is part-way solved.
require.extensions['.ts'] = (module, file) =>
  module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, file);
const app = path.join(__dirname, '..');
const { dailyPuzzle } = require(path.join(app, 'src/game/daily.ts'));
const { challengePuzzle } = require(path.join(app, 'src/game/challenge.ts'));

const dist = path.resolve(process.argv[2] || 'dist');
const out = path.join(app, 'docs/store-shots');
const TODAY = '2026-12-24';
const PAPER = '#F6F1E7';
const INK = '#22201C';
const RED = '#B3261E';

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.wav': 'audio/wav', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  let file = path.join(dist, decodeURIComponent(q.url.split('?')[0]));
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(r);
});

/** The solution written into part of the squares: 1 = grass, 2 = tent. */
function partly(puzzle, keep) {
  return puzzle.solution.map((tent, i) => (puzzle.trees[i] || !keep(i, tent) ? 0 : tent ? 2 : 1));
}
const scatter = (i) => (i * 37 + 11) % 100 < 58;

const daily = dailyPuzzle(TODAY);
const ink = challengePuzzle('ink', 19);
const inkMarks = partly(ink, scatter);
const tents = ink.solution.filter(Boolean).length;
const lastTent = daily.solution.lastIndexOf(true) >= 0 ? daily.solution.lastIndexOf(true) : daily.solution.lastIndexOf(1);

function save(extra) {
  const solved = {};
  for (const d of [1, 2, 3, 5, 6, 7, 8, 10, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23]) solved[`2026-12-${String(d).padStart(2, '0')}`] = { ms: 150000, hints: 0 };
  return {
    schema: 11,
    tokens: 24,
    run: { days: 6, last: '2026-12-23', forgiven: '' },
    desk: { day: TODAY, done: { ink: 1, any: 1 }, paid: false, doubled: false, videos: 0 },
    settings: { theme: 'light', haptics: true, sound: false },
    book: { level: 14, relief: 0, solved: 13, fast: 0 },
    daily: solved,
    games: {},
    seenRules: true,
    money: { fullEdition: false, unlockedDays: [], lastAdAt: 0, firstOpenAt: 1 },
    stats: { on: false, id: '0'.repeat(32) },
    reminder: { on: false, time: 'noon', asked: true },
    challenge: { race: { level: 9, factor: 3 }, ink: { level: 19, slack: 4 } },
    records: { best: {}, race: { streak: 0, best: 0 }, ink: { streak: 3, best: 8 } },
    runs: {},
    bottles: 3,
    ...extra,
  };
}

const openDaily = (p) => p.getByText('The Thursday puzzle').first().click();
const halfDone = { games: { [daily.id]: { marks: partly(daily, scatter), ms: 90000, hints: 0 } } };

const SCENES = {
  solve: { caption: 'One answer. Never a guess.', save: halfDone, run: openDaily },
  hint: {
    caption: 'Hints that explain why',
    save: halfDone,
    run: async (p) => {
      await openDaily(p);
      await p.getByRole('button', { name: 'Hint', exact: true }).click();
    },
  },
  ink: {
    caption: 'One pot of ink. Make it last.',
    save: {
      runs: { ink: { level: 19, room: tents + 4, marks: inkMarks, ms: 60000, used: inkMarks.filter((m) => m === 2).length, extra: 0, continues: 0, failed: false, lossCounted: false } },
    },
    run: (p) => p.getByRole('button', { name: /Play No.\s19/ }).click(),
  },
  front: { caption: 'Win a puzzle. Draw a postcard.', save: {}, run: async () => {} },
  album: { caption: 'Fill your album', save: { challenge: { race: { level: 9, factor: 3 }, ink: { level: 86, slack: 4 } } }, run: (p) => p.getByRole('button', { name: 'Album' }).click() },
  solved: {
    caption: 'Stamped: solved',
    // every square is filled but one tent, which is then pitched with two taps, as a player would
    save: { games: { [daily.id]: { marks: partly(daily, (i) => i !== lastTent), ms: 151000, hints: 0 } } },
    run: async (p) => {
      await openDaily(p);
      const n = daily.n;
      const box = await p.getByLabel(new RegExp(`${n} (by|×) ${n}`)).first().boundingBox();
      let cell = 0;
      for (let c = 10; c < 200; c++) if (Math.abs(Math.floor(c * 0.62) + c * n + 3 - box.width) < 0.5) cell = c;
      if (!cell) throw new Error(`cannot read the board size from ${box.width}`);
      const edge = Math.floor(cell * 0.62);
      const x = box.x + edge + 1.5 + ((lastTent % n) + 0.5) * cell;
      const y = box.y + edge + 1.5 + (Math.floor(lastTent / n) + 0.5) * cell;
      await p.mouse.click(x, y);
      await p.mouse.click(x, y);
    },
  },
};

/** name: the picture's size in pixels, the room left for the caption and the margins, and the screen it shows */
const PHONE = ['front', 'solve', 'ink', 'hint', 'album'];
const SIZES = {
  phone: { w: 1080, h: 1920, cap: 300, pad: 72, view: 390, scenes: PHONE },
  iphone: { w: 1290, h: 2796, cap: 400, pad: 86, view: 430, scenes: PHONE },
  foldable: { w: 1768, h: 2208, cap: 340, pad: 112, view: 712, scenes: ['front', 'solve', 'album'] },
  ipad13: { w: 2064, h: 2752, cap: 400, pad: 128, view: 900, scenes: ['front'] },
};

async function appShot(browser, url, scene, size) {
  const areaW = size.w - size.pad * 2;
  const areaH = size.h - size.cap - size.pad;
  const viewport = { width: size.view, height: Math.round((areaH / areaW) * size.view) };
  const context = await browser.newContext({ viewport, deviceScaleFactor: areaW / size.view, colorScheme: 'light' });
  await context.addInitScript((s) => localStorage.setItem('paper-pines/save-v1', JSON.stringify(s)), save(scene.save));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: new Date(`${TODAY}T10:00:00`) });
  await page.goto(url);
  await page.getByText('Paper Pines').first().waitFor();
  await page.waitForTimeout(600);
  await scene.run(page);
  await page.waitForTimeout(900);
  if (errors.length) throw new Error(errors.join('; '));
  const png = await page.screenshot();
  const board = await page.getByLabel(/\d+ (by|×) \d+/).first().screenshot().catch(() => null);
  await context.close();
  return { png, board };
}

const font = (name, file) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(app, 'node_modules/@expo-google-fonts', file)).toString('base64')})}`;
const FONTS = () =>
  font('PPSerif', 'newsreader/700Bold/Newsreader_700Bold.ttf') +
  font('PPItalic', 'newsreader/400Regular_Italic/Newsreader_400Regular_Italic.ttf') +
  font('PPSans', 'libre-franklin/700Bold/LibreFranklin_700Bold.ttf');

async function compose(browser, html, width, height, file) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<style>${FONTS()}*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden;background:${PAPER};color:${INK}}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, file) });
  await page.close();
  console.log(file, `${width}x${height}`);
}

(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  fs.mkdirSync(out, { recursive: true });
  let board = null;
  // the devices do not depend on each other, so they are made side by side
  const make = async ([device, size]) => {
    let number = 0;
    for (const key of size.scenes) {
      const scene = SCENES[key];
      const shot = await appShot(browser, url, scene, size);
      const type = Math.round(Math.min(size.cap * 0.27, size.w * 0.062));
      await compose(
        browser,
        `<div style="height:${size.cap}px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 ${size.pad}px">
           <div style="font:${type}px/1.1 PPSerif;text-align:center">${scene.caption}</div>
           <div style="width:100%;margin-top:${type * 0.5}px;border-top:4px solid ${INK};border-bottom:2px solid ${INK};height:11px"></div>
         </div>
         <img src="data:image/png;base64,${shot.png.toString('base64')}" style="display:block;margin:0 ${size.pad}px;width:${size.w - size.pad * 2}px;border:3px solid ${INK}">`,
        size.w,
        size.h,
        `${device}-${++number}-${key}.png`,
      );
    }
  };
  await Promise.all(Object.entries(SIZES).map(make));
  board = (await appShot(browser, url, SCENES.solved, SIZES.iphone)).board;
  // Google Play feature graphic: the masthead of the paper, and a solved board from the app.
  await compose(
    browser,
    `<div style="position:absolute;left:56px;top:0;bottom:0;width:540px;display:flex;flex-direction:column;justify-content:center;text-align:center">
       <div style="font:18px PPSans;letter-spacing:4px;text-transform:uppercase;color:${RED}">Tents and trees</div>
       <div style="font:80px/1.1 PPSerif;letter-spacing:-1px;margin:6px 0 14px">Paper Pines</div>
       <div style="border-top:5px solid ${INK};border-bottom:2px solid ${INK};height:13px"></div>
       <div style="font:32px PPItalic;margin-top:18px">One quiet logic puzzle a day</div>
     </div>
     <img src="data:image/png;base64,${board.toString('base64')}" style="position:absolute;right:56px;top:38px;width:424px;transform:rotate(3deg)">`,
    1024,
    500,
    'play-feature-graphic.png',
  );
  await browser.close();
  server.close();
})();

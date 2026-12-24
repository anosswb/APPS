/**
 * The seven store screenshots, taken from the real app in its web preview, with a caption above.
 * Run from apps/shift-app:  EXPO_OFFLINE=1 npx expo export --platform web  &&  node docs/store-shots/make.cjs
 * Sizes: iPhone 6.9" 1320x2868 (ios/), Google Play phone 1080x1920 (android/). The data is made up.
 */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = path.join(__dirname, '../..');
const DIST = path.join(APP, 'dist');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.png': 'image/png' };
const font = (pkg, name) => fs.readFileSync(path.join(APP, `node_modules/@expo-google-fonts/${pkg}/600SemiBold/${name}_600SemiBold.ttf`)).toString('base64');
const DISPLAY = font('bricolage-grotesque', 'BricolageGrotesque'), TEXT = font('instrument-sans', 'InstrumentSans');

const add = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const TODAY = '2026-12-16';
const cycle = 'DDOODDDOODDOOONNOONNNOONNOOO'.split('');
const on = (k) => cycle[(((Math.round((Date.parse(k) - Date.parse('2026-12-14')) / 864e5)) % 28) + 28) % 28];
const log = {};
for (let k = '2026-11-22', i = 0; k < TODAY; k = add(k, 1), i++) {
  if (on(k) === 'D') log[k] = { in: 358, out: i % 4 === 1 ? 1140 : 1084 };
  if (on(k) === 'N') log[k] = { in: 1079, out: 362 };
}
const pay = { rate: 23.5, weekHours: 40, weekPercent: 50, dayHours: 12, dayPercent: 50, nightPercent: 10, nightFrom: 1320, nightTo: 360, saturdayPercent: 0, sundayPercent: 25, holidayPercent: 100, periodWeeks: 2, periodStart: '2026-12-06', paydayAfter: 6, lunch: 30 };
const data = { v: 1, book: { '2026-12-16': { kind: 'work', start: 360, end: 1080 }, '2026-12-17': { kind: 'work', start: 360, end: 1080 } }, log, pattern: { id: '223-rotating', cycle, anchor: '2026-12-14', from: '2026-01-05' }, types: [{ id: 'N', name: 'Night', start: 1080, end: 360 }], notes: {}, tags: { '2026-12-24': 'vacation' },
  goal: { name: 'Truck tires', amount: 1200, share: 25, from: '2026-11-22' }, welcomed: true, remindAsked: true, plus: true, look: 'dark', shift: { start: 360, end: 1080 }, pay, stubs: {} };
const working = { ...data, log: { ...log, [TODAY]: { in: 356, out: null } } };

const click = (role, name) => (p) => p.getByRole(role, { name }).first().click();
const SHOTS = [
  { id: '1-next-rest', caption: 'Know when you rest', at: '05:10' },
  { id: '2-live-pay', caption: 'Watch your pay count up', at: '13:20', seed: working },
  { id: '3-extra-shift', caption: 'Is the extra shift worth it?', at: '10:20', steps: [click('tab', 'Calendar'), click('button', /^Monday 21/)], iosNote: 'Part of Plus' },
  { id: '4-calendar', caption: 'Any pattern, in seconds', at: '10:20', steps: [click('tab', 'Calendar')] },
  { id: '5-pay', caption: 'Hours and pay, estimated', at: '13:20', seed: working, steps: [click('tab', 'Pay')] },
  { id: '6-year', caption: 'Your year of days off', at: '10:20', steps: [click('tab', 'Calendar'), click('button', 'Year')] },
  { id: '7-my-day', caption: 'Your shift day, planned', at: '05:10', steps: [click('tab', 'My day')] },
];
const STORES = [
  { dir: 'ios', w: 1320, h: 2868, top: 480, screenW: 1170 },
  { dir: 'android', w: 1080, h: 1920, top: 330, screenW: 900 },
];
const PHONE_W = 390;

(async () => {
  const srv = http.createServer((q, r) => {
    let p = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
    r.setHeader('content-type', types[path.extname(p)] || 'application/octet-stream');
    fs.createReadStream(p).pipe(r);
  });
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch();
  // Both stores at the same time.
  await Promise.all(STORES.map(async (store) => {
    fs.mkdirSync(path.join(__dirname, store.dir), { recursive: true });
    const screenH = store.h - store.top;
    const view = { width: PHONE_W, height: Math.round((screenH * PHONE_W) / store.screenW) };
    for (const shot of SHOTS) {
      const app = await browser.newContext({ viewport: view, deviceScaleFactor: 3, colorScheme: 'dark', timezoneId: 'America/Chicago' });
      const page = await app.newPage();
      await page.clock.install({ time: new Date(`${TODAY}T${shot.at}:00-06:00`) });
      await page.addInitScript((x) => localStorage.setItem('shift-app/data', x), JSON.stringify(shot.seed ?? data));
      await page.goto(`http://localhost:${srv.address().port}/`);
      await page.waitForTimeout(700);
      await page.clock.runFor(1500);
      for (const step of shot.steps ?? []) { await step(page); await page.clock.runFor(1200); }
      await page.waitForTimeout(250);
      const screen = (await page.screenshot()).toString('base64');
      await app.close();

      const card = await browser.newPage({ viewport: { width: store.w, height: store.h } });
      const note = store.dir === 'ios' && shot.iosNote ? `<small>${shot.iosNote}</small>` : '';
      await card.setContent(`<style>
        @font-face{font-family:D;src:url(data:font/ttf;base64,${DISPLAY})}@font-face{font-family:T;src:url(data:font/ttf;base64,${TEXT})}
        body{margin:0;width:${store.w}px;height:${store.h}px;background:linear-gradient(#122458,#0A0B0D 45%);color:#fff;overflow:hidden}
        header{height:${store.top}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center}
        h1{font:${Math.round(store.w * 0.072)}px/1.1 D;margin:0;letter-spacing:-.02em;padding:0 ${Math.round(store.w * 0.07)}px}
        small{font:${Math.round(store.w * 0.032)}px T;color:#C6CAD1}
        img{display:block;margin:0 auto;width:${store.screenW}px;height:${screenH}px;border-radius:64px 64px 0 0;box-shadow:0 0 0 3px rgba(255,255,255,.16)}
      </style><header><h1>${shot.caption}</h1>${note}</header><img src="data:image/png;base64,${screen}">`);
      await card.evaluate(() => document.fonts.ready);
      await card.screenshot({ path: path.join(__dirname, store.dir, `${shot.id}.png`) });
      await card.close();
    }
  }));
  await browser.close();
  srv.close();
})();

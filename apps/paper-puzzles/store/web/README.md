# The three web pages

Do not edit the .html files: edit `store/privacy.md`, `terms.md` or `support.md` and run `node scripts/make-store-pages.js`.

**Before they go online**, replace `[DEVELOPER NAME]` and `[SUPPORT EMAIL]` in the three .md files. This repo is public: use an address made for the app, never a private one.

Free hosting: drag this folder onto app.netlify.com/drop, or use Cloudflare Pages. Then put the two links in `LEGAL` in `src/config/money.ts`.

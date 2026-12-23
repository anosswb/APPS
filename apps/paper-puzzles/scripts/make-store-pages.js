/**
 * Turns store/privacy.md, terms.md and support.md into the web pages in store/web/ (no packages needed).
 *   node scripts/make-store-pages.js
 * The pages are plain files: upload the store/web folder to any free static host.
 */
const fs = require('fs');
const path = require('path');

const store = path.join(__dirname, '..', 'store');
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  escape(s)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');

function body(markdown) {
  const out = [];
  let list = false;
  for (const line of markdown.split('\n')) {
    const item = line.startsWith('- ');
    if (list && !item) out.push('</ul>');
    if (!list && item) out.push('<ul>');
    list = item;
    if (item) out.push(`<li>${inline(line.slice(2))}</li>`);
    else if (line.startsWith('## ')) out.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith('# ')) out.push(`<h1>${inline(line.slice(2))}</h1>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('\n');
}

// The paper and ink of the app (src/theme/tokens.ts).
const STYLE = `:root{color-scheme:light dark;--paper:#F6F1E7;--ink:#22201C;--red:#B3261E}
@media (prefers-color-scheme:dark){:root{--paper:#181613;--ink:#EFE8DA;--red:#FF8A7A}}
body{margin:0;background:var(--paper);color:var(--ink);font:18px/1.55 Newsreader,Georgia,serif}
main{max-width:36rem;margin:0 auto;padding:24px 20px 56px;overflow-wrap:break-word}
header{text-align:center;font-weight:700;font-size:28px;border-bottom:5px double;padding-bottom:8px}
h1{font-size:30px;line-height:1.15}h2{font-size:21px;margin-top:28px}a{color:var(--red)}`;

fs.mkdirSync(path.join(store, 'web'), { recursive: true });
for (const [source, page] of [['support.md', 'index.html'], ['privacy.md', 'privacy.html'], ['terms.md', 'terms.html']]) {
  const markdown = fs.readFileSync(path.join(store, source), 'utf8');
  const title = markdown.split('\n')[0].replace(/^# /, '');
  fs.writeFileSync(
    path.join(store, 'web', page),
    `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<header>Paper Pines</header>
${body(markdown)}
</main>
</body>
</html>
`,
  );
  console.log(page);
}

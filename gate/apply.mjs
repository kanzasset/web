// Copies gate/gate-snippet.html into the head of every gated page.
// Run after changing the password: node gate/apply.mjs
// To change the password: put the new SHA-256 of "kz-web:<password>" in HASH in gate-snippet.html.
import { readFileSync, writeFileSync } from 'node:fs';

const snippet = readFileSync(new URL('./gate-snippet.html', import.meta.url), 'utf8').trim();
const pages = ['app/index.html', 'public/backoffice/index.html'];
const start = '<!-- Access gate:';
const end = '<!-- /Access gate -->';

for (const page of pages) {
  let html = readFileSync(page, 'utf8');
  const a = html.indexOf(start);
  if (a !== -1) {
    const b = html.indexOf(end, a) + end.length;
    html = html.slice(0, a) + snippet + html.slice(b);
  } else {
    html = html.replace(/<head>|<meta charset="utf-8">/i, (m) => `${m}\n${snippet}`);
  }
  writeFileSync(page, html);
  console.log('gated', page);
}

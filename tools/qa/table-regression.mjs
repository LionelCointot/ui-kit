// docs/specs/2026-12-cartes-repliables-dans-le-tableau.md, CA-48 : pour les stories existantes de lc-table, lc-data-table et lc-tree-table, le DOM rendu et les styles calculés sont identiques sur `main` et sur la branche.
//   node tools/qa/table-regression.mjs <Storybook construit de main> <Storybook construit de la branche>      (ex. dist/storybook de chaque arbre, après `npm run build-storybook`)
// Les stories sont prises dans `index.json` de main (titres Data/Table, Data/Data table, Data/Tree table) ; chacune doit exister dans la branche. Mouvement réduit, 1 280 px, attente d'un état calme.
// Comparé, pour chaque hôte `lc-table`, `lc-data-table`, `lc-tree-table` de la story : son `outerHTML` (attributs d'Angular et identifiants générés neutralisés) et les styles calculés (toutes les propriétés) d'une cellule d'en-tête
// (premier `th`) ; les nœuds commentaire sont retirés avant la comparaison du HTML, tous les écarts d'un hôte sont affichés, d'une cellule de données (premier `td` du corps) et de `.lc-table__scroll`. KO : écart, story absente de l'une des deux, hôte absent, erreur de page, ou aucune story comparée. Sortie jointe à la demande de fusion.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';
import { launch } from './launch.mjs';

const [mainDir, branchDir] = process.argv.slice(2);
if (!mainDir || !branchDir) { console.error('Usage : node tools/qa/table-regression.mjs <Storybook de main> <Storybook de la branche>'); process.exit(2); }
const TITLES = new Set(['Data/Table', 'Data/Data table', 'Data/Tree table']);
const index = async (dir) => Object.values(JSON.parse(await readFile(path.join(dir, 'index.json'), 'utf8')).entries ?? {});
const wanted = (await index(mainDir)).filter((e) => e.type === 'story' && TITLES.has(e.title)).map((e) => e.id);
const inBranch = new Set((await index(branchDir)).map((e) => e.id));

const servers = [await staticServer(path.resolve(mainDir), { base: null }), await staticServer(path.resolve(branchDir), { base: null })];
const browser = await launch();

/** Relevé d'une story : par hôte, HTML normalisé et styles calculés. S'exécute dans la page. */
const SNAPSHOT = () => {
  const styles = (el) => { if (!el) return null; const cs = getComputedStyle(el), out = {}; for (const name of cs) out[name] = cs.getPropertyValue(name); return out; };
  const hosts = [...document.querySelectorAll('#storybook-root lc-table, #storybook-root lc-data-table, #storybook-root lc-tree-table')];
  return hosts.map((host) => {
    // Les commentaires `<!---->` sont des ancres des blocs @if : sans boîte, sans effet sur les sélecteurs (CA-48, amendement du 2026-12-03).
    const clone = host.cloneNode(true);
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT);
    for (const node of [...(function* () { while (walker.nextNode()) yield walker.currentNode; })()]) node.remove();
    let html = clone.outerHTML;
    const ids = [...new Set([host, ...host.querySelectorAll('[id]')].map((e) => e.id).filter((id) => /\d/.test(id)))].sort((a, b) => b.length - a.length);
    ids.forEach((id, k) => { html = html.split(id).join(`ID${k}`); });
    html = html.replace(/\s(?:_ngcontent|_nghost)-[\w-]+=""/g, '').replace(/\sng-version="[^"]*"/g, '').replace(/\sng-reflect-[\w-]+="[^"]*"/g, '');
    return { tag: host.tagName.toLowerCase(), html, head: styles(host.querySelector('th')), cell: styles(host.querySelector('tbody td')), scroll: styles(host.querySelector('.lc-table__scroll')) };
  });
};

async function snapshot(server, id) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${server.base}/iframe.html?id=${id}&viewMode=story`);
    await page.waitForSelector('#storybook-root > *', { state: 'attached', timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    await calm(page, 250);
    return { hosts: await page.evaluate(SNAPSHOT), errors };
  } finally { await context.close(); }
}

/** Tous les écarts HTML, balise par balise (plus longue suite commune), en « - main » / « + branche ». */
const allDiffs = (a, b) => {
  const x = a.split(/(?<=>)/), y = b.split(/(?<=>)/), w = y.length + 1, t = new Uint32Array((x.length + 1) * w);
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) t[i * w + j] = x[i] === y[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { i++; j++; } else if (j < y.length && (i === x.length || t[i * w + j + 1] >= t[(i + 1) * w + j])) out.push(`+ ${y[j++].slice(0, 160)}`); else out.push(`- ${x[i++].slice(0, 160)}`);
  }
  return out;
};
const diffStyles = (a, b) => (a === null || b === null ? (a === b ? [] : ['présent d\'un seul côté']) : Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]).map((k) => `${k} : ${a[k]} contre ${b[k]}`));

let failures = 0, compared = 0, hostsCompared = 0;
const ko = (id, detail) => { failures += 1; console.log(`KO  ${id} : ${detail}`); };
try {
  for (const id of wanted) {
    if (!inBranch.has(id)) { ko(id, 'story absente de la branche'); continue; }
    const [a, b] = [await snapshot(servers[0], id), await snapshot(servers[1], id)];
    const problems = [];
    if (a.errors.length || b.errors.length) problems.push(`erreur de page (main : ${a.errors.join(' ; ') || 'aucune'}, branche : ${b.errors.join(' ; ') || 'aucune'})`);
    if (a.hosts.length === 0 || a.hosts.length !== b.hosts.length) problems.push(`hôtes : ${a.hosts.length} sur main, ${b.hosts.length} sur la branche`);
    a.hosts.forEach((host, k) => {
      const other = b.hosts[k];
      if (!other) return;
      hostsCompared += 1;
      if (host.tag !== other.tag) problems.push(`hôte ${k} : ${host.tag} contre ${other.tag}`);
      if (host.html !== other.html) problems.push(`hôte ${k} (${host.tag}) HTML, ${allDiffs(host.html, other.html).length} écart(s) : ${allDiffs(host.html, other.html).join(' ')}`);
      for (const part of ['head', 'cell', 'scroll']) { const d = diffStyles(host[part], other[part]); if (d.length) problems.push(`hôte ${k} styles ${part} : ${d.slice(0, 5).join(' ; ')}${d.length > 5 ? ` (+${d.length - 5})` : ''}`); }
    });
    compared += 1;
    if (problems.length) ko(id, problems.join(' | ')); else console.log(`OK  ${id} (${a.hosts.length} hôte${a.hosts.length > 1 ? 's' : ''})`);
  }
  if (compared === 0) ko('aucune story', 'aucune story de lc-table, lc-data-table ou lc-tree-table trouvée dans index.json de main');
} finally { await browser.close(); servers.forEach((s) => s.close()); }
console.log(failures ? `${failures} écart(s) sur ${compared} stories` : `identique : ${compared} stories, ${hostsCompared} hôtes`);
process.exit(failures > 0 ? 1 : 0);

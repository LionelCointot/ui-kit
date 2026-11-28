// Liste figée des critères vérifiés par les suites navigateur : `node tools/qa/criteres.mjs` écrit tools/qa/criteres.json, `--check` échoue si la liste a changé.
// Relève, par fichier de suite, l'étiquette de chaque `check(...)` / `report(...)` et de chaque ligne `${ok ? 'OK ' : 'KO '} …` écrite en direct.
// Une étiquette qui n'est pas un texte fixe (gabarit avec `${…}`, expression) va dans `dynamiques`, `${…}` normalisé ; les autres dans `fixes`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(dir, 'criteres.json');
const SKIP = /\.test\.mjs$|^(run|wait|static-server|criteres|launch)\.mjs$/;

/** Fin d'une chaîne ou d'un gabarit commençant en i (guillemet ou accent grave). */
const skipString = (s, i) => {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === q) return j + 1;
    else if (q === '`' && s[j] === '$' && s[j + 1] === '{') j = skipBraces(s, j + 1) - 1;
  }
  return s.length;
};
/** Fin de l'accolade ouverte en i (gabarits imbriqués compris). */
const skipBraces = (s, i) => {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '"' || c === "'" || c === '`') j = skipString(s, j) - 1;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return j + 1;
  }
  return s.length;
};
/** Saute un commentaire ou une expression régulière commençant en i ; renvoie i sinon. */
const skipOther = (s, i, prev) => {
  if (s[i] !== '/') return i;
  if (s[i + 1] === '/') { const e = s.indexOf('\n', i); return e < 0 ? s.length : e; }
  if (s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); return e < 0 ? s.length : e + 2; }
  if (!prev || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /(?:return|typeof)$/.test(prev)) {
    for (let j = i + 1, cls = false; j < s.length; j++) {
      if (s[j] === '\\') j++;
      else if (s[j] === '[') cls = true;
      else if (s[j] === ']') cls = false;
      else if (s[j] === '/' && !cls) return j + 1;
    }
  }
  return i;
};
/** Arguments de premier niveau de l'appel dont la parenthèse ouvrante est en i ; renvoie { args, end }. */
const parseArgs = (s, i) => {
  const args = [];
  let depth = 0, start = i + 1, prev = '(';
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '"' || c === "'" || c === '`') { j = skipString(s, j) - 1; prev = 'x'; continue; }
    const o = skipOther(s, j, prev);
    if (o !== j) { j = o - 1; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (--depth === 0) { args.push(s.slice(start, j)); return { args, end: j + 1 }; } }
    else if (c === ',' && depth === 1) { args.push(s.slice(start, j)); start = j + 1; }
    if (!/\s/.test(c)) prev = c;
  }
  return { args, end: s.length };
};

const norm = (t) => t.replace(/\$\{(?:[^{}`'"]|\{[^{}]*\}|'[^']*'|"[^"]*"|`[^`]*`)*\}/g, '${…}'); // gabarits imbriqués : un seul niveau d'accolades interne
/** Étiquette d'un argument : { label, dynamique }. */
const classify = (raw) => {
  const a = raw.trim();
  const q = a[0];
  if ((q === "'" || q === '"' || q === '`') && skipString(a, 0) === a.length) {
    const body = a.slice(1, -1).replace(/\\(['"`\\])/g, '$1');
    return q === '`' && body.includes('${') ? { label: norm(body), dynamique: true } : { label: body, dynamique: false };
  }
  return { label: `<expr> ${a.replace(/\s+/g, ' ')}`, dynamique: true };
};

/** Étiquettes d'une source : { fixes, dynamiques } triées, sans doublon. */
export const extract = (src) => {
  const defs = [...src.matchAll(/\bconst (?:check|report) = (?:async )?\(\s*(\w+)/g)].map((m) => ({ at: m.index, label: m[1] === 'ok' ? 1 : 0 }));
  const found = [];
  let prev = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const end = skipString(src, i);
      const live = c === '`' && src.slice(i, end).match(/^`\$\{[^`]*?'OK '[^`]*?'KO '\s*\}([\s\S]*)`$/); // ligne OK / KO écrite en direct
      if (live) { const l = norm(live[1]); if (/[\p{L}]/u.test(l.replace(/\$\{…\}/g, ''))) found.push(classify(`\`${live[1].trimStart()}\``)); }
      i = end - 1; prev = 'x'; continue;
    }
    const o = skipOther(src, i, prev);
    if (o !== i) { i = o - 1; continue; }
    if (/\w/.test(c) && !/[\w.$]/.test(src[i - 1] ?? '')) {
      const m = /^(check|report)\(/.exec(src.slice(i, i + 8));
      if (m) {
        const idx = [...defs].reverse().find((d) => d.at < i)?.label ?? 1;
        const { args, end } = parseArgs(src, i + m[1].length);
        if (args[idx] !== undefined) found.push(classify(args[idx]));
        i += m[1].length - 1; // les appels imbriqués dans les arguments restent vus
        prev = 'x';
        continue;
      }
    }
    if (!/\s/.test(c)) prev = c;
  }
  const uniq = (xs) => [...new Set(xs)].sort();
  return { fixes: uniq(found.filter((f) => !f.dynamique).map((f) => f.label)), dynamiques: uniq(found.filter((f) => f.dynamique).map((f) => f.label)) };
};

export const collect = () => Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.mjs') && !SKIP.test(f)).sort()
  .map((f) => [f, extract(readFileSync(path.join(dir, f), 'utf8'))]).filter(([, v]) => v.fixes.length + v.dynamiques.length));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const next = `${JSON.stringify(collect(), null, 1)}\n`;
  if (process.argv.includes('--check')) {
    let now = '';
    try { now = readFileSync(OUT, 'utf8'); } catch { /* absent : écart */ }
    if (now !== next) { console.error('KO tools/qa/criteres.json ne correspond plus aux étiquettes des suites : node tools/qa/criteres.mjs pour le régénérer (et dire pourquoi la liste change).'); process.exit(1); }
    console.log('OK liste des critères inchangée');
  } else { writeFileSync(OUT, next); console.log(`${OUT} écrit`); }
}

// `lc-event-calendar` (docs/specs/2026-12-calendrier-d-evenements.md, critères marqués N) sur le rendu réel. Aucune mesure au pixel ni durée : on compare à des cases.
//   node tools/qa/event-calendar-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { launch } from './launch.mjs';
import { staticServer } from './static-server.mjs';
import { calm } from './wait.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
const browser = await launch();
let failures = 0;
const check = (ok, label, detail = '') => { if (!ok) failures += 1; console.log(`${ok ? 'OK ' : 'KO '} ${label}${ok ? '' : ` : ${detail}`}`); };
const j = JSON.stringify;
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const relief = (name, base) => {
  const source = JSON.parse(readFileSync(path.join(root, 'packages', 'tokens', 'test-fixtures', `${name}.tokens.json`), 'utf8'));
  return { name, base, css: renderThemeCss({ ...fromDtcg(source, { name, extends: base }), name, extends: base }) };
};
const LIGHT = { name: 'clair', base: 'default' }, DARK = { name: 'sombre', base: 'dark' };
const THEMES = [LIGHT, DARK, relief('relief-clair', 'default'), relief('relief-sombre', 'dark')];

const CELL = '[role=gridcell][data-date]';
const at = (date) => `[role=gridcell][data-date="${date}"]`;
const DAY = 'button.lc-event-calendar__day';
const EVENT = 'button.lc-event-calendar__event';
const MORE = 'button.lc-event-calendar__more';
/** Une étape qui échoue (élément absent, délai) devient un KO et la suite continue. */
const step = async (label, { story = 'month', args, width = 1280, theme = LIGHT, motion = 'reduce', timezone, now }, run) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion, ...(timezone && { timezoneId: timezone }) });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    if (now) await page.clock.setFixedTime(new Date(now));
    await page.goto(`${server.base}/iframe.html?id=calendar-event-calendar--${story}&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector(CELL);
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    // Les arguments remplacent ceux de la story d'un bloc (par l'URL, Storybook les fondrait index par index avec les données d'exemple).
    if (args) await page.evaluate(([id, updatedArgs]) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: id, updatedArgs }), [`calendar-event-calendar--${story}`, args]);
    await calm(page, 300);
    await run(page);
  } catch (e) {
    check(false, label, String(e.message).split('\n')[0]);
  }
  await context.close();
};

const rect = (page, selector) => page.locator(selector).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; });
/** La barre commence dans la case `first` et finit dans la case `last` : ni avant ni après leurs bords, au-delà de leurs milieux. */
const covers = async (page, barSelector, first, last) => {
  const bar = await rect(page, barSelector), a = await rect(page, at(first)), b = await rect(page, at(last));
  return { ok: bar.l >= a.l - 1 && bar.l < (a.l + a.r) / 2 && bar.r <= b.r + 1 && bar.r > (b.l + b.r) / 2, bar, a, b };
};
/** Barre de la case `date` qui continue (ou non) avant et après. */
const idOf = (page, date, before, after) => page.locator(`${at(date)} ${EVENT}`).evaluateAll((list, [before, after]) => {
  const flag = (e, a) => e.getAttribute(a) !== null && e.getAttribute(a) !== 'false';
  return list.find((e) => flag(e, 'data-continues-before') === before && flag(e, 'data-continues-after') === after)?.dataset.eventId;
}, [before, after]);

await step('CA-2 barres du mois', {}, async (page) => {
  for (const [first, last, before, after] of [['2026-12-11', '2026-12-13', false, true], ['2026-12-14', '2026-12-15', true, false]]) {
    const id = await idOf(page, first, before, after);
    const result = id ? await covers(page, `${at(first)} ${EVENT}[data-event-id="${id}"]`, first, last) : { ok: false };
    check(result.ok, `CA-2 barre du ${first} au ${last} : elle couvre exactement ses cases`, j([id, result]));
  }
});

await step('CA-2 d\'un mois sur l\'autre', { story: 'playground', args: { date: '2026-12-14', events: [{ id: 'qa-cross', title: 'Atelier', start: '2026-11-30', end: '2026-12-08' }] } }, async (page) => {
  for (const [first, last] of [['2026-11-30', '2026-12-06'], ['2026-12-07', '2026-12-08']]) {
    const result = await covers(page, `${at(first)} ${EVENT}[data-event-id="qa-cross"]`, first, last);
    check(result.ok, `CA-2 d'un mois sur l'autre, du ${first} au ${last}`, j(result));
  }
});

await step('CA-3 rangées', {}, async (page) => {
  const clashes = await page.evaluate(([CELL, EVENT]) => {
    const cells = [...document.querySelectorAll(CELL)];
    const bars = [...document.querySelectorAll(EVENT)].map((e) => ({ id: e.dataset.eventId, box: e.getBoundingClientRect() }));
    const wide = cells[0].getBoundingClientRect().width / 2;
    if (!bars.some(({ box }) => box.width > wide)) return ['aucune barre rendue'];
    return cells.flatMap((cell) => {
      const c = cell.getBoundingClientRect(), x = (c.left + c.right) / 2;
      const here = bars.filter(({ box }) => box.width > wide && box.left <= x && box.right >= x && box.top >= c.top - 1 && box.bottom <= c.bottom + 1);
      return here.flatMap((a, i) => here.slice(i + 1).filter((b) => a.id !== b.id && a.box.top < b.box.bottom - 1 && b.box.top < a.box.bottom - 1).map((b) => [cell.dataset.date, a.id, b.id]));
    });
  }, [CELL, EVENT]);
  check(clashes.length === 0, 'CA-3 deux événements qui partagent un jour n\'ont jamais la même rangée', j(clashes));
});

/** Par case : boutons d'événement, n du « + n », total annoncé par le jour, et débordements. */
const tally = (page) => page.evaluate(([CELL, DAY, EVENT, MORE]) => [...document.querySelectorAll(CELL)].map((cell) => {
  const day = cell.querySelector(DAY), c = cell.getBoundingClientRect();
  const name = day.getAttribute('aria-label') ?? day.textContent;
  const total = Number(name.replace(/\d{1,2}(er)?\s+\p{L}+\s+\d{4}/giu, ' ').match(/\d+/)?.[0] ?? 0);
  const shown = [...cell.querySelectorAll(EVENT)];
  const spill = shown.filter((e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && b.bottom > c.bottom + 1; }).length;
  return { date: cell.dataset.date, total, shown: shown.length, n: Number(cell.querySelector(MORE)?.textContent.match(/\d+/)?.[0] ?? 0), spill };
}), [CELL, DAY, EVENT, MORE]);

await step('CA-4 hauteur', { story: 'fills-height' }, async (page) => {
  const resize = async (height) => {
    await page.locator('[data-qa-frame]').evaluate((e, height) => { e.style.height = height; }, height);
    await calm(page, 250);
    return tally(page);
  };
  const right = (cells) => cells.filter((c) => c.shown + c.n !== c.total || c.shown > 3 || c.spill);
  const tall = await resize('100rem'), short = await resize('4rem'), again = await resize('100rem');
  for (const [label, cells] of [['haut', tall], ['bas', short], ['de nouveau haut', again]]) {
    check(right(cells).length === 0, `CA-4 cadre ${label} : au plus maxPerDay rangées dans la case, « + n » exact`, j(right(cells)));
  }
  const busy = tall.reduce((a, b) => (b.total > a.total ? b : a));
  const low = short.find((c) => c.date === busy.date);
  check(busy.total > 3 && busy.shown === 3 && low.shown < 3 && low.n > busy.n, 'CA-4 moins de rangées quand la hauteur manque', j([busy, low]));
  check(j(again) === j(tall), 'CA-4 le compte suit un redimensionnement dans les deux sens', j([tall, again]));
});

await step('CA-6 activation au clavier', {}, async (page) => {
  const title = () => page.locator('[aria-live], [role=status]').allTextContents().then((t) => t.join(' '));
  await page.locator(`${at('2026-12-14')} ${EVENT}`).first().press('Enter');
  await calm(page, 100);
  check(/décembre 2026/i.test(await title()), 'CA-6 Entrée sur un événement : le mois ne change pas', await title());
  for (const key of ['Enter', 'Space']) {
    await page.locator(`${at('2026-11-30')} ${DAY}`).press(key);
    await calm(page, 150);
    check(/novembre 2026/i.test(await title()), `CA-6 ${key} sur un jour voisin : son mois s'affiche`, await title());
    await page.locator(`${at('2026-11-30')} ${DAY}`).press('PageDown');
    await calm(page, 150);
  }
});

/** Où est le focus : case, genre, événement. */
const where = (page) => page.evaluate(() => {
  const a = document.activeElement;
  const kind = a.matches('.lc-event-calendar__day') ? 'day' : a.matches('.lc-event-calendar__event') ? a.dataset.eventId : a.matches('.lc-event-calendar__more') ? 'more' : 'outside';
  return `${a.closest('[role=gridcell]')?.dataset.date ?? '-'} ${kind}`;
});

await step('CA-9 ordre de Tab', {}, async (page) => {
  const busy = (await tally(page)).reduce((a, b) => (b.total > a.total ? b : a)).date;
  // 14 (jour choisi de la story), 15 (barre commencée la veille), puis le jour le plus chargé.
  await page.locator(`${at('2026-12-14')} ${DAY}`).focus();
  let date = '2026-12-14';
  for (const target of ['2026-12-14', '2026-12-15', busy]) {
    let moves = Math.round((Date.parse(target) - Date.parse(date)) / 86400000);
    while (moves) { await page.keyboard.press(moves > 0 ? 'ArrowRight' : 'ArrowLeft'); moves -= Math.sign(moves); }
    date = target;
    await calm(page, 100);
    const inside = await page.locator(at(date)).evaluate((cell) => [...cell.querySelectorAll('.lc-event-calendar__event, .lc-event-calendar__more')].map((e) => e.dataset.eventId ?? 'more'));
    const expected = [`${date} day`, ...inside.map((kind) => `${date} ${kind}`), '- outside'];
    const seen = [await where(page)];
    for (let i = 1; i < expected.length; i += 1) { await page.keyboard.press('Tab'); seen.push(await where(page)); }
    check(j(seen) === j(expected), `CA-9 Tab depuis le ${date} : jour, ses événements, « + n », sortie`, j({ seen, expected }));
    for (let i = expected.length - 2; i >= 0; i -= 1) { await page.keyboard.press('Shift+Tab'); seen[i] = await where(page); }
    check(j(seen.slice(0, -1)) === j(expected.slice(0, -1)), `CA-9 Maj + Tab depuis le ${date} : même ordre à rebours`, j({ seen, expected }));
  }
});

for (const theme of THEMES) {
  for (const [story, width] of [['month', 1280], ['month', 360], ['states', 1280]]) {
    await step(`CA-10 axe ${theme.name} ${story} ${width} px`, { story, width, theme }, async (page) => {
      await page.addScriptTag({ content: axeSource });
      const found = await axeRun(page, {});
      // Règles de page entière, sans objet pour une story isolée.
      const real = found.filter((v) => !['region', 'landmark-one-main', 'page-has-heading-one'].includes(v.id));
      check(real.length === 0, `CA-10 axe ${theme.name} ${story} à ${width} px : aucune violation`, j(real));
    });
  }
}

for (const [label, story, width, css] of [
  ['conteneur étroit dans une page large', 'narrow', 1280, ''],
  ['page à 200 % (800 px de large)', 'month', 400, ''],
  ['texte seul à 200 % (800 px de large)', 'month', 800, 'html { font-size: 200% !important; }'],
]) {
  await step(`CA-12 ${label}`, { story, width }, async (page) => {
    if (css) { await page.addStyleTag({ content: css }); await calm(page, 300); }
    const state = await page.evaluate(([CELL, EVENT, MORE]) => ({
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // Un bouton retiré : absent, non rendu, ou hors tabulation et hors lecteur d'écran.
      left: [...document.querySelectorAll(`${EVENT}, ${MORE}`)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && !(e.tabIndex < 0 && e.closest('[aria-hidden="true"]'))).length,
      cells: document.querySelectorAll(CELL).length,
    }), [CELL, EVENT, MORE]);
    check(state.left === 0, `CA-12 ${label} : des points, plus de bouton d'événement ni de « + n »`, j(state));
    check(state.scroll <= 0, `CA-12 ${label} : aucun défilement horizontal`, j(state));
    const blocked = [];
    for (let i = 0; i < state.cells; i += 1) await page.locator(CELL).nth(i).locator(DAY).click({ trial: true, timeout: 1000 }).catch(() => blocked.push(i));
    check(state.cells > 0 && blocked.length === 0, `CA-12 ${label} : chaque jour est activable`, j(blocked));
    const low = await page.locator(CELL).evaluateAll((cells) => cells.filter((c) => c.getBoundingClientRect().height < 44).map((c) => c.dataset.date));
    check(low.length === 0, `CA-12 ${label} : la case, cible entière, fait 44 px de haut au moins`, j(low));
    if (story === 'month') {
      const totals = (await tally(page)).map((c) => c.total);
      check(totals.includes(5), `CA-12 ${label} : le nom du jour donne le total`, j(totals));
    }
  });
}

for (const motion of ['reduce', 'no-preference']) {
  await step(`CA-14 ${motion}`, { motion }, async (page) => {
    await page.locator(`${at('2026-12-14')} ${DAY}`).focus();
    const record = () => page.evaluate(() => {
      window.__qaMotion = 0;
      const end = performance.now() + 1500;
      const tick = () => {
        const host = document.querySelector('lc-event-calendar');
        window.__qaMotion += document.getAnimations().filter((a) => host.contains(a.effect?.target) && a.effect.getComputedTiming().duration > 1).length;
        if (performance.now() < end) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const moved = async (key) => {
      await calm(page, 400);
      await record();
      await page.keyboard.press(key);
      await page.waitForTimeout(1600); // fenêtre d'observation : rien à attendre quand rien ne s'anime
      return page.evaluate(() => window.__qaMotion);
    };
    const month = await moved('PageDown');
    if (motion === 'reduce') check(month === 0, 'CA-14 mouvement réduit : changer de mois ne lance aucune animation', String(month));
    else check(month > 0, 'CA-14 sans réduction : changer de mois lance une animation', String(month));
  });
}

const zones = ['UTC', 'Pacific/Kiritimati', 'America/Los_Angeles', 'America/Santiago'];
/** Les mois des changements d'heure de Santiago et Los Angeles, et le mois de la story. */
for (const [label, options] of [
  ['mois de la story', {}],
  ['avril 2026', { story: 'playground', args: { date: '2026-04-15', events: [{ id: 'qa-dst', title: 'Atelier', start: '2026-04-03', end: '2026-04-07' }, { id: 'qa-one', title: 'Réunion', start: '2026-04-05' }] } }],
  ['septembre 2026', { story: 'playground', args: { date: '2026-09-15', events: [{ id: 'qa-dst', title: 'Atelier', start: '2026-09-04', end: '2026-09-08' }, { id: 'qa-one', title: 'Réunion', start: '2026-09-06' }] } }],
  ['novembre 2026', { story: 'playground', args: { date: '2026-11-15', events: [{ id: 'qa-dst', title: 'Atelier', start: '2026-10-30', end: '2026-11-03' }, { id: 'qa-one', title: 'Réunion', start: '2026-11-01' }] } }],
]) {
  const seen = [];
  for (const timezone of zones) {
    await step(`CA-16 ${label} ${timezone}`, { ...options, timezone }, async (page) => {
      seen.push(await page.evaluate(([CELL, DAY, EVENT, MORE]) => JSON.stringify([...document.querySelectorAll(CELL)].map((cell) => [
        cell.dataset.date,
        cell.querySelector(DAY).getAttribute('aria-label') ?? cell.querySelector(DAY).textContent,
        [...cell.querySelectorAll(`${EVENT}, ${MORE}`)].map((e) => [e.dataset.eventId, e.dataset.continuesBefore, e.dataset.continuesAfter, e.getAttribute('aria-label') ?? e.textContent]),
      ])), [CELL, DAY, EVENT, MORE]));
    });
  }
  check(seen.length === zones.length && seen.every((s) => s === seen[0]), `CA-16 ${label} : mêmes jours, mêmes barres, mêmes noms sous les quatre fuseaux`, j(seen.map((s) => s === seen[0])));
}

/** Image d'une case de la story `playground` pour un événement donné ; `width` 360 : points. */
const picture = async (label, width, event, extra = {}) => {
  let image = null;
  await step(label, { story: 'playground', width, args: { date: '2026-12-14', events: [{ id: 'qa-look', title: 'Atelier', start: '2026-12-16', ...event }], ...extra } }, async (page) => {
    await page.locator(`${at('2026-12-16')}`).waitFor();
    image = (await page.locator(at('2026-12-16')).screenshot({ animations: 'disabled' })).toString('base64');
  });
  return image;
};
for (const [width, shape] of [[1280, 'la barre'], [360, 'le point']]) {
  const plain = await picture(`CA-19 défaut ${width}`, width, {});
  const explicit = await picture(`CA-19 explicite ${width}`, width, { themeColor: 'primary', appearance: 'soft', marker: 'circle' });
  check(plain !== null && plain === explicit, `CA-19 sur ${shape}, les défauts sont primary, soft, circle`, 'les cases diffèrent');
  for (const [key, value] of [['themeColor', 'error'], ['appearance', 'solid'], ['marker', 'square'], ['icon', 'check']]) {
    const other = await picture(`CA-19 ${key} ${width}`, width, { [key]: value });
    check(other !== null && plain !== null && other !== plain, `CA-19 ${key} se lit sur ${shape}`, 'case identique au défaut');
  }
}
const closed = await picture('CA-18 sans currentId', 1280, {});
const current = await picture('CA-18 avec currentId', 1280, {}, { currentId: 'qa-look' });
check(closed !== null && current !== null && closed !== current, 'CA-18 l\'événement ouvert se voit sur sa barre', 'case identique');

const show = (page, updatedArgs) => page.evaluate((updatedArgs) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: 'calendar-event-calendar--playground', updatedArgs }), updatedArgs).then(() => calm(page, 300));
const five = (date) => [1, 2, 3, 4, 5].map((i) => ({ id: `qa-${date}-${i}`, title: `Atelier ${i}`, start: date }));
const months = { '2026-11-10': 6, '2026-12-10': 5 };
const events = Object.keys(months).flatMap(five);

await step('CA-4 changement de mois', { story: 'playground' }, async (page) => {
  /** Boutons d'événement de la case du 10 : autant que de rangées. */
  const rows = async (date) => {
    await show(page, { date, events, maxPerDay: 5 });
    return page.locator(`${at(date)} ${EVENT}`).count();
  };
  for (const height of ['600px', '680px', '760px', '840px', '920px']) {
    for (const [from, to] of [['2026-11-10', '2026-12-10'], ['2026-12-10', '2026-11-10']]) {
      const open = async (date) => {
        await page.reload();
        await page.waitForSelector(CELL);
        await page.locator('lc-event-calendar').evaluate((e, height) => { e.style.height = height; }, height);
        return rows(date);
      };
      const direct = await open(to);
      await open(from);
      const after = await rows(to);
      check(direct === after, `CA-4 hauteur ${height}, de ${months[from]} à ${months[to]} semaines : mêmes rangées qu'en ouverture directe`, j({ direct, after }));
    }
  }
});

const LINE = '.lc-event-calendar__line';
const MARK = '.lc-event-calendar__dot, .lc-event-calendar__dot-icon';
await step('CA-12 traits', { story: 'playground', width: 360 }, async (page) => {
  await show(page, { date: '2026-12-14', events: [{ id: 'qa-a', title: 'Atelier', start: '2026-12-14', end: '2026-12-15', themeColor: 'success' }, { id: 'qa-b', title: 'Réunion', start: '2026-12-15', end: '2026-12-18', themeColor: 'error' }] });
  const lines = (date) => page.locator(`${at(date)} ${LINE}`).evaluateAll((list) => list.map((e) => { const b = e.getBoundingClientRect(); return { colour: getComputedStyle(e).backgroundColor, l: b.left, r: b.right, t: b.top, w: b.width, h: b.height }; }).filter((b) => b.w > 0 && b.h > 0));
  for (const [edge, days] of [['2026-12-14', ['14', '15']], ['2026-12-18', ['15', '16', '17', '18']]]) {
    const colour = (await lines(edge))[0]?.colour;
    const seen = [];
    for (const d of days) seen.push((await lines(`2026-12-${d}`)).find((line) => line.colour === colour));
    check(seen.every(Boolean), `CA-12 trait du ${days[0]} au ${days.at(-1)} : présent dans chaque case`, j(seen));
    check(seen.every((line) => line && Math.abs(line.t - seen[0].t) < 0.5), `CA-12 trait du ${days[0]} au ${days.at(-1)} : à la même hauteur dans toutes les cases`, j(seen));
    check(seen.every((line, i) => i === 0 || (line && seen[i - 1] && line.l <= seen[i - 1].r + 0.5)), `CA-12 trait du ${days[0]} au ${days.at(-1)} : continu d'une case à l'autre`, j(seen));
  }
});

await step('CA-19 points en étroit', { story: 'playground', width: 360 }, async (page) => {
  await show(page, { date: '2026-12-14', events: five('2026-12-16').slice(0, 4).map((e, i) => (i ? e : { ...e, icon: 'check' })) });
  const c = await rect(page, at('2026-12-16'));
  const marks = await page.locator(`${at('2026-12-16')}`).locator(MARK).evaluateAll((list) => list.map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }).filter((b) => b.w > 0 && b.h > 0));
  check(marks.length === 3, 'CA-12 case chargée : trois points présents', j(marks));
  check(marks.length > 0 && marks.every((m) => Math.abs(m.w - m.h) < 0.5), 'CA-19 case chargée : points non déformés (largeur = hauteur)', j(marks));
  check(marks.length > 0 && marks.every((m) => m.l >= c.l - 0.5 && m.r <= c.r + 0.5 && m.t >= c.t - 0.5 && m.b <= c.b + 0.5), 'CA-19 case chargée : points contenus dans la case', j([c, marks]));
});

const crowded = { date: '2026-12-14', events: [...[1, 2, 3].map((i) => ({ id: `qa-span-${i}`, title: `Réunion ${i}`, start: '2026-12-16', end: '2026-12-18' })), ...[1, 2, 3, 4].map((i) => ({ id: `qa-one-${i}`, title: `Atelier ${i}`, start: '2026-12-16' }))] };
for (const [label, width, css] of [['320 px', 320, ''], ['360 px', 360, ''], ['600 px', 600, ''], ['texte à 200 %', 800, 'html { font-size: 200% !important; }']]) {
  await step(`CA-12 repères contenus ${label}`, { story: 'playground', width }, async (page) => {
    if (css) await page.addStyleTag({ content: css });
    await show(page, crowded);
    // Un trait continu rejoint la case voisine : pour lui, seul le haut et le bas comptent.
    const { count, out } = await page.evaluate(([CELL, MARKS]) => {
      let count = 0;
      const out = [...document.querySelectorAll(CELL)].flatMap((cell) => {
        const c = cell.getBoundingClientRect();
        return [...cell.querySelectorAll(MARKS)].map((e) => [e.className.baseVal ?? e.className, e.getBoundingClientRect()]).filter(([, b]) => b.width > 0 && b.height > 0 && ++count)
          .filter(([name, b]) => b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5 || (!String(name).includes('__line') && (b.left < c.left - 0.5 || b.right > c.right + 0.5)))
          .map(([name, b]) => [cell.dataset.date, String(name).split(' ')[0], Math.round(b.bottom - c.bottom)]);
      });
      return { count, out };
    }, [CELL, `${LINE}, ${MARK}, .lc-event-calendar__overflow`]);
    check(count > 0 && out.length === 0, `CA-12 ${label} : tous les repères d'une case sont contenus dans la case`, j({ count, out: out.slice(0, 6) }));
  });
}

const week = { date: '2026-12-14', events: [{ id: 'qa-long', title: 'Atelier', start: '2026-12-14', end: '2026-12-18' }] };
await step('CA-9 anneau depuis un jour de suite', { story: 'playground' }, async (page) => {
  await show(page, week);
  const shot = async () => (await page.locator(at('2026-12-14')).screenshot({ animations: 'disabled' })).toString('base64');
  await page.locator(`${at('2026-12-14')} ${DAY}`).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await calm(page, 200);
  const idle = await shot(); // le focus est sur le jour 16 : rien de focalisé sur la case du 14
  await page.keyboard.press('Tab');
  await calm(page, 200);
  check((await where(page)) === '2026-12-16 qa-long' && (await shot()) !== idle, 'CA-9 le focus d\'une barre pris depuis un jour de suite se voit sur la barre', await where(page));
});

await step('CA-6 clic au milieu d\'une barre', { story: 'playground' }, async (page) => {
  await show(page, week);
  const bar = await rect(page, `${at('2026-12-14')} ${EVENT}`), cell = await rect(page, at('2026-12-16'));
  const x = (cell.l + cell.r) / 2, y = (bar.t + bar.b) / 2;
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button.lc-event-calendar__event')?.dataset.eventId ?? null, [x, y]);
  await page.mouse.click(x, y);
  await calm(page, 150);
  const selected = await page.locator('[aria-selected="true"]').getAttribute('data-date');
  check(hit === 'qa-long' && selected === '2026-12-14', 'CA-6 clic au milieu d\'une barre de plusieurs jours : l\'événement, pas le jour', j({ hit, selected }));
});

await step('CA-15 passage en étroit', { story: 'playground' }, async (page) => {
  await show(page, week);
  await page.locator(`${at('2026-12-14')} ${DAY}`).focus();
  await page.keyboard.press('Tab');
  await page.setViewportSize({ width: 360, height: 900 });
  await calm(page, 300);
  check((await where(page)) === '2026-12-14 day', 'CA-15 passage en étroit : le focus d\'un événement revient à son jour', await where(page));
});

await step('CA-15 passage en étroit, focus ailleurs', { story: 'playground' }, async (page) => {
  await show(page, week);
  await page.locator(`${at('2026-12-14')} ${DAY}`).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab'); // sort de la grille, vers l'en-tête
  const held = () => page.evaluate(() => (document.activeElement.closest('[role=grid]') ? 'grille' : document.activeElement.textContent.trim() || document.activeElement.getAttribute('aria-label')));
  const before = await held();
  await page.setViewportSize({ width: 360, height: 900 });
  await calm(page, 300);
  check(before !== 'grille' && (await held()) === before, 'CA-15 passage en étroit : un focus hors de la grille n\'est pas repris', j([before, await held()]));
});

/** Sens (signe en x) du départ de chaque animation de la grille au changement de mois. */
{
  await step('CA-14 sens du glissement', { motion: 'no-preference' }, async (page) => {
    const starts = async (key) => {
      await page.locator('[role=gridcell][aria-selected="true"] button.lc-event-calendar__day').focus();
      await calm(page, 400);
      await page.evaluate(() => {
        const signs = (window.__qaSigns = new Set());
        const end = performance.now() + 1500;
        const x = (f) => Number(String(f.translate ?? '').match(/^-?[\d.]+/)?.[0] ?? String(f.transform ?? '').match(/(?:translate(?:X|3d)?\(|matrix\((?:[^,]+,){4})\s*(-?[\d.]+)/)?.[1] ?? 0);
        const tick = () => {
          const host = document.querySelector('lc-event-calendar');
          for (const a of document.getAnimations()) if (a.playState === 'running' && host.contains(a.effect?.target)) { const frames = a.effect.getKeyframes(), s = Math.sign(x(frames[0]));
            if (s && !x(frames.at(-1))) signs.add(s); // le mois entrant : part d'un côté, finit en place
          }
          if (performance.now() < end) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await page.keyboard.press(key);
      await page.waitForTimeout(1600); // fenêtre d'observation
      return page.evaluate(() => [...window.__qaSigns]);
    };
    const next = await starts('PageDown'), previous = await starts('PageUp');
    check(next.length === 1 && previous.length === 1 && next[0] === -previous[0], 'CA-14 suivant et précédent glissent en sens opposés', j({ next, previous }));
  });
}

await browser.close();
server.close();
console.log(failures ? `${failures} KO` : 'tout est OK');
process.exit(failures ? 1 : 0);

// `lc-event-calendar` (docs/specs/2026-12-calendrier-d-evenements.md, critères marqués N) sur le rendu réel. Aucune mesure au pixel ni durée : on compare à des cases.
//   node tools/qa/event-calendar-browser.mjs [--browser chromium|webkit]   Storybook statique (STORYBOOK_DIR ou dist/storybook)
//   QA_STEP=<expression> : les seules étapes dont le libellé correspond.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDtcg, renderThemeCss } from '../../packages/tokens/theme/index.js';
import { axeRun } from './axe.mjs';
import { isCalm } from './reduced.mjs';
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
/** Change les arguments de la story. Envoyés avant la fin du premier rendu, Storybook ne les applique qu'après lui (400 ms et plus) : la page paraît au repos avec les anciens. */
const send = async (page, storyId, updatedArgs) => {
  await page.waitForFunction(() => ['finished', 'errored'].includes(window.__STORYBOOK_PREVIEW__?.currentRender?.phase));
  await page.evaluate((change) => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', change), { storyId, updatedArgs });
};
const step = async (label, { story = 'month', title = 'calendar-event-calendar', args, width = 1280, theme = LIGHT, motion = 'reduce', timezone, now, forced, touch, ready = CELL }, run) => {
  // `QA_STEP=CA-22` : les seules étapes dont le libellé contient le fragment (mise au point ; la suite entière fait foi).
  if (process.env.QA_STEP && !new RegExp(process.env.QA_STEP).test(label)) return;
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: motion, ...(timezone && { timezoneId: timezone }), ...(forced && { forcedColors: 'active' }), ...(touch && { hasTouch: true, isMobile: true }) });
  await context.addInitScript(`window.__qaCalm = ${isCalm}`);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    if (now) await page.clock.setFixedTime(new Date(now));
    await page.goto(`${server.base}/iframe.html?id=${title}--${story}&viewMode=story&globals=theme:${theme.base}`);
    await page.waitForSelector(ready);
    if (theme.css) {
      await page.addStyleTag({ content: theme.css });
      await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme.name);
    }
    // Les arguments remplacent ceux de la story d'un bloc (par l'URL, Storybook les fondrait index par index avec les données d'exemple).
    if (args) await send(page, `${title}--${story}`, args);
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
  for (const [story, width] of [['month', 1280], ['month', 360], ['month', 390], ['states', 1280]]) {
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
        window.__qaMotion += document.getAnimations().filter((a) => host.contains(a.effect?.target) && a.effect.getComputedTiming().duration > 1 && (!matchMedia('(prefers-reduced-motion: reduce)').matches || !window.__qaCalm({ duration: a.effect.getComputedTiming().duration, delay: a.effect.getComputedTiming().delay, props: a.effect.getKeyframes().flatMap((k) => Object.keys(k)) }))).length;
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
    if (motion === 'reduce') check(month === 0, 'CA-14 mouvement réduit : changer de mois ne déplace rien, au plus un fondu de 200 ms (n° 43)', String(month));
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
for (const [width, shape] of [[1280, 'la barre'], [360, 'le point'], [390, 'le point']]) {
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

const show = (page, updatedArgs) => send(page, 'calendar-event-calendar--playground', updatedArgs).then(() => calm(page, 300));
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
for (const [label, width, css] of [['320 px', 320, ''], ['360 px', 360, ''], ['390 px', 390, ''], ['600 px', 600, ''], ['texte à 200 %', 800, 'html { font-size: 200% !important; }']]) {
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

// ---------------------------------------------------------------- Livraison 2 : semaine et jour (section 5.5)
// La page à l'écran : sur un calendrier étroit, la vue jour en a deux autres, inertes.
const HOURS = '.lc-event-calendar__hours:not([data-period="aside"] *)';
const HEAD = 'button.lc-event-calendar__head';
const col = (date) => `.lc-event-calendar__column[data-date="${date}"]`;
const blockAt = (date, id) => `${col(date)} [data-event-id="${id}"]`;
const timed = (id, date, from, to, more = {}) => ({ id, title: `Atelier ${id}`, start: `${date}T${from}`, ...(to && { end: `${date}T${to}` }), ...more });
const allDay = (id, date, more = {}) => ({ id, title: `Réunion ${id}`, start: date, ...more });
const box = (page, selector) => page.locator(selector).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; });
/** Bas de ce qui est collé en haut du défileur : en-têtes et bande. */
const stuck = (page) => page.evaluate((HOURS) => Math.max(document.querySelector(HOURS).getBoundingClientRect().top, ...[...document.querySelectorAll('.lc-event-calendar__head, .lc-event-calendar__band')].map((e) => e.getBoundingClientRect().bottom)), HOURS);
/** La story `playground` passée à la semaine (ou au jour) avec ses arguments. */
const hours = (label, args, options, run) =>
  step(label, { story: 'playground', now: '2026-12-14T06:00:00', ...options }, async (page) => {
    await show(page, { view: 'week', date: '2026-12-14', events: [], ...args });
    await page.waitForSelector(HOURS);
    await run(page);
  });
const sized = async (page, height) => {
  await page.locator('lc-event-calendar').evaluate((e, height) => { e.style.height = height; }, height);
  await calm(page, 300);
};

await hours('CA-21 hauteurs', { events: [timed('a', '2026-12-15', '09:00', '10:00'), timed('b', '2026-12-15', '10:00', '12:00'), timed('c', '2026-12-15', '14:00', '15:00'), timed('i', '2026-12-16', '09:00'), timed('s', '2026-12-16', '11:00', '11:15'), { id: 'n', title: 'Atelier n', start: '2026-12-17T22:00', end: '2026-12-18T02:00' }, timed('fin', '2026-12-19', '23:50')] }, {}, async (page) => {
  const a = await box(page, blockAt('2026-12-15', 'a')), b = await box(page, blockAt('2026-12-15', 'b')), c = await box(page, blockAt('2026-12-15', 'c'));
  const near = (value, hours) => Math.abs(value / a.h - hours) < 0.2;
  check(a.h > 10 && near(b.h, 2) && near(b.t - a.t, 1) && near(c.t - a.t, 5), 'CA-21 les blocs sont à la hauteur de leurs heures et de leur durée', j([a, b, c]));
  const i = await box(page, blockAt('2026-12-16', 'i')), s = await box(page, blockAt('2026-12-16', 's'));
  check(near(i.t - a.t, 0) && near(i.h, 0.75) && near(s.h, 0.75) && near(s.t - a.t, 2), 'CA-21 un instant et un quart d\'heure ont la hauteur de 45 minutes', j([a, i, s]));
  const late = await box(page, blockAt('2026-12-17', 'n')), early = await box(page, blockAt('2026-12-18', 'n'));
  check(near(late.t - a.t, 13) && near(late.h, 2) && near(early.t - a.t, -9) && near(early.h, 2), 'CA-21 de 22:00 à 02:00 : la fin d\'un jour puis le début du suivant', j([a, late, early]));
  const end = await box(page, blockAt('2026-12-19', 'fin')), column = await box(page, col('2026-12-19'));
  check(end.b <= column.b + 1, 'CA-21 un bloc ne dépasse pas minuit', j([end, column]));
  const layout = [];
  for (let d = 14; d <= 20; d += 1) layout.push({ head: await box(page, `${HEAD}[data-date="2026-12-${d}"]`), column: await box(page, col(`2026-12-${d}`)) });
  check(layout.every(({ head, column }, i) => Math.abs((head.l + head.r - column.l - column.r) / 2) < 4 && (i === 0 || column.l >= layout[i - 1].column.r - 1)), 'CA-21 sept colonnes, lundi à gauche, chacune sous son en-tête', j(layout));
  for (const [date, id] of [['2026-12-15', 'a'], ['2026-12-17', 'n'], ['2026-12-18', 'n']]) {
    const block = await box(page, blockAt(date, id)), column = await box(page, col(date));
    check(block.l >= column.l - 1 && block.r <= column.r + 1, `CA-21 le bloc ${id} du ${date} est dans la colonne de son jour`, j([block, column]));
  }
});

const clash = [
  timed('q1', '2026-12-14', '09:00', '09:15'), timed('q2', '2026-12-14', '09:15', '09:30'),
  timed('s1', '2026-12-15', '09:00', '10:00'), timed('s2', '2026-12-15', '10:00', '11:00'),
  timed('A', '2026-12-16', '09:00', '10:00'), timed('B', '2026-12-16', '09:30', '10:30'), timed('C', '2026-12-16', '10:00', '11:00'),
  ...Array.from({ length: 20 }, (_, i) => timed(`v${i}`, '2026-12-17', '09:00', '10:00')),
];
for (const width of [1280, 360, 390]) {
  await hours(`CA-22 chevauchements ${width}`, { events: clash }, { width }, async (page) => {
    const columns = await page.locator('.lc-event-calendar__column').evaluateAll((list) => list.map((c) => {
      const b = c.getBoundingClientRect();
      return { date: c.dataset.date, w: b.width, blocks: [...c.querySelectorAll('[data-event-id]')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.eventId, l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; }) };
    }));
    const hit = columns.flatMap((c) => c.blocks.flatMap((a, i) => c.blocks.slice(i + 1).filter((b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5).map((b) => [a.id, b.id])));
    const count = columns.reduce((n, c) => n + c.blocks.length, 0);
    check(count === clash.length && hit.length === 0, `CA-22 à ${width} px : deux blocs ne se recouvrent jamais`, j({ count, hit: hit.slice(0, 6) }));
    const of = (date) => columns.find((c) => c.date === date);
    const share = (date, id) => of(date).blocks.find((b) => b.id === id).w / of(date).w;
    check(['s1', 's2'].every((id) => share('2026-12-15', id) > 0.8), `CA-22 à ${width} px : deux blocs qui se suivent gardent toute la largeur`, j(of('2026-12-15')));
    const [A, B, C] = ['A', 'B', 'C'].map((id) => of('2026-12-16').blocks.find((b) => b.id === id));
    check(Math.abs(A.l - C.l) < 2 && B.l >= A.r - 1 && ['A', 'B', 'C'].every((id) => share('2026-12-16', id) > 0.35 && share('2026-12-16', id) < 0.55), `CA-22 à ${width} px : A avec B, B avec C, deux colonnes`, j([A, B, C]));
    const narrow = of('2026-12-17').blocks.filter((b) => b.w < 23.5);
    const page_ = await page.evaluate((HOURS) => { const h = document.querySelector(HOURS); return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, inside: h.scrollWidth - h.clientWidth }; }, HOURS);
    check(of('2026-12-17').blocks.length === 20 && narrow.length === 0 && page_.page <= 0 && (width > 390 || page_.inside > 0), `CA-22 à ${width} px : vingt blocs à la même heure gardent 24 px, seule la grille défile`, j({ narrow: narrow.slice(0, 3), page_ }));
  });
}

/** Libellés visibles de 13 h, hors heure actuelle. */
const label13 = (page) => page.locator(HOURS).evaluate((h) => [...h.querySelectorAll('*')].filter((e) => !e.children.length && /^13(\s?h(\s?00)?|:00)$/.test(e.textContent.trim()) && !e.closest('.lc-event-calendar__now') && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length);
/** Traits (boîtes plates) de l'heure actuelle. */
const nowLines = (page) => page.evaluate(() => [...document.querySelectorAll('.lc-event-calendar__now, .lc-event-calendar__now *')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 20 && b.height > 0 && b.height <= 6).map((b) => ({ l: b.left, r: b.right, y: (b.top + b.bottom) / 2 })));
const noon = { events: [timed('ref', '2026-12-14', '12:00', '13:00')] };
await hours('CA-24 heure actuelle', noon, { now: '2026-12-14T12:30:00' }, async (page) => {
  const ref = await box(page, blockAt('2026-12-14', 'ref')), lines = await nowLines(page);
  const x = (ref.l + ref.r) / 2;
  const today = lines.find((l) => l.l <= x && l.r >= x);
  check(Boolean(today) && today.y > ref.t + ref.h * 0.3 && today.y < ref.t + ref.h * 0.7, 'CA-24 le trait est à sa place, au milieu du bloc de midi à 12:30', j([ref, lines]));
  const first = await box(page, col('2026-12-14')), last = await box(page, col('2026-12-20'));
  check(lines.some((l) => l.l <= first.l + 4) && lines.some((l) => l.r >= last.r - 4), 'CA-24 le trait traverse toute la période', j([first, last, lines]));
  await page.addStyleTag({ content: '.lc-event-calendar__now, .lc-event-calendar__now * { pointer-events: auto !important; }' });
  const under = today && await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('button.lc-event-calendar__event')), [x, today.y]);
  check(under === true, 'CA-24 le trait passe sous le bloc', j(today));
  check((await label13(page)) > 0, 'CA-24 à 12:30 le libellé de 13 h est écrit', 'aucun libellé');
  await page.clock.setFixedTime(new Date('2026-12-14T13:02:00'));
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
  await calm(page, 300);
  check((await label13(page)) === 0 && /13\s?[:h]\s?02/.test(await page.locator(HOURS).textContent()), 'CA-24 à 13:02 l\'heure actuelle remplace le libellé qu\'elle couvre', String(await label13(page)));
});

/** `dayStart` est en haut : le bloc repère de cette heure touche ce qui est collé. */
const atTop = async (page, date, id) => {
  const ref = await box(page, blockAt(date, id)), top = await stuck(page);
  return { ok: Math.abs(ref.t - top) < ref.h * 0.35, ref, top };
};
const weeks = [timed('r', '2026-12-14', '08:00', '09:00'), timed('r2', '2026-12-21', '08:00', '09:00'), timed('d', '2026-12-20', '08:00', '09:00'), timed('tot', '2026-12-15', '06:00', '07:00')];
await hours('CA-25 ouverture', { events: weeks }, {}, async (page) => {
  let result = await atTop(page, '2026-12-14', 'r');
  check(result.ok, 'CA-25 dayStart est en haut à l\'ouverture', j(result));
  await page.locator(HOURS).evaluate((e) => e.scrollBy({ top: 200, behavior: 'instant' }));
  await page.getByRole('button', { name: /suivant/i }).click();
  await calm(page, 300);
  result = await atTop(page, '2026-12-21', 'r2');
  check(result.ok, 'CA-25 dayStart revient en haut à chaque période', j(result));
  await show(page, { view: 'day', date: '2026-12-14' });
  result = await atTop(page, '2026-12-14', 'r');
  check(result.ok, 'CA-25 dayStart est en haut au changement de vue', j(result));
});

await hours('CA-25 jour choisi visible de côté', { date: '2026-12-20', events: weeks }, { width: 360 }, async (page) => {
  const scroller = await box(page, HOURS), column = await box(page, col('2026-12-20'));
  check(column.l >= scroller.l - 1 && column.r <= scroller.r + 1, 'CA-25 date est visible de côté à l\'ouverture', j([scroller, column]));
});

const rulers = [timed('ten', '2026-12-14', '10:00', '11:00')];
await hours('CA-25 arrivée d\'événements', { events: rulers }, {}, async (page) => {
  await sized(page, '1500px');
  await page.locator(HOURS).evaluate((e, delta) => e.scrollBy({ top: delta, behavior: 'instant' }), (await box(page, blockAt('2026-12-14', 'ten'))).t - (await stuck(page)));
  await calm(page, 200);
  const before = await atTop(page, '2026-12-14', 'ten');
  const later = [...rulers, timed('soir', '2026-12-15', '20:00', '23:00')];
  for (const [label, events] of [['la fin montrée recule', later], ['la bande apparaît', [...later, allDay('j1', '2026-12-16'), allDay('j2', '2026-12-16'), allDay('j3', '2026-12-16')]]]) {
    await show(page, { events });
    const after = await atTop(page, '2026-12-14', 'ten');
    check(before.ok && Math.abs(after.ref.h - before.ref.h) > 1 && after.ok, `CA-25 ${label} : l'heure en haut reste la même`, j({ before, after }));
  }
});

const full = [allDay('j1', '2026-12-14'), timed('r', '2026-12-14', '08:00', '09:00'), timed('dim', '2026-12-20', '10:00', '11:00')];
await hours('CA-25 collés', { events: full }, { width: 360 }, async (page) => {
  const read = () => page.evaluate(([HOURS, HEAD]) => {
    const at = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top) }; };
    const label = [...document.querySelector(HOURS).querySelectorAll('*')].find((e) => !e.children.length && /^10(\s?h(\s?00)?|:00)$/.test(e.textContent.trim()));
    const b = label?.getBoundingClientRect();
    return { head: at(`${HEAD}[data-date="2026-12-14"]`), band: at('.lc-event-calendar__band[data-date="2026-12-14"]'), label: b && { l: Math.round(b.left), t: Math.round(b.top) } };
  }, [HOURS, HEAD]);
  const before = await read();
  await page.locator(HOURS).evaluate((e) => e.scrollBy({ top: 150, behavior: 'instant' }));
  await calm(page, 200);
  const down = await read();
  check(down.head.t === before.head.t && down.band.t === before.band.t && down.label && down.label.t < before.label.t, 'CA-25 en-têtes et bande restent en place pendant le défilement', j({ before, down }));
  await page.locator(HOURS).evaluate((e) => e.scrollBy({ left: 120, behavior: 'instant' }));
  await calm(page, 200);
  const side = await read();
  check(side.head.l < down.head.l && side.band.l < down.band.l && side.label && down.label && Math.abs(side.label.l - down.label.l) <= 1, 'CA-25 la marge des heures reste en place, en-têtes et bande suivent leurs colonnes', j({ down, side }));
  const scrolling = await page.locator('lc-event-calendar').evaluate((host) => [host, ...host.querySelectorAll('*')].filter((e) => {
    const s = getComputedStyle(e);
    return (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1);
  }).map((e) => e.className));
  check(scrolling.length === 1 && String(scrolling[0]).includes('lc-event-calendar__hours'), 'CA-25 un seul élément défile', j(scrolling));
});

await hours('CA-25 bande vide', { events: [timed('r', '2026-12-14', '08:00', '09:00')] }, {}, async (page) => {
  const heights = await page.locator('.lc-event-calendar__band').evaluateAll((list) => list.map((e) => e.getBoundingClientRect().height));
  check(heights.every((h) => h <= 4), 'CA-25 une bande vide ne prend aucune place', j(heights));
});

const tabbed = [allDay('j1', '2026-12-20'), allDay('j2', '2026-12-20'), timed('nuit', '2026-12-20', '01:00', '02:00'), timed('midi', '2026-12-20', '12:00', '13:00'), timed('soir', '2026-12-20', '23:00', '23:45'), allDay('autre', '2026-12-16')];
for (const width of [1280, 360, 390]) {
  await hours(`CA-26 Tab ${width}`, { date: '2026-12-20', events: tabbed, maxPerDay: 1 }, { width }, async (page) => {
    const focus = () => page.evaluate(([HOURS, HEAD]) => {
      const a = document.activeElement;
      if (a.matches(HOURS)) return 'défileur';
      if (a.matches(HEAD)) return `tête ${a.dataset.date}`;
      if (a.matches('.lc-event-calendar__more')) return 'plus';
      return a.closest(HOURS) ? a.dataset.eventId : 'dehors';
    }, [HOURS, HEAD]);
    await page.locator(HOURS).focus();
    const expected = ['défileur', 'tête 2026-12-20', 'j1', 'plus', 'nuit', 'midi', 'soir', 'dehors'];
    const seen = [await focus()], hidden = [];
    for (let i = 1; i < expected.length; i += 1) {
      await page.keyboard.press('Tab');
      await calm(page, 150);
      seen.push(await focus());
      if (['nuit', 'midi', 'soir'].includes(seen.at(-1))) {
        const block = await box(page, blockAt('2026-12-20', seen.at(-1))), scroller = await box(page, HOURS), top = await stuck(page), column = await box(page, col('2026-12-20'));
        const margin = await page.locator(HOURS).evaluate((h) => Math.max(0, ...[...h.querySelectorAll('*')].filter((e) => !e.children.length && /^\d{1,2}(\s?h(\s?00)?|:00)$/.test(e.textContent.trim())).map((e) => e.getBoundingClientRect().right)));
        if (block.t < top - 1 || block.t > scroller.b - 8 || block.l < margin - 1 || block.l > scroller.r - 8) hidden.push({ id: seen.at(-1), block, scroller, top, margin, column });
      }
    }
    check(j(seen) === j(expected), `CA-26 à ${width} px : Tab va du défileur à l'en-tête choisi, sa bande, ses blocs dans le temps`, j({ seen, expected }));
    check(seen.includes('soir') && hidden.length === 0, `CA-26 à ${width} px : un événement focalisé a son début visible, hors de ce qui est collé`, j(hidden));
  });
}

await hours('CA-26 défilement clavier', { events: weeks }, {}, async (page) => {
  await page.locator(HOURS).focus();
  const top = () => page.locator(HOURS).evaluate((e) => e.scrollTop);
  for (const [key, sign] of [['ArrowDown', 1], ['PageDown', 1], ['ArrowUp', -1], ['PageUp', -1]]) {
    const before = await top();
    await page.keyboard.press(key);
    await page.waitForTimeout(600); // défilement natif, sans animation observable
    const after = await top();
    check((after - before) * sign > 0, `CA-26 ${key} sur le défileur y défile`, j([before, after]));
  }
});

for (const theme of THEMES) {
  for (const [story, width] of [['week', 1280], ['week', 360], ['week', 390], ['day', 1280], ['day', 360], ['day', 390]]) {
    await step(`CA-28 axe ${theme.name} ${story} ${width} px`, { story, width, theme, ready: HOURS, now: '2026-12-14T12:30:00' }, async (page) => {
      await page.addScriptTag({ content: axeSource });
      const found = await axeRun(page, {});
      const real = found.filter((v) => !['region', 'landmark-one-main', 'page-has-heading-one'].includes(v.id));
      check(real.length === 0, `CA-28 axe ${theme.name} ${story} à ${width} px : aucune violation`, j(real));
    });
  }
}

const dense = [...[1, 2, 3, 4].map((i) => allDay(`j${i}`, '2026-12-16')), timed('r', '2026-12-14', '08:00', '09:00'), timed('s', '2026-12-19', '10:00', '11:00'), timed('d', '2026-12-20', '10:00', '11:00')];
const widths = () => [...document.querySelectorAll('.lc-event-calendar__column')].map((e) => e.getBoundingClientRect().width);
let at320 = [];
await hours('CA-28 320 px', { events: dense }, { width: 320 }, async (page) => { at320 = await page.evaluate(widths); });
for (const [label, width, css] of [['360 px', 360, ''], ['390 px', 390, ''], ['page à 200 %', 400, ''], ['texte à 200 %', 800, 'html { font-size: 200% !important; }']]) {
  await hours(`CA-28 ${label}`, { events: dense }, { width }, async (page) => {
    if (css) { await page.addStyleTag({ content: css }); await calm(page, 300); }
    const state = await page.evaluate((HOURS) => {
      const h = document.querySelector(HOURS);
      const visible = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height > 4).length;
      return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, inside: h.scrollWidth - h.clientWidth, bars: visible('.lc-event-calendar__band button.lc-event-calendar__event'), more: visible('.lc-event-calendar__band button.lc-event-calendar__more') };
    }, HOURS);
    const columns = await page.evaluate(widths);
    check(columns.length === 7 && columns.every((w) => w >= 24) && (css || columns.every((w, i) => Math.abs(w - at320[i]) < 1.5)), `CA-28 ${label} : les colonnes gardent leur largeur minimale`, j({ columns, at320 }));
    check(state.page <= 0 && state.inside > 0, `CA-28 ${label} : seul le défileur défile de côté, jamais la page`, j(state));
    check(state.bars > 0 && state.more > 0, `CA-28 ${label} : la bande garde ses barres et « + n »`, j(state));
    await sized(page, '100px');
    const zone = (await box(page, HOURS)).b - (await stuck(page)), host = await box(page, 'lc-event-calendar'), ruler = await box(page, blockAt('2026-12-14', 'r'));
    check(zone >= ruler.h && (await box(page, HOURS)).b <= host.b + 1, `CA-28 ${label} : la zone des heures garde sa hauteur minimale, l'hôte grandit`, j({ zone, ruler, host }));
  });
}

/** Lignes et colonnes de pixels qui tranchent sur le fond dans `clip`. */
const stripes = async (page, clip) => page.evaluate(async (data) => {
  const image = new Image();
  image.src = `data:image/png;base64,${data}`;
  await image.decode();
  const { width, height } = image;
  const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const colour = (x, y) => pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 3).join();
  const seen = new Map();
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) seen.set(colour(x, y), (seen.get(colour(x, y)) ?? 0) + 1);
  const ground = [...seen].sort((a, b) => b[1] - a[1])[0][0];
  const count = (length, other, at) => Array.from({ length }, (_, i) => Array.from({ length: other }, (_, k) => at(i, k)).filter((c) => c !== ground).length > other * 0.6).filter(Boolean).length;
  return { rows: count(height, width, (y, x) => colour(x, y)), columns: count(width, height, (x, y) => colour(x, y)) };
}, (await page.screenshot({ clip, animations: 'disabled' })).toString('base64'));

await hours('CA-28 couleurs forcées', { events: [timed('r', '2026-12-14', '12:00', '13:00')] }, { forced: true, now: '2026-12-14T10:30:00' }, async (page) => {
  const a = await box(page, col('2026-12-17')), b = await box(page, col('2026-12-18')), hour = (await box(page, blockAt('2026-12-14', 'r'))).h;
  const found = await stripes(page, { x: a.l + a.w / 2, y: (await stuck(page)) + 2, width: b.l + b.w / 2 - a.l - a.w / 2, height: hour * 3 });
  check(found.rows >= 2, 'CA-28 couleurs forcées : les lignes d\'heures se voient', j(found));
  check(found.columns >= 1, 'CA-28 couleurs forcées : la séparation des colonnes se voit', j(found));
  const edge = await page.locator(blockAt('2026-12-14', 'r')).evaluate((e) => { const s = getComputedStyle(e); return { border: parseFloat(s.borderTopWidth), style: s.borderTopStyle, outline: s.outlineStyle }; });
  check((edge.border > 0 && edge.style !== 'none') || edge.outline !== 'none', 'CA-28 couleurs forcées : le bord des blocs se voit', j(edge));
  const line = (await nowLines(page)).find((l) => l.l <= a.l + a.w / 2 && l.r >= a.l + a.w / 2);
  const clip = line && { x: a.l + 4, y: line.y - 4, width: a.w - 8, height: 8 };
  const shot = async () => (await page.screenshot({ clip, animations: 'disabled' })).toString('base64');
  const shown = clip && await shot();
  await page.addStyleTag({ content: '.lc-event-calendar__now { visibility: hidden !important; }' });
  check(Boolean(clip) && shown !== (await shot()), 'CA-28 couleurs forcées : l\'heure actuelle se voit', j(line));
});

/** Nombre d'animations du composant observées après `act`. */
const animated = async (page, act) => {
  await calm(page, 400);
  await page.evaluate(() => {
    window.__qaMotion = 0;
    const end = performance.now() + 1500;
    const tick = () => {
      const host = document.querySelector('lc-event-calendar');
      window.__qaMotion += document.getAnimations().filter((a) => a.playState === 'running' && host.contains(a.effect?.target) && a.effect.getComputedTiming().duration > 1 && (!matchMedia('(prefers-reduced-motion: reduce)').matches || !window.__qaCalm({ duration: a.effect.getComputedTiming().duration, delay: a.effect.getComputedTiming().delay, props: a.effect.getKeyframes().flatMap((k) => Object.keys(k)) }))).length;
      if (performance.now() < end) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await act();
  await page.waitForTimeout(1600); // fenêtre d'observation
  return page.evaluate(() => window.__qaMotion);
};
for (const motion of ['reduce', 'no-preference']) {
  await hours(`CA-28 mouvement ${motion}`, { events: weeks }, { motion }, async (page) => {
    const period = await animated(page, () => page.getByRole('button', { name: /suivant/i }).click());
    const view = await animated(page, () => show(page, { view: 'day' }));
    if (motion === 'reduce') check(period === 0 && view === 0, 'CA-28 mouvement réduit : rien ne se déplace à la semaine ni au jour, au plus un fondu de 200 ms (n° 43)', j({ period, view }));
    else {
      check(period > 0, 'CA-28 sans réduction : changer de semaine glisse', String(period));
      check(view > 0, 'CA-28 changer de vue par l\'application joue la même ouverture que le zoom', String(view));
    }
  });
}

/** Heures montrées : ce que le défileur laisse voir sous l'heure `from`, en hauteurs du repère d'une heure. */
const shownHours = async (page, id) => {
  const ref = await box(page, blockAt('2026-12-14', id));
  const bottom = await page.locator(HOURS).evaluate((e) => e.getBoundingClientRect().top + e.clientTop + e.clientHeight);
  return (bottom - ref.t) / ref.h;
};
const eight = timed('r', '2026-12-14', '08:00', '09:00');
for (const [label, args, expected] of [
  ['8 à 19 par défaut', {}, 11],
  ['dernier événement à 20:00', { events: [eight, timed('z', '2026-12-15', '19:00', '20:00')] }, 12],
  ['dernier événement à 23:00, compté jusqu\'à 21 h', { events: [eight, timed('z', '2026-12-15', '22:00', '23:00')] }, 13],
  ['événement d\'une autre semaine', { events: [eight, timed('z', '2026-12-22', '22:00', '23:00')] }, 11],
  ['dayStart 8.5 et dayEnd 30 refusés', { dayStart: 8.5, dayEnd: 30 }, 11],
  ['dayStart et dayEnd inversés', { dayStart: 14, dayEnd: 10 }, 11],
  ['dayStart 10 et dayEnd 14', { dayStart: 10, dayEnd: 14, events: [timed('r', '2026-12-14', '10:00', '11:00')] }, 4],
]) {
  await hours(`CA-30 ${label}`, { events: [eight], ...args }, {}, async (page) => {
    await sized(page, '1600px');
    const top = await atTop(page, '2026-12-14', 'r'), shown = await shownHours(page, 'r');
    check(top.ok && Math.abs(shown - expected) < 0.5, `CA-30 ${label} : ${expected} heures montrées depuis l'ouverture`, j({ top, shown }));
  });
}

for (const timezone of ['America/Los_Angeles', 'America/Santiago']) {
  for (const date of ['2026-03-08', '2026-04-05', '2026-09-06', '2026-11-01']) {
    await hours(`CA-30 ${date} ${timezone}`, { view: 'day', date, events: [timed('a', date, '01:00', '02:00'), timed('z', date, '23:00', '23:59')] }, { timezone }, async (page) => {
      const a = await box(page, blockAt(date, 'a')), z = await box(page, blockAt(date, 'z')), column = await box(page, col(date));
      check(Math.abs((z.t - a.t) / a.h - 22) < 0.3 && Math.abs(column.h / a.h - 24) < 0.5, `CA-30 ${date} sous ${timezone} : la journée garde 24 heures`, j({ a, z, column }));
    });
  }
}

const weekdays = [14, 15, 16, 17, 18].map((d) => timed(`w${d}`, `2026-12-${d}`, '09:00', '10:00'));
for (const width of [1280, 360, 390]) {
  await hours(`CA-33 week-end ${width}`, { events: [...weekdays, allDay('we', '2026-12-19')] }, { width }, async (page) => {
    const [mon, , , , , sat, sun] = await page.evaluate(widths);
    if (width === 1280) check(sat < mon * 0.9 && sun < mon * 0.9, 'CA-33 samedi et dimanche sans événement à heure sont plus étroits (la bande ne compte pas)', j({ mon, sat, sun }));
    else check(sat >= at320[0] - 1.5 && sun >= at320[0] - 1.5, 'CA-33 à 360 px : le week-end ne descend pas sous la largeur minimale', j({ mon, sat, sun, at320 }));
    await show(page, { events: [...weekdays, timed('sa', '2026-12-19', '09:00', '10:00')] });
    const [monday, , , , , saturday, sunday] = await page.evaluate(widths);
    check(Math.abs(saturday - monday) < 2 && (width !== 1280 || sunday < monday * 0.9), `CA-33 à ${width} px : un samedi avec événement à heure reprend la largeur de la semaine`, j({ monday, saturday, sunday }));
  });
}

// ---------------------------------------------------------------- Défauts relevés à la vérification de la livraison 2
/** Place du repère dans le défileur : elle ne change que si le défileur défile. */
const offset = async (page, id) => Math.round((await box(page, blockAt('2026-12-14', id))).t - (await box(page, HOURS)).t);
const held = [allDay('a1', '2026-12-14'), allDay('a2', '2026-12-14'), allDay('a3', '2026-12-14'), timed('h8', '2026-12-14', '08:00', '09:00'), timed('h12', '2026-12-14', '12:00', '13:00')];
const clicked = [...[1, 2, 3, 4, 5].map((i) => allDay(`c${i}`, '2026-12-14')), timed('h9', '2026-12-14', '09:00', '11:00'), timed('h12', '2026-12-14', '12:00', '13:00')];
const BAR = '.lc-event-calendar__band[data-date="2026-12-14"] button.lc-event-calendar__event';
const PLUS = '.lc-event-calendar__band[data-date="2026-12-14"] button.lc-event-calendar__more';
for (const view of ['week', 'day']) {
  for (const width of [360, 390, 1280]) {
    for (const hour of [8, 12]) {
      const where_ = `${view === 'week' ? 'semaine' : 'jour'}, ${width} px, depuis ${hour} h`;
      const start = async (page, early = 'h8') => {
        if (hour === 12) await page.locator(HOURS).evaluate((e, by) => e.scrollBy({ top: by, behavior: 'instant' }), (await box(page, blockAt('2026-12-14', 'h12'))).t - (await stuck(page)));
        await calm(page, 200);
        // À 8 h, le bloc 09:00-11:00 des clics commence une heure (la moitié de sa hauteur) sous ce qui est collé.
        let top = await atTop(page, '2026-12-14', hour === 8 ? early : 'h12');
        if (hour === 8 && early === 'h9') top = { ...top, ok: Math.abs(top.ref.t - top.top - top.ref.h / 2) < top.ref.h * 0.2 };
        return { top, at: await offset(page, early) };
      };
      // `locator.click` amène d'abord sa cible « en vue » (scrollIntoViewIfNeeded, qui suit scroll-padding) : un clic brut à la souris ne le ferait pas.
      await hours(`CA-25 clic ${where_}`, { view, events: clicked }, { width }, async (page) => {
        const before = await start(page, 'h9');
        const seen = [];
        for (const target of [page.locator(BAR).nth(0), page.locator(BAR).nth(2), page.locator(PLUS)]) {
          await target.click();
          await calm(page, 200);
          seen.push(await offset(page, 'h9'));
        }
        check(before.top.ok && seen.every((v) => Math.abs(v - before.at) <= 1), `CA-25 ${where_} : cliquer une barre de la bande ou « + n » ne déplace pas l'heure en haut`, j({ before, seen }));
      });
      await hours(`CA-25 Tab ${where_}`, { view, events: held, maxPerDay: 1 }, { width }, async (page) => {
        const before = await start(page);
        await page.locator(HOURS).evaluate((e) => e.focus({ preventScroll: true }));
        const stops = view === 'week' ? 3 : 2; // en-tête (semaine), barre, « + n »
        const seen = [];
        for (const key of [...Array(stops).fill('Tab'), ...Array(stops).fill('Shift+Tab')]) {
          await page.keyboard.press(key);
          await calm(page, 200);
          seen.push([await page.evaluate(() => document.activeElement.className.split(' ')[0]), await offset(page, 'h8')]);
        }
        const inside = seen[stops - 1][0] === 'lc-event-calendar__more' && seen.at(-1)[0] === 'lc-event-calendar__hours';
        check(before.top.ok && inside && seen.every(([, v]) => Math.abs(v - before.at) <= 1), `CA-25 ${where_} : Tab et Maj + Tab par le défileur, l'en-tête, la bande et « + n » ne déplacent pas l'heure en haut`, j({ before, seen }));
      });
    }
  }
}

const monday = Array.from({ length: 20 }, (_, i) => timed(`m${i}`, '2026-12-14', '09:00', '10:00'));
for (const width of [1280, 360, 390]) {
  await hours(`CA-22 largeur des jours ${width}`, {}, { width }, async (page) => {
    const before = await page.evaluate(widths);
    await show(page, { events: monday });
    const after = await page.evaluate(widths);
    const [mon, ...others] = after;
    // Sans place en trop (360 px), les autres jours gardent exactement leur largeur ; sinon le lundi prend sur le reste, sans les élargir.
    const kept = others.every((w, i) => (width < 640 ? Math.abs(w - before[i + 1]) < 1.5 : w <= before[i + 1] + 1));
    check(mon >= 20 * 23.5 && others.slice(0, 4).every((w) => mon > w * 2) && kept, `CA-22 à ${width} px : vingt événements le lundi élargissent le lundi seul`, j({ before, after }));
  });
}

const midnight = [timed('avant15', '2026-12-15', '23:20', '23:40'), timed('instant', '2026-12-15', '23:59'), timed('avant16', '2026-12-16', '23:20', '23:40'), timed('tard', '2026-12-16', '23:50', '23:55')];
await hours('CA-21 près de minuit', { events: midnight }, {}, async (page) => {
  await page.locator(HOURS).evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
  await calm(page, 200);
  for (const [date, id, other, label] of [['2026-12-15', 'instant', 'avant15', 'un instant à 23:59'], ['2026-12-16', 'tard', 'avant16', 'un événement à 23:50']]) {
    const block = await box(page, blockAt(date, id)), near = await box(page, blockAt(date, other)), column = await box(page, col(date));
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button.lc-event-calendar__event')?.dataset.eventId ?? null, [(block.l + block.r) / 2, (block.t + block.b) / 2]);
    check(block.h >= 23.5 && block.w >= 23.5 && block.b <= column.b + 1 && hit === id, `CA-21 ${label} a un bloc visible et cliquable, de 24 px au moins`, j({ block, column, hit }));
    check(block.l >= near.r - 1 || near.l >= block.r - 1, `CA-21 ${label} compte dans les chevauchements avec un bloc de 23:20`, j({ block, near }));
  }
});

/** Part de chaque côté de `outer` (bande de 4 px à l'intérieur, coins exclus) qui change entre deux captures. */
const changedSides = async (page, outer, before, after) => page.evaluate(async ({ outer, shots }) => {
  const [a, b] = await Promise.all(shots.map(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  }));
  const differs = (x, y) => [0, 1, 2].some((c) => a.data[(y * a.width + x) * 4 + c] !== b.data[(y * a.width + x) * 4 + c]);
  const side = (length, at) => {
    let seen = 0;
    for (let i = 12; i < length - 12; i += 1) if ([0, 1, 2, 3].some((depth) => differs(...at(i, depth)))) seen += 1;
    return seen / (length - 24);
  };
  const w = Math.min(a.width, Math.round(outer.w)), h = Math.min(a.height, Math.round(outer.h));
  return { top: side(w, (i, d) => [i, d]), bottom: side(w, (i, d) => [i, h - 1 - d]), left: side(h, (i, d) => [d, i]), right: side(h, (i, d) => [w - 1 - d, i]) };
}, { outer, shots: [before, after] });
for (const view of ['week', 'day']) {
  await hours(`CA-28 anneau ${view}`, { view, events: held }, { width: 360 }, async (page) => {
    await page.locator(HOURS).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const outer = await box(page, HOURS);
    const shot = async () => (await page.screenshot({ clip: { x: outer.l, y: outer.t, width: outer.w, height: outer.h }, animations: 'disabled' })).toString('base64');
    const before = await shot();
    await page.keyboard.press('Shift'); // le focus qui suit est un focus clavier
    await page.locator(HOURS).evaluate((e) => e.focus({ preventScroll: true }));
    await calm(page, 200);
    const sides = await changedSides(page, outer, before, await shot());
    check(Object.values(sides).every((part) => part > 0.9), `CA-28 vue ${view === 'week' ? 'semaine' : 'jour'} : l'anneau de focus du défileur se voit des quatre côtés`, j(sides));
  });
}

/** La surface qui porte un contenu et le fond que prendrait ce qui s'y colle (`--lc-surface-background`, sinon le fond de page). */
for (const [label, id, opener, inside] of [
  ['une carte', 'layout-card--playground', null, 'lc-card'],
  ['un dialogue', 'overlays-dialog--playground', 'Ouvrir le dialogue', '#lc-dialog-demo-message'],
  ['une feuille', 'overlays-sheet--playground', 'Ouvrir la feuille', '.lc-sheet__body'],
]) {
  const context = await browser.newContext({ viewport: { width: 800, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(`${server.base}/iframe.html?id=${id}&viewMode=story&globals=theme:dark`);
    if (opener) await page.getByRole('button', { name: opener }).click();
    await page.locator(inside).first().waitFor();
    await calm(page, 400);
    const found = await page.locator(inside).first().evaluate((e, self) => {
      const probe = document.createElement('div');
      probe.style.background = 'var(--lc-surface-background, var(--lc-sys-color-background))';
      (self ? e : e.parentElement).append(probe);
      let surface = probe.parentElement;
      while (surface && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(surface).backgroundColor)) surface = surface.parentElement;
      return { surface: surface && getComputedStyle(surface).backgroundColor, stuck: getComputedStyle(probe).backgroundColor };
    }, inside === 'lc-card' || inside === '.lc-sheet__body');
    check(found.surface === found.stuck, `CA-28 dans ${label} : le fond de ce qui colle est celui de la surface`, j(found));
  } catch (e) {
    check(false, `CA-28 surface ${label}`, String(e.message).split('\n')[0]);
  }
  await context.close();
}

await hours('CA-28 fond collé', { events: held }, {}, async (page) => {
  await page.locator('lc-event-calendar').evaluate((e) => e.parentElement.style.setProperty('--lc-surface-background', 'rgb(1, 2, 3)'));
  const found = await page.evaluate(() => ['.lc-event-calendar__top', '.lc-event-calendar__times'].map((s) => getComputedStyle(document.querySelector(s)).backgroundColor));
  check(found.every((c) => c === 'rgb(1, 2, 3)'), 'CA-28 en-têtes, bande et marge prennent le fond de la surface qui porte le calendrier', j(found));
});

await hours('CA-28 en-tête au doigt', { events: held }, { width: 360, touch: true }, async (page) => {
  const found = await page.evaluate((HEAD) => ({ coarse: matchMedia('(pointer: coarse)').matches, heights: [...document.querySelectorAll(HEAD)].map((e) => e.getBoundingClientRect().height) }), HEAD);
  check(found.coarse && found.heights.length === 7 && found.heights.every((h) => h >= 43.5), 'CA-28 au doigt, l\'en-tête d\'un jour fait 44 px de haut au moins', j(found));
});

// ---------------------------------------------------------------- Livraison 4 : le zoom (section 5.7)
/** La vue, lue sur le rendu : le nombre de colonnes d'heures, et le titre. */
const shown = async (page) => {
  await calm(page, 300);
  return page.evaluate(() => ({
    view: ['day', 'month', 'week'][{ 0: 1, 1: 0, 7: 2 }[document.querySelectorAll('.lc-event-calendar__column[data-date]').length]],
    title: document.querySelector('lc-event-calendar > [aria-live]')?.textContent.trim(), // l'annonce dit tout, jours de la semaine compris
  }));
};
const zoomed = (label, args, options, run) =>
  step(label, { story: 'playground', now: '2026-12-14T06:00:00', ...options }, async (page) => {
    await show(page, { view: 'month', date: '2026-12-14', events: [], zoomable: true, ...args });
    await page.waitForSelector(CELL);
    await run(page);
  });
const over = async (page, selector) => {
  const b = await box(page, selector);
  await page.mouse.move(b.l + b.w / 2, b.t + Math.min(b.h / 2, 60));
};
/** Un cran, puis le silence qui sépare deux gestes. */
const notch = async (page, dx, dy) => {
  await page.mouse.wheel(dx, dy);
  await page.waitForTimeout(350);
};

await zoomed('CA-49 molette', {}, {}, async (page) => {
  await over(page, at('2026-12-23'));
  await notch(page, 0, -100);
  let now = await shown(page);
  check(now.view === 'week' && /21/.test(now.title), 'CA-49 un cran : un seul niveau, vers la semaine visée (CA-50)', j(now));
  await notch(page, 0, -100);
  check((await shown(page)).view === 'week', 'CA-51 la grille d\'heures défile d\'abord', j(await shown(page)));
  await page.locator(HOURS).evaluate((e) => e.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await notch(page, 0, -100);
  now = await shown(page);
  check(now.view === 'day', 'CA-49 grille en haut : le cran suivant entre dans le jour', j(now));
  await page.getByRole('button', { name: /décembre/i }).first().click();
  check((await shown(page)).view === 'week', 'CA-53 le bouton de niveau remonte', j(await shown(page)));
});

await zoomed('CA-49 rafale', {}, {}, async (page) => {
  await over(page, at('2026-12-16'));
  for (let i = 0; i < 25; i += 1) { await page.mouse.wheel(0, -8); await page.waitForTimeout(16); }
  const now = await shown(page);
  check(now.view === 'week', 'CA-49 une suite sans pause ne change que d\'un niveau', j(now));
});

await zoomed('CA-50 de côté', {}, {}, async (page) => {
  await over(page, at('2026-12-16'));
  await notch(page, 100, 0);
  let now = await shown(page);
  check(now.view === 'month' && /janvier 2027/i.test(now.title), 'CA-50 de côté : le mois suivant', j(now));
  await notch(page, -100, 0);
  check(/décembre 2026/i.test((await shown(page)).title), 'CA-50 de côté : le mois précédent', j(await shown(page)));
});

await zoomed('CA-50 sans semaine', { views: ['month', 'day'] }, {}, async (page) => {
  await over(page, at('2026-12-16'));
  await notch(page, 0, -100);
  let now = await shown(page);
  check(now.view === 'day' && /16/.test(now.title), 'CA-50 `views` sans semaine : du mois au jour visé', j(now));
  await page.locator(HOURS).evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await notch(page, 0, 100);
  check((await shown(page)).view === 'month', 'CA-50 et retour au mois', j(await shown(page)));
});

await zoomed('CA-51 dehors et page', {}, {}, async (page) => {
  await page.addStyleTag({ content: 'body { min-height: 3000px; }' });
  await page.mouse.move(640, 880);
  const host = await box(page, 'lc-event-calendar');
  await notch(page, 0, 100);
  check(host.b < 880 && (await page.evaluate(() => scrollY)) > 0 && (await shown(page)).view === 'month', 'CA-51 parti hors du calendrier : la page défile, rien ne change', j([host, await shown(page)]));
  await over(page, at('2026-12-23'));
  await notch(page, 0, -100);
  check((await shown(page)).view === 'month', 'CA-51 sur le calendrier, la page remonte d\'abord', j(await shown(page)));
  const kept = await page.evaluate((CELL) => {
    const event = new WheelEvent('wheel', { deltaY: 4, ctrlKey: true, bubbles: true, cancelable: true });
    document.querySelector(CELL).dispatchEvent(event);
    return event.defaultPrevented;
  }, CELL);
  check(kept, 'CA-51 Ctrl + molette sur le calendrier est retenu : la page ne s\'agrandit pas', String(kept));
});

await zoomed('CA-49 éteint', { zoomable: false }, {}, async (page) => {
  await over(page, at('2026-12-23'));
  await notch(page, 0, -100);
  await notch(page, 100, 0);
  const now = await shown(page);
  check(now.view === 'month' && /décembre/i.test(now.title), 'CA-49 sans `zoomable`, rien ne change', j(now));
});

for (const motion of ['reduce', 'no-preference']) {
  await zoomed(`CA-54 ${motion}`, {}, { motion }, async (page) => {
    await over(page, at('2026-12-23'));
    const count = await animated(page, () => page.mouse.wheel(0, -100));
    if (motion === 'reduce') check(count === 0, 'CA-54 mouvement réduit : le zoom ne déplace rien, au plus un fondu de 200 ms (n° 43)', String(count));
    else check(count > 0, 'CA-54 sans réduction : le zoom s\'anime', String(count));
  });
}

for (const width of [1280, 360, 390]) {
  await zoomed(`CA-54 vues ${width}`, {}, { motion: 'no-preference', width }, async (page) => {
    const views = width > 640 ? ['week', 'day', 'week', 'month', 'day', 'month'] : ['day', 'month'];
    for (const view of views) {
      await page.evaluate(() => {
        window.__qaProps = new Set();
        const tick = () => {
          for (const a of document.getAnimations()) if (a.effect?.target?.closest('lc-event-calendar') && a.effect.getComputedTiming().duration > 1 && !a.transitionProperty) for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) window.__qaProps.add(p);
          window.__qaTick = requestAnimationFrame(tick);
        };
        tick();
      });
      await show(page, { view });
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => {
        cancelAnimationFrame(window.__qaTick);
        const host = document.querySelector('lc-event-calendar');
        return { props: [...window.__qaProps].filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)), left: host.querySelectorAll('[data-lc-zoom-box], [data-period="left"], :scope > [inert]').length, views: host.querySelectorAll(':scope > :is(lc-calendar-month, lc-calendar-months, .lc-event-calendar__periods)').length };
      });
      check(r.props.length > 0 && r.props.every((p) => ['transform', 'translate', 'opacity'].includes(p)), `CA-54 zoom vers ${view} à ${width} px : transform, translate et opacity seulement`, j(r.props));
      check(r.left === 0 && r.views === 1, `CA-54 zoom vers ${view} à ${width} px : rien de l'ancienne vue ne reste`, j(r));
    }
  });
}

await zoomed('CA-54 zoom pendant un glissement', { views: ['month', 'week', 'day'] }, { motion: 'no-preference' }, async (page) => {
  await show(page, { view: 'week' });
  await page.waitForTimeout(700);
  // La semaine suivante est à mi-chemin quand le jour s'ouvre : l'ancienne vue reste où elle était, au pixel près.
  const jump = await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    [...document.querySelectorAll('lc-event-calendar .lc-event-calendar__nav button')].at(-1).click();
    const hours = () => [...document.querySelectorAll('lc-calendar-hours')].find((e) => !e.hasAttribute('inert') && e.getAnimations().length);
    while (!hours()) await frame();
    const view = hours();
    for (const a of view.getAnimations()) { a.pause(); a.currentTime = 90; }
    await frame();
    const before = view.getBoundingClientRect().left;
    view.querySelector('.lc-event-calendar__head').click();
    await frame(); await frame();
    return { before, after: view.isConnected ? view.getBoundingClientRect().left : null };
  });
  check(jump.after !== null && Math.abs(jump.before) > 20 && Math.abs(jump.after - jump.before) <= 1, "CA-54 zoom pendant un glissement : l'ancienne vue part d'où elle est, sans saut", j(jump));
});

await zoomed('CA-52 pincement', {}, { width: 390, touch: true }, async (page) => {
  const cdp = await page.context().newCDPSession(page);
  const cell = await box(page, at('2026-12-23'));
  const x = cell.l + cell.w / 2, y = cell.t + cell.h / 2;
  const pinch = async (from, to) => {
    const points = (d) => [{ x: x - d / 2, y, id: 1 }, { x: x + d / 2, y, id: 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(from) });
    for (let i = 1; i <= 5; i += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(from + ((to - from) * i) / 5) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(350);
  };
  await pinch(60, 66);
  check((await shown(page)).view === 'month', 'CA-52 un écart de moins de 1,25 ne change rien', j(await shown(page)));
  await pinch(40, 140);
  let now = await shown(page);
  check(now.view === 'week' && /21/.test(now.title), 'CA-52 écarter deux doigts entre dans la semaine visée', j(now));
  await pinch(140, 40);
  now = await shown(page);
  check(now.view === 'month', 'CA-52 rapprocher les doigts ressort au mois', j(now));
  check((await page.evaluate(() => visualViewport.scale)) === 1, 'CA-52 la page ne s\'est pas agrandie', 'agrandie');
});

// ---------------------------------------------------------------- Livraison 5 : créer et déplacer (section 5.8)
/** Ce que la story reçoit du composant, relevé sur le canal des actions de Storybook. */
const listen = (page) => page.evaluate(() => {
  window.__qaOut = [];
  window.__STORYBOOK_PREVIEW__.channel.on('storybook/actions/action-event', ({ data }) => {
    // Après un changement d'arguments, Storybook relève aussi chaque sortie sous forme de liste : seule la valeur simple compte.
    if (Array.isArray(data.args)) return;
    const value = data.args;
    window.__qaOut.push({ name: data.name, start: value?.start, end: value?.end, id: value?.event?.id });
  });
});
const sent = async (page) => {
  await calm(page, 250);
  return page.evaluate(() => window.__qaOut.splice(0).filter((o) => ['createRequest', 'eventMove', 'daySelect', 'eventSelect'].includes(o.name)));
};
const drag = async (page, from, to, { release = true } = {}) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 6 });
  if (release) await page.mouse.up();
};
/** Bas d'une case du mois, sous les barres. */
const low = async (page, date) => {
  const b = await box(page, at(date));
  return [b.l + b.w / 2, b.b - 6];
};
/** Point d'une colonne à `hour` heures. */
const hourAt = async (page, date, hour) => {
  const b = await box(page, col(date));
  return [b.l + b.w / 2, b.t + (b.h * hour) / 24];
};
const editable = (label, args, options, run) =>
  step(label, { story: 'playground', now: '2026-12-14T06:00:00', ...options }, async (page) => {
    await listen(page);
    await show(page, { view: 'month', date: '2026-12-14', events: [], creatable: true, movable: true, ...args });
    await page.waitForSelector(args.view ? HOURS : CELL);
    await calm(page, 300);
    await sent(page);
    await run(page);
  });
const mine = [{ id: 'm', title: 'Atelier', start: '2026-12-15T09:00', end: '2026-12-15T10:00' }, { id: 'fix', title: 'Bilan', start: '2026-12-17T09:00', end: '2026-12-17T10:00', movable: false }];

await editable('CA-55 mois', {}, {}, async (page) => {
  await drag(page, await low(page, '2026-12-14'), await low(page, '2026-12-16'), { release: false });
  const marked = await page.locator('.lc-event-calendar__cell--draft').count();
  await page.mouse.up();
  let out = await sent(page);
  check(marked === 3 && j(out) === j([{ name: 'createRequest', start: '2026-12-14', end: '2026-12-16' }]), 'CA-55 au mois, tirer crée une plage de jours, montrée pendant le geste, sans daySelect', j({ marked, out }));
  await page.mouse.dblclick(...(await low(page, '2026-12-22')));
  out = await sent(page);
  check(out.filter((o) => o.name === 'createRequest').map((o) => o.start).join() === '2026-12-22', 'CA-55 un double clic propose le jour', j(out));
});

await editable('CA-55 semaine', { view: 'week' }, {}, async (page) => {
  await drag(page, await hourAt(page, '2026-12-16', 9.1), await hourAt(page, '2026-12-16', 10.6), { release: false });
  const written = (await page.locator('.lc-event-calendar__draft').textContent()).trim();
  await page.mouse.up();
  const out = await sent(page);
  check(j(out) === j([{ name: 'createRequest', start: '2026-12-16T09:00', end: '2026-12-16T10:45' }]) && written.length > 0, 'CA-55 à la semaine, tirer crée une plage au quart d\'heure, ses heures écrites', j({ out, written }));
  await drag(page, await hourAt(page, '2026-12-18', 9.05), await hourAt(page, '2026-12-18', 9.2));
  const short = await sent(page);
  check(short[0]?.end === '2026-12-18T09:30', 'CA-55 30 min au moins', j(short));
});

await editable('CA-55 éteint', { creatable: false, movable: false, events: mine }, {}, async (page) => {
  await drag(page, await low(page, '2026-12-21'), await low(page, '2026-12-23'));
  const bar = await box(page, `${at('2026-12-15')} ${EVENT}`);
  await drag(page, [bar.l + bar.w / 2, (bar.t + bar.b) / 2], await low(page, '2026-12-18'));
  const out = (await sent(page)).filter((o) => o.name === 'createRequest' || o.name === 'eventMove');
  check(out.length === 0, 'CA-55 sans `creatable` ni `movable`, tirer ne propose rien', j(out));
});

await editable('CA-57 mois', { events: mine }, {}, async (page) => {
  const bar = () => box(page, `${at('2026-12-15')} [data-event-id="m"]`);
  const middle = (b) => [b.l + b.w / 2, (b.t + b.b) / 2];
  await drag(page, middle(await bar()), await low(page, '2026-12-18'), { release: false });
  const preview = await page.locator(`${at('2026-12-18')} [data-event-id="m"]`).count();
  await page.mouse.up();
  const out = await sent(page);
  check(preview === 1 && j(out) === j([{ name: 'eventMove', start: '2026-12-18T09:00', end: '2026-12-18T10:00', id: 'm' }]), 'CA-57 au mois, tirer un événement émet eventMove, sans eventSelect', j({ preview, out }));
  check((await page.locator(`${at('2026-12-15')} [data-event-id="m"]`).count()) === 1, 'CA-57 sans changement de `events`, il revient à sa place', 'absent');
  const fixed = await box(page, `${at('2026-12-17')} [data-event-id="fix"]`);
  await drag(page, middle(fixed), await low(page, '2026-12-18'));
  const still = (await sent(page)).filter((o) => o.name === 'eventMove');
  check(still.length === 0, 'CA-57 `movable: false` ne se déplace pas', j(still));
});

await editable('CA-57 semaine', { view: 'week', events: mine }, {}, async (page) => {
  const from = await hourAt(page, '2026-12-15', 9.5), to = await hourAt(page, '2026-12-18', 11);
  await drag(page, from, to);
  const out = await sent(page);
  check(j(out) === j([{ name: 'eventMove', start: '2026-12-18T10:30', end: '2026-12-18T11:30', id: 'm' }]), 'CA-57 à la semaine, jour et heure changent, la durée est gardée', j(out));
  await drag(page, from, to, { release: false });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  const cancelled = await sent(page);
  check(cancelled.length === 0 && (await page.locator(`${col('2026-12-15')} [data-event-id="m"]`).count()) === 1, 'CA-58 Échap annule : rien n\'est émis, ni création ni ouverture', j(cancelled));
});

// Le double de l'événement est le seul enfant de l'hôte sans classe qui porte un événement copié.
const DOUBLE = 'lc-event-calendar > div[aria-hidden="true"]:has(.lc-event-calendar__event)';
const leftovers = (page) => page.evaluate((double) => document.querySelectorAll(`${double}, .lc-event-calendar__event[inert]`).length, DOUBLE);
/** Joue `act`, puis relève à chaque image la place du double jusqu'à ce qu'il parte. */
const flight = async (page, act) => {
  await page.evaluate((double) => {
    window.__qaFlight = [];
    const end = performance.now() + 700;
    const tick = () => { const e = document.querySelector(double); if (e) { const r = e.getBoundingClientRect(); window.__qaFlight.push([r.left, r.top]); } if (performance.now() < end) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }, DOUBLE);
  await act();
  await page.waitForTimeout(750);
  return page.evaluate(() => window.__qaFlight);
};
for (const [name, args, selector] of [['mois', {}, at], ['semaine', { view: 'week' }, col]]) {
  await editable(`CA-60 ${name}`, { ...args, events: mine }, { motion: 'no-preference' }, async (page) => {
    const event = (date) => `${selector(date)} [data-event-id="m"]`;
    const home = await box(page, event('2026-12-15'));
    const from = [home.l + home.w / 2, home.t + 8], to = [from[0] + 200, from[1] + 90];
    await drag(page, from, to, { release: false });
    await page.waitForTimeout(250);
    const held = await box(page, DOUBLE);
    const slot = await page.locator('.lc-event-calendar__event--held').evaluateAll((all) => all.map((e) => getComputedStyle(e).outlineStyle));
    check(Math.abs(held.l - home.l - 200) <= 1 && Math.abs(held.t - home.t - 90) <= 1 && j(slot) === j(['dashed']), `CA-60 ${name} : l'événement tiré suit la main, un tracé montre sa place`, j({ home, held, slot }));
    const path = await flight(page, () => page.mouse.up());
    const [first, last] = [path[0], path.at(-1)];
    check(path.length > 3 && Math.abs(last[0] - home.l) < Math.abs(first[0] - home.l) && Math.abs(last[0] - home.l) <= 4 && (await leftovers(page)) === 0, `CA-60 ${name} : sans changement de \`events\`, il revient en glissant`, j({ home, first, last, n: path.length }));
    const back = await flight(page, () => show(page, { events: [{ ...mine[0], start: '2026-12-17T14:00', end: '2026-12-17T15:00' }, mine[1]] }));
    const target = await box(page, event('2026-12-17'));
    check(back.length > 3 && Math.abs(back[0][0] - home.l) < 60 && Math.abs(back.at(-1)[0] - target.l) <= 4 && (await leftovers(page)) === 0, `CA-61 ${name} : déplacé par l'application, il glisse vers sa nouvelle place`, j({ home, target, first: back[0], last: back.at(-1) }));
    const scaled = (act) => page.evaluate((act) => new Promise((resolve) => { const seen = new Set(); const end = performance.now() + 600; const tick = () => { for (const a of document.getAnimations()) if (a.effect.target.matches?.('.lc-event-calendar__event')) seen.add(`${a.effect.target.hasAttribute('inert') ? 'copie' : 'vrai'} ${a.effect.getKeyframes().map((k) => k.opacity).join('>')}`); if (performance.now() < end) requestAnimationFrame(tick); else resolve([...seen]); }; tick(); window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: 'calendar-event-calendar--playground', updatedArgs: { events: act } }); }), act);
    const gone = await scaled([mine[1]]), again = await scaled(mine);
    check(gone.includes('copie 1>0') && again.includes('vrai 0>1') && (await leftovers(page)) === 0, `CA-61 ${name} : retiré, il s'efface à sa place ; remis, il revient`, j({ gone, again }));
  });
}
await editable('CA-60 défilement', { events: mine }, { motion: 'no-preference' }, async (page) => {
  await page.evaluate(() => document.body.append(Object.assign(document.createElement('div'), { style: 'block-size: 200vh' })));
  const event = (date) => `${at(date)} [data-event-id="m"]`;
  const home = await box(page, event('2026-12-15')), from = [home.l + home.w / 2, home.t + 8];
  await drag(page, from, [from[0] + 100, from[1] + 60], { release: false });
  await page.evaluate(() => scrollBy({ top: 50, behavior: 'instant' }));
  await page.waitForTimeout(200); // sans bouger la souris
  const held = await box(page, DOUBLE);
  const path = await flight(page, () => page.mouse.up());
  const back = await box(page, event('2026-12-15'));
  check(Math.abs(held.l - home.l - 100) <= 1 && Math.abs(held.t - home.t - 60) <= 1 && Math.abs(path.at(-1)[1] - back.t) <= 4 && back.t < home.t - 40, 'CA-60 la page défile pendant le geste : le double reste sous la main et se pose au bon endroit', j({ home, held, back, last: path.at(-1) }));
  // La période change pendant qu'on tire : plus de tracé vide.
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await drag(page, from, [from[0] + 100, from[1] + 60], { release: false });
  await show(page, { date: '2026-11-10' });
  const left = await page.locator(`.lc-event-calendar__event--held, ${DOUBLE}`).count();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  check(left === 0, 'CA-60 la période change pendant le geste : ni double ni tracé vide', String(left));
});
await editable('CA-60 semaines', { events: [{ id: 'm', title: 'Travaux', start: '2026-12-10', end: '2026-12-16' }] }, { motion: 'no-preference' }, async (page) => {
  const second = await box(page, `${at('2026-12-14')} [data-event-id="m"]`);
  await drag(page, [second.l + 30, second.t + 8], [second.l + 90, second.t + 60], { release: false });
  const path = await flight(page, () => page.keyboard.press('Escape'));
  await page.mouse.up();
  const last = path.at(-1);
  check(path.length > 3 && Math.abs(last[0] - second.l) <= 4 && Math.abs(last[1] - second.t) <= 4, 'CA-60 sur deux semaines, la partie saisie revient à sa propre semaine', j({ second, last }));
});
await editable('CA-60 mouvement réduit', { view: 'week', events: mine }, { motion: 'reduce' }, async (page) => {
  await drag(page, await hourAt(page, '2026-12-15', 9.5), await hourAt(page, '2026-12-18', 11), { release: false });
  check((await page.locator(DOUBLE).count()) === 0 && (await page.locator(`${col('2026-12-18')} [data-event-id="m"]:not(.lc-event-calendar__event--held)`).count()) === 1, 'CA-60 mouvement réduit : rien ne suit la main, l\'événement se montre à sa place proposée', 'double présent');
  await page.mouse.up();
});

await editable('CA-56 doigt', { events: mine }, { width: 390, touch: true }, async (page) => {
  const cdp = await page.context().newCDPSession(page);
  const touch = async (from, wait, to) => {
    const point = ([x, y]) => [{ x, y, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(from) });
    await page.waitForTimeout(wait);
    if (to) for (let i = 1; i <= 5; i += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point([from[0] + ((to[0] - from[0]) * i) / 5, from[1] + ((to[1] - from[1]) * i) / 5]) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const b = await box(page, at('2026-12-23')), cell = [b.l + b.w / 2, b.t + b.h / 2];
  await touch(cell, 700);
  let out = await sent(page);
  check(j(out.map((o) => [o.name, o.start])) === j([['createRequest', '2026-12-23']]), 'CA-56 appui long au doigt : createRequest au relâchement, sans daySelect', j(out));
  // Une autre case : deux appuis de suite sur la même font un double appui.
  const other = await box(page, at('2026-12-09'));
  await touch([other.l + other.w / 2, other.t + other.h / 2], 100);
  out = await sent(page);
  check(out.every((o) => o.name !== 'createRequest'), 'CA-56 relâché avant 500 ms : un simple appui', j(out));
  await touch(cell, 50, [cell[0], cell[1] - 120]);
  out = await sent(page);
  check(out.every((o) => o.name !== 'createRequest' && o.name !== 'eventMove'), 'CA-57 glisser au doigt ne crée ni ne déplace', j(out));
});

// Au téléphone, avec une légende à côté d'« Aujourd'hui » : les largeurs où l'en-tête tient à peine, pas seulement 360 px.
const PHONES = [360, 390, 412, 430];
for (const width of [360, 375, 390, 393, 412, 430]) {
  for (const motion of ['no-preference', 'reduce']) {
    const mode = motion === 'reduce' ? ', mouvement réduit' : '';
    await step(`CA-62 ouverture ${width}${mode}`, { title: 'qa-calendar-phone', story: 'legend', width, touch: true, motion, now: '2026-12-31T06:00:00', ready: '.lc-event-calendar__months [data-date]' }, async (page) => {
      const first = await page.evaluate(() => {
        const box = (e) => { const { top, bottom } = e.getBoundingClientRect(); return { top, bottom }; };
        const month = document.querySelector('[data-month="2026-12"]').closest('.lc-event-calendar__flow-month');
        return { months: box(document.querySelector('.lc-event-calendar__months')), name: box(month.querySelector('.lc-event-calendar__month-name')), number: box(month.querySelector('[data-date="2026-12-01"] .lc-event-calendar__number')) };
      });
      check(first.number.top >= first.name.bottom - 1 && first.number.bottom <= first.months.bottom, `CA-62 à ${width} px${mode}, à l'ouverture, les numéros de la première semaine se voient`, j(first));
    });
  }
}
// Les événements et la légende arrivent plus ou moins vite : l'ordre des mesures change d'une ouverture à l'autre. Trois ouvertures par cas.
if (!process.env.QA_STEP || new RegExp(process.env.QA_STEP).test('CA-62 réponses')) {
  for (const width of [360, 390, 430]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const opened = await Promise.all([0, 60, 400].flatMap((delay) => [150, 230].flatMap((legend) => [1, 2, 3].map(async () => {
        let context;
        try {
          context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion, hasTouch: true, isMobile: true });
          const page = await context.newPage();
          await page.clock.setFixedTime(new Date('2026-12-31T06:00:00'));
          await page.goto(`${server.base}/iframe.html?id=qa-calendar-phone--legend&viewMode=story&args=delay:${delay};legend:${legend};date:2026-12-29`);
          await page.waitForSelector('[data-qa-legend]', { timeout: 20000 });
          await calm(page, 300);
          return await page.evaluate(([delay, legend]) => {
            const month = document.querySelector('[data-month="2026-12"]').closest('.lc-event-calendar__flow-month');
            const name = month.querySelector('.lc-event-calendar__month-name').getBoundingClientRect().bottom, { top: number, bottom: under } = month.querySelector('[data-date="2026-12-01"] .lc-event-calendar__number').getBoundingClientRect();
            const seen = { name, number, under, bottom: document.querySelector('.lc-event-calendar__months').getBoundingClientRect().bottom, given: document.querySelector('[data-qa-legend]').offsetWidth, events: month.querySelectorAll('.lc-event-calendar__marks > *').length };
            // La légende et les événements demandés sont là : sinon l'ouverture mesurée n'est pas celle qu'on croit.
            return { delay, legend, ...seen, ok: number >= name - 1 && under <= seen.bottom && seen.given === legend && seen.events > 0 };
          }, [delay, legend]);
        } catch (e) {
          return { delay, legend, ok: false, error: String(e.message).split('\n')[0] };
        } finally {
          await context?.close();
        }
      }))));
      check(opened.length === 18 && opened.every((o) => o.ok), `CA-62 à ${width} px${reducedMotion === 'reduce' ? ', mouvement réduit' : ''}, réponses après 0, 60 et 400 ms : la première semaine se voit à chaque ouverture`, j(opened.filter((o) => !o.ok)));
    }
  }
}
// Le retour au mois se touche en entier, à la semaine comme au jour.
for (const width of [360, 390, 393, 430]) {
  for (const view of ['week', 'day']) {
    for (const legend of [150, 230]) {
      await step(`CA-65 ${width} ${view} ${legend}`, { title: 'qa-calendar-phone', story: 'legend', width, touch: true, now: '2026-12-31T06:00:00', args: { view, legend }, ready: '.lc-event-calendar__months [data-date]' }, async (page) => {
        await page.waitForSelector(HOURS);
        await calm(page, 300);
        const seen = await page.locator('.lc-event-calendar__up').evaluate((button) => {
          const { left, top, right, bottom, width, height } = button.getBoundingClientRect();
          const points = [[left + 4, top + 4], [right - 4, top + 4], [left + 4, bottom - 4], [right - 4, bottom - 4], [(left + right) / 2, (top + bottom) / 2]];
          return { width, height, hit: points.map(([x, y]) => button.contains(document.elementFromPoint(x, y))) };
        });
        // Un niveau au-dessus : la semaine montre sept jours, le mois n'a plus de bouton de retour.
        await page.locator('.lc-event-calendar__up').tap();
        const up = await page.waitForFunction((view) => (view === 'day' ? document.querySelectorAll('.lc-event-calendar__column[data-date]').length === 7 : !document.querySelector('.lc-event-calendar__up')), view, { timeout: 3000 }).then(() => true, () => false);
        check(seen.width >= 44 && seen.height >= 44 && seen.hit.every(Boolean) && up, `CA-65 à ${width} px (${view}, légende de ${legend} px), le bouton de retour se touche en entier`, j({ ...seen, up }));
      });
    }
  }
}
const heads = [...PHONES.flatMap((width) => [[width, 'month'], [width, 'day']]), [320, 'month', 'texte à 200 %'], [320, 'day', 'texte à 200 %']];
for (const [width, view, big = ''] of heads) {
  await step(`CA-63 en-tête ${width} ${view} ${big}`, { title: 'qa-calendar-phone', story: 'legend', width, touch: true, now: '2026-12-31T06:00:00', args: { view }, ready: '.lc-event-calendar__months [data-date]' }, async (page) => {
    if (big) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    if (view === 'day') await page.waitForSelector(HOURS);
    await calm(page, 300);
    const head = await page.evaluate(() => {
      const text = document.createRange();
      text.selectNodeContents(document.querySelector('.lc-event-calendar__title'));
      const box = (r) => { const { left, top, right, bottom } = r.getBoundingClientRect(); return { left, top, right, bottom }; };
      const up = document.querySelector('.lc-event-calendar__up');
      return { title: box(text), items: [...(up ? [up] : []), ...['.lc-event-calendar__nav', '[data-qa-legend]'].map((selector) => document.querySelector(selector))].map(box), wide: document.documentElement.scrollWidth };
    });
    const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
    const all = [head.title, ...head.items];
    check(all.every((a, i) => all.slice(i + 1).every((b) => apart(a, b))) && head.wide <= width, `CA-63 à ${width} px${big && `, ${big}`} (${view}), le titre, « Aujourd'hui » et la légende ne se recouvrent pas`, j(head));
  });
}

// Aujourd'hui (3 décembre) dans la grille de novembre : son rond garde un texte lisible.
for (const [theme, width] of [...THEMES.map((theme) => [theme, 390]), ...[360, 412, 430, 1280].map((width) => [LIGHT, width])]) {
  await step(`CA-64 ${theme.name} ${width}`, { story: 'playground', theme, width, now: '2026-12-03T06:00:00', args: { date: '2026-11-14' } }, async (page) => {
    const seen = await page.locator(`${at('2026-12-03')} .lc-event-calendar__number`).evaluate((number) => {
      const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
      const light = (color) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const { color, backgroundColor } = getComputedStyle(number), [a, b] = [light(color), light(backgroundColor)].sort((x, y) => y - x);
      return { outside: number.closest('.lc-event-calendar__cell--outside') !== null, color, backgroundColor, ratio: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100 };
    });
    check(seen.outside && seen.ratio >= 4.5, `CA-64 thème ${theme.name} à ${width} px, le numéro d'aujourd'hui se lit hors du mois affiché (4,5 au moins)`, j(seen));
  });
}

await step('CA-62 titre qui change', { story: 'playground', motion: 'no-preference' }, async (page) => {
  const seen = await page.evaluate(async () => {
    const head = document.querySelector('.lc-event-calendar__header'), heights = new Set(), titles = [];
    const end = performance.now() + 400;
    [...head.querySelectorAll('.lc-event-calendar__nav button')].at(-1).click();
    while (performance.now() < end) {
      heights.add(head.offsetHeight);
      titles.push(head.querySelectorAll('.lc-event-calendar__title > span').length);
      await new Promise(requestAnimationFrame);
    }
    return { heights: [...heights], together: Math.max(...titles) };
  });
  check(seen.heights.length === 1 && seen.together === 2, "CA-62 pendant que le titre change, l'ancien part sans agrandir l'en-tête", j(seen));
});

// L3 : les mois qui se suivent, au toucher émulé.
const MONTHS = '.lc-event-calendar__months';
const flow = (label, options, run) => step(label, { story: 'continuous', width: 360, touch: true, now: '2026-12-14T06:00:00', ...options }, run);
const flowState = (page) => page.locator(MONTHS).evaluate((s) => {
  const view = s.getBoundingClientRect();
  return {
    top: Math.round(s.scrollTop),
    selected: [...s.querySelectorAll('[role=gridcell][aria-selected=true]')].map((c) => c.dataset.date),
    months: [...s.querySelectorAll('[role=grid][data-month]')].map((g) => g.dataset.month),
    days: [...s.querySelectorAll('[role=gridcell][data-date]')].map((c) => c.dataset.date),
    fit: [...s.querySelectorAll('[role=gridcell][data-date]')].filter((c) => { const b = c.getBoundingClientRect(); return b.top >= view.top - 1 && b.bottom <= view.bottom + 1; }).map((c) => c.dataset.date),
    low: [...s.querySelectorAll('[role=gridcell][data-date]')].filter((c) => c.getBoundingClientRect().height < 44).length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tabbable: s.querySelectorAll('button[tabindex="0"]').length,
    buttons: s.querySelectorAll('.lc-event-calendar__event, .lc-event-calendar__more').length,
  };
});
/** Un doigt glisse de (dx, dy) au milieu de l'élément, puis le défilement s'arrête. */
const swipe = async (page, dx, dy, selector = MONTHS, pace = 16) => {
  const cdp = await page.context().newCDPSession(page);
  const b = await box(page, selector);
  const at = (i) => [{ x: b.l + b.w / 2 - dx / 2 + (dx * i) / 8, y: b.t + b.h / 2 - dy / 2 + (dy * i) / 8, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
  for (let i = 1; i <= 8; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); await page.waitForTimeout(pace); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(900);
};

await flow('CA-40 CA-44 mois qui se suivent', {}, async (page) => {
  const s = await flowState(page);
  check(s.tabbable === 1 && s.buttons === 0 && s.overflow <= 0 && s.low === 0, 'CA-44 un seul jour tabulable ; CA-40 aucune marque focalisable ; 44 px ; aucun débordement', j({ ...s, days: s.days.length }));
  check(s.fit.includes('2026-12-14') && new Set(s.days).size === s.days.length, 'CA-36 le jour choisi à l\'écran, chaque jour une fois', j(s.fit));
});

await flow('CA-36 24 mois', {}, async (page) => {
  const seen = new Set();
  let worst = 0, doubled = 0;
  // 24 mois en avant, puis 48 en arrière, par pas plus courts que l'écran pour ne sauter aucune rangée.
  for (const [direction, turns] of [[1, 45], [-1, 90]]) {
    for (let i = 0; i < turns; i += 1) {
      await page.locator(MONTHS).evaluate((s, d) => { s.scrollTop += d * s.clientHeight * 0.6; }, direction);
      await page.waitForTimeout(40);
      const s = await flowState(page);
      worst = Math.max(worst, s.months.length);
      doubled += s.days.length - new Set(s.days).size;
      s.fit.forEach((d) => seen.add(d));
    }
  }
  const days = [...seen].sort();
  const gaps = days.filter((d, i) => i && (Date.parse(d) - Date.parse(days[i - 1])) / 864e5 > 1);
  check(doubled === 0 && worst <= 12 && gaps.length === 0 && days.length > 700, 'CA-36 défiler de 24 mois : sans manque ni doublon, douze mois au plus', j({ doubled, worst, gaps: gaps.slice(0, 5), days: days.length, from: days[0], to: days.at(-1) }));
  check((await flowState(page)).selected.join() === '2026-12-14' || (await flowState(page)).selected.length === 0, 'CA-37 un défilement par script ne choisit rien', j((await flowState(page)).selected));
});

await flow('CA-37 doigt', {}, async (page) => {
  await swipe(page, 0, -320);
  const after = await flowState(page);
  const [chosen] = after.selected;
  check(!!chosen && chosen !== '2026-12-14' && chosen.endsWith('-01'), 'CA-37 à l\'arrêt d\'un glissement, `date` est le 1er du mois lu', j(after.selected));
  await page.waitForTimeout(500);
  check((await flowState(page)).top === after.top, 'CA-37 la date choisie par le défilement ne fait pas défiler', j([after.top, (await flowState(page)).top]));
});

await flow('CA-39 aller au jour', { touch: false }, async (page) => {
  await page.locator(MONTHS).evaluate((s) => { s.scrollTop += 2000; });
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Aujourd\'hui' }).click();
  await page.waitForTimeout(400);
  check((await flowState(page)).fit.includes('2026-12-14'), 'CA-39 « Aujourd\'hui » ramène le jour, même déjà choisi', j((await flowState(page)).fit));
  await page.getByRole('button', { name: 'Mois suivant' }).click();
  await page.waitForTimeout(400);
  check((await flowState(page)).fit.includes('2027-01-14'), 'CA-39 « Mois suivant » amène le jour', j((await flowState(page)).fit));
  await page.locator(`${at('2027-01-14')} ${DAY}`).focus();
  await page.keyboard.press('Shift+PageDown');
  await page.waitForTimeout(300);
  const s = await flowState(page);
  const focused = await page.evaluate(() => document.activeElement.closest('[data-date]')?.dataset.date);
  check(s.fit.includes('2028-01-14') && focused === '2028-01-14', 'CA-39 CA-44 au clavier, le jour et le focus suivent', j([s.selected, focused]));
});

await flow('CA-39 au-delà de cinq ans', { args: { date: '2035-03-20' } }, async (page) => {
  await page.waitForTimeout(300);
  const s = await flowState(page);
  check(s.fit.includes('2035-03-20'), 'CA-39 une `date` écrite au-delà de cinq ans est amenée à l\'écran', j(s.fit));
});

for (const density of ['dots', 'bars', 'titles']) {
  await flow(`CA-41 densité ${density}`, { args: { density, date: '2027-08-10' } }, async (page) => {
    await page.waitForTimeout(300);
    const s = await flowState(page);
    check(s.fit.includes('2027-08-10') && s.low === 0 && s.overflow <= 0, `CA-41 ${density} : le jour choisi à l'écran, aucun débordement`, j([s.fit, s.low, s.overflow]));
    if (density === 'dots') check(s.fit.filter((d) => d.startsWith('2027-08')).length === 31, 'CA-41 six rangées de points tiennent dans la hauteur', j(s.fit));
    await page.locator(`${at('2027-08-11')} ${DAY}`).tap();
    await page.waitForTimeout(200);
    check((await flowState(page)).selected.join() === '2027-08-11', `CA-40 ${density} : toucher une case choisit le jour`, j((await flowState(page)).selected));
  });
}

for (const theme of THEMES) {
  for (const density of ['dots', 'titles']) {
    await flow(`CA-45 axe ${theme.name} ${density}`, { theme, args: { density } }, async (page) => {
      await page.addScriptTag({ content: axeSource });
      const found = (await axeRun(page, {})).filter((v) => !['region', 'landmark-one-main', 'page-has-heading-one'].includes(v.id));
      check(found.length === 0, `CA-45 axe ${theme.name} ${density} : aucune violation`, j(found));
    });
  }
}

await flow('CA-45 320 px texte à 200 %', { width: 320 }, async (page) => {
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.waitForTimeout(500);
  const s = await flowState(page);
  check(s.overflow <= 0 && s.fit.length > 0, 'CA-45 à 320 px et texte à 200 % : aucun défilement horizontal, un jour entier atteignable', j([s.overflow, s.fit.length]));
});

await flow('CA-36 case repère', {}, async (page) => {
  const place = () => page.locator(MONTHS).evaluate((s) => Math.round(s.querySelector('[data-date="2027-01-13"]').getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop));
  const before = await place();
  await page.locator(MONTHS).evaluate((s) => { s.scrollTop += 500; });
  await page.waitForTimeout(300);
  check((await place()) === before, 'CA-36 une case ne bouge pas quand des mois se dessinent', j([before, await place()]));
});

await flow('CA-37 molette, doigt posé, clavier', {}, async (page) => {
  const b = await box(page, MONTHS);
  const cdp = await page.context().newCDPSession(page);
  const finger = [{ x: b.l + b.w / 2, y: b.t + b.h / 2, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger });
  await page.locator(MONTHS).evaluate((s) => { s.scrollTop += 900; });
  await page.waitForTimeout(500);
  check((await flowState(page)).selected.join() !== '2027-02-01' && (await flowState(page)).selected.every((d) => d === '2026-12-14'), 'CA-37 rien tant que le doigt est posé', j((await flowState(page)).selected));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.mouse.move(b.l + b.w / 2, b.t + b.h / 2);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(700);
  const [chosen] = (await flowState(page)).selected;
  check(!!chosen && chosen.endsWith('-01'), 'CA-37 à l\'arrêt de la molette, le 1er du mois lu', j(chosen));
  await page.locator(MONTHS).focus();
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(700);
  check((await flowState(page)).selected.every((d) => d === chosen), 'CA-37 un défilement au clavier ne choisit rien', j((await flowState(page)).selected));
});

await flow('CA-37 retour à aujourd\'hui', {}, async (page) => {
  await swipe(page, 0, -320);
  await swipe(page, 0, 320);
  await swipe(page, 0, 120);
  await swipe(page, 0, -120);
  const s = await flowState(page);
  check(s.selected.every((d) => d === '2026-12-14' || d.endsWith('-01')), 'CA-37 sur le mois en cours, aujourd\'hui', j(s.selected));
});

for (const date of ['1000-01-01', '9999-12-31']) {
  await flow(`CA-39 aux bornes ${date}`, { args: { date } }, async (page) => {
    await page.waitForTimeout(300);
    const s = await flowState(page);
    check(s.fit.includes(date) && s.overflow <= 0, `CA-39 ${date} amené à l'écran`, j([s.months, s.fit]));
  });
}

await flow('CA-41 densité et taille changées', {}, async (page) => {
  for (const [label, change] of [
    ['barres', () => page.evaluate(() => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: 'calendar-event-calendar--continuous', updatedArgs: { density: 'bars' } }))],
    ['titres', () => page.evaluate(() => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: 'calendar-event-calendar--continuous', updatedArgs: { density: 'titles' } }))],
    ['points', () => page.evaluate(() => window.__STORYBOOK_PREVIEW__.channel.emit('updateStoryArgs', { storyId: 'calendar-event-calendar--continuous', updatedArgs: { density: 'dots' } }))],
    ['fenêtre plus étroite', () => page.setViewportSize({ width: 320, height: 500 })],
    ['texte plus grand', () => page.addStyleTag({ content: 'html { font-size: 130% !important; }' })],
  ]) {
    await change();
    await page.waitForTimeout(500);
    const s = await flowState(page);
    check(s.fit.includes('2026-12-14') && s.selected.join() === '2026-12-14' && s.overflow <= 0, `CA-41 ${label} : le jour choisi reste à l'écran`, j([s.fit, s.selected, s.overflow]));
  }
  await page.setViewportSize({ width: 1000, height: 900 });
});

await flow('CA-45 couleurs forcées et fenêtre basse', { width: 320, forced: true, args: { density: 'bars' } }, async (page) => {
  await page.setViewportSize({ width: 320, height: 500 });
  await page.waitForTimeout(500);
  const s = await flowState(page);
  const bordered = await page.locator('.lc-event-calendar__tag').first().evaluate((e) => getComputedStyle(e).borderTopWidth);
  check(s.overflow <= 0 && s.fit.length > 0 && bordered !== '0px', 'CA-45 500 px de haut : un jour entier ; couleurs forcées : barres bordées', j([s.overflow, s.fit.length, bordered]));
  const animations = await page.evaluate(() => document.getAnimations().length);
  check(animations === 0, 'CA-45 mouvement réduit : aucune animation', String(animations));
});

// L3 : le jour d'un calendrier étroit, au toucher émulé.
const SHOWN = '[data-period="day:flow"]';
const STRIP = `${SHOWN} .lc-event-calendar__strip`;
const GRID = `${SHOWN} .lc-event-calendar__hours`;
const narrowDay = (label, options, run) => step(label, { story: 'day', width: 360, touch: true, now: '2026-12-14T06:00:00', ready: STRIP, ...options }, run);
const dayState = (page) => page.evaluate(([STRIP, GRID]) => ({
  chosen: document.querySelector(`${STRIP} [tabindex="0"]`)?.dataset.date,
  column: document.querySelector(`${GRID} .lc-event-calendar__column`)?.dataset.date,
  top: Math.round(document.querySelector(GRID).scrollTop),
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  height: Math.min(...[...document.querySelectorAll(`${STRIP} button`)].map((b) => b.getBoundingClientRect().height)),
}), [STRIP, GRID]);

await narrowDay('CA-42 glisser la grille et la bande', {}, async (page) => {
  await page.locator(GRID).evaluate((e) => { e.scrollTop += 100; });
  await page.waitForTimeout(200);
  const start = await dayState(page);
  await page.evaluate((selector) => { document.querySelector(selector).kept = true; }, '.lc-event-calendar__page[data-date="2026-12-15"]');
  await swipe(page, -260, 0, GRID);
  let s = await dayState(page);
  check(start.chosen === '2026-12-14' && s.chosen === '2026-12-15' && s.column === '2026-12-15', 'CA-42 glisser la grille passe au jour suivant, une fois', j([start, s]));
  check(Math.abs(s.top - start.top) <= 1, 'CA-42 l\'heure en haut est gardée', j([start.top, s.top]));
  check(await page.evaluate((selector) => document.querySelector(selector)?.kept === true, '.lc-event-calendar__page[data-date="2026-12-15"]'), 'CA-42 la page atteinte n\'est pas recréée');
  await swipe(page, 260, 0, GRID);
  s = await dayState(page);
  check(s.chosen === '2026-12-14' && Math.abs(s.top - start.top) <= 1, 'CA-42 dans l\'autre sens, le jour précédent', j(s));
  await swipe(page, -250, 0, STRIP);
  s = await dayState(page);
  check(s.chosen === '2026-12-21' && s.column === '2026-12-21', 'CA-42 glisser la bande passe à la semaine suivante, même jour', j(s));
  // Lent, donc sans élan : un coup sec, lui, tourne la page.
  await swipe(page, -60, 0, GRID, 120);
  check((await dayState(page)).chosen === '2026-12-21', 'CA-42 un geste trop court revient', j(await dayState(page)));
  await page.setViewportSize({ width: 600, height: 360 });
  await page.waitForTimeout(500);
  check((await dayState(page)).chosen === '2026-12-21', 'CA-42 une rotation ne change pas `date`', j(await dayState(page)));
});

await narrowDay('CA-43 flèches à la souris', { touch: false }, async (page) => {
  await page.getByRole('button', { name: 'Jour suivant' }).click();
  await page.waitForTimeout(300);
  const s = await dayState(page);
  check(s.chosen === '2026-12-15' && s.column === '2026-12-15', 'CA-43 « Jour suivant » y mène', j(s));
});

await narrowDay('CA-43 bande, boutons, focus', {}, async (page) => {
  let s = await dayState(page);
  check(s.height >= 44 && s.overflow <= 0, 'CA-43 cibles de 44 px de haut, aucun débordement', j(s));
  check(await page.getByRole('button', { name: /Jour (suivant|précédent)/ }).count() === 0, 'CA-43 au doigt, pas de flèches : on glisse ou on touche la bande');
  await page.locator(`${STRIP} [data-date="2026-12-18"]`).tap();
  await page.waitForTimeout(300);
  check((await dayState(page)).column === '2026-12-18', 'CA-43 toucher un jour de la bande', j(await dayState(page)));
  await page.locator(GRID).focus();
  await swipe(page, -260, 0, GRID);
  const focus = await page.evaluate((grid) => document.activeElement === document.querySelector(grid), GRID);
  check(focus, 'CA-44 le focus qui était dans la page passe au défileur de la nouvelle', String(focus));
});

await narrowDay('CA-45 jour à 320 px', { width: 320 }, async (page) => {
  const s = await dayState(page);
  check(s.overflow <= 0 && s.height >= 44, 'CA-45 jour à 320 px : aucun débordement', j(s));
});

for (const theme of THEMES) {
  await narrowDay(`CA-45 axe ${theme.name} jour étroit`, { theme }, async (page) => {
    await page.addScriptTag({ content: axeSource });
    const found = (await axeRun(page, {})).filter((v) => !['region', 'landmark-one-main', 'page-has-heading-one'].includes(v.id));
    check(found.length === 0, `CA-45 axe ${theme.name} jour étroit : aucune violation`, j(found));
  });
}

await browser.close();
server.close();
console.log(failures ? `${failures} KO` : 'tout est OK');
process.exit(failures ? 1 : 0);

// Acceptation de T4 (docs/specs/2026-12-effets-et-decor.md) : CA-5, CA-7 (navigateur), CA-14, CA-23, CA-25 (navigateur). Écrite à partir de la spec seule, avant le code.
// Hypothèses : la règle partagée et les listes de familles (chrome, content, layer) sont toutes livrées en T4, donc une carte seule, un dialogue et le cadre sont floutés par le thème de test ;
// les préconditions « est flouté » empêchent un « none » de passer à vide. WebKit : forcedColors n'est pas émulé, CA-7 est « non lancé » hors Chromium.
import { calm } from '../wait.mjs';
import { alphaOf, findDecorLayers, openVerre, press } from './verre.mjs';

const OVERLAY = '.cdk-overlay-container';
const blur = (page, selector) => page.evaluate((s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).backdropFilter : null; }, selector);
const isBlurred = (value) => value !== null && value !== 'none';
/** Ouvre une couche (clic sur son déclencheur), attend qu'elle soit posée et calme. */
export const openLayer = async (page, trigger, layer) => {
  if (trigger === 'combobox') { await page.click('[data-qa="combobox"] input'); if (!(await page.$(layer))) await page.keyboard.press('ArrowDown'); } else await press(page, trigger);
  await page.waitForSelector(layer, { timeout: 5000 });
  await calm(page);
};
export const closeLayer = async (page, layer) => { await page.keyboard.press('Escape'); await page.waitForSelector(layer, { state: 'detached', timeout: 5000 }); };
const LAYERS = [
  { name: 'dialogue', trigger: '[data-qa="open-dialog"]', layer: `${OVERLAY} lc-dialog` },
  { name: 'tiroir', trigger: '[data-qa="open-drawer"]', layer: `${OVERLAY} lc-dialog` },
  { name: 'menu', trigger: '[data-qa="open-menu"]', layer: `${OVERLAY} .lc-menu-panel` },
  { name: 'liste déroulante', trigger: 'combobox', layer: `${OVERLAY} .lc-combobox-panel` },
  { name: 'bulle d\'aide (boîte)', trigger: '[data-qa="open-toggletip"]', layer: `${OVERLAY} .lc-toggletip__box` },
];

/** `css` : feuille d'un autre thème (« Verre », T6) ; la page de test et les mesures sont les mêmes, les blocs propres au thème de test (bulle d'aide, CA-14, CA-23) sont sautés. */
export async function t4(browser, check, engine, { css, decor } = {}) {
  const open = (options = {}) => openVerre(browser, { css, ...options });
  // CA-5 : une surface de famille dans une autre n'a pas de second flou ; le voile du menu n'a pas pour bloc conteneur une surface floutée.
  {
    const { page, close } = await open();
    try {
      check(isBlurred(await blur(page, '[data-qa="card"]')), 'CA-5 précondition : une carte seule est floutée sous le thème de test', await blur(page, '[data-qa="card"]'));
      await openLayer(page, '[data-qa="open-dialog"]', `${OVERLAY} lc-dialog [data-qa="card-in-dialog"]`);
      const dialog = await page.evaluate(() => { const card = document.querySelector('[data-qa="card-in-dialog"]'); return { dialog: getComputedStyle(card.closest('lc-dialog')).backdropFilter, card: getComputedStyle(card).backdropFilter }; });
      check(isBlurred(dialog.dialog), 'CA-5 précondition : le dialogue est flouté', dialog.dialog);
      check(dialog.card === 'none', 'CA-5 : la carte posée dans un dialogue a backdrop-filter none', dialog.card);
    } finally { await close(); }
  }
  {
    const viewport = { width: 360, height: 740 };
    const { page, close } = await open({ viewport });
    try {
      await press(page, '.lc-shell__menu');
      await page.waitForSelector('.lc-shell__backdrop', { timeout: 5000 });
      await calm(page);
      const nav = await blur(page, '.lc-shell__nav');
      check(isBlurred(nav) && isBlurred(await blur(page, '.lc-shell__header')), 'CA-5 précondition : en-tête et menu sont floutés sur téléphone, menu ouvert', `menu ${nav}`);
      const box = await page.evaluate(() => { const r = document.querySelector('.lc-shell__backdrop').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, innerWidth, innerHeight }; });
      check(Math.abs(box.width - box.innerWidth) <= 1 && Math.abs(box.height - box.innerHeight) <= 1, 'CA-5 : sur téléphone, menu ouvert, .lc-shell__backdrop a la taille de la fenêtre', JSON.stringify(box));
    } finally { await close(); }
  }

  if (!css) {
    // § 5.1 (lc-toggletip) : la surface de couche est la boîte ; l'enveloppe à marge transparente et la flèche ne sont pas floutées (halo de 8 px mesuré à l'écran sinon).
    {
      const { page, close } = await open();
      try {
        await openLayer(page, '[data-qa="open-toggletip"]', `${OVERLAY} .lc-toggletip__box`);
        const box = await blur(page, `${OVERLAY} .lc-toggletip__box`);
        check(isBlurred(box), 'Bulle d\'aide précondition : la boîte .lc-toggletip__box est floutée sous le thème de test', box);
        const envelope = await blur(page, `${OVERLAY} .lc-toggletip`);
        check(envelope === 'none', 'Bulle d\'aide : l\'enveloppe .lc-toggletip a backdrop-filter none (pas de halo flouté)', envelope);
        const arrow = await blur(page, `${OVERLAY} .lc-toggletip__arrow`);
        check(arrow === 'none', 'Bulle d\'aide : la flèche .lc-toggletip__arrow a backdrop-filter none', arrow);
      } finally { await close(); }
    }

    // CA-14 et CA-23 : couche de décor de lc-app-shell.
    {
      const { page, close } = await open();
      const { page: bare, close: closeBare } = await openVerre(browser, { decor: false });
      try {
        const { expected, background, found } = await findDecorLayers(page);
        check(found.length > 0, `CA-14 : une couche de lc-app-shell a le background-image calculé du décor (${expected.slice(0, 40)}…)`, 'aucune couche trouvée');
        const layer = found[0];
        if (layer) {
          check(layer.backgroundColor === background, 'CA-14 : la couche de décor est peinte sur sys.color.background', `${layer.backgroundColor} (attendu ${background})`);
          check(layer.pointerEvents === 'none', 'CA-14 : la couche de décor a pointer-events none', layer.pointerEvents);
          const hit = await page.evaluate((path) => {
            const element = document.querySelector(path);
            const points = [];
            for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) points.push(document.elementFromPoint((innerWidth * i) / 6, (innerHeight * j) / 6));
            return { onLayer: points.filter((p) => p === element).length, elementLayer: path };
          }, layer.path);
          // Une couche en pseudo-élément a pour hôte un élément du kit, qui peut légitimement répondre : seul un vrai élément de décor est refusé.
          check(!layer.element || hit.onLayer === 0, 'CA-14 : document.elementFromPoint ne renvoie jamais la couche de décor', `${hit.onLayer} point(s) sur ${hit.elementLayer}`);
        }
        const [withDecor, without] = [await page.evaluate(() => document.querySelectorAll('*').length), await bare.evaluate(() => document.querySelectorAll('*').length)];
        check(withDecor === without, 'CA-14 : même nombre de nœuds du DOM avec et sans décor', `${withDecor} avec, ${without} sans`);
        check((await findDecorLayers(bare)).found.length === 0, 'CA-14 : sans décor réglé, aucune couche ne porte ce background-image', '');
        const main = await page.evaluate(() => getComputedStyle(document.querySelector('.lc-shell__main')).backgroundColor);
        check(alphaOf(main) === 0, 'CA-23 : .lc-shell__main a un fond d\'alpha 0 (shell.content-background transparent)', main);
        check(found.length > 0, 'CA-23 : la couche de décor a son background-image réglé', 'aucune couche trouvée');
      } finally { await close(); await closeBare(); }
    }
  }

  // CA-25 : aucun ancêtre d'une surface de famille ne coupe le flou, couches ouvertes et animations terminées.
  {
    const { page, close } = await open();
    const ancestors = (selector) => page.evaluate((s) => {
      const bad = [];
      const surfaces = [...document.querySelectorAll(s)];
      for (const surface of surfaces) {
        for (let el = surface.parentElement; el; el = el.parentElement) {
          const style = getComputedStyle(el);
          const wrong = [['opacity', '1'], ['filter', 'none'], ['mask-image', 'none'], ['clip-path', 'none'], ['mix-blend-mode', 'normal'], ['backdrop-filter', 'none']].filter(([p, v]) => style.getPropertyValue(p) !== v).map(([p]) => `${p}=${style.getPropertyValue(p)}`);
          if (wrong.length) bad.push(`${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className} > ${surface.tagName.toLowerCase()} : ${wrong.join(', ')}`);
        }
      }
      return { count: surfaces.length, bad };
    }, selector);
    try {
      const PAGE = ['.lc-shell__header', '.lc-shell__nav', '[data-qa="card"]', '[data-qa="kpi-card"]', '.lc-table__scroll', '.lc-message-thread__log', '[data-qa="choice-card"]', '[data-qa="dialog"]', '[data-qa="menu-panel"]'];
      const NOT_NESTED = ['.lc-shell__header', '.lc-shell__nav', '[data-qa="card"]', '[data-qa="kpi-card"]', '[data-qa="choice-card"]'];
      for (const selector of PAGE) {
        const { count, bad } = await ancestors(selector);
        check(count > 0 && bad.length === 0, `CA-25 ${selector} : aucun ancêtre jusqu'à <html> ne coupe le flou`, count ? bad.slice(0, 3).join(' ; ') : 'surface absente');
        if (NOT_NESTED.includes(selector)) check(isBlurred(await blur(page, selector)), `CA-25 précondition ${selector} : flouté sous le thème de test`, await blur(page, selector));
      }
      for (const { name, trigger, layer } of LAYERS) {
        await openLayer(page, trigger, layer);
        const { count, bad } = await ancestors(layer);
        check(count > 0 && bad.length === 0, `CA-25 ${name} ouvert : aucun ancêtre jusqu'à <html> ne coupe le flou`, count ? bad.slice(0, 3).join(' ; ') : 'surface absente');
        check(isBlurred(await blur(page, layer)), `CA-25 précondition ${name} ouvert : flouté sous le thème de test`, await blur(page, layer));
        await closeLayer(page, layer);
      }
    } finally { await close(); }
  }

  // CA-7 : forced-colors, Chromium seulement.
  if (engine !== 'chromium') { console.log('non lancé CA-7 : forcedColors n\'est émulé que sous Chromium'); return; }
  {
    const normal = await open();
    const forced = await open({ forcedColors: 'active' });
    try {
      const { found } = await findDecorLayers(normal.page, decor);
      check(found.length > 0, 'CA-7 précondition : sans forced-colors, la couche de décor existe', 'aucune couche trouvée');
      check(isBlurred(await blur(normal.page, '[data-qa="card"]')), 'CA-7 précondition : sans forced-colors, une carte est floutée', await blur(normal.page, '[data-qa="card"]'));
      const surfaceStyle = (page, selector) => page.evaluate((s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const style = getComputedStyle(el);
        return { backdrop: style.backdropFilter, image: style.backgroundImage, color: style.backgroundColor, widths: ['Top', 'Right', 'Bottom', 'Left'].map((side) => style.getPropertyValue(`border-${side.toLowerCase()}-width`)), styles: ['top', 'right', 'bottom', 'left'].map((side) => style.getPropertyValue(`border-${side}-style`)) };
      }, selector);
      const check1 = async (name, style) => {
        check(style !== null, `CA-7 ${name} : présent`, 'absent');
        if (!style) return;
        check(style.backdrop === 'none' && style.image === 'none', `CA-7 ${name} : ni backdrop-filter ni background-image`, `${style.backdrop} / ${style.image}`);
        check(alphaOf(style.color) === 1, `CA-7 ${name} : fond d'alpha 1`, style.color);
        check(style.widths.every((w) => w === '1px') && style.styles.every((s) => s !== 'none'), `CA-7 ${name} : bordure de 1 px`, `${style.widths} ${style.styles}`);
      };
      const PAGE = ['.lc-shell__header', '.lc-shell__nav', '[data-qa="card"]', '[data-qa="kpi-card"]', '.lc-table__scroll', '.lc-message-thread__log', '[data-qa="choice-card"]'];
      for (const selector of PAGE) await check1(selector, await surfaceStyle(forced.page, selector));
      for (const { name, trigger, layer } of LAYERS) {
        await openLayer(forced.page, trigger, layer);
        await check1(`${name} ouvert`, await surfaceStyle(forced.page, layer));
        await closeLayer(forced.page, layer);
      }
      for (const layer of found) {
        const style = await forced.page.evaluate(({ path, pseudo }) => { const s = getComputedStyle(document.querySelector(path), pseudo); return { backdrop: s.backdropFilter, image: s.backgroundImage }; }, layer);
        check(style.backdrop === 'none' && style.image === 'none', 'CA-7 couche de décor de lc-app-shell : ni backdrop-filter ni background-image', `${style.backdrop} / ${style.image}`);
      }
    } finally { await normal.close(); await forced.close(); }
  }
}

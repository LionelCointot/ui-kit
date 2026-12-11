// Mesure de la page de test (CA-2, CA-22) : valeurs calculées de PROPS pour chaque élément de SURFACES, thème par défaut.
import path from 'node:path';
import { staticServer } from '../static-server.mjs';
import { calm } from '../wait.mjs';
import { root } from './lib.mjs';
import { PROPS, STORY_ID, SURFACES } from './surfaces.mjs';

export async function measurePage(browser, { theme = 'default' } = {}) {
  const server = await staticServer(process.env.STORYBOOK_DIR ?? path.join(root, 'dist', 'storybook'));
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  try {
    await page.goto(`${server.base}/iframe.html?id=${encodeURIComponent(STORY_ID)}&viewMode=story&globals=theme:${theme}`);
    await page.waitForSelector('[data-qa="shell"]', { timeout: 20000 });
    await calm(page);
    return await page.evaluate(({ surfaces, props }) => Object.fromEntries(Object.entries(surfaces).map(([name, selector]) => {
      const element = document.querySelector(selector);
      if (!element) return [name, null];
      const style = getComputedStyle(element);
      return [name, Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)]))];
    })), { surfaces: SURFACES, props: PROPS });
  } finally { await page.context().close(); server.close(); }
}

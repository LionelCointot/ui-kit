// Acceptation CA-12 (spec 2026-12-effets-et-decor, § 5.3 et § 10, tâche T3) : refus à l'exécution d'un thème illisible.
// Niveau : test unitaire du service (Vitest, jsdom), le plus bas qui le prouve : tout se joue dans `registerThemes`, la feuille
// `#lc-runtime-themes` et `data-theme` ; aucun rendu de composant n'est en jeu. jsdom ne propage pas les variables CSS d'une feuille
// vers getComputedStyle (essayé : même test vert sous Chromium, vide sous jsdom) : la valeur « calculée » est lue dans les règles
// de premier niveau de la feuille d'exécution dont le sélecteur vise le `data-theme` courant. La cascade réelle est prouvée au navigateur en T6.
// Hypothèses : `registerThemes` devient asynchrone et renvoie `{ refused: [{ name, issues }] }` ; `issues` est une liste non vide ;
// le thème refusé est celui de CA-10 (teinte de contenu à 0,4 sur un décor à arrêt `#1a1a2e`, texte atténué `#5b6670`).
import { TestBed } from '@angular/core/testing';
import type { LcThemeDefinition } from '@lionelcointot/ui-tokens/theme';
import { LcThemeService } from './theme.service';

const FILL = '--lc-sys-material-content-fill';
const html = (): HTMLElement => document.documentElement;
const runtimeStyle = (): HTMLStyleElement | null => document.querySelector<HTMLStyleElement>('style#lc-runtime-themes');
const fill = (): string => {
  const theme = html().getAttribute('data-theme');
  const rules = [...(runtimeStyle()?.sheet?.cssRules ?? [])] as CSSStyleRule[];
  return rules.filter((rule) => rule.selectorText?.includes(`[data-theme="${theme}"]`)).map((rule) => rule.style.getPropertyValue(FILL).trim()).find(Boolean) ?? '';
};

// Lisible : teinte à 0,9, décor clair, texte atténué par défaut (contraste largement suffisant).
const readable: LcThemeDefinition = {
  name: 'lisible', extends: 'default',
  overrides: { 'material.content.fill': 'rgba(255, 255, 255, 0.9)', 'decor.background-image': 'linear-gradient(#eef1f4 0%, #eef1f4 100%)' },
};
// CA-10 : ratio de on-surface-muted sur content.fill composé sur #1a1a2e < 2.
const unreadable: LcThemeDefinition = {
  name: 'illisible', extends: 'default',
  overrides: {
    'material.content.fill': 'rgba(255, 255, 255, 0.4)', 'decor.background-image': 'linear-gradient(#1a1a2e 0%, #1a1a2e 100%)', 'color.on-surface-muted': '#5b6670',
  },
};

describe('CA-12 : refus à l\'exécution d\'un thème illisible', () => {
  afterEach(() => {
    runtimeStyle()?.remove();
    html().removeAttribute('data-theme');
    html().removeAttribute('style');
    localStorage.clear();
  });

  async function setup(): Promise<{ service: LcThemeService; result: { refused: { name: string; issues: unknown[] }[] } }> {
    const service = TestBed.inject(LcThemeService);
    TestBed.tick();
    const result = await service.registerThemes([readable, unreadable]);
    TestBed.tick();
    return { service, result: result as unknown as { refused: { name: string; issues: unknown[] }[] } };
  }

  it('CA-12 : le retour liste le thème refusé avec son nom et ses issues, pas le thème lisible', async () => {
    const { result } = await setup();
    expect(result.refused.map((entry) => entry.name)).toEqual(['illisible']);
    expect(result.refused[0].issues.length).toBeGreaterThan(0);
    expect(JSON.stringify(result.refused[0].issues)).toContain('contrast-translucent');
  });

  it('CA-12 : le thème refusé est absent de #lc-runtime-themes, le lisible y est', async () => {
    await setup();
    expect(runtimeStyle()?.textContent).toContain('[data-theme="lisible"]');
    expect(runtimeStyle()?.textContent).not.toContain('illisible');
    expect(runtimeStyle()?.textContent).not.toContain('rgba(255, 255, 255, 0.4)');
  });

  it('CA-12 : setCustomTheme du refusé ne change pas --lc-sys-material-content-fill ; le lisible est appliqué', async () => {
    const { service } = await setup();
    const before = fill();
    service.setCustomTheme('illisible');
    TestBed.tick();
    expect(service.customTheme()).toBeNull();
    expect(html().getAttribute('data-theme')).not.toBe('illisible');
    expect(fill()).toBe(before);
    expect(fill()).not.toContain('0.4');

    service.setCustomTheme('lisible');
    TestBed.tick();
    expect(service.customTheme()).toBe('lisible');
    expect(html().getAttribute('data-theme')).toBe('lisible');
    expect(fill().replace(/\s/g, '')).toBe('rgba(255,255,255,0.9)');
  });
});

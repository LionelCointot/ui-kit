// Tests d'acceptation J1f-1, CA-3 (O3) : `lc-badge` avec `status`. Écrits depuis la spec seule ; les tests de
// `status-badge.component.spec.ts` sont migrés par le développeur dans `badge.component.spec.ts`, sous leur titre d'origine.
import { EnvironmentInjector, createComponent } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_DEFAULT_ICONS } from '@lionelcointot/ui-angular';
import { LC_STATUS_ICONS, LcStatusBadgeKind } from '../status-icons';
import { LcBadgeComponent } from './badge.component';

const KINDS: readonly LcStatusBadgeKind[] = ['success', 'error', 'warning', 'highlight', 'info', 'neutral'];

/** Contenu du SVG d'une icône du jeu par défaut, normalisé par le parseur du navigateur. */
function svgContent(name: string): string {
  const holder = document.createElement('div');
  holder.innerHTML = LC_DEFAULT_ICONS[name];
  return holder.querySelector('svg')!.innerHTML;
}

describe('CA-3 [J1f-1] lc-badge [status]', () => {
  afterEach(() => vi.restoreAllMocks());

  /**
   * `TestBed.createComponent` ne projette pas de contenu : on crée le badge seul, avec son texte, et on lui pose ses entrées par nom (`status` n'existe pas avant T4).
   * `production` : `ngDevMode` à false le temps de la création, comme `enableProdMode()`, donc `isDevMode()` est faux.
   */
  async function setup(inputs: Record<string, unknown>, label = 'Réussi', production = false) {
    const global = globalThis as { ngDevMode?: unknown };
    const saved = global.ngDevMode;
    if (production) global.ngDevMode = false;
    try {
      const ref = createComponent(LcBadgeComponent, { environmentInjector: TestBed.inject(EnvironmentInjector), projectableNodes: [[document.createTextNode(label)]] });
      for (const [name, value] of Object.entries(inputs)) ref.setInput(name, value);
      ref.changeDetectorRef.detectChanges();
      TestBed.tick();
      await Promise.resolve();
      return { badge: ref.location.nativeElement as HTMLElement };
    } finally {
      global.ngDevMode = saved;
    }
  }

  it.each(KINDS)('CA-3 [J1f-1] status="%s" rend l\'icône du statut et le texte', async (status) => {
    const { badge } = await setup({ status }, `Libellé ${status}`);
    const icon = badge.querySelector('lc-icon')!;
    expect(icon.querySelector('svg')!.innerHTML).toBe(svgContent(LC_STATUS_ICONS[status]));
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(badge.textContent!.trim()).toBe(`Libellé ${status}`);
  });

  it('CA-3 [J1f-1] `icon` remplace l\'icône du statut', async () => {
    const { badge } = await setup({ status: 'error', icon: 'git-branch' });
    expect(badge.querySelector('lc-icon svg')!.innerHTML).toBe(svgContent('git-branch'));
    expect(badge.querySelector('lc-icon svg')!.innerHTML).not.toBe(svgContent(LC_STATUS_ICONS.error));
  });

  it('CA-3 [J1f-1] sans `status`, `icon` est ignoré et le comportement actuel est conservé', async () => {
    const { badge } = await setup({ themeColor: 'highlight', fillMode: 'outline', icon: 'git-branch' }, 'Relief');
    expect(badge.querySelector('lc-icon')).toBeNull();
    expect(badge.classList).toContain('lc-badge--highlight');
    expect(badge.classList).toContain('lc-badge--outline');
    expect(badge.textContent).toBe('Relief');
  });

  it('CA-3 [J1f-1] sous `status`, `themeColor` est ignoré avec un avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { badge } = await setup({ status: 'success', themeColor: 'error' });
    expect(badge.classList).not.toContain('lc-badge--error');
    expect(badge.querySelector('lc-icon svg')!.innerHTML).toBe(svgContent(LC_STATUS_ICONS.success));
    expect(warn.mock.calls.some((call) => /themeColor/.test(String(call[0])))).toBe(true);
  });

  it('CA-3 [J1f-1] sous `status`, `fillMode` est ignoré avec un avertissement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup({ status: 'success', fillMode: 'outline' });
    expect(warn.mock.calls.some((call) => /fillMode/.test(String(call[0])))).toBe(true);
  });

  it('CA-3 [J1f-1] `status` avec un libellé vide : un avertissement en développement, aucun en production', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup({ status: 'success' }, '   ');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('lc-badge');
    warn.mockClear();
    await setup({ status: 'success' }, '   ', true);
    expect(warn).not.toHaveBeenCalled();
  });

  it('CA-3 [J1f-1] `status` avec un libellé : aucun avertissement ; sans `status`, un badge vide n\'avertit pas', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup({ status: 'info' });
    await setup({}, '');
    expect(warn).not.toHaveBeenCalled();
  });
});

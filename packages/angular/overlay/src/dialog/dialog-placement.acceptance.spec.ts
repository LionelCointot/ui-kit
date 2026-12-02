// Tests d'acceptation J1f-1, CA-2 (O2) : `LcDialogService.open(component, { placement })`. Écrits depuis la spec seule ;
// les tests repris de `drawer.service.spec.ts` sont migrés par le développeur dans `dialog.service.spec.ts`, sous leur titre d'origine.
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcDialogComponent } from './dialog.component';
import { LcDialogInitialFocusDirective } from './dialog-initial-focus.directive';
import { LC_DIALOG_DATA, LcDialogRef } from './dialog-ref';
import { LcDialogService } from './dialog.service';

@Component({
  imports: [LcDialogComponent, LcDialogInitialFocusDirective],
  template: `
    <lc-dialog title="Détail">
      <p id="data">{{ data.name }}</p>
      <input id="first" />
      <input id="wanted" lcDialogInitialFocus />
      <button lcDialogActions id="ok" (click)="ref.close('ok')">Valider</button>
    </lc-dialog>
  `,
})
class PanelComponent {
  readonly data = inject(LC_DIALOG_DATA) as { name: string };
  readonly ref = inject<LcDialogRef<string>>(LcDialogRef);
}

const overlayEl = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
const wrapper = () => overlayEl().querySelector<HTMLElement>('.cdk-global-overlay-wrapper')!;

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  TestBed.tick();
  await new Promise((resolve) => setTimeout(resolve));
}

/** Largeur de fenêtre simulée. Les unités `em` et `rem` valent 16 px : le test porte sur la largeur, que la rupture soit écrite en px (O6) ou encore en em. */
const viewport = (width: number) =>
  vi.stubGlobal('matchMedia', (query: string) => {
    const limit = (kind: string) => { const m = new RegExp(`${kind}-width:\\s*([\\d.]+)(px|em|rem)`).exec(query); return m ? +m[1] * (m[2] === 'px' ? 1 : 16) : null; };
    const min = limit('min'), max = limit('max');
    return { matches: min !== null ? width >= min : max !== null ? width <= max : false, addEventListener() {}, removeEventListener() {} };
  });

describe('CA-2 [J1f-1] placement du dialogue', () => {
  let service: LcDialogService;
  // jsdom n'a pas de mise en page : on déclare les éléments visibles pour que le CDK trouve des focusables.
  const offsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!;
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 1 });
    viewport(1280);
    service = TestBed.inject(LcDialogService);
  });
  afterEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidth);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  // `placement` n'existe pas encore dans `LcDialogConfig` : le littéral est passé tel quel, sans type propre.
  const open = async (config: Record<string, unknown> = {}) => {
    const ref = service.open<PanelComponent, unknown, string>(PanelComponent, { data: { name: 'Tâche A' }, ...config } as never);
    await settle();
    return ref;
  };

  it('CA-2 [J1f-1] placement: "end" : panneau latéral à droite, rôle dialog modal, données et résultat par `await ref.closed`', async () => {
    const ref = await open({ placement: 'end' });
    const pane = overlayEl().querySelector('.lc-drawer-panel')!;
    expect(pane.classList).toContain('lc-drawer-panel--end');
    expect(pane.classList).toContain('lc-drawer-panel--medium');
    expect(overlayEl().querySelector('.lc-dialog-panel')).toBeNull();
    expect(wrapper().style.justifyContent).toBe('flex-end');
    const panel = overlayEl().querySelector('[role="dialog"]')!;
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(panel.textContent).toContain('Tâche A');
    overlayEl().querySelector<HTMLButtonElement>('#ok')!.click();
    await expect(ref.closed).resolves.toBe('ok');
  });

  it('CA-2 [J1f-1] placement: "start" : panneau latéral à gauche', async () => {
    await open({ placement: 'start' });
    expect(overlayEl().querySelector('.lc-drawer-panel')!.classList).toContain('lc-drawer-panel--start');
    expect(wrapper().style.justifyContent).toBe('flex-start');
  });

  it.each(['small', 'medium', 'large'] as const)('CA-2 [J1f-1] placement: "end" avec size="%s" : la classe de largeur du panneau', async (size) => {
    await open({ placement: 'end', size });
    expect(overlayEl().querySelector('.lc-drawer-panel')!.classList).toContain(`lc-drawer-panel--${size}`);
  });

  it('CA-2 [J1f-1] sans placement, et avec placement: "center" : le dialogue centré garde ses classes (pas de panneau latéral)', async () => {
    for (const config of [{}, { placement: 'center' }]) {
      await open(config);
      expect(overlayEl().querySelector('.lc-dialog-panel--medium')).not.toBeNull();
      expect(overlayEl().querySelector('.lc-drawer-panel')).toBeNull();
      expect(overlayEl().querySelector('.lc-dialog__title')!.textContent).toContain('Détail');
      overlayEl().replaceChildren();
    }
  });

  it('CA-2 [J1f-1] confirm() reste centré', async () => {
    const answer = service.confirm({ title: 'Supprimer ?', message: 'Définitif.' });
    await settle();
    expect(overlayEl().querySelector('.lc-dialog-panel')).not.toBeNull();
    expect(overlayEl().querySelector('.lc-drawer-panel')).toBeNull();
    overlayEl().querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
    await expect(answer).resolves.toBe(false);
  });

  it('CA-2 [J1f-1] size: "fullscreen" avec un panneau latéral est ignoré, avec un avertissement en développement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await open({ placement: 'end', size: 'fullscreen' });
    const pane = overlayEl().querySelector('.lc-drawer-panel')!;
    expect(pane.className).not.toContain('fullscreen');
    expect(warn.mock.calls.some((call) => /fullscreen/.test(String(call[0])))).toBe(true);
  });

  it('CA-2 [J1f-1] [lcDialogInitialFocus] reçoit le focus à l\'ouverture d\'un panneau latéral', async () => {
    await open({ placement: 'end' });
    expect(document.activeElement!.id).toBe('wanted');
  });

  it('CA-2 [J1f-1] [lcDialogActions] est rendu dans le panneau latéral, après le contenu', async () => {
    await open({ placement: 'end' });
    const data = overlayEl().querySelector('#data')!;
    const ok = overlayEl().querySelector('#ok')!;
    expect(ok.closest('.lc-drawer-panel [role="dialog"]')).not.toBeNull();
    expect(data.compareDocumentPosition(ok) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('CA-2 [J1f-1] à 390 px, placement: "end" s\'ouvre en feuille, et le résultat est rendu à la fermeture', async () => {
    viewport(390);
    const ref = await open({ placement: 'end' });
    expect(document.querySelectorAll('lc-sheet')).toHaveLength(1);
    expect(document.querySelector('.cdk-overlay-container .lc-drawer-panel')).toBeNull();
    document.querySelector<HTMLButtonElement>('#ok')!.click();
    await expect(ref.closed).resolves.toBe('ok');
  });
});

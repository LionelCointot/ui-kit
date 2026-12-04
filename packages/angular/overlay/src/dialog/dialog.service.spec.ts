import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcDialogComponent } from './dialog.component';
import { LcDialogInitialFocusDirective } from './dialog-initial-focus.directive';
import { LC_DIALOG_DATA, LcDialogRef } from './dialog-ref';
import { LcDialogService } from './dialog.service';

@Component({
  imports: [LcDialogComponent, LcButtonComponent],
  template: `
    <lc-dialog title="Renommer le scénario">
      <p>{{ data.name }}</p>
      <button lcButton lcDialogActions id="ok" (click)="ref.close('ok')">Valider</button>
    </lc-dialog>
  `,
})
class RenameDialogComponent {
  readonly data = inject(LC_DIALOG_DATA) as { name: string };
  readonly ref = inject<LcDialogRef<string>>(LcDialogRef);
}

function overlay(): HTMLElement {
  return document.querySelector('.cdk-overlay-container') as HTMLElement;
}

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  TestBed.tick();
}

describe('LcDialogService', () => {
  afterEach(() => {
    overlay()?.replaceChildren();
  });

  it('ouvre un dialogue nommé par son titre, avec données et résultat', async () => {
    const service = TestBed.inject(LcDialogService);
    const ref = service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'Scénario A' } });
    await settle();
    const container = overlay().querySelector('[role="dialog"]')!;
    const title = overlay().querySelector('.lc-dialog__title')!;
    expect(container.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.textContent).toContain('Renommer le scénario');
    expect(overlay().textContent).toContain('Scénario A');
    expect(overlay().querySelector('.lc-dialog-panel--medium')).not.toBeNull();
    expect(overlay().querySelector('.lc-dialog__header button')!.getAttribute('aria-label')).toBe('Fermer');
    overlay().querySelector<HTMLButtonElement>('#ok')!.click();
    await expect(ref.closed).resolves.toBe('ok');
  });

  it('Échap et le fond ferment par la sortie animée ; dismissible: false les rend sans effet', async () => {
    const service = TestBed.inject(LcDialogService);
    const ref = service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'A' } });
    await settle();
    const pane = overlay().querySelector<HTMLElement>('.lc-dialog-panel')!;
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    expect(pane.classList).toContain('lc-overlay--closing');
    await expect(ref.closed).resolves.toBeUndefined();

    const fixed = service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'B' }, dismissible: false });
    await settle();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    overlay().querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
    await settle();
    expect(overlay().querySelector('.lc-dialog-panel')).not.toBeNull();
    overlay().querySelector<HTMLButtonElement>('#ok')!.click();
    await expect(fixed.closed).resolves.toBe('ok');
  });

  it('focus à l\'ouverture : sur le conteneur du dialogue, pas sur un bouton (anneau de focus au toucher) ; le fond ferme', async () => {
    const service = TestBed.inject(LcDialogService);
    const ref = service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'A' } });
    await settle();
    expect(document.activeElement).toBe(overlay().querySelector('.cdk-dialog-container'));
    overlay().querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
    await expect(ref.closed).resolves.toBeUndefined();
  });

  it('close() garde le résultat du premier appel et ne ferme qu\'à la fin de la sortie', async () => {
    const service = TestBed.inject(LcDialogService);
    const ref = service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'A' } });
    await settle();
    ref.close('premier');
    ref.close('second');
    expect(overlay().querySelector('.lc-dialog-panel.lc-overlay--closing')).not.toBeNull();
    await expect(ref.closed).resolves.toBe('premier');
  });

  it('déclare le dialogue modal (le focus est piégé)', async () => {
    const service = TestBed.inject(LcDialogService);
    service.open<RenameDialogComponent, { name: string }, string>(RenameDialogComponent, { data: { name: 'A' } });
    await settle();

    expect(overlay().querySelector('[role="dialog"]')!.getAttribute('aria-modal')).toBe('true');
  });

  describe('rôle ARIA du dialogue (I7)', () => {
    const openWith = async (config: Parameters<LcDialogService['open']>[1]) => {
      TestBed.inject(LcDialogService).open(RenameDialogComponent, { data: { name: 'A' }, ...config });
      await settle();
      return overlay().querySelector('.lc-dialog-panel [role]')!;
    };

    it('par défaut : role="dialog", sans aria-describedby', async () => {
      const container = await openWith({});
      expect(container.getAttribute('role')).toBe('dialog');
      expect(container.hasAttribute('aria-describedby')).toBe(false);
    });

    it('role: "alertdialog" donne role="alertdialog"', async () => {
      const container = await openWith({ role: 'alertdialog' });
      expect(container.getAttribute('role')).toBe('alertdialog');
      expect(overlay().querySelector('[role="dialog"]')).toBeNull();
    });

    it('role: "dialog" explicite reste un dialog', async () => {
      expect((await openWith({ role: 'dialog' })).getAttribute('role')).toBe('dialog');
    });

    it('ariaDescribedBy est relié par aria-describedby', async () => {
      const container = await openWith({ role: 'alertdialog', ariaDescribedBy: 'message-id' });
      expect(container.getAttribute('aria-describedby')).toBe('message-id');
    });

    it('confirm() est toujours un alertdialog', async () => {
      const service = TestBed.inject(LcDialogService);
      void service.confirm({ title: 'Supprimer ?', message: 'Action définitive.' });
      await settle();
      expect(overlay().querySelector('.lc-dialog-panel [role]')!.getAttribute('role')).toBe('alertdialog');
      expect(overlay().querySelector('[role="dialog"]')).toBeNull();
    });
  });

  it('confirm() résout true sur confirmation et false sur annulation', async () => {
    const service = TestBed.inject(LcDialogService);
    const confirmed = service.confirm({ title: 'Supprimer ?', message: 'Action définitive.', destructive: true });
    await settle();
    expect(overlay().querySelector('[role="alertdialog"]')).not.toBeNull();
    const buttons = overlay().querySelectorAll<HTMLButtonElement>('.lc-dialog__actions button');
    expect(buttons[0].textContent).toContain('Annuler');
    expect(buttons[1].classList).toContain('lc-button--error');
    buttons[1].click();
    await expect(confirmed).resolves.toBe(true);

    const cancelled = service.confirm({ title: 'Quitter ?', message: 'Les modifications seront perdues.' });
    await settle();
    overlay().querySelectorAll<HTMLButtonElement>('.lc-dialog__actions button')[0].click();
    await expect(cancelled).resolves.toBe(false);
  });
});

@Component({
  imports: [LcDialogComponent, LcDialogInitialFocusDirective],
  template: `
    <lc-dialog title="Détail de la tâche">
      <p id="data">{{ data.name }}</p>
      <input id="first" />
      <input id="wanted" lcDialogInitialFocus />
      <button lcDialogActions id="ok" (click)="ref.close('ok')">Valider</button>
    </lc-dialog>
  `,
})
class TaskPanelComponent {
  readonly data = inject(LC_DIALOG_DATA) as { name: string };
  readonly ref = inject<LcDialogRef<string>>(LcDialogRef);
}

@Component({ imports: [LcDialogComponent], template: `<lc-dialog title="Titre" hideClose>contenu</lc-dialog>` })
class HideClosePanelComponent {}

@Component({
  imports: [LcDialogComponent],
  template: `<lc-dialog title="Titre"><input id="first" /><button id="open-dialog" (click)="openDialog()">Dialogue</button></lc-dialog>`,
})
class PanelWithDialogComponent {
  private readonly dialogs = inject(LcDialogService);
  openDialog(): void {
    this.dialogs.open(DialogOverPanelComponent);
  }
}

@Component({ imports: [LcDialogComponent], template: `<lc-dialog title="Confirmer"><input id="dlg-input" /></lc-dialog>` })
class DialogOverPanelComponent {}

/** Sans `lc-dialog` : nom accessible par `ariaLabel`. */
@Component({ template: `<input id="bare" />` })
class BareComponent {}

@Component({ imports: [LcDialogComponent], template: `<lc-dialog title="Hors service">contenu</lc-dialog>` })
class StandaloneHostComponent {}

const overlayEl = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
const pane = () => overlayEl().querySelector('.lc-drawer-panel') as HTMLElement;
const panel = () => overlayEl().querySelector('[role="dialog"]') as HTMLElement;
const backdrop = () => overlayEl().querySelector<HTMLElement>('.lc-drawer-backdrop');
const closeButton = () => overlayEl().querySelector<HTMLButtonElement>('.lc-drawer__close');
const pressEscape = () =>
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));

describe('LcDialogService en panneau latéral', () => {
  let service: LcDialogService;
  let opener: HTMLButtonElement;

  // jsdom n'a pas de mise en page : le CDK ne trouve aucun élément « visible » donc aucun focusable. On les déclare visibles.
  const offsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!;
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 1 });
    service = TestBed.inject(LcDialogService);
    opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
  });
  afterEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidth);
    opener.remove();
    overlayEl()?.replaceChildren();
  });

  const open = async (config: Parameters<LcDialogService['open']>[1] = { placement: 'end', data: { name: 'Tâche A' } }) => {
    const ref = service.open<TaskPanelComponent, unknown, string>(TaskPanelComponent, config);
    await settle();
    return ref;
  };

  describe('CA-1 : côté, taille, structure', () => {
    it('à droite et en taille moyenne par défaut, avec en-tête (h2 + fermeture), corps et pied', async () => {
      await open();
      expect(pane().classList).toContain('lc-drawer-panel--end');
      expect(pane().classList).toContain('lc-drawer-panel--medium');
      expect(overlayEl().querySelector('.cdk-global-overlay-wrapper')).toHaveProperty('style.justifyContent', 'flex-end');
      expect(panel().querySelector('lc-dialog')!.classList).not.toContain('lc-dialog--start');
      expect(panel().querySelector('h2.lc-drawer__title')!.textContent).toBe('Détail de la tâche');
      expect(closeButton()!.getAttribute('aria-label')).toBe('Fermer');
      expect(panel().querySelector('.lc-drawer__content #data')!.textContent).toBe('Tâche A');
      expect(panel().querySelector('.lc-drawer__actions #ok')).not.toBeNull();
    });

    it('side="start" ouvre à gauche', async () => {
      await open({ placement: 'start', data: { name: 'x' } });
      expect(pane().classList).toContain('lc-drawer-panel--start');
      expect(overlayEl().querySelector('.cdk-global-overlay-wrapper')).toHaveProperty('style.justifyContent', 'flex-start');
      expect(panel().querySelector('lc-dialog')!.classList).toContain('lc-dialog--start');
    });

    it.each(['small', 'medium', 'large'] as const)('size="%s" applique la classe de largeur', async (size) => {
      await open({ placement: 'end', size, data: { name: 'x' } });
      expect(pane().classList).toContain(`lc-drawer-panel--${size}`);
    });

    it('hideClose masque le bouton de fermeture', async () => {
      service.open(HideClosePanelComponent, { placement: 'end' });
      await settle();
      expect(closeButton()).toBeNull();
    });

    it('ombre sous l\'en-tête quand le corps a défilé', async () => {
      await open();
      const content = panel().querySelector<HTMLElement>('.lc-drawer__content')!;
      const header = panel().querySelector('.lc-drawer__header')!;
      expect(header.classList).not.toContain('lc-drawer__header--scrolled');
      content.scrollTop = 20;
      content.dispatchEvent(new Event('scroll'));
      await settle();
      expect(header.classList).toContain('lc-drawer__header--scrolled');
    });
  });

  describe('CA-2 : rôle, nom, focus', () => {
    it('role="dialog", aria-modal="true", nom = titre', async () => {
      await open();
      expect(panel().getAttribute('aria-modal')).toBe('true');
      expect(panel().getAttribute('aria-labelledby')).toBe(panel().querySelector('.lc-drawer__title')!.id);
      expect(panel().getAttribute('aria-label')).toBeNull();
    });

    it('ariaLabel remplace le titre comme nom accessible', async () => {
      await open({ placement: 'end', ariaLabel: 'Tâche en cours', data: { name: 'x' } });
      expect(panel().getAttribute('aria-label')).toBe('Tâche en cours');
      expect(panel().getAttribute('aria-labelledby')).toBeNull();
    });

    it('focus initial sur [lcDialogInitialFocus], sinon sur le panneau (aucun bouton, anneau de focus au toucher)', async () => {
      await open();
      expect(document.activeElement!.id).toBe('wanted');
      overlayEl().replaceChildren();
      service.open(PanelWithDialogComponent, { placement: 'end' });
      await settle();
      expect(document.activeElement).toBe(overlayEl().querySelector('.cdk-dialog-container'));
    });

    it('focus piégé : atteindre la sentinelle de fin ramène au premier contrôle', async () => {
      await open();
      const anchors = pane().querySelectorAll<HTMLElement>('.cdk-focus-trap-anchor');
      expect(anchors).toHaveLength(2);
      anchors[1].focus();
      expect(pane().contains(document.activeElement)).toBe(true);
      expect(document.activeElement).not.toBe(anchors[1]);
    });

    it('le focus revient à l\'élément ouvrant à la fermeture', async () => {
      const ref = await open();
      expect(document.activeElement).not.toBe(opener);
      ref.close();
      await ref.closed;
      await settle();
      expect(document.activeElement).toBe(opener);
    });

    it('composant sans lc-dialog : nom par ariaLabel, ouverture sans erreur', async () => {
      service.open(BareComponent, { placement: 'end', ariaLabel: 'Panneau brut' });
      await settle();
      expect(panel().getAttribute('aria-label')).toBe('Panneau brut');
      expect(document.activeElement).toBe(overlayEl().querySelector('.cdk-dialog-container'));
    });

    it('un dialogue ouvert depuis le panneau latéral passe au-dessus et Échap le ferme seul', async () => {
      service.open(PanelWithDialogComponent, { placement: 'end' });
      await settle();
      overlayEl().querySelector<HTMLButtonElement>('#open-dialog')!.click();
      await settle();
      const panes = [...overlayEl().querySelectorAll('.cdk-overlay-pane')];
      expect(panes).toHaveLength(2);
      expect(panes[0].classList).toContain('lc-drawer-panel');
      expect(panes[1].classList).toContain('lc-dialog-panel');
      pressEscape();
      await settle();
      await settle();
      expect(overlayEl().querySelector('.lc-dialog-panel')).toBeNull();
      expect(overlayEl().querySelector('.lc-drawer-panel')).not.toBeNull();
    });
  });

  describe('CA-3 : fermeture et résultat', () => {
    it('Échap ferme et résout closed avec undefined', async () => {
      const ref = await open();
      pressEscape();
      await expect(ref.closed).resolves.toBeUndefined();
      await settle();
      expect(overlayEl().querySelector('.lc-drawer-panel')).toBeNull();
    });

    it('close() est asynchrone : le panneau porte la classe de sortie jusqu\'à la fin, un second close() garde le premier résultat', async () => {
      const ref = await open();
      ref.close('premier');
      ref.close('second');
      expect(pane().classList).toContain('lc-overlay--closing');
      await expect(ref.closed).resolves.toBe('premier');
    });

    it('la sortie fait glisser le conteneur et le voile aux tokens du panneau latéral, et attend leur fin', async () => {
      const root = document.documentElement.style;
      for (const [name, value] of Object.entries({ '--lc-drawer-exit-duration': '300ms', '--lc-drawer-exit-easing': 'ease-in', '--lc-drawer-backdrop-exit-duration': '200ms' })) root.setProperty(name, value);
      try {
        const ref = await open();
        let finish!: () => void;
        const slow = { finished: new Promise<void>((resolve) => (finish = resolve)) };
        const container = pane().querySelector('.cdk-dialog-container') as HTMLElement;
        const slide = vi.fn(() => slow as unknown as Animation);
        const fade = vi.fn(() => ({ finished: Promise.resolve() }) as unknown as Animation);
        container.animate = slide as never;
        backdrop()!.animate = fade as never;
        let closed = false;
        void ref.closed.then(() => (closed = true));
        ref.close('ok');
        await settle();
        expect(slide).toHaveBeenCalledWith([{ translate: '0 0' }, { translate: '100% 0' }], expect.objectContaining({ duration: 300, easing: 'ease-in', fill: 'forwards' }));
        expect(fade).toHaveBeenCalledWith([{ opacity: 1 }, { opacity: 0 }], expect.objectContaining({ duration: 200, fill: 'forwards' }));
        expect(closed).toBe(false);
        finish();
        await expect(ref.closed).resolves.toBe('ok');
      } finally {
        for (const name of ['--lc-drawer-exit-duration', '--lc-drawer-exit-easing', '--lc-drawer-backdrop-exit-duration']) root.removeProperty(name);
      }
    });

    it('un Échap avec modificateur est ignoré', async () => {
      await open();
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, ctrlKey: true, bubbles: true }));
      await settle();
      expect(panel()).not.toBeNull();
    });

    it('le voile ferme par défaut', async () => {
      const ref = await open();
      backdrop()!.click();
      await expect(ref.closed).resolves.toBeUndefined();
    });

    it('le bouton de fermeture ferme', async () => {
      const ref = await open();
      closeButton()!.click();
      await expect(ref.closed).resolves.toBeUndefined();
    });

    it('close(résultat) transmet le résultat à closed', async () => {
      const ref = await open();
      overlayEl().querySelector<HTMLButtonElement>('#ok')!.click();
      await expect(ref.closed).resolves.toBe('ok');
    });

    it('dismissible: false : Échap et voile sans effet, bouton de fermeture masqué', async () => {
      const ref = await open({ placement: 'end', dismissible: false, data: { name: 'x' } });
      let closed = false;
      void ref.closed.then(() => (closed = true));
      pressEscape();
      backdrop()!.click();
      await settle();
      expect(closed).toBe(false);
      expect(panel()).not.toBeNull();
      expect(closeButton()).toBeNull();
      // La fermeture par programme reste possible.
      overlayEl().querySelector<HTMLButtonElement>('#ok')!.click();
      await expect(ref.closed).resolves.toBe('ok');
    });
  });

  describe('cascade du contenu', () => {
    it('le panneau latéral pose le lcStagger parent : les lcReveal de son contenu prennent leur rang (rythme normal)', async () => {
      await open();
      const drawer = overlayEl().querySelector<HTMLElement>('lc-dialog')!;
      expect(drawer.style.getPropertyValue('--lc-stagger-pace')).toBe('var(--lc-sys-motion-stagger-normal)');
    });
  });

  describe('LC_DIALOG_DATA (panneau latéral)', () => {
    it('transmet les données au composant ouvert', async () => {
      await open({ placement: 'end', data: { name: 'Scénario B' } });
      expect(overlayEl().querySelector('#data')!.textContent).toBe('Scénario B');
    });
  });
});

describe('lc-dialog hors LcDialogService', () => {
  it('se rend sans erreur, sans bouton de fermeture, à droite, avec un titre h2 relié', async () => {
    const fixture = TestBed.createComponent(StandaloneHostComponent);
    await fixture.whenStable();
    const drawer = (fixture.nativeElement as HTMLElement).querySelector('lc-dialog')!;
    expect(drawer.querySelector('h2')!.textContent).toBe('Hors service');
    expect(drawer.querySelector('.lc-drawer__close, button')).toBeNull();
    expect(drawer.classList).not.toContain('lc-dialog--start');
    expect(drawer.textContent).toContain('contenu');
  });
});

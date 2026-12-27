// Tests d'acceptation de docs/specs/2026-12-panneau-ancre.md (CA-1 à CA-6, CA-11, CA-12), écrits d'après la spec seule.
import { Component, OnDestroy, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcPopoverDirective } from '../public-api';

const IMPORTS = [LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective, LcPopoverDirective];
const life = { created: 0, destroyed: 0 };

@Component({ selector: 'lc-test-probe', template: '' })
class ProbeComponent implements OnDestroy {
  constructor() {
    life.created++;
  }
  ngOnDestroy(): void {
    life.destroyed++;
  }
}

@Component({
  imports: [...IMPORTS, ProbeComponent],
  template: `
    @if (shown()) {
      <button type="button" id="trigger" [lcPopover]="tpl" lcPopoverLabel="Alertes">Alertes</button>
    }
    <button type="button" id="elsewhere">Ailleurs</button>
    <p id="text">Texte de la page</p>
    <ng-template #tpl>
      <lc-test-probe />
      <p id="inside">{{ title() }}</p>
      <button type="button" id="action" (click)="actions = actions + 1">Tout lire</button>
      <a id="link" href="#a"><span id="link-child">Première alerte</span></a>
      <a id="router-like" href="#b" (click)="$event.preventDefault()">Deuxième alerte</a>
      <a id="blank" href="#c" target="_blank">Ailleurs</a>
      <a id="download" href="#d" download>Fichier</a>
      <button type="button" id="more" [lcMenuTriggerFor]="menu">Plus</button>
      <lc-menu #menu ariaLabel="Plus"><button lcMenuItem>Archiver</button></lc-menu>
      <label><input type="radio" name="r" id="r1" />Un</label>
      <label><input type="radio" name="r" id="r2" checked />Deux</label>
      <label><input type="radio" name="r" id="r3" />Trois</label>
    </ng-template>
  `,
})
class HostComponent {
  readonly shown = signal(true);
  readonly title = signal('Titre');
  actions = 0;
}

@Component({
  imports: [LcPopoverDirective],
  template: `
    <button type="button" id="trigger" [lcPopover]="tpl" lcPopoverLabel="Infos">Infos</button>
    <ng-template #tpl><p>Rien à activer ici.</p></ng-template>
  `,
})
class StaticHostComponent {}

const panel = () => document.querySelector<HTMLElement>('.lc-popover-panel');
const pane = () => document.querySelector<HTMLElement>('.lc-popover-overlay');
const $ = (id: string) => document.getElementById(id)!;

describe('LcPopover (acceptation)', () => {
  let fixture: ComponentFixture<unknown>;

  // jsdom ne calcule aucune boîte : sans elle, InteractivityChecker ne verrait aucun élément atteignable.
  beforeEach(() => {
    life.created = life.destroyed = 0;
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    fixture?.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
    vi.restoreAllMocks();
  });

  async function setup<T = HostComponent>(type?: new () => T) {
    const f = TestBed.createComponent((type ?? HostComponent) as new () => T);
    fixture = f as ComponentFixture<unknown>;
    await f.whenStable();
    return { host: f.componentInstance, trigger: $('trigger') as HTMLButtonElement };
  }
  const settle = () => fixture.whenStable();
  async function open(trigger: HTMLElement) {
    trigger.focus();
    trigger.click();
    await settle();
    await vi.waitFor(() => expect(panel()?.contains(document.activeElement)).toBe(true));
  }
  async function expectClosed(trigger: HTMLElement) {
    await settle();
    await vi.waitFor(() => expect(panel()).toBeNull());
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  }
  async function expectOpen(trigger: HTMLElement) {
    await settle();
    expect(panel()).not.toBeNull();
    expect(pane()!.classList.contains('lc-overlay--closing')).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  }
  const key = (name: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key: name, keyCode: name === 'Tab' ? 9 : 27, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    return event;
  };
  /** Clic à la souris, comme un navigateur : le focus suit l'élément visé, ou quitte vers la page s'il ne le prend pas. */
  const press = (target: HTMLElement, init: MouseEventInit = {}) => {
    target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    if (target.matches('button, a[href], input')) target.focus();
    else (document.activeElement as HTMLElement).blur();
    target.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };

  it('CA-1 : attributs du bouton et du panneau, fermé puis ouvert', async () => {
    const { trigger } = await setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    expect(panel()).toBeNull();
    await open(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel()!.id).toBeTruthy();
    expect(trigger.getAttribute('aria-controls')).toBe(panel()!.id);
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(panel()!.getAttribute('aria-label')).toBe('Alertes');
    expect(panel()!.getAttribute('tabindex')).toBe('-1');
    expect(panel()!.hasAttribute('aria-modal')).toBe(false);
    expect(panel()!.classList.contains('lc-menu-panel')).toBe(true);
    expect(panel()!.getAttribute('data-lc-material')).toBe('layer');
    expect(pane()!.classList.contains('lc-menu-overlay')).toBe(true);
    press(trigger);
    await expectClosed(trigger);
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
  });

  it('CA-2 : le clic ouvre avec le focus sur le panneau, le second ferme', async () => {
    const { trigger } = await setup();
    await open(trigger);
    expect(document.activeElement).toBe(panel());
    press(trigger);
    await expectClosed(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it.each(['panneau', 'action', 'disparu'])('CA-3 : Échap ferme et rend le focus au bouton (focus : %s)', async (where) => {
    const { trigger } = await setup();
    await open(trigger);
    if (where !== 'panneau') $('action').focus();
    if (where === 'disparu') $('action').remove();
    key('Escape');
    await expectClosed(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it('CA-3 : l\'Échap d\'un lc-menu du contenu ne ferme que ce menu', async () => {
    const { trigger } = await setup();
    await open(trigger);
    press($('more'));
    await settle();
    await vi.waitFor(() => expect(document.querySelector('[role="menu"]')?.contains(document.activeElement)).toBe(true));
    key('Escape');
    await settle();
    await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
    await expectOpen(trigger);
    expect(document.activeElement).toBe($('more'));
    key('Escape');
    await expectClosed(trigger);
  });

  it('CA-4 : un clic sur un autre bouton ferme, le bouton reçoit le clic et garde le focus ; aucun fond', async () => {
    const { trigger } = await setup();
    await open(trigger);
    expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
    let clicks = 0;
    $('elsewhere').addEventListener('click', () => clicks++);
    press($('elsewhere'));
    await expectClosed(trigger);
    expect(clicks).toBe(1);
    expect(document.activeElement).toBe($('elsewhere'));
  });

  it('CA-4 : un clic sur un fond non focalisable ferme et rend le focus au bouton', async () => {
    const { trigger } = await setup();
    await open(trigger);
    press($('text'));
    await expectClosed(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it('CA-4 : un clic dans le contenu, dans un lc-menu du contenu ou sur son fond ne ferme pas', async () => {
    const { trigger } = await setup();
    await open(trigger);
    press($('inside'));
    await expectOpen(trigger);
    press($('more'));
    await settle();
    press(document.querySelector<HTMLElement>('[role="menuitem"]')!);
    await settle();
    await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
    await expectOpen(trigger);
    press($('more'));
    await settle();
    press(document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!);
    await settle();
    await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
    await expectOpen(trigger);
  });

  it('CA-5 : Tab au milieu du contenu ne ferme pas et n\'est pas empêché', async () => {
    const { trigger } = await setup();
    await open(trigger);
    for (const id of ['', 'action', 'link', 'more']) {
      if (id) $(id).focus();
      expect(key('Tab').defaultPrevented).toBe(false);
      await expectOpen(trigger);
    }
  });

  // Groupe coché : le navigateur n'y atteint que r2. Sans coche, il y entre par r1 et le groupe compte pour un.
  it.each(['r2', 'r1'])('CA-5 : Tab depuis le groupe de radios en dernier (%s) ferme, focus au bouton, sans preventDefault', async (id) => {
    const { trigger } = await setup();
    await open(trigger);
    if (id === 'r1') ($('r2') as HTMLInputElement).checked = false;
    $(id).focus();
    const event = key('Tab');
    await expectClosed(trigger);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it.each(['panneau', 'premier'])('CA-5 : Maj + Tab depuis le %s : preventDefault, fermeture, focus au bouton', async (where) => {
    const { trigger } = await setup();
    await open(trigger);
    if (where === 'premier') $('action').focus();
    const event = key('Tab', { shiftKey: true });
    await expectClosed(trigger);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('CA-5 : contenu sans élément focalisable : Tab ferme sans preventDefault, focus au bouton', async () => {
    const { trigger } = await setup(StaticHostComponent);
    await open(trigger);
    const event = key('Tab');
    await expectClosed(trigger);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it.each(['link', 'link-child', 'router-like'])('CA-6 : clic sur un lien (%s) : ferme et rend le focus au bouton, navigation non empêchée par le panneau', async (id) => {
    const { trigger } = await setup();
    await open(trigger);
    const event = press($(id));
    expect(event.defaultPrevented).toBe(id === 'router-like');
    await expectClosed(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it.each([
    ['action', {}], ['link', { ctrlKey: true }], ['link', { metaKey: true }], ['link', { shiftKey: true }], ['link', { altKey: true }], ['blank', {}], ['download', {}],
  ] as [string, MouseEventInit][])('CA-6 : clic sur %s %j : reste ouvert', async (id, init) => {
    const { trigger } = await setup();
    await open(trigger);
    press($(id), init);
    await expectOpen(trigger);
  });

  it('CA-11 : réouverture pendant le fondu de fermeture : le panneau reste', async () => {
    const { trigger } = await setup();
    await open(trigger);
    const first = pane()!;
    trigger.click();
    expect(first.classList.contains('lc-overlay--closing')).toBe(true);
    trigger.click();
    await expectOpen(trigger);
    expect(document.querySelectorAll('.lc-popover-panel').length).toBe(1);
  });

  it('CA-11 : bouton détruit panneau ouvert : le panneau part', async () => {
    const { host, trigger } = await setup();
    await open(trigger);
    host.shown.set(false);
    await settle();
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  it('CA-12 : le contenu n\'existe qu\'ouvert, garde le contexte de l\'application et se met à jour panneau ouvert', async () => {
    const { host, trigger } = await setup();
    expect(life).toEqual({ created: 0, destroyed: 0 });
    expect(document.getElementById('inside')).toBeNull();
    await open(trigger);
    expect(life).toEqual({ created: 1, destroyed: 0 });
    expect($('inside').textContent).toBe('Titre');
    press($('action'));
    expect(host.actions).toBe(1);
    host.title.set('Nouveau titre');
    await settle();
    expect($('inside').textContent).toBe('Nouveau titre');
    press(trigger);
    await expectClosed(trigger);
    await vi.waitFor(() => expect(life).toEqual({ created: 1, destroyed: 1 }));
    await open(trigger);
    expect(life).toEqual({ created: 2, destroyed: 1 });
  });
});

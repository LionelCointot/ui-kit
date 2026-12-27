import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InteractivityChecker } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { afterEach, describe, expect, it } from 'vitest';
import { LcPopoverDirective } from './popover.directive';

@Component({
  imports: [LcPopoverDirective],
  template: `
    <button type="button" [lcPopover]="content" lcPopoverLabel="Alertes">Ouvrir</button>
    <ng-template #content>
      <p>{{ text() }}</p>
      @if (focusables()) {
        <a href="#a">Lien</a>
        <a href="#b" target="_blank">Ailleurs</a>
        <input type="radio" name="g" checked />
        <input type="radio" name="g" />
      }
    </ng-template>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
  readonly text = signal('Un texte');
  readonly focusables = signal(true);
}

/** jsdom ne calcule aucune boîte : le contrôle de visibilité du CDK y refuserait tout. */
const checker = { isFocusable: (element: Element) => element.matches('a, input, button'), isTabbable: () => true };

async function setup() {
  TestBed.configureTestingModule({ providers: [{ provide: InteractivityChecker, useValue: checker }] });
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const container = TestBed.inject(OverlayContainer).getContainerElement();
  const panel = () => container.querySelector<HTMLElement>('.lc-popover-panel');
  const click = async (element: HTMLElement, init: MouseEventInit = {}) => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
    await fixture.whenStable();
  };
  const key = async (target: Element, keyName: string, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: keyName, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  const expanded = () => button.getAttribute('aria-expanded');
  await click(button);
  return { fixture, button, panel, click, key, expanded };
}

describe('lcPopover', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('ouvre un dialogue nommé qui a le focus, rend le template avec son contexte et le détruit à la fermeture', async () => {
    const { fixture, button, panel, click, expanded } = await setup();
    expect(panel()!.closest('.lc-menu-overlay.lc-popover-overlay')).not.toBeNull();
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(panel()!.getAttribute('aria-label')).toBe('Alertes');
    expect(button.getAttribute('aria-controls')).toBe(panel()!.id);
    expect(document.activeElement).toBe(panel());
    fixture.componentInstance.text.set('Changé');
    await fixture.whenStable();
    expect(panel()!.textContent).toContain('Changé');
    await click(button);
    expect(expanded()).toBe('false');
    expect(button.hasAttribute('aria-controls')).toBe(false);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('ferme sur Échap, sauf s\'il est déjà pris, et au clic ailleurs', async () => {
    const { button, panel, click, key, expanded } = await setup();
    panel()!.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
    await key(panel()!, 'Escape');
    expect(expanded()).toBe('true');
    await key(document.body, 'Escape');
    expect(expanded()).toBe('false');
    expect(document.activeElement).toBe(button);
    await click(button);
    await click(panel()!);
    expect(expanded()).toBe('true');
    await click(document.body);
    expect(expanded()).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('suivre un lien ferme ; Ctrl + clic et target="_blank" non', async () => {
    const { panel, click, expanded } = await setup();
    const [link, elsewhere] = Array.from(panel()!.querySelectorAll('a'));
    for (const a of [link, elsewhere]) a.addEventListener('click', (event) => event.preventDefault());
    await click(link, { ctrlKey: true });
    await click(elsewhere);
    expect(expanded()).toBe('true');
    await click(link);
    expect(expanded()).toBe('false');
  });

  it('Tab ferme au dernier arrêt (un groupe de radios compte pour un), Maj + Tab au premier', async () => {
    const { button, panel, click, key, expanded } = await setup();
    await key(panel()!.querySelector('a')!, 'Tab');
    expect(expanded()).toBe('true');
    const forward = await key(panel()!.querySelector('input:checked')!, 'Tab');
    expect(expanded()).toBe('false');
    expect(forward.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(button);
    await click(button);
    const backward = await key(panel()!, 'Tab', true);
    expect(expanded()).toBe('false');
    expect(backward.defaultPrevented).toBe(true);
  });

  it('sans élément focalisable, Tab ferme ; bouton détruit panneau ouvert, le panneau part', async () => {
    const { fixture, button, panel, click, key, expanded } = await setup();
    fixture.componentInstance.focusables.set(false);
    await fixture.whenStable();
    await key(panel()!, 'Tab');
    expect(expanded()).toBe('false');
    await click(button);
    fixture.destroy();
    expect(panel()).toBeNull();
  });
});

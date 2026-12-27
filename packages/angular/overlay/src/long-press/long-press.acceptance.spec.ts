// Tests d'acceptation de docs/specs/2026-12-appui-maintenu.md (CA-1 à CA-8, CA-12), écrits d'après la spec seule.
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcLongPressDirective, LcTooltipDirective } from '@lionelcointot/ui-angular/overlay';

const HINT = 'Maintenir appuyé';
const CONFIRM = 'Activer encore pour confirmer';

@Component({
  imports: [LcButtonComponent, LcLongPressDirective, LcTooltipDirective],
  template: `
    <div [attr.style]="parentStyle()">
      <form (submit)="submits = submits + 1; $event.preventDefault()">
        <input id="field" />
        @if (shown()) {
          <button lcButton id="b" [attr.style]="ownStyle()" [disabled]="disabled()" [attr.aria-disabled]="ariaDisabled()" [loading]="loading()"
            (lcLongPress)="onLongPress()" (click)="clicks = clicks + 1">Supprimer</button>
        }
        <button lcButton id="tip" lcTooltip="Retirer la ligne" (lcLongPress)="tipDone = tipDone + 1">Retirer</button>
      </form>
    </div>
    <button type="button" id="other">Autre</button>`,
})
class HostComponent {
  readonly shown = signal(true);
  readonly disabled = signal(false);
  readonly ariaDisabled = signal<string | null>(null);
  readonly loading = signal(false);
  readonly parentStyle = signal<string | null>(null);
  readonly ownStyle = signal<string | null>(null);
  emitted = 0;
  clicks = 0;
  submits = 0;
  tipDone = 0;
  after: () => void = () => {};
  onLongPress(): void {
    this.emitted++;
    this.after();
  }
}

const announce = vi.fn();
let fixture: ComponentFixture<HostComponent>;
let host: HostComponent;

const render = (): void => fixture.detectChanges();
const tick = (ms: number): void => { vi.advanceTimersByTime(ms); render(); };
const button = (id = 'b'): HTMLButtonElement => fixture.nativeElement.querySelector(`#${id}`);
const bubbles = (): string[] => [...document.querySelectorAll('.lc-tooltip__box')].map((e) => e.textContent!.trim());
const announced = (): string => announce.mock.calls.map((c) => c[0]).join('|');
const progress = (el = button()): number => Number(el.style.getPropertyValue('--_long-press-progress'));
const pressing = (el = button()): boolean => el.hasAttribute('data-lc-long-press');

/** Événement pointeur ; par défaut une vraie souris (pression 0,5), bouton principal, premier contact. */
function pointer(type: string, target: EventTarget, init: Record<string, unknown> = {}): void {
  const props: Record<string, unknown> = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, pressure: 0.5, width: 1, height: 1, clientX: 160, clientY: 120, ...init };
  const event = new PointerEvent(type, { bubbles: true, cancelable: true });
  for (const [name, value] of Object.entries(props)) Object.defineProperty(event, name, { value, configurable: true });
  target.dispatchEvent(event);
  render();
}
const down = (init: Record<string, unknown> = {}, el = button()): void => {
  el.getBoundingClientRect = () => new DOMRect(100, 100, 120, 40);
  pointer('pointerdown', el, init);
};
const up = (init: Record<string, unknown> = {}, el = button()): void => pointer('pointerup', el, { buttons: 0, pressure: 0, ...init });
const key = (type: 'keydown' | 'keyup', name: string, el: EventTarget = button(), repeat = false): KeyboardEvent => {
  const event = new KeyboardEvent(type, { key: name, code: name === ' ' ? 'Space' : name, repeat, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  render();
  return event;
};
/** `click` seul, comme l'envoie une technologie d'assistance. */
const click = (el = button()): void => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); render(); };
const synthetic = { pressure: 0, width: 1, height: 1 };

describe('[lcLongPress] (acceptation)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
    announce.mockReset();
    announce.mockResolvedValue(undefined);
    TestBed.configureTestingModule({ providers: [{ provide: LiveAnnouncer, useValue: { announce } }] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    render();
  });
  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
    fixture.nativeElement.remove();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('pose type="button"', () => {
    expect(button().getAttribute('type')).toBe('button');
  });

  for (const pointerType of ['mouse', 'touch', 'pen']) {
    it(`CA-1 ${pointerType} : émet une fois à la durée, pas avant, pas deux fois, puis de nouveau au nouvel appui`, () => {
      down({ pointerType });
      tick(900);
      expect(host.emitted).toBe(0);
      expect(pressing()).toBe(true);
      tick(200);
      expect(host.emitted).toBe(1);
      tick(3000);
      expect(host.emitted).toBe(1);
      up({ pointerType });
      click();
      tick(100);
      down({ pointerType });
      tick(1100);
      expect(host.emitted).toBe(2);
    });
  }

  it('CA-1 : bouton droit de la souris, aucun appui', () => {
    down({ button: 2, buttons: 2 });
    tick(1500);
    expect(host.emitted).toBe(0);
  });

  const cancels: [string, () => void][] = [
    ['relâchement sur le bouton', () => up()],
    ['relâchement sur le document', () => pointer('pointerup', document.body, { buttons: 0 })],
    ['pointeur sorti (pointermove au-delà de 12 px)', () => pointer('pointermove', button(), { clientX: 220 + 30 })],
    ['pointercancel (défilement)', () => pointer('pointercancel', button(), { buttons: 0 })],
    ['Échap sur le document', () => { key('keydown', 'Escape', document.body); }],
    ['page masquée', () => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      render();
    }],
    ['second doigt', () => pointer('pointerdown', button(), { pointerId: 2, isPrimary: false, pointerType: 'touch' })],
    ['devenu disabled', () => { host.disabled.set(true); render(); }],
    ['devenu aria-disabled', () => { host.ariaDisabled.set('true'); render(); }],
    ['devenu loading', () => { host.loading.set(true); render(); }],
  ];
  for (const [label, cancel] of cancels) {
    it(`CA-2 / CA-7 annulé : ${label}`, () => {
      down({ pointerType: label === 'second doigt' ? 'touch' : 'mouse' });
      tick(500);
      expect(pressing()).toBe(true);
      cancel();
      tick(50);
      expect(pressing()).toBe(false);
      tick(1500);
      expect(host.emitted).toBe(0);
    });
  }

  it('CA-2 : un écart de moins de 12 px n\'annule pas', () => {
    down({ pointerType: 'touch' });
    tick(300);
    pointer('pointermove', button(), { pointerType: 'touch', clientX: 220 + 8, clientY: 140 + 8 });
    pointer('pointermove', button(), { pointerType: 'touch', clientX: 100 - 8, clientY: 100 - 8 });
    tick(800);
    expect(host.emitted).toBe(1);
  });

  it('CA-2 clavier : la perte du focus annule', () => {
    button().focus();
    key('keydown', 'Enter');
    tick(500);
    expect(pressing()).toBe(true);
    button('other').focus();
    tick(1500);
    expect(pressing()).toBe(false);
    expect(host.emitted).toBe(0);
  });

  for (const name of ['Enter', ' ']) {
    const label = name === ' ' ? 'Espace' : 'Entrée';
    it(`CA-3 ${label} maintenu : une émission à la durée, répétitions ignorées, aucun click produit`, () => {
      button().focus();
      expect(key('keydown', name).defaultPrevented).toBe(true);
      for (let i = 0; i < 9; i++) {
        tick(100);
        expect(key('keydown', name, button(), true).defaultPrevented).toBe(true);
      }
      expect(host.emitted).toBe(0);
      tick(200);
      expect(host.emitted).toBe(1);
      key('keydown', name, button(), true);
      tick(2000);
      expect(host.emitted).toBe(1);
      expect(key('keyup', name).defaultPrevented).toBe(true);
      key('keydown', name);
      tick(1100);
      expect(host.emitted).toBe(2);
    });

    it(`CA-3 ${label} : bouton retiré par l'action, la touche encore enfoncée n'active rien jusqu'à son relâchement`, () => {
      host.after = () => host.shown.set(false);
      button().focus();
      key('keydown', name);
      tick(1100);
      expect(host.emitted).toBe(1);
      expect(button()).toBeNull();
      expect(key('keydown', name, button('other'), true).defaultPrevented).toBe(true);
      key('keyup', name, button('other'));
      expect(key('keydown', name, button('other')).defaultPrevented).toBe(false);
    });

    it(`CA-4 ${label} : deux appuis courts, jamais d'émission, bulle visible, annoncée, retirée après 4 s`, () => {
      button().focus();
      for (let i = 1; i <= 2; i++) {
        announce.mockClear();
        key('keydown', name);
        tick(200);
        expect(bubbles()).not.toContain(HINT); // retirée au nouvel appui
        key('keyup', name);
        tick(50);
        expect(bubbles()).toEqual([HINT]);
        expect(announced()).toContain(HINT);
        tick(3700);
        expect(bubbles()).toEqual([HINT]);
        tick(500);
        expect(bubbles()).toEqual([]);
      }
      expect(host.emitted).toBe(0);
    });
  }

  for (const pointerType of ['mouse', 'touch']) {
    it(`CA-4 ${pointerType} : deux appuis courts rapprochés, jamais d'émission ni d'armement`, () => {
      for (let i = 1; i <= 2; i++) {
        announce.mockClear();
        down({ pointerType });
        expect(bubbles()).toEqual([]);
        tick(200);
        up({ pointerType });
        click();
        tick(50);
        expect(bubbles()).toEqual([HINT]);
        expect(announced()).toContain(HINT);
        expect(announced()).not.toContain(CONFIRM);
        tick(600);
      }
      tick(3000);
      expect(bubbles()).toEqual([HINT]);
      tick(1000);
      expect(bubbles()).toEqual([]);
      expect(host.emitted).toBe(0);
    });
  }

  const assistive: [string, () => void][] = [
    ['click seul', () => click()],
    ['pointerdown de signature synthétique puis click', () => {
      down(synthetic);
      expect(pressing()).toBe(false);
      up(synthetic);
      click();
    }],
  ];
  for (const [label, activate] of assistive) {
    it(`CA-5 ${label} : arme, montre, annonce et prend le focus ; avant 500 ms rien ; après, une émission`, () => {
      activate();
      tick(0);
      expect(host.emitted).toBe(0);
      expect(bubbles()).toEqual([CONFIRM]);
      expect(announced()).toContain(CONFIRM);
      expect(announced()).not.toContain(HINT);
      expect(document.activeElement).toBe(button());
      tick(300);
      activate();
      expect(host.emitted).toBe(0);
      tick(10_000); // sans limite de temps
      expect(bubbles()).toEqual([CONFIRM]);
      activate();
      tick(0);
      expect(host.emitted).toBe(1);
      expect(bubbles()).toEqual([]);
    });
  }

  const disarms: [string, () => void][] = [
    ['perte du focus', () => { button('other').focus(); render(); }],
    ['Échap', () => { key('keydown', 'Escape'); }], // l'armement a donné le focus au bouton
    ['appui réel', () => { down(); tick(100); up(); click(); }],
  ];
  for (const [label, disarm] of disarms) {
    it(`CA-5 désarmé par ${label} : le clic d'assistance suivant arme au lieu d'émettre`, () => {
      click();
      tick(600);
      disarm();
      tick(600);
      expect(bubbles()).not.toContain(CONFIRM);
      click();
      tick(0);
      expect(host.emitted).toBe(0);
      expect(bubbles()).toEqual([CONFIRM]);
    });
  }

  for (const [label, cancel] of [
    ['sortie du pointeur puis relâchement', () => { pointer('pointermove', button(), { clientX: 400 }); up({ clientX: 400 }); }],
    ['Échap puis relâchement', () => { key('keydown', 'Escape', document.body); up(); }],
  ] as [string, () => void][]) {
    it(`CA-5 : le click qui suit un appui annulé (${label}) n'arme pas`, () => {
      down();
      tick(400);
      cancel();
      click();
      tick(50);
      expect(bubbles()).not.toContain(CONFIRM);
      expect(announced()).not.toContain(CONFIRM);
      expect(host.emitted).toBe(0);
    });
  }

  it('CA-5 : le click qui arrive en retard après un appui court au doigt n\'arme pas', () => {
    down({ pointerType: 'touch' });
    tick(100);
    up({ pointerType: 'touch' });
    tick(800);
    click();
    tick(50);
    expect(bubbles()).toEqual([HINT]);
    expect(announced()).not.toContain(CONFIRM);
    expect(host.emitted).toBe(0);
  });

  const hidden: [string, () => () => void][] = [
    ['CA-2 bis : blur de la fenêtre', () => () => { window.dispatchEvent(new Event('blur')); render(); }],
    ['CA-2 bis : relâchement caché par un parent (stopPropagation)', () => {
      const parent = button().parentElement!;
      parent.addEventListener('pointerup', (event) => event.stopPropagation());
      return () => up();
    }],
    ['CA-2 bis : défilement de la page (molette)', () => () => { document.dispatchEvent(new Event('scroll')); render(); }],
  ];
  for (const [label, prepare] of hidden) {
    it(`${label}, rien n'est émis`, () => {
      const cancel = prepare();
      down();
      tick(500);
      cancel();
      tick(1500);
      expect(pressing()).toBe(false);
      expect(host.emitted).toBe(0);
    });
  }

  it('CA-6 : (click) de l\'application et formulaire jamais déclenchés (appui, clic court, assistance)', () => {
    down();
    tick(1100);
    up();
    click();
    tick(100);
    down();
    tick(100);
    up();
    click();
    tick(100);
    click();
    tick(600);
    click();
    expect(host.emitted).toBeGreaterThan(0);
    expect(host.clicks).toBe(0);
    expect(host.submits).toBe(0);
  });

  const inactive: [string, () => void][] = [
    ['disabled', () => host.disabled.set(true)],
    ['aria-disabled', () => host.ariaDisabled.set('true')],
    ['loading', () => host.loading.set(true)],
  ];
  for (const [label, set] of inactive) {
    it(`CA-7 ${label} : rien ne part, ne s'arme ni ne s'affiche`, () => {
      set();
      render();
      down();
      tick(1500);
      up();
      key('keydown', 'Enter');
      tick(1500);
      key('keyup', 'Enter');
      click();
      tick(700);
      click();
      tick(50);
      expect(host.emitted).toBe(0);
      expect(pressing()).toBe(false);
      expect(bubbles()).toEqual([]);
      expect(announced()).toBe('');
    });
  }

  /** Vérifie qu'un appui dure `ms` : rien à ms - 100, parti à ms + 100, progression à moitié à ms / 2. */
  const lasts = (ms: number): void => {
    render();
    down();
    tick(ms / 2);
    expect(progress()).toBeGreaterThan(0.4);
    expect(progress()).toBeLessThan(0.6);
    tick(ms / 2 - 100);
    expect(host.emitted).toBe(0);
    tick(200);
    expect(host.emitted).toBe(1);
  };

  it('CA-8 sans réglage : 1000 ms', () => lasts(1000));

  for (const value of ['abc', '0', '0ms', '-500ms']) {
    it(`CA-8 valeur « ${value} » : 1000 ms`, () => {
      host.ownStyle.set(`--lc-long-press-duration: ${value}`);
      lasts(1000);
    });
  }

  for (const [value, ms] of [['300ms', 300], ['2000ms', 2000], ['2s', 2000]] as const) {
    it(`CA-8 ${value} sur le bouton`, () => {
      host.ownStyle.set(`--lc-long-press-duration: ${value}`);
      lasts(ms);
    });
    it(`CA-8 ${value} sur un parent`, () => {
      host.parentStyle.set(`--lc-long-press-duration: ${value}`);
      lasts(ms);
    });
  }

  it('CA-12 : nom accessible inchangé au repos, pendant l\'appui, après un appui court et armé', () => {
    const same = () => {
      expect(button().textContent!.trim()).toBe('Supprimer');
      expect(button().hasAttribute('aria-label')).toBe(false);
      expect(button().hasAttribute('aria-labelledby')).toBe(false);
    };
    same();
    expect(button().hasAttribute('aria-describedby')).toBe(false);
    down();
    tick(200);
    same();
    up();
    click();
    tick(50);
    same();
    tick(5000);
    click();
    same();
  });

  it('CA-12 : lcTooltip sur le même bouton marche toujours, et l\'appui maintenu aussi', () => {
    const el = button('tip');
    el.dispatchEvent(new MouseEvent('mouseenter'));
    tick(600);
    expect(bubbles()).toEqual(['Retirer la ligne']);
    el.dispatchEvent(new MouseEvent('mouseleave'));
    tick(500);
    expect(bubbles()).toEqual([]);
    down({}, el);
    tick(1100);
    expect(host.tipDone).toBe(1);
  });

  it('CA-12 : détruit pendant l\'appui, aucune émission, aucune bulle, aucun écouteur ni minuterie restants', () => {
    const live = new Set<string>();
    const ids = new Map<unknown, number>();
    const id = (fn: unknown) => ids.get(fn) ?? ids.set(fn, ids.size).get(fn)!;
    for (const [name, target] of [['document', document], ['window', window]] as const) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      vi.spyOn(target, 'addEventListener').mockImplementation((type: string, fn: any, options?: any) => {
        const entry = `${name} ${type} ${id(fn)} ${typeof options === 'boolean' ? options : !!options?.capture}`;
        live.add(entry);
        options?.signal?.addEventListener('abort', () => live.delete(entry));
        add(type, fn, options);
      });
      vi.spyOn(target, 'removeEventListener').mockImplementation((type: string, fn: any, options?: any) => {
        live.delete(`${name} ${type} ${id(fn)} ${typeof options === 'boolean' ? options : !!options?.capture}`);
        remove(type, fn, options);
      });
    }
    down();
    tick(400);
    expect(pressing()).toBe(true);
    host.shown.set(false);
    tick(3000);
    expect(host.emitted).toBe(0);
    expect(bubbles()).toEqual([]);
    expect([...live]).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('CA-12 : détruit pendant la bulle, elle disparaît', () => {
    down();
    tick(100);
    up();
    tick(50);
    expect(bubbles()).toEqual([HINT]);
    host.shown.set(false);
    tick(50);
    expect(bubbles()).toEqual([]);
  });
});

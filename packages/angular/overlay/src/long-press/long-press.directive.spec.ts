import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { LcTooltipDirective } from '../tooltip/tooltip.directive';
import { LcLongPressDirective } from './long-press.directive';

@Component({
  imports: [LcButtonComponent, LcLongPressDirective],
  template: '@if (shown()) { <button lcButton (lcLongPress)="done()">Vider</button> }',
})
class HostComponent {
  readonly shown = signal(true);
  count = 0;
  done(): void {
    this.count += 1;
  }
}

@Component({
  imports: [LcButtonComponent, LcLongPressDirective, LcTooltipDirective],
  template: '<button lcButton lcTooltip="Retirer la ligne" (lcLongPress)="(0)">Retirer</button>',
})
class TooltipHostComponent {}

describe('LcLongPressDirective', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] }));
  afterEach(() => {
    vi.useRealTimers();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { fixture, button, host: fixture.componentInstance };
  }
  const key = (target: EventTarget, type: string, repeat = false): boolean =>
    !target.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', repeat, bubbles: true, cancelable: true }));

  it('clavier : part une fois au bout de la durée, puis la touche encore enfoncée n\'active rien, même bouton détruit', () => {
    const { fixture, button, host } = setup();
    expect(key(button, 'keydown')).toBe(true);
    vi.advanceTimersByTime(900);
    expect(host.count).toBe(0);
    vi.advanceTimersByTime(200);
    expect(host.count).toBe(1);
    host.shown.set(false);
    fixture.detectChanges();
    expect(key(document.body, 'keydown', true)).toBe(true);
    expect(key(document.body, 'keyup')).toBe(true);
    expect(key(document.body, 'keydown')).toBe(false);
  });

  it('relâché trop tôt : rien n\'est émis, la bulle s\'affiche 4 s', () => {
    const { button, host } = setup();
    key(button, 'keydown');
    vi.advanceTimersByTime(300);
    key(button, 'keyup');
    vi.advanceTimersByTime(3999);
    expect(host.count).toBe(0);
    expect(button.hasAttribute('data-lc-long-press')).toBe(false);
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('clic sans maintien : le premier arme, le second confirme après 500 ms seulement', () => {
    const { button, host } = setup();
    button.click();
    button.click();
    expect(host.count).toBe(0);
    vi.advanceTimersByTime(501);
    button.click();
    expect(host.count).toBe(1);
  });

  it('le clic qui suit un appui annulé par Échap n\'arme pas', () => {
    const { button, host } = setup();
    key(button, 'keydown');
    key(document, 'keydown', true); // répétition : sans effet
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    button.click(); // le geste réel marque ce clic
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(host.count).toBe(0);
  });

  const pointer = (target: EventTarget, type: string, pointerId = 1): void => {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId, pointerType: 'touch', pressure: 0.5, width: 20, height: 20 }));
  };
  const bubble = (): Element | null => document.querySelector('[role="tooltip"]');

  it('un défilement de la page annule l\'appui', () => {
    const { button, host } = setup();
    key(button, 'keydown');
    document.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(1100);
    expect(host.count).toBe(0);
  });

  it('un parent qui arrête le keyup ne cache pas le relâchement', () => {
    const { button, host } = setup();
    button.parentElement!.addEventListener('keyup', (event) => event.stopPropagation());
    key(button, 'keydown');
    key(button, 'keyup');
    vi.advanceTimersByTime(1100);
    expect(host.count).toBe(0);
  });

  it('la fenêtre qui perd le focus annule, pas un autre élément', () => {
    const { button, host } = setup();
    key(button, 'keydown');
    document.body.dispatchEvent(new Event('blur'));
    expect(button.hasAttribute('data-lc-long-press')).toBe(true);
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(1100);
    expect(host.count).toBe(0);
  });

  it('type="button" même si le gabarit écrit type="submit"', () => {
    TestBed.overrideTemplate(HostComponent, '<button lcButton type="submit" (lcLongPress)="done()">Vider</button>');
    expect(setup().button.getAttribute('type')).toBe('button');
  });

  it('le relâchement d\'un autre doigt ne clôt pas la marque du geste', () => {
    const { button } = setup();
    pointer(button, 'pointerdown');
    pointer(document, 'pointerup', 2);
    vi.advanceTimersByTime(1100);
    pointer(document, 'pointerup');
    button.click();
    TestBed.tick();
    expect(bubble()?.textContent ?? '').not.toContain('Activer encore');
  });

  it('armé : un défilement désarme', () => {
    const { button, host } = setup();
    button.click();
    document.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(600);
    button.click();
    expect(host.count).toBe(0);
  });

  it('armé : le bouton devenu inactif désarme et retire la bulle', async () => {
    const { button, host } = setup();
    button.click();
    button.setAttribute('aria-disabled', 'true');
    await Promise.resolve(); // MutationObserver
    expect(bubble()).toBeNull();
    button.removeAttribute('aria-disabled');
    vi.advanceTimersByTime(600);
    button.click();
    expect(host.count).toBe(0);
  });

  it('bouton retiré de la page pendant l\'appui : rien n\'est émis, aucune bulle', () => {
    const { button, host } = setup();
    key(button, 'keydown');
    button.remove();
    vi.advanceTimersByTime(1100);
    key(document.body, 'keyup');
    expect(host.count).toBe(0);
    expect(bubble()).toBeNull();
  });

  /** Vrai si l'événement, reçu par un élément de la page hors du bouton, a été avalé avant lui. */
  function swallowed(type: string, detail = 1): boolean {
    let reached = false;
    const below = document.body.appendChild(document.createElement('button'));
    below.addEventListener(type, () => (reached = true));
    below.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail }));
    below.remove();
    return !reached;
  }

  it('appui abouti, bouton détruit : le clic du relâchement n\'atteint pas ce qui est dessous, le suivant si', () => {
    const { fixture, button, host } = setup();
    pointer(button, 'pointerdown');
    vi.advanceTimersByTime(1100);
    host.shown.set(false);
    fixture.detectChanges();
    expect(swallowed('click')).toBe(false); // rien avant le `pointerup`
    pointer(document, 'pointerup');
    expect(['mousedown', 'mouseup', 'click'].map((type) => swallowed(type))).toEqual([true, true, true]);
    expect(swallowed('click')).toBe(false);
  });

  it('après un appui abouti, un nouvel appui ou une seconde arrêtent d\'avaler', () => {
    const { button } = setup();
    for (const stop of [() => pointer(document.body, 'pointerdown'), () => vi.advanceTimersByTime(1000)]) {
      pointer(button, 'pointerdown');
      vi.advanceTimersByTime(1100);
      pointer(document, 'pointerup');
      stop();
      expect(swallowed('click')).toBe(false);
    }
  });

  it('un clic par programme ou au clavier passe sans arrêter d\'avaler le relâchement', () => {
    const { button } = setup();
    pointer(button, 'pointerdown');
    vi.advanceTimersByTime(1100);
    pointer(document, 'pointerup');
    expect(swallowed('click', 0)).toBe(false);
    expect(swallowed('click')).toBe(true);
  });

  it('`pointerup` perdu : un nouveau contact primaire retire les écouteurs', () => {
    const { button } = setup();
    pointer(button, 'pointerdown');
    vi.advanceTimersByTime(1100);
    pointer(document.body, 'pointerdown', 2);
    pointer(document, 'pointerup');
    expect(swallowed('click')).toBe(false);
  });

  it('Échap maintenu : ses répétitions sont consommées aussi', () => {
    const { button } = setup();
    document.body.appendChild(button.parentElement!);
    key(button, 'keydown');
    escape(button);
    expect(escape(button, true)).toEqual({ reached: false, prevented: true });
    button.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
    expect(escape(button)).toEqual({ reached: true, prevented: false });
  });

  /** Échap tel que le verrait le volet qui contient le bouton. */
  function escape(button: HTMLElement, repeat = false): { reached: boolean; prevented: boolean } {
    let reached = false;
    const listener = (): void => void (reached = true);
    document.body.addEventListener('keydown', listener);
    const event = new KeyboardEvent('keydown', { key: 'Escape', repeat, bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    document.body.removeEventListener('keydown', listener);
    return { reached, prevented: event.defaultPrevented };
  }

  it('l\'Échap qui annule un appui ou désarme est consommé, le suivant passe', () => {
    const { button } = setup();
    document.body.appendChild(button.parentElement!);
    key(button, 'keydown');
    expect(escape(button)).toEqual({ reached: false, prevented: true });
    key(button, 'keyup');
    expect(escape(button)).toEqual({ reached: true, prevented: false });
    vi.advanceTimersByTime(1100);
    button.click();
    expect(escape(button)).toEqual({ reached: false, prevented: true });
    expect(escape(button)).toEqual({ reached: true, prevented: false });
  });

  it('au doigt, un clic qui arrive longtemps après un appui court n\'arme pas (Safari)', () => {
    const { button, host } = setup();
    for (let tap = 0; tap < 2; tap++) {
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerId: 1, pointerType: 'touch', pressure: 0.5, width: 20, height: 20 }));
      vi.advanceTimersByTime(80);
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'touch' }));
      vi.advanceTimersByTime(600);
      button.click();
    }
    TestBed.tick(); // rend le texte de la bulle
    expect(host.count).toBe(0);
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('Maintenir');
  });

  function hovered() {
    const fixture = TestBed.createComponent(TooltipHostComponent);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    const enter = (): boolean => button.dispatchEvent(new MouseEvent('mouseenter'));
    const wait = (ms: number): void => {
      vi.advanceTimersByTime(ms);
      TestBed.tick();
    };
    const bubbles = (): string[] => Array.from(document.querySelectorAll('[role="tooltip"]'), (tip) => tip.textContent!.trim());
    enter();
    return { button, enter, wait, bubbles };
  }

  for (const [label, before] of [['en attente', 100], ['déjà ouverte', 600]] as const) {
    it(`info-bulle ${label} sur le même bouton : le message de l'appui l'emporte, une nouvelle arrivée la rouvre`, () => {
      const { button, enter, wait, bubbles } = hovered();
      wait(before);
      key(button, 'keydown');
      enter(); // le pointeur ressort et revient pendant l'appui
      wait(600);
      expect(bubbles()).toEqual([]);
      key(button, 'keyup');
      enter();
      wait(600);
      expect(bubbles()).toEqual(['Maintenir appuyé']);
      wait(4000);
      expect(bubbles()).toEqual([]);
      enter();
      wait(500);
      expect(bubbles()).toEqual(['Retirer la ligne']);
    });
  }

  it('info-bulle : l\'armement d\'assistance la remplace', () => {
    const { button, wait, bubbles } = hovered();
    wait(600);
    button.click();
    wait(600);
    expect(bubbles()).toEqual(['Activer encore pour confirmer']);
  });
});

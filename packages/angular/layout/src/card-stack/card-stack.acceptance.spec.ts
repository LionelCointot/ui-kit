// Tests d'acceptation de lc-card-stack (spec 2026-12-pile-et-liste-triable, §5.1, §9, CA-1 à CA-6d), écrits d'après la spec seule.
// Hypothèses : molette vers le bas (deltaY > 0) et doigt vers le haut avancent d'une rangée ; l'annonce est dans [aria-live] ou [role=status] ;
// restBlockSize = somme des `rows` premières hauteurs + écart entre rangées ; une carte de pile est `inert` hors des `rows` rangées visibles.
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LC_LABELS, LC_LABELS_EN, LC_LABELS_FR } from '@lionelcointot/ui-angular';
import { LcCardStackComponent, LcCardStackItemDirective, restBlockSize } from '../public-api';

@Component({
  imports: [LcCardStackComponent, LcCardStackItemDirective],
  template: `<lc-card-stack [rows]="rows()" ariaLabel="Tuiles" [(position)]="position">
    @for (id of cards(); track id) { <a lcCardStackItem [href]="'#c' + id" [attr.data-id]="id">Carte {{ id }}</a> }
  </lc-card-stack>`,
})
class HostComponent {
  readonly rows = signal(3);
  readonly position = signal(0);
  readonly cards = signal([0, 1, 2, 3, 4]);
}

// jsdom n'a ni Touch ni TouchEvent : un Event portant touches / changedTouches.
const touch = (target: Element, x: number, y: number) => ({ identifier: 1, target, clientX: x, clientY: y });

async function setup(cards = [0, 1, 2, 3, 4], providers: unknown[] = []) {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), ...(providers as never[])] });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.cards.set(cards);
  document.body.append(fixture.nativeElement); // focus et mise en page réels
  await fixture.whenStable();
  const host = fixture.componentInstance;
  const root = fixture.nativeElement as HTMLElement;
  const stack = () => root.querySelector('lc-card-stack') as HTMLElement;
  const items = () => Array.from(root.querySelectorAll<HTMLElement>('[lcCardStackItem]'));
  const inertFlags = () => items().map((i) => i.hasAttribute('inert'));
  const live = () => root.querySelector('[aria-live], [role=status]')?.textContent?.trim() ?? '';
  const settle = () => fixture.whenStable();
  const wheel = async (deltaY: number, target: Element = items()[0]) => {
    const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    target.dispatchEvent(e);
    await settle();
    return e;
  };
  const fire = (type: string, target: Element, x: number, y: number) => {
    const list = type === 'touchend' || type === 'touchcancel' ? [] : [touch(target, x, y)];
    const e = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(e, { touches: list, changedTouches: [touch(target, x, y)], targetTouches: list });
    target.dispatchEvent(e);
    return e;
  };
  /** Un geste complet ; renvoie le `touchmove` du premier déplacement. */
  const swipe = async (dx: number, dy: number, end: 'touchend' | 'touchcancel' = 'touchend') => {
    const t = items()[0];
    fire('touchstart', t, 100, 300);
    const first = fire('touchmove', t, 100 + dx / 2, 300 + dy / 2);
    fire('touchmove', t, 100 + dx, 300 + dy);
    fire(end, t, 100 + dx, 300 + dy);
    await settle();
    return first;
  };
  const key = async (target: Element, k: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await settle();
  };
  return { fixture, host, root, stack, items, inertFlags, live, settle, wheel, swipe, fire, key };
}

describe('lc-card-stack (acceptation)', () => {
  afterEach(() => { vi.unstubAllGlobals(); delete (Element.prototype as unknown as { animate?: unknown }).animate; document.body.replaceChildren(); });

  describe('CA-1 : à plat', () => {
    for (const n of [1, 3]) {
      it(`${n} carte(s) pour 3 rangées : rien d'inert, pas d'annonce, molette non retenue`, async () => {
        const { inertFlags, live, wheel, host } = await setup(Array.from({ length: n }, (_, i) => i));
        expect(inertFlags().every((f) => !f)).toBe(true);
        expect(live()).toBe('');
        expect((await wheel(100)).defaultPrevented).toBe(false);
        expect(host.position()).toBe(0);
      });
    }
  });

  describe('CA-2 : molette et doigt', () => {
    it('molette vers le bas avance d\'une rangée, vers le haut recule', async () => {
      const { wheel, host } = await setup();
      expect((await wheel(100)).defaultPrevented).toBe(true);
      expect(host.position()).toBe(1);
      expect((await wheel(-100)).defaultPrevented).toBe(true);
      expect(host.position()).toBe(0);
    });

    it('doigt vers le haut avance, vers le bas recule ; la décision est prise au premier touchmove', async () => {
      const { swipe, host } = await setup();
      expect((await swipe(0, -60)).defaultPrevented).toBe(true);
      expect(host.position()).toBe(1);
      expect((await swipe(0, 60)).defaultPrevented).toBe(true);
      expect(host.position()).toBe(0);
    });

    it('au début vers le haut, et à la fin vers le bas : geste rendu à la page, position inchangée', async () => {
      const { wheel, swipe, host, settle } = await setup();
      expect((await wheel(-100)).defaultPrevented).toBe(false);
      expect((await swipe(0, 60)).defaultPrevented).toBe(false);
      expect(host.position()).toBe(0);
      host.position.set(2); // 5 cartes, 3 rangées : dernière position
      await settle();
      expect((await wheel(100)).defaultPrevented).toBe(false);
      expect((await swipe(0, -60)).defaultPrevented).toBe(false);
      expect(host.position()).toBe(2);
    });
  });

  describe('CA-3 : clavier et inert', () => {
    it('flèches bas et haut sur une carte avancent et reculent, focus sur une carte visible', async () => {
      const { items, key, host, inertFlags } = await setup();
      items()[0].focus();
      await key(items()[0], 'ArrowDown');
      expect(host.position()).toBe(1);
      const active = document.activeElement as HTMLElement;
      expect(items()).toContain(active);
      expect(active.hasAttribute('inert')).toBe(false);
      expect(inertFlags()).toEqual([true, false, false, false, true]);
      await key(active, 'ArrowUp');
      expect(host.position()).toBe(0);
      expect(inertFlags()).toEqual([false, false, false, true, true]);
    });
  });

  describe('CA-4 : accessibilité', () => {
    it('role=group, aria-roledescription et nom venus de LC_LABELS (FR différent de EN)', async () => {
      const read = async (labels: unknown) => {
        TestBed.resetTestingModule();
        const { stack } = await setup([0, 1, 2, 3, 4], [{ provide: LC_LABELS, useValue: labels }]);
        const el = stack();
        return { role: el.getAttribute('role'), rd: el.getAttribute('aria-roledescription') };
      };
      const fr = await read(LC_LABELS_FR);
      const en = await read(LC_LABELS_EN);
      expect(fr.role).toBe('group');
      expect(fr.rd).toBeTruthy();
      expect(en.rd).toBeTruthy();
      expect(fr.rd).not.toBe(en.rd);
    });

    it('sans ariaLabel fourni, le nom vient de LC_LABELS', async () => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      @Component({ imports: [LcCardStackComponent, LcCardStackItemDirective], template: `<lc-card-stack [rows]="1"><i lcCardStackItem>a</i><i lcCardStackItem>b</i></lc-card-stack>` })
      class Bare {}
      const f = TestBed.createComponent(Bare);
      await f.whenStable();
      expect((f.nativeElement.querySelector('lc-card-stack') as HTMLElement).getAttribute('aria-label')).toBeTruthy();
    });

    it('chaque changement de position est annoncé, avec un texte différent', async () => {
      const { wheel, live } = await setup();
      await wheel(100);
      const a = live();
      await new Promise((r) => setTimeout(r, 150)); // silence > 120 ms : nouvelle rafale
      await wheel(100);
      const b = live();
      expect(a).not.toBe('');
      expect(b).not.toBe('');
      expect(b).not.toBe(a);
    });
  });

  describe('CA-5 : mouvement réduit', () => {
    it('aucune animation ; le geste ne déplace rien ; la position change à la fin', async () => {
      vi.stubGlobal('matchMedia', (q: string) => ({ matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      const animate = vi.fn(); // jsdom n'a pas getAnimations : on observe la création d'animation
      (Element.prototype as unknown as { animate: unknown }).animate = animate;
      const { items, fire, settle, host } = await setup();
      const tops = () => items().map((i) => i.getBoundingClientRect().top);
      const before = tops();
      const t = items()[0];
      fire('touchstart', t, 100, 300);
      fire('touchmove', t, 100, 270);
      fire('touchmove', t, 100, 240);
      await settle();
      expect(tops()).toEqual(before);
      expect(host.position()).toBe(0);
      fire('touchend', t, 100, 240);
      await settle();
      expect(host.position()).toBe(1);
      expect(animate).not.toHaveBeenCalled();
    });
  });

  describe('CA-6 : cartes ajoutées ou retirées', () => {
    it('retrait : position ramenée dans les bornes puis pile à plat', async () => {
      const { host, settle, wheel, inertFlags, live } = await setup();
      host.position.set(2);
      await settle();
      host.cards.set([0, 1, 2, 3]);
      await settle();
      expect(host.position()).toBe(1);
      host.cards.set([0, 1, 2]);
      await settle();
      expect(host.position()).toBe(0);
      expect(inertFlags().every((f) => !f)).toBe(true);
      expect(live()).toBe('');
      expect((await wheel(100)).defaultPrevented).toBe(false);
    });

    it('ajout au-delà de rows : la pile se forme', async () => {
      const { host, settle, inertFlags } = await setup([0, 1, 2]);
      host.cards.set([0, 1, 2, 3]);
      await settle();
      expect(inertFlags()).toEqual([false, false, false, true]);
    });
  });

  describe('CA-6b : geste interrompu, horizontal, focus', () => {
    it('touchcancel : position inchangée', async () => {
      const { swipe, host } = await setup();
      await swipe(0, -60, 'touchcancel');
      expect(host.position()).toBe(0);
    });

    it('geste horizontal : rendu à la page, position inchangée', async () => {
      const { swipe, host } = await setup();
      expect((await swipe(80, -5)).defaultPrevented).toBe(false);
      expect(host.position()).toBe(0);
    });

    it('la carte focalisée sort : le focus passe à la première carte visible', async () => {
      const { items, wheel, host } = await setup();
      items()[0].focus();
      await wheel(100);
      expect(host.position()).toBe(1);
      expect(document.activeElement).toBe(items()[1]);
    });
  });

  describe('CA-6c : hauteur du repos', () => {
    it('restBlockSize : somme des rows premières hauteurs et des écarts', () => {
      expect(restBlockSize([40, 50, 60, 100], 3, 8)).toBe(166);
      expect(restBlockSize([40, 50], 3, 8)).toBe(98);
      expect(restBlockSize([], 3, 8)).toBe(0);
    });

    it('seules les cartes du repos sont observées ; la hauteur ne change pas avec la position', async () => {
      const observed = new Set<Element>();
      const callbacks: ResizeObserverCallback[] = [];
      vi.stubGlobal('ResizeObserver', class {
        constructor(cb: ResizeObserverCallback) { callbacks.push(cb); }
        observe(el: Element) { observed.add(el); }
        unobserve(el: Element) { observed.delete(el); }
        disconnect() { observed.clear(); }
      });
      const { items, stack, wheel, settle } = await setup();
      callbacks.forEach((cb) => cb([], {} as ResizeObserver)); // première mesure
      const rest = items().slice(0, 3);
      rest.forEach((c) => expect(observed.has(c)).toBe(true));
      items().slice(3).forEach((c) => expect(observed.has(c)).toBe(false));
      const size = () => stack().style.getPropertyValue('--lc-card-stack-block-size');
      const before = size();
      expect(before).not.toBe('');
      await wheel(100);
      callbacks.forEach((cb) => cb([], {} as ResizeObserver));
      await settle();
      expect(size()).toBe(before);
    });
  });

  describe('CA-6d : une carte reste un lien', () => {
    it('le clic n\'est pas retenu et la carte garde son href', async () => {
      const { items } = await setup();
      const link = items()[1] as HTMLAnchorElement;
      expect(link.getAttribute('href')).toBe('#c1');
      const e = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    });
  });
});

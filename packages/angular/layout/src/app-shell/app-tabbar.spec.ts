import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type Routes } from '@angular/router';
import { BehaviorSubject, map } from 'rxjs';
import { LcNavRegistry, type LcNavEntry } from '@lionelcointot/ui-angular';
import { LC_PHONE_QUERY } from '../phone-query';
import { LcAppShellComponent } from './app-shell.component';

@Component({ template: '' })
class PageComponent {}

@Component({
  imports: [LcAppShellComponent],
  template: `
    <lc-app-shell [navMode]="mode()">
      <ul lcShellNav><li>Rubriques</li></ul>
      <p>Contenu</p>
    </lc-app-shell>`,
})
class HostComponent {
  readonly mode = signal<'auto' | 'side' | 'drawer' | 'none'>('auto');
}

const entry = (url: string, label: string, primary = true, active?: boolean): LcNavEntry => ({ url, label, icon: 'menu', primary, active });

describe('LcAppShellComponent : barre d\'onglets (CA-36)', () => {
  const shown: HTMLStyleElement[] = [];
  afterEach(() => {
    document.body.querySelectorAll(':scope > a').forEach((node) => node.remove());
    shown.splice(0).forEach((style) => style.remove());
  });

  // jsdom n'a pas de matchMedia : la largeur pilote un faux BreakpointObserver qui évalue les requêtes min-width / max-width.
  const width$ = new BehaviorSubject(1280);
  const matches = (query: string, width: number) => {
    const bound = Number(/\((?:min|max)-width:\s*([\d.]+)px\)/.exec(query)?.[1]);
    return query.includes('min-width') ? width >= bound : width <= bound;
  };

  async function setup(entries: LcNavEntry[], width = 390, routes: Routes = [{ path: '**', component: PageComponent }]) {
    width$.next(width);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: BreakpointObserver, useValue: { observe: (query: string) => width$.pipe(map((w) => ({ matches: matches(query, w), breakpoints: {} }))) } },
      ],
    });
    const registry = TestBed.inject(LcNavRegistry);
    // Éléments dans le document : le registre les trie par position (des éléments détachés se trieraient sans fin).
    entries.forEach((item) => registry.register(document.body.appendChild(document.createElement('a')), item));
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, router: TestBed.inject(Router), bar: () => root.querySelector<HTMLElement>('lc-app-tabbar nav') };
  }

  const four = [entry('/a', 'A'), entry('/b', 'B'), entry('/c', 'C'), entry('/d', 'D')];

  it('un nav « Navigation principale » avec les rubriques primary puis « Plus »', async () => {
    const { bar } = await setup([...four, entry('/x', 'X', false)]);
    expect(bar()!.getAttribute('aria-label')).toBe('Navigation principale');
    expect([...bar()!.querySelectorAll('.lc-tabbar__label')].map((n) => n.textContent)).toEqual(['A', 'B', 'C', 'D', 'Plus']);
  });

  it('au plus 4 rubriques + « Plus » : une cinquième rubrique primary reste hors de la barre', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { bar } = await setup([...four, entry('/e', 'E')]);
    expect(bar()!.querySelectorAll('.lc-tabbar__tab')).toHaveLength(5);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  const hasRootClass = () => document.documentElement.classList.contains('lc-has-tabbar');

  it('pose la classe lc-has-tabbar sur :root tant que la barre est là (variable lue par le toast), la retire à la destruction', async () => {
    const { fixture } = await setup(four);
    expect(hasRootClass()).toBe(true);
    fixture.destroy();
    expect(hasRootClass()).toBe(false);
  });

  it('route lcTabbar « hidden » (CA-4) : barre inert et marquée cachée, classe lc-has-tabbar et classe de padding retirées ; elle revient ailleurs', async () => {
    const routes: Routes = [{ path: 'plein', component: PageComponent, data: { lcTabbar: 'hidden' } }, { path: '**', component: PageComponent }];
    const { fixture, root, router } = await setup(four, 390, routes);
    const host = root.querySelector('lc-app-shell')!;
    const tabbar = root.querySelector('lc-app-tabbar')!;
    expect(tabbar.hasAttribute('inert')).toBe(false);
    expect(host.classList.contains('lc-app-shell--tabbar-hidden')).toBe(false);
    await router.navigateByUrl('/plein');
    await fixture.whenStable();
    expect(tabbar.hasAttribute('inert')).toBe(true);
    expect(tabbar.classList.contains('lc-app-tabbar--away')).toBe(true);
    expect(host.classList.contains('lc-app-shell--tabbar-hidden')).toBe(true);
    expect(hasRootClass()).toBe(false);
    await router.navigateByUrl('/a');
    await fixture.whenStable();
    expect(tabbar.hasAttribute('inert')).toBe(false);
    expect(host.classList.contains('lc-app-shell--tabbar-hidden')).toBe(false);
    expect(hasRootClass()).toBe(true);
  });

  describe('saisie en cours : la barre sort pendant le focus d\'un champ (CA-1 à CA-4)', () => {
    const made: HTMLElement[] = [];
    afterEach(() => made.splice(0).forEach((node) => node.remove()));
    const make = (tag: string, attrs: Record<string, string> = {}) => {
      const node = document.body.appendChild(document.createElement(tag));
      Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
      made.push(node);
      return node;
    };
    const tabbarOf = (root: HTMLElement) => root.querySelector('lc-app-tabbar')!;
    const focusOn = async (fixture: { whenStable(): Promise<unknown> }, node: HTMLElement) => {
      node.focus();
      await fixture.whenStable();
    };

    it.each([['input', { type: 'text' }], ['input', {}], ['input', { type: 'search' }], ['textarea', {}]] as const)('CA-1 : focus d\'un %s %o : barre sortie et inert ; perte du focus : elle revient', async (tag, attrs) => {
      const { fixture, root } = await setup(four);
      const field = make(tag, attrs);
      await focusOn(fixture, field);
      expect(tabbarOf(root).hasAttribute('inert')).toBe(true);
      expect(tabbarOf(root).classList.contains('lc-app-tabbar--away')).toBe(true);
      field.blur();
      await fixture.whenStable();
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
      expect(tabbarOf(root).classList.contains('lc-app-tabbar--away')).toBe(false);
    });

    it('un champ retiré du DOM alors qu\'il a le focus (un `@if`) : la barre revient, sans navigation', async () => {
      const { fixture, root } = await setup(four);
      const field = make('input', { type: 'text' });
      await focusOn(fixture, field);
      expect(tabbarOf(root).hasAttribute('inert')).toBe(true);
      field.remove();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await fixture.whenStable();
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('CA-1 : élément éditable', async () => {
      const { fixture, root } = await setup(four);
      const editable = make('div', { tabindex: '0' });
      Object.defineProperty(editable, 'isContentEditable', { value: true }); // jsdom ne l'implémente pas
      await focusOn(fixture, editable);
      expect(tabbarOf(root).hasAttribute('inert')).toBe(true);
    });

    it.each([
      ['checkbox', 'input', { type: 'checkbox' }],
      ['radio', 'input', { type: 'radio' }],
      ['bouton', 'button', {}],
      ['input submit', 'input', { type: 'submit' }],
      ['select', 'select', {}],
      ['readonly', 'input', { readonly: '' }],
      ['textarea readonly', 'textarea', { readonly: '' }],
    ] as const)('CA-2 : focus d\'un(e) %s : la barre reste', async (_name, tag, attrs) => {
      const { fixture, root } = await setup(four);
      await focusOn(fixture, make(tag, attrs));
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('CA-2 : champ disabled : pas de focus, la barre reste', async () => {
      const { fixture, root } = await setup(four);
      await focusOn(fixture, make('input', { disabled: '' }));
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('CA-3 : d\'un champ à l\'autre, la barre ne revient à aucun moment', async () => {
      const { fixture, root } = await setup(four);
      const first = make('input');
      const second = make('textarea');
      await focusOn(fixture, first);
      const seen: boolean[] = [];
      const tabbar = tabbarOf(root);
      new MutationObserver(() => seen.push(tabbar.hasAttribute('inert'))).observe(tabbar, { attributes: true, attributeFilter: ['inert'] });
      second.focus();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      expect(seen).not.toContain(false);
      expect(tabbar.hasAttribute('inert')).toBe(true);
    });

    it('CA-3 : d\'un champ à un bouton : la barre revient', async () => {
      const { fixture, root } = await setup(four);
      await focusOn(fixture, make('input'));
      await focusOn(fixture, make('button'));
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('un champ retiré du DOM par une navigation (sans focusout) : la barre revient', async () => {
      const { fixture, root, router } = await setup(four);
      const field = make('input');
      await focusOn(fixture, field);
      expect(tabbarOf(root).hasAttribute('inert')).toBe(true);
      field.remove(); // le navigateur ne lance pas de focusout pour un élément retiré
      await router.navigateByUrl('/b');
      await fixture.whenStable();
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('champ déjà en focus au premier rendu : la barre est sortie', async () => {
      const field = make('input');
      field.focus();
      const { root } = await setup(four);
      expect(tabbarOf(root).hasAttribute('inert')).toBe(true);
    });

    it('CA-4 : place réservée, classe de :root et en-tête inchangés pendant la saisie ; rien au-dessus de la largeur de téléphone', async () => {
      const { fixture, root } = await setup(four);
      const host = root.querySelector('lc-app-shell')!;
      const header = root.querySelector('.lc-shell__header')!;
      const before = [host.className, header.className, hasRootClass(), header.hasAttribute('inert')];
      await focusOn(fixture, make('input'));
      expect([host.className, header.className, hasRootClass(), header.hasAttribute('inert')]).toEqual(before);
      expect(hasRootClass()).toBe(true);
      width$.next(1280);
      await fixture.whenStable();
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });

    it('CA-4 : largeur d\'ordinateur : focus d\'un champ, rien ne change', async () => {
      const { fixture, root } = await setup(four, 1280);
      await focusOn(fixture, make('input'));
      expect(tabbarOf(root).hasAttribute('inert')).toBe(false);
    });
  });

  it('sans barre : pas de classe lc-has-tabbar sur :root', async () => {
    await setup([entry('/a', 'A', false)]);
    expect(hasRootClass()).toBe(false);
  });

  it('sans rubrique primary : pas de barre, tiroir actuel', async () => {
    const { bar, root } = await setup([entry('/a', 'A', false)]);
    expect(bar()).toBeNull();
    expect(root.querySelector('.lc-shell__menu')).not.toBeNull();
    expect(root.classList.contains('lc-app-shell--tabbar')).toBe(false);
  });

  it('navMode none ou side : pas de barre', async () => {
    const { fixture, bar } = await setup(four);
    expect(bar()).not.toBeNull();
    for (const mode of ['none', 'side'] as const) {
      fixture.componentInstance.mode.set(mode);
      await fixture.whenStable();
      expect(bar()).toBeNull();
    }
  });

  it('aria-current="page" sur l\'onglet de la page courante, et « Plus » actif hors des onglets', async () => {
    const { fixture, bar, router } = await setup(four);
    await router.navigateByUrl('/b/12');
    await fixture.whenStable();
    const current = [...bar()!.querySelectorAll('[aria-current="page"]')];
    expect(current.map((n) => n.textContent?.trim())).toEqual(['B']);
    expect(bar()!.querySelector('button')!.classList.contains('lc-tabbar__tab--active')).toBe(false);

    await router.navigateByUrl('/parametres');
    await fixture.whenStable();
    expect(bar()!.querySelector('[aria-current]')).toBeNull();
    expect(bar()!.querySelector('button')!.classList.contains('lc-tabbar__tab--active')).toBe(true);
  });

  it('l\'entrée `active` choisie par l\'application l\'emporte sur l\'URL (CA-14)', async () => {
    const { fixture, bar, router } = await setup([entry('/a', 'A'), entry('/b', 'B', true, true), entry('/c', 'C')]);
    await router.navigateByUrl('/a/12');
    await fixture.whenStable();
    expect([...bar()!.querySelectorAll('[aria-current="page"]')].map((n) => n.textContent?.trim())).toEqual(['B']);
  });

  it('`tabLabel` remplace le libellé du lien dans la barre, qui est aussi le nom accessible (WCAG 2.5.3)', async () => {
    const { bar } = await setup([{ ...entry('/a', 'Mes demandes'), tabLabel: 'Demandes' }, entry('/b', 'Notifications')]);
    const tabs = [...bar()!.querySelectorAll<HTMLElement>('a.lc-tabbar__tab')];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Demandes', 'Notifications']);
    expect(bar()!.querySelector('[aria-label]:not(nav)')).toBeNull();
  });

  it('« Plus » ouvre le tiroir existant', async () => {
    const { fixture, root, bar } = await setup(four);
    const more = bar()!.querySelector('button')!;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    await fixture.whenStable();
    expect(root.querySelector('.lc-shell__nav--open')).not.toBeNull();
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(more.getAttribute('aria-controls')).toBe(root.querySelector('.lc-shell__nav')!.id);
    expect(root.querySelector('lc-app-tabbar')!.hasAttribute('inert')).toBe(true);
  });

  // Seuils : l'affichage est une media query CSS (non évaluée par jsdom) ; on lit sa borne dans les feuilles injectées et on l'évalue comme le faux BreakpointObserver.
  const css = () => [...document.querySelectorAll('style')].map((style) => style.textContent).join('');

  it('libellés sur une ligne, taille par le token --lc-tabbar-label-size, ellipse en dernier recours', async () => {
    await setup(four);
    const label = /\.lc-tabbar__label[^{,]*\{([^}]*)\}/.exec(css())![1];
    expect(label).toMatch(/white-space:\s*nowrap/);
    expect(label).toMatch(/text-overflow:\s*ellipsis/);
    expect(label).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect(css()).toMatch(/font-size:\s*var\(--lc-tabbar-label-size,\s*var\(--lc-sys-font-size-xs\)\)/);
  });

  it('texte agrandi qui déborde : la barre passe les libellés à la ligne ; à taille normale, rien ne change', async () => {
    const observed: (() => void)[] = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { observed.push(callback); }
      observe() {}
      disconnect() {}
    });
    await setup(four);
    const label = document.querySelector<HTMLElement>('.lc-tabbar__label')!;
    Object.defineProperties(label, { scrollWidth: { configurable: true, value: 90 }, clientWidth: { configurable: true, value: 60 } });
    const resize = () => observed.forEach((callback) => callback());
    resize();
    expect(document.documentElement.classList).not.toContain('lc-tabbar-wraps');
    document.documentElement.style.fontSize = '32px';
    resize();
    expect(document.documentElement.classList).toContain('lc-tabbar-wraps');
    document.documentElement.style.fontSize = '';
    resize();
    expect(document.documentElement.classList).not.toContain('lc-tabbar-wraps');
    vi.unstubAllGlobals();
  });

  it('la barre est masquée par défaut, affichée par une media query dont la borne est celle de LC_PHONE_QUERY', async () => {
    await setup(four);
    expect(css()).toMatch(/\.lc-tabbar[^{]*\{[^}]*display:\s*none/);
    const bounds = [...css().matchAll(/@media \(max-width:\s*([\d.]+)px\)\s*\{\s*\.lc-tabbar[^{]*\{[^}]*display:\s*grid/g)].map((m) => m[1]);
    expect(bounds).toHaveLength(1);
    expect(`(max-width: ${bounds[0]}px)`).toBe(LC_PHONE_QUERY);
  });

  it.each([
    [767, true],
    [768, false],
    [1023, false],
    [1024, false],
  ])('à %i px, la borne de la media query de la barre donne : barre affichée = %s', async (width, shown) => {
    await setup(four, width);
    const bound = /@media \(max-width:\s*([\d.]+)px\)\s*\{\s*\.lc-tabbar/.exec(css())![1];
    expect(matches(`(max-width: ${bound}px)`, width)).toBe(shown);
    expect(matches(LC_PHONE_QUERY, width)).toBe(shown);
  });

  it.each([
    [767, true, true],
    [768, false, true],
    [1023, false, true],
    [1024, false, false],
  ])('à %i px : focus rendu à « Plus » = %s, tiroir = %s', async (width, focusMore, drawer) => {
    const { fixture, root } = await setup(four, width);
    // jsdom applique le `display: none` par défaut de la barre (sa media query n'est pas évaluée) et refuse alors le focus : on la montre.
    const show = document.head.appendChild(document.createElement('style'));
    show.textContent = '.lc-tabbar { display: grid !important; }';
    shown.push(show);
    expect(!!root.querySelector('.lc-shell__menu')).toBe(drawer);
    if (!drawer) return; // ≥ 1024 px : navigation latérale, pas de tiroir à fermer
    (root.querySelector('lc-app-tabbar button') as HTMLButtonElement).click();
    await fixture.whenStable();
    root.querySelector('.lc-shell__nav')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    const expected = focusMore ? root.querySelector('lc-app-tabbar button') : root.querySelector('.lc-shell__menu');
    expect(document.activeElement).toBe(expected);
  });

  describe('avec le bouton retour et la bande du geste (T14)', () => {
    const routes: Routes = [{ path: 'a', title: 'A', children: [{ path: '', component: PageComponent }, { path: 'b', component: PageComponent }] }];

    it('barre, bouton retour et bande cohabitent : la barre est hors de la bande, du titre et de <main>, et un appui sur la bande ne la touche pas', async () => {
      const { fixture, root, router, bar } = await setup([entry('/a', 'A'), ...four.slice(1)], 390, routes);
      await router.navigateByUrl('/a/b');
      await fixture.whenStable();
      const edge = root.querySelector('.lc-shell__edge')!;
      expect(root.querySelector('.lc-shell__back')).not.toBeNull();
      expect(edge).not.toBeNull();
      const tabbar = root.querySelector('lc-app-tabbar')!;
      expect(tabbar.closest('main, header')).toBeNull();
      expect(edge.contains(tabbar)).toBe(false);
      const before = bar()!.outerHTML;
      edge.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await fixture.whenStable();
      expect(bar()!.outerHTML).toBe(before);
      expect(bar()!.querySelector('[aria-current="page"]')!.textContent?.trim()).toBe('A');
    });

    it('à la fermeture du tiroir, le focus va à « Plus » (pas au bouton retour) sur téléphone', async () => {
      const { fixture, root, router } = await setup([entry('/a', 'A'), ...four.slice(1)], 390, routes);
      const show = document.head.appendChild(document.createElement('style'));
      show.textContent = '.lc-tabbar { display: grid !important; }';
      shown.push(show);
      await router.navigateByUrl('/a/b');
      await fixture.whenStable();
      (root.querySelector('lc-app-tabbar button') as HTMLButtonElement).click();
      await fixture.whenStable();
      root.querySelector('.lc-shell__nav')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(root.querySelector('lc-app-tabbar button'));
    });
  });

  it('glide : le suivi des libellés (une image à la fois) dure tant qu\'une transition tourne, y compris après transitioncancel', async () => {
    const { bar } = await setup(four);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    const indicator = bar()!.querySelector('.lc-tabbar__indicator')!;
    // Chaque passage de syncLabels mesure la pastille une fois.
    const reads = vi.spyOn(indicator, 'getBoundingClientRect');
    const fire = (type: string) => indicator.dispatchEvent(new Event(type));
    const flush = () => frames.splice(0).forEach((callback) => callback(0));

    fire('transitionrun'); // compteur 1 : le suivi démarre
    fire('transitionrun'); // compteur 2 : un seul suivi, pas deux
    expect(reads).toHaveBeenCalledTimes(1);
    flush();
    expect(reads).toHaveBeenCalledTimes(2); // il continue
    fire('transitionend'); // compteur 1
    flush();
    expect(reads).toHaveBeenCalledTimes(3); // une transition tourne encore
    fire('transitioncancel'); // compteur 0
    flush();
    expect(reads).toHaveBeenCalledTimes(4); // dernière image
    flush();
    expect(reads).toHaveBeenCalledTimes(4); // le suivi est arrêté

    fire('transitionend'); // en trop : le compteur reste à 0, jamais négatif
    fire('transitionrun');
    expect(reads).toHaveBeenCalledTimes(5); // le suivi repart
    vi.restoreAllMocks();
  });
});

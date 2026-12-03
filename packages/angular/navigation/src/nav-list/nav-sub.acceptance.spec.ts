import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { LcIconComponent } from '@lionelcointot/ui-angular';
import type { LcNavSubItem } from '../public-api';
import { LcNavItemComponent } from './nav-item.component';
import { LcNavListComponent } from './nav-list.component';

// Acceptation de docs/specs/2026-12-sous-rubriques-du-menu.md, section 9 « Unitaires » : CA-2, 7, 10a, 11, 12a-c, 13c, 14a, 15, 16 (niveau par niveau), 17a, 20, 23. CA-1 : nav-sub.dom-reference.acceptance.spec.ts.
// Écrit d'après la spec seule : noms fixés en 5.3, rôles et attributs ARIA. jsdom : ni géométrie ni survol réel, donc seulement le clic, le focus et le DOM ; les délais de survol sont dans tools/qa/nav-flyout-browser.mjs.
// `matchMedia` simulé sur la chaîne exacte `(min-width: 1024px)` ; aucune minuterie simulée, aucun critère d'ici ne dépend du temps.
// Jeu de données (section 10) : trois niveaux ; icône sur le premier niveau seulement (Brouillons) ; adresse (Modèles), action (Lettres), inerte (Archives), adresse et enfants (Tous les documents).
const tree = (action: () => void): readonly LcNavSubItem[] => [
  { label: 'Brouillons', icon: 'file-text', children: [{ label: 'En cours', routerLink: '/docs/drafts/current' }, { label: 'Relus', children: [{ label: 'Validés', routerLink: '/docs/drafts/reviewed/validated' }] }] },
  { label: 'Tous les documents', routerLink: '/docs/all', children: [{ label: 'Récents', routerLink: '/docs/all/recent' }] },
  { label: 'Modèles', routerLink: '/docs/templates', data: 'note-modeles' },
  { label: 'Lettres', action },
  { label: 'Archives' },
];
const chain = (n: number): readonly LcNavSubItem[] => {
  let node: LcNavSubItem = { label: `Niveau ${n}`, routerLink: '/deep/end' };
  for (let i = n - 1; i >= 1; i--) node = { label: `Niveau ${i}`, children: [node] };
  return [node];
};

@Component({ template: '' })
class BlankComponent {}

@Component({
  imports: [LcNavListComponent, LcNavItemComponent, RouterLink],
  template: `
    <ng-template #tpl let-item let-active="active"><span class="qa-tpl" [attr.data-active]="active">{{ item.label }}|{{ item.data }}</span></ng-template>
    <lc-nav-list [subNav]="'flyout'" [collapsed]="collapsed()" [subItemTemplate]="useTemplate() ? tpl : undefined">
      <a lcNavItem routerLink="/library" icon="landmark" [subItems]="subs()" [active]="forcedActive()">Bibliothèque</a>
      <button lcNavItem type="button" [subItems]="subs()">Réglages</button>
      <a lcNavItem routerLink="/home">Accueil</a>
    </lc-nav-list>
  `,
})
class Host {
  readonly subs = signal<readonly LcNavSubItem[]>([]);
  readonly useTemplate = signal(false);
  readonly collapsed = signal(false);
  readonly forcedActive = signal<boolean | undefined>(undefined);
}

@Component({
  imports: [LcNavListComponent, LcNavItemComponent],
  template: `<lc-nav-list [subNav]="'flyout'"><a lcNavItem [subItems]="subs">Sans lien</a></lc-nav-list>`,
})
class NoLinkHost { readonly subs: readonly LcNavSubItem[] = [{ label: 'Enfant', routerLink: '/x' }]; }

@Component({ imports: [LcIconComponent], template: `<lc-icon name="chevron-right" />` })
class ChevronHost {}

// --- matchMedia ---------------------------------------------------------------------------------------------------------------------------------------
let wide = true;
const listeners = new Set<(event: unknown) => void>();
function stubMedia(initial: boolean) {
  wide = initial;
  listeners.clear();
  vi.stubGlobal('matchMedia', (query: string) => {
    const watched = query === '(min-width: 1024px)';
    return {
      get matches() { return watched ? wide : false; },
      media: query,
      onchange: null,
      addEventListener: (_: string, l: (e: unknown) => void) => watched && listeners.add(l),
      removeEventListener: (_: string, l: (e: unknown) => void) => listeners.delete(l),
      addListener: (l: (e: unknown) => void) => watched && listeners.add(l),
      removeListener: (l: (e: unknown) => void) => listeners.delete(l),
      dispatchEvent: () => true,
    };
  });
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// --- montage et lecture du DOM ---------------------------------------------------------------------------------------------------------------------------
interface Options { wide?: boolean; url?: string; subs?: readonly LcNavSubItem[]; template?: boolean; collapsed?: boolean; action?: () => void }
async function mount(o: Options = {}) {
  stubMedia(o.wide ?? true);
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: BlankComponent }])] });
  const router = TestBed.inject(Router);
  if (o.url) await router.navigateByUrl(o.url);
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.subs.set(o.subs ?? tree(o.action ?? (() => undefined)));
  fixture.componentInstance.useTemplate.set(!!o.template);
  fixture.componentInstance.collapsed.set(!!o.collapsed);
  await settle(fixture);
  return { fixture, router, root: fixture.nativeElement as HTMLElement };
}
async function settle(fixture: ComponentFixture<unknown>) {
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await fixture.whenStable();
}
type Mounted = Awaited<ReturnType<typeof mount>>;

const all = (selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<HTMLElement>(selector)];
const text = (e: Element) => (e.textContent ?? '').trim();
const rubrique = (m: Mounted, label: string) => all('[lcnavitem]', m.root).find((e) => text(e) === label)!;
const arrow = (m: Mounted, label: string) => { const next = rubrique(m, label).nextElementSibling; return next?.matches('button.lc-nav-item__arrow') ? (next as HTMLButtonElement) : null; };
const menus = () => all('[role="menu"]');
const list = (m: Mounted) => m.root.querySelector('lc-nav-list')!;
const inLevel = (m: Mounted) => list(m).classList.contains('lc-nav-list--level');
const back = (m: Mounted) => list(m).querySelector<HTMLButtonElement>('button.lc-nav-list__back');
/** Lignes du niveau affiché : le dernier panneau (cascade) ou le niveau de la liste (niveau par niveau). */
const lines = (m: Mounted) => {
  const last = menus().at(-1);
  return last ? all('.lc-nav-sub-item', last) : all('.lc-nav-list__sub-list .lc-nav-sub-item', list(m));
};
const line = (m: Mounted, label: string) => lines(m).find((l) => text(l).includes(label))!;
const control = (l: HTMLElement) => (l.matches('a, button') ? l : l.querySelector<HTMLElement>('a, button'))!;
const disabled = (l: HTMLElement) => l.matches('[aria-disabled="true"]') || !!l.querySelector('[aria-disabled="true"]');
const open = async (m: Mounted, label = 'Bibliothèque') => { arrow(m, label)!.click(); await settle(m.fixture); };
const press = async (m: Mounted, label: string) => { control(line(m, label)).click(); await settle(m.fixture); };
const isClosed = (m: Mounted) => menus().length === 0 && !inLevel(m);
const labels = (m: Mounted) => lines(m).map((l) => text(l).split('|')[0]);

const forms = [['cascade', true], ['niveau par niveau', false]] as const;

describe('CA-2 : bouton flèche', () => {
  it('CA-2 : en mode flyout, une rubrique (lien ou bouton) avec subItems est suivie de button.lc-nav-item__arrow nommé « Sous-rubriques de … » ; aria-haspopup et aria-expanded en cascade', async () => {
    const m = await mount();
    for (const name of ['Bibliothèque', 'Réglages']) {
      const button = arrow(m, name)!;
      expect(button, name).not.toBeNull();
      expect(button.getAttribute('aria-label') ?? text(button)).toBe(`Sous-rubriques de ${name}`);
    }
    expect(arrow(m, 'Accueil')).toBeNull();
    const button = arrow(m, 'Bibliothèque')!;
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    await settle(m.fixture);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(menus()).toHaveLength(1);
  });
});

describe.each(forms)('CA-7 et CA-11 : actions d\'une ligne, %s', (_name, isWide) => {
  describe.each([[false], [true]])('gabarit : %s', (template) => {
    const title = (id: string, what: string) => `${template ? 'CA-11 (cas de CA-7 avec gabarit)' : id} : ${what}`;
    const go = async (action?: () => void) => { const m = await mount({ wide: isWide, template, action }); await open(m); return m; };

    it(title('CA-7a', 'une ligne avec routerLink est un lien : l\'activer navigue et ferme tout, avec ou sans enfants'), async () => {
      for (const [label, url] of [['Modèles', '/docs/templates'], ['Tous les documents', '/docs/all']]) {
        TestBed.resetTestingModule();
        const m = await go();
        const link = control(line(m, label));
        expect(link.tagName, label).toBe('A');
        link.click();
        await settle(m.fixture);
        expect(m.router.url, label).toBe(url);
        expect(isClosed(m), label).toBe(true);
      }
    });

    it(title('CA-7b', 'une ligne avec action l\'appelle une fois ; cascade : ferme tout ; niveau par niveau : le niveau reste affiché (spec 5.4, CA-15b)'), async () => {
      const action = vi.fn();
      const m = await go(action);
      await press(m, 'Lettres');
      expect(action).toHaveBeenCalledTimes(1);
      if (isWide) expect(isClosed(m)).toBe(true);
      else expect(inLevel(m)).toBe(true);
    });

    it(title('CA-7c', 'une ligne avec seulement des enfants : le clic ouvre son niveau'), async () => {
      const m = await go();
      await press(m, 'Brouillons');
      expect(labels(m)).toEqual(['En cours', 'Relus']);
      if (isWide) expect(menus()).toHaveLength(2);
      else expect(inLevel(m)).toBe(true);
      await press(m, 'Relus');
      expect(labels(m)).toEqual(['Validés']);
    });

    it(title('CA-7d', 'une ligne sans adresse, sans action ni enfants : aria-disabled, le clic ne change ni la page ni les niveaux'), async () => {
      const m = await go();
      const before = [m.router.url, menus().length, inLevel(m), labels(m).join()];
      expect(disabled(line(m, 'Archives'))).toBe(true);
      await press(m, 'Archives');
      expect([m.router.url, menus().length, inLevel(m), labels(m).join()]).toEqual(before);
    });

    if (template) {
      it('CA-11 : le gabarit remplace l\'intérieur de chaque ligne à tous les niveaux et reçoit la sous-rubrique (avec data) et active', async () => {
        const m = await mount({ wide: isWide, template, url: '/docs/templates' });
        await open(m);
        const ls = lines(m);
        expect(ls.length).toBe(5);
        for (const l of ls) expect(all('.qa-tpl', l), text(l)).toHaveLength(1);
        expect(text(line(m, 'Modèles'))).toContain('Modèles|note-modeles');
        expect(line(m, 'Modèles').querySelector('.qa-tpl')!.getAttribute('data-active')).toBe('true');
        expect(line(m, 'Lettres').querySelector('.qa-tpl')!.getAttribute('data-active')).toBe('false');
        await press(m, 'Brouillons');
        await press(m, 'Relus');
        expect(all('.qa-tpl', line(m, 'Validés'))).toHaveLength(1);
      });
    }
  });
});

describe.each(forms)('CA-10a : rendu par défaut, %s', (_name, isWide) => {
  it('CA-10a : une .lc-nav-sub-item par sous-rubrique, dans l\'ordre donné, icône si fournie puis libellé', async () => {
    const m = await mount({ wide: isWide });
    await open(m);
    expect(lines(m).map(text)).toEqual(['Brouillons', 'Tous les documents', 'Modèles', 'Lettres', 'Archives']);
    expect(all('lc-icon', line(m, 'Brouillons')).length).toBeGreaterThanOrEqual(1);
    for (const l of ['Modèles', 'Lettres', 'Archives']) expect(all('lc-icon', line(m, l)), l).toHaveLength(0);
  });
});

describe('CA-12 : page en cours', () => {
  const deep = '/docs/drafts/reviewed/validated';
  const reach = async (m: Mounted) => { await open(m); await press(m, 'Brouillons'); await press(m, 'Relus'); };

  it.each(forms)('CA-12a : la ligne de la page en cours porte aria-current="page" et lc-nav-sub-item--active, elle seule ; %s', async (_n, isWide) => {
    const m = await mount({ wide: isWide, url: deep });
    await open(m);
    await press(m, 'Brouillons');
    await press(m, 'Relus');
    const current = line(m, 'Validés');
    expect(current.classList.contains('lc-nav-sub-item--active')).toBe(true);
    expect(current.getAttribute('aria-current') ?? control(current).getAttribute('aria-current')).toBe('page');
    expect(all('.lc-nav-sub-item--active')).toHaveLength(1);
  });

  it.each(forms)('CA-12d : les ancêtres portent lc-nav-sub-item--ancestor et pas --active ; les autres lignes aucun des deux ; %s', async (_n, isWide) => {
    const m = await mount({ wide: isWide, url: deep });
    await open(m);
    for (const l of ['Brouillons', 'Tous les documents', 'Modèles', 'Lettres', 'Archives']) expect(line(m, l).classList.contains('lc-nav-sub-item--active'), l).toBe(false);
    expect(line(m, 'Brouillons').classList.contains('lc-nav-sub-item--ancestor')).toBe(true);
    for (const l of ['Tous les documents', 'Modèles', 'Lettres', 'Archives']) expect(line(m, l).classList.contains('lc-nav-sub-item--ancestor'), l).toBe(false);
    await press(m, 'Brouillons');
    expect(line(m, 'Relus').classList.contains('lc-nav-sub-item--ancestor')).toBe(true);
    expect(line(m, 'Relus').classList.contains('lc-nav-sub-item--active')).toBe(false);
    expect(line(m, 'En cours').classList.contains('lc-nav-sub-item--ancestor')).toBe(false);
    await press(m, 'Relus');
    expect(line(m, 'Validés').classList.contains('lc-nav-sub-item--ancestor')).toBe(false);
  });

  it('CA-12b (partie DOM) : la rubrique active par un descendant seulement porte lc-nav-item--active et aria-current="true"', async () => {
    const m = await mount({ url: deep });
    const link = rubrique(m, 'Bibliothèque');
    expect(link.classList.contains('lc-nav-item--active')).toBe(true);
    expect(link.getAttribute('aria-current')).toBe('true');
    expect(rubrique(m, 'Accueil').classList.contains('lc-nav-item--active')).toBe(false);
  });

  it('CA-12c : [active]="false" : la rubrique n\'est pas active, quels que soient ses descendants', async () => {
    const m = await mount({ url: deep });
    m.fixture.componentInstance.forcedActive.set(false);
    await settle(m.fixture);
    const link = rubrique(m, 'Bibliothèque');
    expect(link.classList.contains('lc-nav-item--active')).toBe(false);
    expect(link.hasAttribute('aria-current')).toBe(false);
    await reach(m);
    expect(link.classList.contains('lc-nav-item--active')).toBe(false);
  });
});

describe('CA-13c : menu réduit', () => {
  it('CA-13c : une rubrique à sous-rubriques n\'a pas d\'attribut title ; une rubrique sans sous-rubrique garde le sien', async () => {
    const m = await mount({ collapsed: true });
    expect(rubrique(m, 'Bibliothèque').hasAttribute('title')).toBe(false);
    expect(rubrique(m, 'Réglages').hasAttribute('title')).toBe(false);
    expect(rubrique(m, 'Accueil').getAttribute('title')).toBe('Accueil');
  });
});

describe('CA-14a, CA-15 : niveau par niveau (fenêtre étroite)', () => {
  it('CA-14a : activer la flèche ne crée aucun [role="menu"] ; lc-nav-list--level, ligne de retour nommée et focalisée, lignes dans ul.lc-nav-list__sub-list', async () => {
    const m = await mount({ wide: false });
    await open(m);
    expect(menus()).toHaveLength(0);
    expect(inLevel(m)).toBe(true);
    const b = back(m)!;
    expect(text(b)).toContain('Bibliothèque');
    expect(b.getAttribute('aria-label')).toBe('Bibliothèque, retour au niveau précédent');
    expect(document.activeElement).toBe(b);
    expect(all('ul.lc-nav-list__sub-list > * .lc-nav-sub-item, ul.lc-nav-list__sub-list > .lc-nav-sub-item', list(m)).map(text)).toEqual(['Brouillons', 'Tous les documents', 'Modèles', 'Lettres', 'Archives']);
  });

  it('CA-15a : entrer deux fois puis revenir deux fois rend les rubriques ; à chaque retour le focus est sur l\'élément qui avait ouvert le niveau', async () => {
    const m = await mount({ wide: false });
    await open(m);
    await press(m, 'Brouillons');
    expect(text(back(m)!)).toContain('Brouillons');
    expect(document.activeElement).toBe(back(m));
    back(m)!.click();
    await settle(m.fixture);
    expect(text(back(m)!)).toContain('Bibliothèque');
    expect(document.activeElement).toBe(control(line(m, 'Brouillons')));
    back(m)!.click();
    await settle(m.fixture);
    expect(inLevel(m)).toBe(false);
    expect(list(m).querySelector('.lc-nav-list__level')).toBeNull();
    expect(document.activeElement).toBe(arrow(m, 'Bibliothèque'));
  });

  it('CA-15b : lien + button.lc-nav-sub-item__enter pour adresse et enfants ; bouton pour enfants seuls ; action appelée une fois ; ligne vide aria-disabled', async () => {
    const action = vi.fn();
    const m = await mount({ wide: false, action });
    await open(m);
    const link = control(line(m, 'Tous les documents'));
    expect(link.tagName).toBe('A');
    expect(link.nextElementSibling?.matches('button.lc-nav-sub-item__enter')).toBe(true);
    expect(control(line(m, 'Brouillons')).tagName).toBe('BUTTON');
    expect(disabled(line(m, 'Archives'))).toBe(true);
    await press(m, 'Lettres');
    expect(action).toHaveBeenCalledTimes(1);
    expect(inLevel(m)).toBe(true); // une action ne change pas de page : le niveau reste affiché
    link.nextElementSibling!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle(m.fixture);
    expect(labels(m)).toEqual(['Récents']);
  });

  it('CA-15c : après une navigation, la pile est vide et les rubriques sont affichées', async () => {
    const m = await mount({ wide: false });
    await open(m);
    await press(m, 'Modèles');
    expect(m.router.url).toBe('/docs/templates');
    expect(inLevel(m)).toBe(false);
    expect(list(m).querySelector('.lc-nav-list__level')).toBeNull();
    expect(rubrique(m, 'Bibliothèque')).toBeTruthy();
  });
});

describe('CA-16 : douze niveaux (niveau par niveau)', () => {
  it('CA-16 : on atteint le douzième en ouvrant un niveau après l\'autre, son libellé est affiché, sans erreur console', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const m = await mount({ wide: false, subs: chain(12) });
    await open(m);
    for (let i = 1; i < 12; i++) await press(m, `Niveau ${i}`);
    expect(labels(m)).toEqual(['Niveau 12']);
    expect(error).not.toHaveBeenCalled();
  });
});

describe('CA-17a : changement de forme', () => {
  it('CA-17a : seuil de 1 024 px franchi dans un sens puis dans l\'autre : panneaux fermés et pile vide', async () => {
    const m = await mount({ wide: true });
    await open(m);
    expect(menus()).toHaveLength(1);
    wide = false;
    listeners.forEach((l) => l({ matches: false, media: '(min-width: 1024px)' }));
    await settle(m.fixture);
    expect(isClosed(m)).toBe(true);
    await open(m);
    expect(inLevel(m)).toBe(true);
    wide = true;
    listeners.forEach((l) => l({ matches: true, media: '(min-width: 1024px)' }));
    await settle(m.fixture);
    expect(isClosed(m)).toBe(true);
    expect(list(m).querySelector('.lc-nav-list__level')).toBeNull();
  });
});

describe.each(forms)('CA-20 : sous-rubriques vidées, %s', (_name, isWide) => {
  it('CA-20 : zéro panneau, pile vide, plus de bouton flèche', async () => {
    const m = await mount({ wide: isWide });
    await open(m);
    expect(isClosed(m)).toBe(false);
    m.fixture.componentInstance.subs.set([]);
    await settle(m.fixture);
    expect(isClosed(m)).toBe(true);
    expect(arrow(m, 'Bibliothèque')).toBeNull();
    expect(arrow(m, 'Réglages')).toBeNull();
  });
});

describe('CA-23 : avertissements en développement', () => {
  it('CA-23 : routerLink et action sur une même sous-rubrique avertissent une fois et la ligne est un lien', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const action = vi.fn();
    const m = await mount({ subs: [{ label: 'Double', routerLink: '/docs/double', action }] });
    await open(m);
    expect(warn).toHaveBeenCalledTimes(1);
    const link = control(line(m, 'Double'));
    expect(link.tagName).toBe('A');
    link.click();
    await settle(m.fixture);
    expect(m.router.url).toBe('/docs/double');
    expect(action).not.toHaveBeenCalled();
  });

  it('CA-23 : un a[lcNavItem] avec subItems et sans routerLink, en mode flyout, avertit', async () => {
    stubMedia(true);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NoLinkHost);
    await settle(fixture);
    expect(warn).toHaveBeenCalled();
  });

  it('CA-23 : children: [] ne donne ni flèche ni panneau', async () => {
    const m = await mount({ subs: [{ label: 'Vide', children: [] }] });
    expect(arrow(m, 'Bibliothèque')).not.toBeNull(); // la rubrique a une sous-rubrique : « Vide », sans enfant
    await open(m);
    expect(menus()).toHaveLength(1);
    const empty = line(m, 'Vide');
    expect(empty.querySelector('.lc-nav-sub-item__arrow')).toBeNull();
    await press(m, 'Vide');
    expect(menus()).toHaveLength(1);
    TestBed.resetTestingModule();
    const none = await mount({ subs: [] });
    expect(arrow(none, 'Bibliothèque')).toBeNull();
    expect(menus()).toHaveLength(0);
  });
});

describe('CA-10c (partie DOM) : flèche d\'une ligne à enfants', () => {
  it('CA-10c : .lc-nav-sub-item__arrow est l\'icône chevron-right du kit ; absente d\'une ligne sans enfants', async () => {
    const m = await mount();
    const ref = TestBed.createComponent(ChevronHost);
    await settle(ref);
    const chevron = ref.nativeElement.querySelector('svg').innerHTML;
    await open(m);
    for (const l of ['Brouillons', 'Tous les documents']) expect(line(m, l).querySelector('.lc-nav-sub-item__arrow svg')!.innerHTML, l).toBe(chevron);
    expect(line(m, 'Modèles').querySelector('.lc-nav-sub-item__arrow')).toBeNull();
  });
});

import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as kit from '../../public-api';

// Acceptation de lcTruncateGroup (docs/specs/2026-12-textes-longs-et-alignement.md, 5.5) : CA-1, CA-2, CA-3, CA-4, CA-17, CA-19 pour un texte dans un groupe, écrite avant le code : rouge attendu.
// Contrat : `LcTruncateGroupDirective` (`[lcTruncateGroup]`, sans entrée) exportée de public-api (@internal) ; ses textes portent seulement la classe `lc-truncate` ;
// `lcTruncate` pose `data-lc-truncate-own` sur son hôte. Géométrie et vitesse réelles : tools/qa/storybook-browser.mjs perf.
// Décorateur appelé à l'exécution : la directive n'existe pas encore, une importation statique empêcherait de compiler les autres tests.
const Group = (kit as unknown as Record<string, unknown>)['LcTruncateGroupDirective'];

const TEXT = 'Assemblée générale extraordinaire de la copropriété Les Tilleuls';
interface Row { id: number; a: string; b: string }

function makeHost(template: string) {
  class Host {
    readonly rows = signal<Row[]>([{ id: 1, a: `${TEXT} 1`, b: `${TEXT} 1b` }, { id: 2, a: `${TEXT} 2`, b: `${TEXT} 2b` }]);
    readonly track = (r: Row) => r.id;
  }
  Component({ imports: [Group as never, kit.LcTruncateDirective], template })(Host);
  return Host;
}
// Deux lignes sans zone (le texte est sa propre zone), un tableau dans une zone extérieure au groupe.
const TABLE = `<div data-lc-truncate-zone id="outer"><table lcTruncateGroup id="g"><tbody>
  @for (r of rows(); track track(r)) { <tr [id]="'r' + r.id" data-lc-truncate-zone><td><span class="lc-truncate" [id]="'a' + r.id">{{ r.a }}</span></td><td><span class="lc-truncate" [id]="'b' + r.id">{{ r.b }}</span></td></tr> }
  <tr id="free"><td><span class="lc-truncate" id="f">${TEXT}</span></td><td><span class="lc-truncate" id="g2" title="titre de l'application">${TEXT}</span></td></tr>
</tbody></table></div>`;

class FakeObserver {
  static created: string[] = [];
  static io: FakeObserver[] = [];
  observed: Element[] = [];
  constructor(public cb: (entries: unknown[]) => void, private kind = 'ResizeObserver') { FakeObserver.created.push(kind); }
  observe(el: Element) { this.observed.push(el); }
  unobserve(el: Element) { this.observed = this.observed.filter((e) => e !== el); }
  disconnect() { this.observed = []; }
}
class FakeIntersection extends FakeObserver { constructor(cb: (entries: unknown[]) => void) { super(cb, 'IntersectionObserver'); FakeObserver.io.push(this); } }
class FakeResize extends FakeObserver { constructor(cb: (entries: unknown[]) => void) { super(cb, 'ResizeObserver'); } }

const played: { el: Element; keyframes: Keyframe[]; cancelled: boolean }[] = [];
function env(options: { fine: boolean; reduced: boolean; scroll?: number; client?: number }) {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => options.scroll ?? 180);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => options.client ?? 100);
  Object.defineProperty(window, 'matchMedia', {
    configurable: true, writable: true,
    value: vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? options.reduced : query === '(hover: hover) and (pointer: fine)' ? options.fine : query === '(hover: none)' ? !options.fine : false,
      addEventListener() {}, removeEventListener() {},
    })),
  });
}

describe('lcTruncateGroup : acceptation 5.5', () => {
  beforeEach(() => {
    FakeObserver.created = []; FakeObserver.io = []; played.length = 0;
    vi.stubGlobal('ResizeObserver', FakeResize);
    vi.stubGlobal('IntersectionObserver', FakeIntersection);
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true, writable: true,
      value(this: Element, keyframes: Keyframe[]) { const a = { el: this, keyframes, cancelled: false, cancel() { a.cancelled = true; }, onfinish: null }; played.push(a); return a; },
    });
  });
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    delete (window as { matchMedia?: unknown }).matchMedia;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function setup(template = TABLE) {
    expect(Group, 'LcTruncateGroupDirective doit être exportée de public-api').toBeDefined();
    const fixture = TestBed.createComponent(makeHost(template));
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const over = (el: Element, from: Element | null = null) => el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: from }));
    const out = (el: Element, to: Element | null = null) => el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: to }));
    const focusIn = (el: Element) => el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    const focusOut = (el: Element, to: Element | null = null) => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to }));
    const live = () => played.filter((p) => !p.cancelled).map((p) => p.el.id);
    return { fixture, root, $, over, out, focusIn, focusOut, live };
  }

  describe('ordinateur (pointeur fin)', () => {
    beforeEach(() => env({ fine: true, reduced: false }));

    it('CA-1 le survol d\'un texte fait défiler tous les textes de sa zone (la ligne), de 0 au débordement', async () => {
      const { $, over, live } = await setup();
      over($('a1'));
      expect(live().sort()).toEqual(['a1', 'b1']);
      expect(-parseFloat(String(played[0].keyframes.at(-2)!['textIndent']))).toBe(80);
    });

    it('CA-1 la sortie de la zone arrête le défilement', async () => {
      const { $, over, out, live } = await setup();
      over($('a1'));
      out($('a1'), document.body);
      expect(live()).toEqual([]);
    });

    it('CA-1 passer d\'un enfant à l\'autre de la zone (relatedTarget dans la zone) ne relance rien et n\'arrête rien', async () => {
      const { $, over, out, live } = await setup();
      over($('a1'));
      const started = played.length;
      out($('a1'), $('b1'));
      over($('b1'), $('a1'));
      expect(played.length).toBe(started);
      expect(live().sort()).toEqual(['a1', 'b1']);
    });

    it('CA-1 le focus d\'un élément de la zone fait défiler, la sortie du focus arrête', async () => {
      const { $, focusIn, focusOut, live } = await setup();
      focusIn($('a1'));
      expect(live().sort()).toEqual(['a1', 'b1']);
      focusOut($('a1'), null);
      expect(live()).toEqual([]);
    });

    it('CA-4 la zone est le [data-lc-truncate-zone] le plus proche contenu dans le groupe : la zone extérieure ne fait pas tout défiler', async () => {
      const { $, over, live } = await setup();
      over($('f'));
      expect(live()).toEqual(['f']);
    });

    it('CA-1 un événement hors de tout texte .lc-truncate ne fait rien', async () => {
      const { root, over, live } = await setup();
      over(root.querySelector('#free td')!);
      over(root.querySelector('#outer')!);
      expect(live()).toEqual([]);
    });

    it('CA-1 un texte qui tient ne bouge pas', async () => {
      env({ fine: true, reduced: false, scroll: 100, client: 100 });
      const { $, over, live } = await setup();
      over($('a1'));
      expect(live()).toEqual([]);
    });

    it('CA-1 le tri (lignes recréées) : le survol d\'un nouveau texte fonctionne sans autre branchement', async () => {
      const { fixture, $, over, live } = await setup();
      fixture.componentInstance.rows.set([{ id: 7, a: `${TEXT} 7`, b: `${TEXT} 7b` }]);
      await fixture.whenStable();
      over($('a7'));
      expect(live().sort()).toEqual(['a7', 'b7']);
    });

    it('CA-17 détruit, le groupe ne réagit plus', async () => {
      const { fixture, $, over, live } = await setup();
      const a = $('a1');
      const table = $('g');
      fixture.destroy();
      over(a);
      table.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      expect(live()).toEqual([]);
    });

    it('un lcTruncate dans un groupe (data-lc-truncate-own) ne lance qu\'une animation, le groupe l\'ignore', async () => {
      const tpl = `<table lcTruncateGroup><tbody><tr id="z" data-lc-truncate-zone><td><span lcTruncate id="own">${TEXT}</span></td></tr></tbody></table>`;
      const { $, over } = await setup(tpl);
      expect($('own').hasAttribute('data-lc-truncate-own')).toBe(true);
      $('z').dispatchEvent(new MouseEvent('mouseenter'));
      over($('own'));
      expect(played.filter((p) => p.el.id === 'own')).toHaveLength(1);
    });
  });

  describe('mouvement réduit sur ordinateur', () => {
    beforeEach(() => env({ fine: true, reduced: true }));

    it('CA-3 aucun mouvement ; chaque texte débordant de la zone porte title = texte entier tant que la zone est survolée', async () => {
      const { $, over, out } = await setup();
      over($('a1'));
      expect(played).toHaveLength(0);
      expect($('a1').getAttribute('title')).toBe(`${TEXT} 1`);
      expect($('b1').getAttribute('title')).toBe(`${TEXT} 1b`);
      out($('a1'), document.body);
      expect($('a1').hasAttribute('title')).toBe(false);
      expect($('b1').hasAttribute('title')).toBe(false);
    });

    it('CA-3 un title posé par l\'application n\'est jamais modifié ni retiré', async () => {
      const { $, over, out } = await setup();
      over($('g2'));
      expect($('g2').getAttribute('title')).toBe('titre de l\'application');
      out($('g2'), document.body);
      expect($('g2').getAttribute('title')).toBe('titre de l\'application');
    });

    it('CA-3 un texte qui tient n\'a pas de title', async () => {
      env({ fine: true, reduced: true, scroll: 100, client: 100 });
      const { $, over } = await setup();
      over($('a1'));
      expect($('a1').hasAttribute('title')).toBe(false);
    });
  });

  describe('tactile (sans survol)', () => {
    // Jeton posé comme le fait la feuille du kit : le test ne dépend pas du défaut d'un jeton absent.
    beforeEach(() => { env({ fine: false, reduced: false }); document.documentElement.style.setProperty('--lc-truncate-trigger', 'auto'); });
    afterEach(() => document.documentElement.style.removeProperty('--lc-truncate-trigger'));
    const enter = (io: FakeObserver, el: Element, isIntersecting = true) => io.cb([{ target: el, isIntersecting }]);

    it('CA-16 au plus 2 observateurs par groupe (un IntersectionObserver, un MutationObserver), quel que soit le nombre de textes', async () => {
      const mutation = vi.fn();
      const Real = globalThis.MutationObserver;
      vi.stubGlobal('MutationObserver', class extends Real { constructor(cb: MutationCallback) { super(cb); mutation(); } });
      await setup();
      expect(FakeObserver.created.filter((k) => k === 'IntersectionObserver')).toHaveLength(1);
      expect(FakeObserver.created.filter((k) => k === 'ResizeObserver')).toHaveLength(0);
      expect(mutation).toHaveBeenCalledTimes(1);
    });

    it('CA-2 un texte qui entre à l\'écran et déborde fait un seul passage ; un nouveau rappel ne le rejoue pas', async () => {
      const { $ } = await setup();
      const [io] = FakeObserver.io;
      enter(io, $('a1'));
      expect(played.filter((p) => p.el.id === 'a1')).toHaveLength(1);
      enter(io, $('a1'));
      expect(played.filter((p) => p.el.id === 'a1')).toHaveLength(1);
    });

    it('CA-2 sorti de l\'écran puis ramené, il refait une passe', async () => {
      const { $ } = await setup();
      const [io] = FakeObserver.io;
      enter(io, $('a1'));
      enter(io, $('a1'), false);
      enter(io, $('a1'));
      expect(played.filter((p) => p.el.id === 'a1')).toHaveLength(2);
    });

    it('CA-2 après un tri (lignes déplacées ou recréées par @for) : les nouveaux textes sont observés, les anciens ne rejouent pas', async () => {
      const { fixture, $ } = await setup();
      const [io] = FakeObserver.io;
      const old = $('a1');
      enter(io, old);
      fixture.componentInstance.rows.set([{ id: 2, a: `${TEXT} 2`, b: `${TEXT} 2b` }, { id: 1, a: `${TEXT} 1`, b: `${TEXT} 1b` }, { id: 9, a: `${TEXT} 9`, b: `${TEXT} 9b` }]);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      expect(io.observed, 'le texte recréé est observé').toContain($('a9'));
      enter(io, old); // rappel initial d'un texte re-observé : pas de sortie de l'écran entre-temps
      expect(played.filter((p) => p.el.id === 'a1')).toHaveLength(1);
      enter(io, $('a9'));
      expect(played.filter((p) => p.el.id === 'a9')).toHaveLength(1);
    });

    it('CA-2 une ligne retirée n\'est plus observée', async () => {
      const { fixture, $ } = await setup();
      const [io] = FakeObserver.io;
      const gone = $('a2');
      fixture.componentInstance.rows.set([{ id: 1, a: `${TEXT} 1`, b: `${TEXT} 1b` }]);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      expect(io.observed).not.toContain(gone);
    });

    it('CA-2 le survol n\'écoute plus : aucun défilement au survol sans pointeur fin', async () => {
      const { $, over } = await setup();
      over($('a1'));
      expect(played).toHaveLength(0);
    });

    it('CA-17 détruit, le groupe déconnecte ses observateurs', async () => {
      const { fixture } = await setup();
      const spy = vi.spyOn(FakeObserver.io[0], 'disconnect');
      fixture.destroy();
      expect(spy).toHaveBeenCalled();
    });
  });

  // 5.5, écart du 2026-12-12 : sans survol, l'observateur suit l'élément marqué `data-lc-truncate-item`, pas ses textes.
  describe('tactile : élément répété (data-lc-truncate-item)', () => {
    beforeEach(() => { env({ fine: false, reduced: false }); document.documentElement.style.setProperty('--lc-truncate-trigger', 'auto'); });
    afterEach(() => document.documentElement.style.removeProperty('--lc-truncate-trigger'));
    const ITEMS = `<table lcTruncateGroup id="g"><tbody>
      @for (r of rows(); track track(r)) { <tr data-lc-truncate-item [id]="'r' + r.id"><td><span class="lc-truncate" [id]="'a' + r.id">{{ r.a }}</span></td><td><span class="lc-truncate" [id]="'b' + r.id">{{ r.b }}</span></td></tr> }
    </tbody></table>`;
    const enter = (io: FakeObserver, el: Element, isIntersecting = true) => io.cb([{ target: el, isIntersecting }]);
    const row = (id: number): Row => ({ id, a: `${TEXT} ${id}`, b: `${TEXT} ${id}b` });
    const flush = async (fixture: { whenStable(): Promise<unknown> }) => { await fixture.whenStable(); await new Promise((resolve) => setTimeout(resolve)); };

    it('CA-2 l\'élément marqué est observé, pas ses textes', async () => {
      const { $ } = await setup(ITEMS);
      const [io] = FakeObserver.io;
      expect(new Set(io.observed), 'un IntersectionObserver ignore une cible déjà observée').toEqual(new Set([$('r1'), $('r2')]));
    });

    it('CA-2 l\'entrée de l\'élément à l\'écran fait un passage de chacun de ses textes qui débordent, un seul tant qu\'il reste à l\'écran', async () => {
      const { $, live } = await setup(ITEMS);
      const [io] = FakeObserver.io;
      enter(io, $('r1'));
      expect(live().sort()).toEqual(['a1', 'b1']);
      enter(io, $('r1'));
      expect(played).toHaveLength(2);
    });

    it('CA-2 un texte qui tient ne défile pas, ses voisins oui', async () => {
      const { $, live } = await setup(ITEMS);
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) { return this.id === 'b1' ? 100 : 180; });
      enter(FakeObserver.io[0], $('r1'));
      expect(live()).toEqual(['a1']);
    });

    it('CA-2 la sortie de l\'élément remet « joué » à zéro : il refait un passage en rentrant', async () => {
      const { $, live } = await setup(ITEMS);
      const [io] = FakeObserver.io;
      enter(io, $('r1'));
      enter(io, $('r1'), false);
      expect(live(), 'la sortie arrête les textes').toEqual([]);
      enter(io, $('r1'));
      expect(played).toHaveLength(4);
      expect(live().sort()).toEqual(['a1', 'b1']);
    });

    it('CA-2 un élément ajouté est observé', async () => {
      const { fixture, $ } = await setup(ITEMS);
      fixture.componentInstance.rows.set([row(1), row(2), row(3)]);
      await flush(fixture);
      expect(FakeObserver.io[0].observed).toContain($('r3'));
      expect(FakeObserver.io[0].observed).not.toContain($('a3'));
    });

    it('CA-2 un élément retiré est lâché', async () => {
      const { fixture, $ } = await setup(ITEMS);
      const gone = $('r2');
      fixture.componentInstance.rows.set([row(1)]);
      await flush(fixture);
      expect(FakeObserver.io[0].observed).not.toContain(gone);
      expect(FakeObserver.io[0].observed).toContain($('r1'));
    });
  });

  // 5.5, écart du 2026-12-12 (d4b50bb, décision 12) : sans survol, une entrée à l'écran pendant un défilement attend l'arrêt, d'une durée `--lc-sys-duration-fast`.
  describe('tactile : attente de l\'arrêt du défilement', () => {
    const ITEMS = `<table lcTruncateGroup id="g"><tbody>
      @for (r of rows(); track track(r)) { <tr data-lc-truncate-item [id]="'r' + r.id"><td><span class="lc-truncate" [id]="'a' + r.id">{{ r.a }}</span></td></tr> }
    </tbody></table>`;
    const root = document.documentElement.style;
    const scroll = () => document.dispatchEvent(new Event('scroll'));
    const enter = (io: FakeObserver, el: Element) => io.cb([{ target: el, isIntersecting: true }]);
    beforeEach(() => { env({ fine: false, reduced: false }); root.setProperty('--lc-truncate-trigger', 'auto'); root.setProperty('--lc-sys-duration-fast', '100ms'); });
    afterEach(() => { vi.useRealTimers(); root.removeProperty('--lc-truncate-trigger'); root.removeProperty('--lc-sys-duration-fast'); });
    const ready = async () => { const r = await setup(ITEMS); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); return r; };

    it('CA-2 une entrée à l\'écran pendant un défilement ne lance rien tant que le défilement continue', async () => {
      const { $, live } = await ready();
      scroll();
      enter(FakeObserver.io[0], $('r1'));
      expect(played).toHaveLength(0);
      for (let i = 0; i < 5; i += 1) { vi.advanceTimersByTime(60); scroll(); } // défilement continu : jamais 100 ms de calme
      expect(live()).toEqual([]);
    });

    it('CA-2 le passage part après l\'arrêt, une fois --lc-sys-duration-fast écoulée', async () => {
      const { $, live } = await ready();
      scroll();
      enter(FakeObserver.io[0], $('r1'));
      vi.advanceTimersByTime(99);
      expect(live(), '99 ms après le dernier défilement : rien').toEqual([]);
      vi.advanceTimersByTime(1);
      expect(live()).toEqual(['a1']);
    });

    it('CA-2 jeton absent : départ immédiat, même pendant un défilement', async () => {
      root.removeProperty('--lc-sys-duration-fast');
      const { $, live } = await ready();
      scroll();
      enter(FakeObserver.io[0], $('r1'));
      expect(live()).toEqual(['a1']);
    });

    it('CA-2 jeton nul (0ms) : départ immédiat, même pendant un défilement', async () => {
      root.setProperty('--lc-sys-duration-fast', '0ms');
      const { $, live } = await ready();
      scroll();
      enter(FakeObserver.io[0], $('r1'));
      expect(live()).toEqual(['a1']);
    });

    it('CA-2 sans défilement récent : départ immédiat', async () => {
      const { $, live } = await ready();
      enter(FakeObserver.io[0], $('r1'));
      expect(live()).toEqual(['a1']);
      vi.advanceTimersByTime(1000);
      scroll();
      vi.advanceTimersByTime(100); // le dernier défilement date de 100 ms : calme
      enter(FakeObserver.io[0], $('r2'));
      expect(live().sort()).toEqual(['a1', 'a2']);
    });

    it('CA-2 un élément entré pendant un défilement puis sorti avant l\'arrêt : aucun passage, il n\'est plus noté', async () => {
      const { $, live } = await ready();
      const io = FakeObserver.io[0];
      scroll();
      enter(io, $('r1'));
      io.cb([{ target: $('r1'), isIntersecting: false }]);
      vi.advanceTimersByTime(500);
      expect(played).toHaveLength(0);
      // Plus noté : un défilement ultérieur de l'élément voisin ne le fait pas partir.
      scroll();
      enter(io, $('r2'));
      vi.advanceTimersByTime(100);
      expect(live()).toEqual(['a2']);
    });

    it('CA-17 un seul écouteur scroll passif par groupe, retiré à la destruction', async () => {
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      const { fixture } = await setup(ITEMS);
      const added = add.mock.calls.filter(([type]) => type === 'scroll');
      expect(added).toHaveLength(1);
      expect(added[0][2]).toMatchObject({ passive: true });
      expect(remove.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(0);
      fixture.destroy();
      expect(remove.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(1);
      expect(remove.mock.calls.find(([type]) => type === 'scroll')![1]).toBe(added[0][1]);
    });
  });

  describe('tactile et mouvement réduit', () => {
    beforeEach(() => { env({ fine: false, reduced: true }); document.documentElement.style.setProperty('--lc-truncate-trigger', 'auto'); });
    afterEach(() => document.documentElement.style.removeProperty('--lc-truncate-trigger'));

    it('CA-19 aucun mouvement : un texte qui entre à l\'écran ne défile pas (la règle CSS le fait passer à la ligne)', async () => {
      const { $ } = await setup();
      FakeObserver.io[0]?.cb([{ target: $('a1'), isIntersecting: true }]);
      expect(played).toHaveLength(0);
      expect($('a1').hasAttribute('title')).toBe(false);
    });
  });
});

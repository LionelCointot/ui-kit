// CA-5b (spec 2026-12-cadre-menu-en-place) : la classe `lc-shell__nav--sticky` est posée sur le `nav` quand `navSticky` est vrai et que le menu est sur le côté ; absente en tiroir et avec `navMode="none"`.
// L'entrée est posée par `setInput` : avant le code, le test échoue sur l'entrée inconnue (NG0303) au lieu d'empêcher la compilation de toute la suite.
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { LcAppShellComponent } from './app-shell.component';

type NavMode = 'auto' | 'side' | 'drawer' | 'none';
const STICKY = 'lc-shell__nav--sticky';

async function setup(inputs: Record<string, unknown>, wide = true) {
  const wide$ = new BehaviorSubject<BreakpointState>({ matches: wide, breakpoints: {} });
  TestBed.configureTestingModule({ providers: [{ provide: BreakpointObserver, useValue: { observe: () => wide$ } }] });
  const fixture = TestBed.createComponent(LcAppShellComponent);
  const set = async (values: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(values)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  };
  await set(inputs);
  const nav = () => (fixture.nativeElement as HTMLElement).querySelector('nav');
  return { set, nav, wide$ };
}

describe('lc-app-shell : navSticky pose la classe du menu en place (CA-5b)', () => {
  it('CA-5b : sans l\'entrée, pas de classe', async () => {
    const { nav } = await setup({});
    expect(nav()!.classList).not.toContain(STICKY);
  });

  it('CA-5b : navSticky faux, pas de classe', async () => {
    const { nav } = await setup({ navSticky: false });
    expect(nav()!.classList).not.toContain(STICKY);
  });

  it.each<NavMode>(['auto', 'side'])('CA-5b : navSticky vrai, navMode "%s" large : classe présente', async (navMode) => {
    const { nav } = await setup({ navMode, navSticky: true });
    expect(nav()!.classList).toContain(STICKY);
  });

  it('CA-5b : navSticky vrai et menu réduit : classe présente', async () => {
    const { nav } = await setup({ navSticky: true, navCollapsed: true });
    expect(nav()!.classList).toContain(STICKY);
  });

  it('CA-5b : navSticky vrai, navMode "side" sur fenêtre étroite : classe présente (le mode force le côté)', async () => {
    const { nav } = await setup({ navMode: 'side', navSticky: true }, false);
    expect(nav()!.classList).toContain(STICKY);
  });

  it('CA-5b : navSticky vrai, navMode "drawer" : classe absente, tiroir fermé comme ouvert', async () => {
    const { nav, set } = await setup({ navMode: 'drawer', navSticky: true });
    expect(nav()!.classList).not.toContain(STICKY);
    await set({ navOpen: true });
    expect(nav()!.classList).not.toContain(STICKY);
  });

  it('CA-5b : navSticky vrai, navMode "auto" sur fenêtre étroite (tiroir) : classe absente ; elle revient en large', async () => {
    const { nav, set, wide$ } = await setup({ navSticky: true }, false);
    expect(nav()!.classList).not.toContain(STICKY);
    wide$.next({ matches: true, breakpoints: {} });
    await set({});
    expect(nav()!.classList).toContain(STICKY);
  });

  it('CA-5b : navSticky vrai, navMode "none" : pas de nav du tout', async () => {
    const { nav } = await setup({ navMode: 'none', navSticky: true });
    expect(nav()).toBeNull();
  });

  it('CA-5b : navSticky change à chaud, la classe suit', async () => {
    const { nav, set } = await setup({ navSticky: true });
    expect(nav()!.classList).toContain(STICKY);
    await set({ navSticky: false });
    expect(nav()!.classList).not.toContain(STICKY);
    await set({ navSticky: true });
    expect(nav()!.classList).toContain(STICKY);
  });

  it('CA-5b : l\'entrée accepte l\'attribut sans valeur (booléen)', async () => {
    const { nav } = await setup({ navSticky: '' });
    expect(nav()!.classList).toContain(STICKY);
  });
});

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcShellSearchComponent } from './shell-search.component';

@Component({
  imports: [LcShellSearchComponent],
  template: `<lc-shell-search [(open)]="open"><input type="search" /></lc-shell-search>`,
})
class HostComponent {
  readonly open = signal(false);
}

describe('LcShellSearchComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  const toggle = () => el.querySelector<HTMLButtonElement>('.lc-shell-search__toggle')!;
  const cancel = () => el.querySelector<HTMLButtonElement>('.lc-shell-search__cancel');
  const input = () => el.querySelector<HTMLInputElement>('input')!;
  /** Le focus est donné une image après le rendu (en « réduire les animations », le champ n'est pas encore focalisable avant). */
  const frame = async () => { fixture.detectChanges(); await fixture.whenStable(); await new Promise((resolve) => requestAnimationFrame(resolve)); };

  beforeEach(() => {
    // La loupe n'existe que sous 768 px (CSS) : on reproduit cette règle, sinon le navigateur de test refuse de lui donner le focus.
    const style = document.createElement('style');
    style.className = 'qa-phone';
    style.textContent = '.lc-shell-search__toggle { display: inline-flex !important; }';
    document.head.append(style);
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => document.head.querySelectorAll('.qa-phone').forEach((style) => style.remove()));

  it('la loupe est un bouton nommé « Rechercher » ; replié par défaut', () => {
    expect(toggle().getAttribute('aria-label')).toBe('Rechercher');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('lc-shell-search')!.classList).not.toContain('lc-shell-search--open');
  });

  it('un appui sur la loupe ouvre (événement `openChange`) et donne le focus au champ projeté', async () => {
    toggle().click();
    await frame();
    expect(fixture.componentInstance.open()).toBe(true);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('lc-shell-search')!.classList).toContain('lc-shell-search--open');
    expect(document.activeElement).toBe(input());
  });

  it('Annuler et Échap ferment, vident le champ (événement `input` compris) et rendent le focus à la loupe', async () => {
    for (const close of [() => cancel()!.click(), () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))]) {
      toggle().click();
      await frame();
      input().value = 'fuite';
      const seen: string[] = [];
      input().addEventListener('input', () => seen.push(input().value));
      close();
      await frame();
      expect(fixture.componentInstance.open()).toBe(false);
      expect(input().value).toBe('');
      expect(seen).toEqual(['']);
      expect(document.activeElement).toBe(toggle());
    }
  });

  it('Échap ne fait rien tant que la recherche est repliée (le champ garde sa valeur)', async () => {
    input().value = 'fuite';
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frame();
    expect(input().value).toBe('fuite');
  });

  it('ouvert de l\'extérieur (`open` à true) : même chemin que la loupe, mesure d\'origine et focus dans le champ ; fermé de l\'extérieur : vidé, focus à la loupe', async () => {
    fixture.componentInstance.open.set(true);
    await frame();
    const field = el.querySelector<HTMLElement>('.lc-shell-search__field')!;
    expect(field.style.getPropertyValue('--lc-shell-search-origin')).toMatch(/^-?\d+(\.\d+)?px$/);
    expect(document.activeElement).toBe(input());
    input().value = 'fuite';
    fixture.componentInstance.open.set(false);
    await frame();
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(toggle());
  });

  it('la mesure d\'origine est le centre de la loupe, depuis le bord gauche du champ', async () => {
    toggle().click();
    await frame();
    const reach = toggle().getBoundingClientRect();
    const field = el.querySelector<HTMLElement>('.lc-shell-search__field')!;
    const expected = reach.left + reach.width / 2 - field.getBoundingClientRect().left;
    expect(parseFloat(field.style.getPropertyValue('--lc-shell-search-origin'))).toBeCloseTo(expected, 1);
  });

  it('Échap qui ferme n\'est pas propagé ; replié, il l\'est', async () => {
    const seen: boolean[] = [];
    const press = () => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); input().dispatchEvent(event); };
    el.addEventListener('keydown', () => seen.push(true));
    press();
    expect(seen.length).toBe(1);
    toggle().click();
    await frame();
    press();
    expect(seen.length).toBe(1);
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('les libellés viennent de LC_LABELS : « Annuler » est toujours là', () => {
    expect(cancel()!.textContent!.trim()).toBe('Annuler');
  });
});

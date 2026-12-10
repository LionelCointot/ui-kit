import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcShellSearchComponent } from './shell-search.component';

@Component({
  imports: [LcShellSearchComponent],
  template: `<lc-shell-search [(open)]="open" [cancel]="cancel()" [label]="label()"><input type="search" /></lc-shell-search>`,
})
class HostComponent {
  readonly open = signal(false);
  readonly cancel = signal<boolean | string>(true);
  readonly label = signal<string | undefined>(undefined);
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

  it('`cancel` : libellé du kit par défaut, texte donné, ou aucun bouton', () => {
    expect(cancel()!.textContent!.trim()).toBe('Annuler');
    fixture.componentInstance.cancel.set('Fermer');
    fixture.detectChanges();
    expect(cancel()!.textContent!.trim()).toBe('Fermer');
    fixture.componentInstance.cancel.set(false);
    fixture.detectChanges();
    expect(cancel()).toBeNull();
  });

  it('`label` remplace le nom de la loupe', () => {
    fixture.componentInstance.label.set('Chercher');
    fixture.detectChanges();
    expect(toggle().getAttribute('aria-label')).toBe('Chercher');
  });
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LcPageComponent } from './page.component';

function mount() {
  const fixture = TestBed.createComponent(LcPageComponent);
  fixture.componentRef.setInput('title', 'Tableau de bord');
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const end = (target: Element, animationName: string) => {
    target.dispatchEvent(Object.assign(new Event('animationend', { bubbles: true }), { animationName }));
    fixture.detectChanges();
  };
  return { fixture, host, end };
}

describe('lc-page : entrée de page (couches de délai)', () => {
  it('porte lc-page--entering jusqu\'à la fin de la fenêtre, puis plus : aucun délai de couche ensuite', () => {
    const { host, end } = mount();
    expect(host.classList).toContain('lc-page--entering');
    end(host.querySelector('.lc-page__line')!, 'lc-title-line-in'); // l'animation d'un enfant ne la termine pas
    expect(host.classList).toContain('lc-page--entering');
    end(host, 'lc-page-entering');
    expect(host.classList).not.toContain('lc-page--entering');
  });

  it('chaque nouvelle page (changement de page) repart d\'une entrée', () => {
    const first = mount();
    first.end(first.host, 'lc-page-entering');
    expect(first.host.classList).not.toContain('lc-page--entering');
    expect(mount().host.classList).toContain('lc-page--entering');
  });

  it('une animation d\'entrée annulée (page retirée du rendu, onglet masqué) retire aussi la classe', () => {
    const { host, fixture } = mount();
    host.dispatchEvent(Object.assign(new Event('animationcancel'), { animationName: 'lc-page-entering' }));
    fixture.detectChanges();
    expect(host.classList).not.toContain('lc-page--entering');
  });
});

@Component({
  imports: [LcPageComponent],
  template: `<main data-lc-page-entry="fade"><lc-page title="Détail" /></main>`,
})
class CalmHostComponent {}

describe('lc-page sous `data-lc-page-entry`', () => {
  it('retour, carte ou première cascade passée : aucune couche, rien n\'attend', () => {
    const fixture = TestBed.createComponent(CalmHostComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.lc-page--entering')).toBeNull();
  });
});

@Component({
  imports: [LcPageComponent],
  template: `<lc-page title="Détail"><a lcPageBack href="#liste" aria-label="Retour à Liste">‹</a></lc-page><lc-page title="Liste" />`,
})
class BackHostComponent {}

describe('lc-page : retour à côté du titre', () => {
  it('projette [lcPageBack] dans l\'en-tête, avant le titre ; sans lui, l\'emplacement reste vide', () => {
    const fixture = TestBed.createComponent(BackHostComponent);
    fixture.detectChanges();
    const [detail, list] = (fixture.nativeElement as HTMLElement).querySelectorAll('lc-page');
    expect(detail.querySelector('.lc-page__header > .lc-page__back:first-child > a[lcPageBack]')).not.toBeNull();
    expect(list.querySelector('.lc-page__back')?.matches(':empty')).toBe(true);
    expect(detail.querySelector('h1')?.textContent).toContain('Détail');
  });
});

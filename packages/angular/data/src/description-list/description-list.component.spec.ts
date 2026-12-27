import { TestBed } from '@angular/core/testing';
import { LcDescriptionItem, LcDescriptionListComponent } from './description-list.component';

describe('LcDescriptionListComponent', () => {
  it('rend un dl avec termes, valeurs formatées, mention et ligne de total', async () => {
    const fixture = TestBed.createComponent(LcDescriptionListComponent);
    fixture.componentRef.setInput('items', [
      { term: 'Capital emprunté', value: 250000, format: 'money' },
      { term: 'Taux', value: 3.5, format: 'percent', badge: 'estimation' },
      { term: 'Coût total', value: 300000, format: 'money', emphasis: true },
    ]);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('dl')).not.toBeNull();
    expect(element.querySelectorAll('dt').length).toBe(3);
    expect(element.querySelectorAll('dd')[0].textContent!.replace(/\s/g, ' ')).toContain('250 000,00');
    expect(element.querySelectorAll('dt')[1].querySelector('lc-badge')!.textContent).toContain('estimation');
    expect(element.querySelectorAll('.lc-description-list__row--emphasis').length).toBe(1);
  });

  it('wrapTerm : le terme passe à la ligne au lieu d’être coupé ; par défaut il est coupé', async () => {
    const fixture = TestBed.createComponent(LcDescriptionListComponent);
    fixture.componentRef.setInput('items', [
      { term: 'Coupé', value: 'a' },
      { term: 'À la ligne', value: 'b', wrapTerm: true },
    ]);
    await fixture.whenStable();
    const terms = (fixture.nativeElement as HTMLElement).querySelectorAll('dt');
    expect(terms[0].querySelector('[lcTruncate]')).not.toBeNull();
    expect(terms[1].querySelector('[lcTruncate]')).toBeNull();
    expect(terms[1].classList).toContain('lc-description-list__term--wrap');
    expect(terms[1].textContent!.trim()).toBe('À la ligne');
  });
});

describe('LcDescriptionListComponent : ligne à toucher (docs/specs/2026-12-ligne-a-toucher.md)', () => {
  const ITEMS = [
    { term: 'Catégorie', value: 'Atelier', action: { label: 'Modifier', wholeRow: true } },
    { term: 'Date prévue', value: null, action: { label: 'Modifier', wholeRow: true } },
    { term: 'Responsable', value: 'Camille', wrap: true, action: { label: 'Changer', ariaLabel: 'Choisir le responsable', wholeRow: true } },
    { term: 'Référence', value: 'A-12' },
  ];

  async function setup(items: readonly LcDescriptionItem[] = ITEMS) {
    const fixture = TestBed.createComponent(LcDescriptionListComponent);
    fixture.componentRef.setInput('items', items);
    const actions: number[] = [];
    fixture.componentInstance.itemAction.subscribe((index) => actions.push(index));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    document.body.append(element);
    const rows = () => Array.from(element.querySelectorAll<HTMLElement>('.lc-description-list__row'));
    return { fixture, element, actions, rows, buttons: () => Array.from(element.querySelectorAll('button')) };
  }

  it('CA-2 : nom « terme : valeur, action » (valeur vide comprise), ou ariaLabel ; le mot n’est plus écrit', async () => {
    const { buttons, element } = await setup();
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual(['Catégorie : Atelier, modifier', 'Date prévue : —, modifier', 'Choisir le responsable']);
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['', '', '']);
    expect(buttons()[0].querySelector('lc-icon')!.getAttribute('aria-hidden')).toBe('true');
    element.remove();
  });

  it('CA-2 : terme et valeur d’une ligne à toucher cachés au lecteur d’écran (lus par le nom) ; les autres lignes lues ; seuls dt et dd dans la rangée', async () => {
    const { rows, element } = await setup();
    for (const row of rows().slice(0, 3)) {
      expect(row.querySelector('dt .lc-description-list__term-text')!.getAttribute('aria-hidden')).toBe('true');
      expect(row.querySelector('.lc-description-list__value > span')!.getAttribute('aria-hidden')).toBe('true');
    }
    expect(rows()[3].querySelector('[aria-hidden]')).toBeNull();
    expect(rows().flatMap((row) => Array.from(row.children, (c) => c.tagName)).every((tag) => tag === 'DT' || tag === 'DD')).toBe(true);
    element.remove();
  });

  it('CA-5 : un clic donne le focus au bouton et émet le rang', async () => {
    const { buttons, actions, element } = await setup();
    buttons()[1].click();
    expect(actions).toEqual([1]);
    expect(document.activeElement).toBe(buttons()[1]);
    element.remove();
  });

  it('CA-5 : busy, rien n’est émis, aria-busy, indicateur à la place du chevron, focus gardé', async () => {
    const { fixture, buttons, actions, element } = await setup();
    buttons()[0].focus();
    fixture.componentRef.setInput('items', [{ term: 'Catégorie', value: 'Atelier', action: { label: 'Modifier', wholeRow: true, busy: true } }]);
    await fixture.whenStable();
    const button = buttons()[0];
    button.click();
    expect(actions).toEqual([]);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);
    expect(button.querySelector('lc-spinner')).not.toBeNull();
    expect(button.querySelector('lc-icon')).toBeNull();
    expect(document.activeElement).toBe(button);
    element.remove();
  });

  it('CA-6 : place du chevron réservée sur les lignes à toucher et sans action, pas sur une ligne à bouton ; CA-4 : rien sans wholeRow', async () => {
    const withButton = { term: 'Budget', value: 1, action: { label: 'Modifier' } };
    const { rows, fixture, element } = await setup([...ITEMS, withButton]);
    expect(rows().map((r) => r.classList.contains('lc-description-list__row--room'))).toEqual([true, true, true, true, false]);
    fixture.componentRef.setInput('items', [ITEMS[3], withButton]);
    await fixture.whenStable();
    expect(element.querySelector('.lc-description-list__row--room, [aria-hidden], [data-lc-truncate-zone]')).toBeNull();
    element.remove();
  });
});

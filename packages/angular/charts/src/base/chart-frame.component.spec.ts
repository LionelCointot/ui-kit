import { TestBed } from '@angular/core/testing';
import { LcChartFrameComponent } from './chart-frame.component';

describe('LcChartFrameComponent : « Voir les données »', () => {
  function setup() {
    const fixture = TestBed.createComponent(LcChartFrameComponent);
    fixture.componentRef.setInput('title', 'Patrimoine');
    fixture.componentRef.setInput('table', { columns: ['Année', 'Valeur'], rows: [['2026', '100']] });
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el };
  }
  const data = (el: HTMLElement) => el.querySelector('.lc-chart-frame__data');

  it('rien dans le DOM avant la première ouverture ; aria-controls vise déjà l\'id de la région (replié : référence permise)', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(data(el)).toBeNull();
    expect(el.querySelector('.lc-chart-frame__data-toggle')!.getAttribute('aria-controls')).toMatch(/^lc-chart-table/);
  });

  it('reste rendu après fermeture : classe d\'état seule, aria-controls vise un id présent', async () => {
    const { fixture, el } = setup();
    fixture.componentRef.setInput('showDataTable', true);
    await fixture.whenStable();
    expect(data(el)!.classList.contains('lc-chart-frame__data--open')).toBe(true);
    fixture.componentRef.setInput('showDataTable', false);
    await fixture.whenStable();
    expect(data(el)!.classList.contains('lc-chart-frame__data--open')).toBe(false);
    const id = el.querySelector('.lc-chart-frame__data-toggle')!.getAttribute('aria-controls')!;
    expect(el.querySelector(`#${id}`)).not.toBeNull();
  });
});

describe('LcChartFrameComponent : dataTable', () => {
  it('à false : ni bouton ni tableau, même ouvert ; la description reste et décrit le cadre', async () => {
    const fixture = TestBed.createComponent(LcChartFrameComponent);
    fixture.componentRef.setInput('title', 'Patrimoine');
    fixture.componentRef.setInput('description', 'Évolution sur dix ans');
    fixture.componentRef.setInput('table', { columns: ['Année', 'Valeur'], rows: [['2026', '100']] });
    fixture.componentRef.setInput('showDataTable', true);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.lc-chart-frame__data-toggle')).not.toBeNull();
    fixture.componentRef.setInput('dataTable', false);
    await fixture.whenStable();
    expect(el.querySelector('.lc-chart-frame__data-toggle, .lc-chart-frame__data, table')).toBeNull();
    expect(el.querySelector('.lc-chart-frame__description')!.id).toBe(el.getAttribute('aria-describedby'));
  });
});

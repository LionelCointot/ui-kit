// Acceptation de docs/specs/2026-12-pied-de-tableau-visible.md : CA-1, CA-6b, CA-7, volet jsdom de CA-2. Navigateur : tools/qa/table-sticky-footer-browser.mjs ; CA-9 et CA-10 : table-sticky-footer.static.test.mjs.
// Écrit AVANT le code : `LcTableFooterDirective` et `stickyFooter` n'existent pas encore, donc la directive est lue par son nom sur l'API publique, l'entrée posée par `setInput`, et l'hôte compilé à l'exécution (le fichier compile, seuls les tests du pied libre échouent).
import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as api from '../public-api';
import { LcTableComponent } from './table.component';
import type { LcTableColumn } from './table-model';

interface Row { id: string; name: string }
const ROWS: readonly Row[] = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Bravo' }];
const COLUMNS: readonly LcTableColumn<Row>[] = [{ id: 'name', header: 'Nom', value: (r) => r.name }];

const Directive = (api as Record<string, unknown>)['LcTableFooterDirective'] as Type<unknown> | undefined;

/** Hôte avec ou sans gabarit de pied ; `lc-table` reçoit data et state par signaux. */
function makeHost(withFooter: boolean, extra = ''): Type<{ data: ReturnType<typeof signal<readonly Row[] | null | undefined>>; loading: ReturnType<typeof signal<boolean>> }> {
  const footer = withFooter ? '<ng-template lcTableFooter><span class="mine" role="status">Total : 3 301 €</span></ng-template>' : '';
  class Host { data = signal<readonly Row[] | null | undefined>(ROWS); loading = signal(false); columns = COLUMNS; trackBy = (r: Row) => r.id; }
  return Component({
    selector: 'lc-qa-host', imports: [LcTableComponent, ...(Directive ? [Directive] : [])],
    template: `<lc-table caption="Lignes" [data]="data()" [loading]="loading()" [columns]="columns" [trackBy]="trackBy" ${extra}>${footer}</lc-table>`,
  })(Host) as never;
}

async function mount(withFooter = true, extra = '') {
  const fixture = TestBed.createComponent(makeHost(withFooter, extra));
  fixture.detectChanges();
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;
  return { fixture, el, host: fixture.componentInstance, footer: () => el.querySelector<HTMLElement>('.lc-table__footer') };
}

describe('lc-table : pied libre (lcTableFooter)', () => {
  it('CA-9 précondition : LcTableFooterDirective est exportée par le point d\'entrée data', () => {
    expect(Directive).toBeDefined();
  });

  for (const cards of [false, true]) {
    it(`CA-1 ${cards ? 'avec cards' : 'en tableau'} : le contenu du gabarit est rendu dans .lc-table__footer, après .lc-table__scroll`, async () => {
      const { el, footer } = await mount(true, cards ? 'cards' : '');
      const f = footer();
      expect(f, '.lc-table__footer').not.toBeNull();
      expect(f!.querySelector('.mine')?.textContent).toBe('Total : 3 301 €');
      const scroll = el.querySelector('.lc-table__scroll')!;
      expect(scroll.compareDocumentPosition(f!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(scroll.contains(f)).toBe(false);
    });
  }

  it('CA-1 sans gabarit : aucun .lc-table__footer', async () => {
    const { footer } = await mount(false);
    expect(footer()).toBeNull();
  });

  it('CA-6b état loading : le pied libre est rendu', async () => {
    const { fixture, host, footer } = await mount();
    host.loading.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(footer(), '.lc-table__footer').not.toBeNull();
    expect(footer()!.querySelector('.mine')).not.toBeNull();
  });

  it('CA-6b état vide : le pied libre est rendu', async () => {
    const { fixture, host, footer } = await mount();
    host.data.set([]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(footer(), '.lc-table__footer').not.toBeNull();
    expect(footer()!.querySelector('.mine')).not.toBeNull();
  });

  it('CA-6b état squelette (data indéfini) : le pied libre est rendu', async () => {
    const { fixture, host, footer } = await mount();
    host.data.set(undefined);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(footer(), '.lc-table__footer').not.toBeNull();
    expect(footer()!.querySelector('.mine')).not.toBeNull();
  });

  it('CA-2 volet jsdom : le tfoot de `footer` n\'est jamais collant, avec ou sans stickyFooter', async () => {
    for (const sticky of [false, true]) {
      const fixture = TestBed.createComponent(LcTableComponent<Row>);
      const set = (k: string, v: unknown) => fixture.componentRef.setInput(k, v);
      set('caption', 'Lignes'); set('data', ROWS); set('columns', COLUMNS); set('trackBy', (r: Row) => r.id); set('footer', { name: 'Total' });
      set('stickyFooter', sticky);
      await fixture.whenStable();
      const tfoot = (fixture.nativeElement as HTMLElement).querySelector('tfoot')!;
      expect(tfoot, 'tfoot').not.toBeNull();
      expect(getComputedStyle(tfoot).position).not.toBe('sticky');
    }
  });

  it('CA-2 : stickyFooter est une entrée de lc-table (booléenne, fausse par défaut)', () => {
    const fixture = TestBed.createComponent(LcTableComponent<Row>);
    const input = (fixture.componentInstance as unknown as Record<string, () => unknown>)['stickyFooter'];
    expect(typeof input).toBe('function');
    expect(input()).toBe(false);
  });

  it('CA-7 : footer garde son tfoot en tableau et le pied libre coexiste sous la boîte', async () => {
    const { el, footer } = await mount(true, '[footer]="{ name: \'Total\' }"');
    expect(el.querySelector('.lc-table__scroll tfoot')).not.toBeNull();
    expect(footer()).not.toBeNull();
    expect(footer()!.closest('.lc-table__scroll')).toBeNull();
  });

  it('CA-7 : en cartes, footer reste ignoré (aucun tfoot, un avertissement) pendant que le pied libre est rendu', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { el, footer } = await mount(true, 'cards [footer]="{ name: \'Total\' }"');
    expect(el.querySelector('tfoot')).toBeNull();
    expect(warn.mock.calls.filter(([m]) => String(m).includes('`footer` est ignoré avec `cards`'))).toHaveLength(1);
    expect(footer()).not.toBeNull();
    warn.mockRestore();
  });
});

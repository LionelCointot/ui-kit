// Tests d'acceptation J1f-1, CA-4 (O4) : `lc-code-select` avec `level`, source factice, jamais le réseau. Écrits depuis la spec seule ;
// `code-select.spec.ts` et `signal-forms.spec.ts` (région, département) sont migrés par le développeur, sous leur titre d'origine.
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LcGeoDataSource } from '../geo-data-source';
import { FAKE_DEPARTMENTS, FAKE_REGIONS, FakeGeoDataSource } from '../testing/fake-geo-data-source';

interface CodeSelect { value(): string | null }

describe('CA-4 [J1f-1] lc-code-select [level]', () => {
  let source: FakeGeoDataSource;
  let fixture: ComponentFixture<CodeSelect>;

  const input = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')!;
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).map((o) => o.textContent?.replace(/\s+/g, ' ').trim());
  async function flush(): Promise<void> {
    for (let i = 0; i < 5; i++) await Promise.resolve();
    await fixture.whenStable();
  }

  /** Le composant n'existe pas avant T5 : il est lu dans l'API publique par son nom, sans import typé qui casserait la compilation des autres tests. */
  async function setup(inputs: Record<string, unknown>): Promise<void> {
    const api = (await import('../public-api')) as Record<string, unknown>;
    expect(api['LcCodeSelectComponent']).toBeDefined();
    source = new FakeGeoDataSource();
    TestBed.configureTestingModule({ providers: [{ provide: LcGeoDataSource, useValue: source }] });
    fixture = TestBed.createComponent(api['LcCodeSelectComponent'] as Type<CodeSelect>);
    for (const [name, value] of Object.entries({ ariaLabel: 'Code', ...inputs })) fixture.componentRef.setInput(name, value);
    await flush();
  }

  afterEach(() => {
    fixture?.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => (container.innerHTML = ''));
  });

  it('CA-4 [J1f-1] level="department" : « rho » propose « 69 – Rhône », Entrée pose le code « 69 »', async () => {
    await setup({ level: 'department' });
    input().focus();
    input().value = 'rho';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    expect(options()[0]).toContain('69');
    expect(options()[0]).toContain('Rhône');
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await flush();
    expect(fixture.componentInstance.value()).toBe('69');
    expect(input().value).toBe('69 – Rhône');
    expect(source.departmentCalls).toBeGreaterThanOrEqual(1);
  });

  it('CA-4 [J1f-1] level="department" : `regionCode` restreint la liste', async () => {
    await setup({ level: 'department', regionCode: '94' });
    input().focus();
    await flush();
    expect(options().map((o) => o?.slice(0, 2))).toEqual(['2A', '2B']);
  });

  it('CA-4 [J1f-1] level="region" : liste des régions, « cor » propose « 94 – Corse », Entrée pose le code « 94 »', async () => {
    await setup({ level: 'region' });
    expect(source.regionCalls).toBeGreaterThanOrEqual(1);
    input().focus();
    input().value = 'cor';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
    expect(options()).toHaveLength(1);
    expect(options()[0]).toContain(FAKE_REGIONS[1].code);
    expect(options()[0]).toContain('Corse');
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await flush();
    expect(fixture.componentInstance.value()).toBe('94');
  });

  it('CA-4 [J1f-1] une valeur existante s\'affiche par son nom une fois la liste reçue, selon le niveau', async () => {
    await setup({ level: 'department', value: '69' });
    expect(input().value).toBe(`${FAKE_DEPARTMENTS[3].code} – ${FAKE_DEPARTMENTS[3].name}`);
  });
});

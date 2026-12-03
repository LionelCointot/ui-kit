// Acceptation de docs/specs/2026-12-combobox-texte-libre.md (CA-1 à CA-11, CA-13, CA-14). CA-12 : tools/qa/combobox-free-text-browser.mjs ; CA-15 : npm run catalogue:check.
// Écrit AVANT le code : `customValue` n'existe pas encore, il est donc posé par `setInput` / `inputBinding` (nom en chaîne) pour que le fichier compile et que seuls les tests de l'option échouent.
import { EnvironmentInjector, ApplicationRef, ComponentRef, createComponent, inputBinding, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form } from '@angular/forms/signals';
import { LcComboboxComponent } from './combobox.component';

interface Item {
  readonly id: string;
  readonly name: string;
}

const OPTIONS: readonly Item[] = [
  { id: 'par', name: 'Paris' },
  { id: 'pau', name: 'Pau' },
  { id: 'lyo', name: 'Lyon' },
  { id: 'aut', name: 'Autres villes' },
];
const display = (i: Item) => i.name;
const key = (i: Item) => i.id;
const custom = (text: string): Item => ({ id: `x:${text}`, name: text });
const ids = (item: Item | null) => item?.id ?? null;

describe('LcComboboxComponent : texte libre (customValue)', () => {
  let fixture: ComponentFixture<LcComboboxComponent<Item>>;
  let cmp: LcComboboxComponent<Item>;
  let input: HTMLInputElement;
  let changes: (Item | null)[];
  let touches: number;

  const root = () => fixture.nativeElement as HTMLElement;
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
  const hint = () => root().querySelector('.lc-combobox__hint');

  async function setup(inputs: Record<string, unknown> = {}, withCustom = true): Promise<void> {
    fixture = TestBed.createComponent(LcComboboxComponent<Item>);
    cmp = fixture.componentInstance;
    const all: Record<string, unknown> = { ariaLabel: 'Ville', displayWith: display, trackBy: key, options: OPTIONS, ...inputs };
    if (withCustom) all['customValue'] = custom;
    for (const [name, value] of Object.entries(all)) fixture.componentRef.setInput(name, value);
    changes = [];
    touches = 0;
    cmp.selectionChange.subscribe((v) => changes.push(v));
    cmp.touch.subscribe(() => touches++);
    await fixture.whenStable();
    input = root().querySelector('input')!;
  }

  function typeSync(text: string): void {
    input.dispatchEvent(new Event('focus'));
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  async function type(text: string): Promise<void> {
    typeSync(text);
    await fixture.whenStable();
  }
  async function blur(): Promise<void> {
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }
  async function press(name: string): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  afterEach(() => {
    vi.useRealTimers();
    fixture.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => (container.innerHTML = ''));
  });

  it('CA-1 : sans customValue, la première proposition est active d\'office en tapant', async () => {
    await setup({}, false);
    await type('Pa');
    expect(options().length).toBeGreaterThan(0);
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[0].id);
  });

  it('CA-2 : « Autre » puis sortie du champ pose la valeur fabriquée, un seul selectionChange, pas d\'aide', async () => {
    await setup();
    await type('Autre');
    await blur();
    expect(cmp.value()).toEqual(custom('Autre'));
    expect(changes).toEqual([custom('Autre')]);
    expect(input.value).toBe('Autre');
    expect(hint()).toBeNull();
  });

  it('CA-3 : « Autre » puis Entrée, panneau ouvert, sans proposition active : valeur fabriquée, événement non empêché', async () => {
    await setup();
    await type('Autre');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const event = await press('Enter');
    expect(event.defaultPrevented).toBe(false);
    expect(cmp.value()).toEqual(custom('Autre'));
    expect(changes).toEqual([custom('Autre')]);
    expect(input.value).toBe('Autre');
    expect(hint()).toBeNull();
  });

  it('CA-3 : idem panneau fermé (après Échap)', async () => {
    await setup();
    await type('Autre');
    await press('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    const event = await press('Enter');
    expect(event.defaultPrevented).toBe(false);
    expect(cmp.value()).toEqual(custom('Autre'));
    expect(changes).toEqual([custom('Autre')]);
  });

  it('CA-4 : le texte exact d\'une proposition donne cette proposition (sortie du champ)', async () => {
    await setup();
    await type('Lyon');
    await blur();
    expect(ids(cmp.value())).toBe('lyo');
    expect(changes.map(ids)).toEqual(['lyo']);
  });

  it('CA-4 : le texte exact d\'une proposition donne cette proposition (Entrée)', async () => {
    await setup();
    await type('lyon');
    await press('Enter');
    expect(ids(cmp.value())).toBe('lyo');
    expect(changes.map(ids)).toEqual(['lyo']);
  });

  it('CA-5 : « Pa » sans proposition active ; flèche bas puis Entrée choisit la proposition active', async () => {
    await setup();
    await type('Pa');
    expect(options().length).toBe(2);
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    await press('ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    await press('Enter');
    expect(ids(cmp.value())).toBe('par');
  });

  it('CA-5 : le survol d\'une proposition la rend active, Entrée la choisit', async () => {
    await setup();
    await type('Pa');
    options()[1].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    await fixture.whenStable();
    await press('Enter');
    expect(ids(cmp.value())).toBe('pau');
  });

  it('CA-6 : des espaces seuls donnent null ; « ␣Autre␣ » donne customValue(\'Autre\')', async () => {
    await setup();
    await type('   ');
    await blur();
    expect(cmp.value()).toBeNull();
    expect(changes).toEqual([]);
    await type(' Autre ');
    await blur();
    expect(cmp.value()).toEqual(custom('Autre'));
  });

  it('CA-7 : sans proposition, ni « Aucun résultat » affiché ni annoncé, aria-expanded faux', async () => {
    await setup();
    vi.useFakeTimers();
    typeSync('Zzz');
    await vi.advanceTimersByTimeAsync(600);
    fixture.detectChanges();
    expect(document.querySelector('.lc-combobox-panel')).toBeNull();
    expect(document.body.textContent).not.toContain('Aucun résultat');
    expect(root().querySelector('[aria-live="polite"]')!.textContent).toBe('');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  describe('mode asynchrone', () => {
    interface Pending { resolve(items: readonly Item[]): void; reject(error: unknown): void }
    let calls: Pending[];
    const search = () => new Promise<readonly Item[]>((resolve, reject) => { calls.push({ resolve, reject }); });
    const flush = async () => { await Promise.resolve(); await Promise.resolve(); await fixture.whenStable(); };

    beforeEach(async () => {
      calls = [];
      await setup({ options: null, search, searchSettings: { debounceMs: 0 } });
    });

    it('CA-8 : recherche en cours à la sortie du champ, la valeur fabriquée reste après la réponse tardive', async () => {
      await type('Autre');
      await flush();
      expect(calls).toHaveLength(1);
      await blur();
      expect(cmp.value()).toEqual(custom('Autre'));
      calls[0].resolve([{ id: 'aut', name: 'Autres villes' }]);
      await flush();
      expect(cmp.value()).toEqual(custom('Autre'));
      expect(changes).toEqual([custom('Autre')]);
    });

    it('CA-9 : recherche en erreur, « Réessayer » n\'est pas actif d\'office ; Entrée pose le texte', async () => {
      await type('Autre');
      await flush();
      calls[0].reject(new Error('indisponible'));
      await flush();
      expect(options().map((o) => o.textContent?.trim())).toEqual(['Réessayer']);
      expect(input.getAttribute('aria-activedescendant')).toBeNull();
      await press('Enter');
      expect(cmp.value()).toEqual(custom('Autre'));
      expect(calls).toHaveLength(1);
    });
  });

  it('CA-10 : blur puis Entrée sur le même texte : un seul selectionChange', async () => {
    await setup();
    await type('Autre');
    await blur();
    await press('Enter');
    expect(changes).toEqual([custom('Autre')]);
  });

  it('CA-13 : valeur posée par le code absente de options : affichée par displayWith, aucune option sélectionnée', async () => {
    await setup();
    fixture.componentRef.setInput('value', custom('Ailleurs'));
    await fixture.whenStable();
    expect(input.value).toBe('Ailleurs');
    input.dispatchEvent(new Event('focus'));
    await fixture.whenStable();
    expect(options().length).toBeGreaterThan(0);
    expect(options().filter((o) => o.getAttribute('aria-selected') === 'true')).toEqual([]);
  });

  it('CA-14 : option éteinte, « Autre » puis sortie du champ : valeur null et aide affichée', async () => {
    await setup({}, false);
    await type('Autre');
    await blur();
    expect(cmp.value()).toBeNull();
    expect(hint()?.textContent).toContain('Choisissez une proposition dans la liste');
  });
});

describe('LcComboboxComponent : texte libre dans un [formField] (CA-11)', () => {
  let ref: ComponentRef<LcComboboxComponent<Item>>;
  afterEach(() => {
    ref.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => (container.innerHTML = ''));
  });

  it('CA-11 : après la sortie du champ, le champ est touché et sa valeur est la valeur fabriquée', async () => {
    const model = signal<Item | null>(null);
    const f = TestBed.runInInjectionContext(() => form(model));
    const host = document.createElement('div');
    document.body.append(host);
    ref = createComponent(LcComboboxComponent<Item>, {
      environmentInjector: TestBed.inject(EnvironmentInjector),
      hostElement: host,
      bindings: [
        inputBinding('ariaLabel', () => 'Ville'),
        inputBinding('displayWith', () => display),
        inputBinding('trackBy', () => key),
        inputBinding('options', () => OPTIONS),
        inputBinding('customValue', () => custom),
      ],
      directives: [{ type: FormField, bindings: [inputBinding('formField', () => f)] }],
    });
    TestBed.inject(ApplicationRef).attachView(ref.hostView);
    await TestBed.inject(ApplicationRef).whenStable();
    const input = host.querySelector('input')!;
    input.dispatchEvent(new Event('focus'));
    input.value = 'Autre';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await TestBed.inject(ApplicationRef).whenStable();
    expect(f().touched()).toBe(false);
    input.dispatchEvent(new Event('blur'));
    await TestBed.inject(ApplicationRef).whenStable();
    expect(f().touched()).toBe(true);
    expect(f().value()).toEqual(custom('Autre'));
    expect(model()).toEqual(custom('Autre'));
  });
});

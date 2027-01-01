import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, disabled, form, minLength, required } from '@angular/forms/signals';
import { LcFormFieldComponent } from '../form-field/form-field.component';
import { LcMultiselectComponent } from './multiselect.component';

interface City {
  readonly id: string;
  readonly name: string;
}
const CITIES: readonly City[] = [{ id: 'a', name: 'Angers' }, { id: 'b', name: 'Brest' }, { id: 'c', name: 'Caen' }, { id: 'd', name: 'Dijon' }];

@Component({
  imports: [LcMultiselectComponent, LcFormFieldComponent, FormField],
  template: `
    <lc-form-field label="Villes">
      <lc-multiselect [formField]="data.cities" [options]="options()" [displayWith]="name" [trackBy]="id" [countLabel]="count" [selectAllLabel]="all()" />
    </lc-form-field>`,
})
class HostComponent {
  readonly options = signal(CITIES);
  readonly locked = signal(false);
  readonly model = signal<{ cities: readonly City[] }>({ cities: [] });
  readonly data = form(this.model, (path) => {
    required(path.cities);
    disabled(path.cities, () => this.locked());
  });
  readonly name = (city: City) => city.name;
  readonly id = (city: City) => city.id;
  readonly count = (n: number) => `${n} villes`;
  readonly all = signal<string | undefined>(undefined);
}

describe('LcMultiselectComponent', () => {
  let host: HostComponent;
  let trigger: HTMLButtonElement;

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };
  const panel = () => document.querySelector('.lc-multiselect-panel') as HTMLElement | null;
  const options = () => [...panel()!.querySelectorAll<HTMLElement>('[role="option"]')];
  const names = () => options().map((option) => option.textContent!.trim());
  const search = () => panel()!.querySelector('input') as HTMLInputElement;
  const list = () => panel()!.querySelector('[role="listbox"]') as HTMLElement;
  const key = async (target: HTMLElement, value: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
  };
  const open = async () => {
    trigger.focus();
    trigger.click();
    await settle();
  };

  beforeEach(async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    host = fixture.componentInstance;
    await settle();
    trigger = fixture.nativeElement.querySelector('button[role="combobox"]');
  });
  afterEach(() => {
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('champ fermé : vide, puis la valeur seule, puis le nombre ; la liste reste ouverte pendant qu’on coche', async () => {
    expect(trigger.textContent!.trim()).toBe('');
    expect(trigger.getAttribute('aria-required')).toBe('true');
    await open();
    expect(list().getAttribute('aria-multiselectable')).toBe('true');
    expect(document.activeElement).toBe(search());
    options()[1].click();
    await settle();
    expect(trigger.textContent!.trim()).toBe('Brest');
    options()[3].click();
    await settle();
    expect(trigger.textContent!.trim()).toBe('2 villes');
    expect(host.model().cities.map((city) => city.id)).toEqual(['b', 'd']);
    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'true']);
  });

  it('les choix passent en tête à l’ouverture seulement', async () => {
    host.model.set({ cities: [CITIES[2]] });
    await settle();
    await open();
    expect(names()).toEqual(['Caen', 'Angers', 'Brest', 'Dijon']);
    options()[3].click();
    await settle();
    expect(names()).toEqual(['Caen', 'Angers', 'Brest', 'Dijon']);
    await key(search(), 'Escape');
    await open();
    expect(names()).toEqual(['Caen', 'Dijon', 'Angers', 'Brest']);
  });

  it('clavier : flèches, Entrée et Espace cochent, Début, Fin, Ctrl+A ; Échap ferme en gardant les choix', async () => {
    trigger.focus();
    await key(trigger, 'ArrowDown');
    await key(search(), 'ArrowDown');
    await key(search(), 'Enter');
    expect(host.model().cities.map((city) => city.id)).toEqual(['b']);
    expect((await key(search(), ' ')).defaultPrevented).toBe(false);
    list().focus();
    await key(list(), 'End');
    await key(list(), ' ');
    await key(list(), 'Home');
    await key(list(), ' ');
    expect(host.model().cities.map((city) => city.id)).toEqual(['a', 'b', 'd']);
    await key(list(), 'a', { ctrlKey: true });
    expect(host.model().cities).toHaveLength(4);
    await key(list(), 'a', { ctrlKey: true });
    expect(host.model().cities).toHaveLength(0);
    expect((await key(list(), 'Escape')).defaultPrevented).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('recherche : filtre, garde les choix masqués ; toucher à côté ferme et marque le champ touché', async () => {
    await open();
    options()[0].click();
    search().value = 'br';
    search().dispatchEvent(new Event('input'));
    await settle();
    expect(names()).toEqual(['Brest']);
    options()[0].click();
    await settle();
    expect(host.model().cities.map((city) => city.id)).toEqual(['a', 'b']);
    document.body.click();
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(host.data.cities().touched()).toBe(true);
    expect(host.model().cities).toHaveLength(2);
  });

  it('au toucher, la liste prend le focus, pas la recherche (pas de clavier à l’écran)', async () => {
    window.matchMedia = ((query: string) => ({ matches: query === '(pointer: coarse)' })) as typeof window.matchMedia;
    try {
      await open();
      expect(document.activeElement).toBe(list());
    } finally {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  it('les cases sont celles du kit (.lc-checkbox), décoratives : cochée, vide, mixte, hors du clavier et des lecteurs d\'écran', async () => {
    host.all.set('Tout sélectionner');
    host.model.set({ cities: [CITIES[1]] });
    await settle();
    trigger.click();
    await settle();
    const box = (row: Element) => row.querySelector<HTMLInputElement>('input.lc-checkbox[type="checkbox"]')!;
    expect(options().map((option) => box(option).checked)).toEqual([true, false, false, false]); // les choisis en tête à l'ouverture
    const all = panel()!.querySelector<HTMLButtonElement>('[role="checkbox"]')!;
    expect([box(all).checked, box(all).indeterminate]).toEqual([false, true]);
    all.click();
    await settle();
    expect([box(all).checked, box(all).indeterminate]).toEqual([true, false]);
    expect(options().every((option) => box(option).checked)).toBe(true);
    for (const row of [all, ...options()]) {
      expect(box(row).closest('[inert][aria-hidden="true"]')).not.toBeNull();
      expect(box(row).tabIndex).toBe(-1);
    }
  });

  it('« Tout sélectionner » : absent sans libellé ; trois états, porte sur les résultats de la recherche, au clavier', async () => {
    await open();
    const row = () => panel()!.querySelector<HTMLButtonElement>('[role="checkbox"]');
    expect(row()).toBeNull();
    host.all.set('Tout sélectionner');
    await settle();
    expect(row()!.textContent!.trim()).toBe('Tout sélectionner');
    expect(row()!.getAttribute('aria-checked')).toBe('false');
    options()[0].click();
    await settle();
    expect(row()!.getAttribute('aria-checked')).toBe('mixed');
    row()!.click();
    await settle();
    expect(row()!.getAttribute('aria-checked')).toBe('true');
    expect(host.model().cities).toHaveLength(4);
    search().value = 'br';
    search().dispatchEvent(new Event('input'));
    await settle();
    row()!.click();
    await settle();
    expect(host.model().cities.map((city) => city.id)).toEqual(['a', 'c', 'd']);
    // Entrée et Espace sur la ligne sont ceux d'un bouton : le clavier du panneau ne les prend pas, et Maj+Tab revient à la recherche.
    row()!.focus();
    for (const [value, init] of [['Enter', {}], [' ', {}], ['Tab', { shiftKey: true }], ['Tab', {}]] as const) {
      expect((await key(row()!, value, init)).defaultPrevented).toBe(false);
    }
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('dans lc-form-field, le panneau et la liste portent le nom du champ', async () => {
    await open();
    const label = document.querySelector('label')!;
    for (const element of [panel()!, list()]) {
      expect(element.getAttribute('aria-labelledby')).toBe(label.id);
      expect(element.hasAttribute('aria-label')).toBe(false);
    }
  });

  it('désactivé liste ouverte : elle se ferme et la valeur ne change plus', async () => {
    await open();
    const option = options()[0];
    host.locked.set(true);
    await settle();
    option.click();
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(panel()).toBeNull();
    expect(host.model().cities).toHaveLength(0);
  });

  it('options raccourcies liste ouverte : l’option active reste une option affichée', async () => {
    await open();
    list().focus();
    await key(list(), 'End');
    host.options.set(CITIES.slice(0, 2));
    await settle();
    expect(list().getAttribute('aria-activedescendant')).toBe(options()[1].id);
    await key(list(), 'ArrowUp');
    expect(list().getAttribute('aria-activedescendant')).toBe(options()[0].id);
  });

  it('un appui hors de la recherche ne prend pas le focus, même sur « Aucun résultat »', async () => {
    await open();
    search().value = 'zzz';
    search().dispatchEvent(new Event('input'));
    await settle();
    const press = (target: Element) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(press(panel()!.querySelector('.lc-combobox-panel__message')!)).toBe(true);
    expect(press(panel()!)).toBe(true);
    expect(press(search())).toBe(false);
  });

  it('required accepte une liste vide : minLength(path, 1) exige un choix', () => {
    expect(host.data.cities().valid()).toBe(true);
    const chosen = signal<{ cities: City[] }>({ cities: [] });
    const strict = TestBed.runInInjectionContext(() => form(chosen, (path) => minLength(path.cities, 1)));
    expect(strict.cities().valid()).toBe(false);
  });
});

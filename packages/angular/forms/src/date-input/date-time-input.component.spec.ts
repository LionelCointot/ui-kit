import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, MIN, createMetadataKey, form, metadata, required } from '@angular/forms/signals';
import { LcFormFieldComponent } from '../form-field/form-field.component';
import { LC_DATE_PICKER } from './date-picker-mode';
import { LcDateTimeInputComponent } from './date-time-input.component';

@Component({
  imports: [LcDateTimeInputComponent, LcFormFieldComponent],
  template: `
    <lc-form-field label="Début">
      <lc-date-time-input [(value)]="value" [allDay]="allDay()" [min]="min()" [max]="max()" [minuteStep]="minuteStep()" [disabled]="disabled()" [readonly]="readonly()" />
    </lc-form-field>`,
})
class HostComponent {
  readonly value = signal<string | null>(null);
  readonly allDay = signal(false);
  readonly min = signal<string | undefined>(undefined);
  readonly max = signal<string | undefined>(undefined);
  readonly minuteStep = signal(15);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
}

const EARLIEST = createMetadataKey<string | undefined>();

@Component({
  imports: [FormField, LcDateTimeInputComponent, LcFormFieldComponent],
  template: `<lc-form-field label="Début"><lc-date-time-input [formField]="f.start" /></lc-form-field>`,
})
class FormHostComponent {
  readonly model = signal<{ start: string | null }>({ start: '2026-11-12T14:30' });
  readonly earliest = signal<string | undefined>(undefined);
  readonly f = form(this.model, (path) => {
    metadata(path.start, EARLIEST, () => this.earliest());
    metadata(path.start, MIN, () => EARLIEST);
    required(path.start, { message: 'Obligatoire.' });
  });
}

const panel = () => document.querySelector<HTMLElement>('.cdk-overlay-container lc-calendar-panel');

async function setup<T extends object>(type: new () => T, before?: (host: T) => void) {
  const fixture = TestBed.createComponent(type);
  before?.(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('input')!;
  const settle = () => fixture.whenStable();
  const key = async (name: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    await settle();
  };
  const keys = async (text: string) => {
    input.focus();
    for (const char of text) await key(char);
  };
  const paste = async (text: string) => {
    input.dispatchEvent(Object.assign(new Event('paste', { bubbles: true, cancelable: true }), { clipboardData: { getData: () => text } }));
    await settle();
  };
  const blur = async () => {
    input.blur();
    await settle();
  };
  const button = () => el.querySelector<HTMLButtonElement>('lc-date-time-input button');
  const open = async () => {
    button()!.click();
    await settle();
  };
  const select = () => panel()!.querySelector('select')!;
  const pickTime = async (time: string) => {
    select().value = time;
    select().dispatchEvent(new Event('change'));
    await settle();
  };
  const pickDay = async (iso: string) => {
    panel()!.querySelector<HTMLElement>(`td[data-date="${iso}"]`)!.click();
    await settle();
  };
  const press = async (text: string) => {
    [...panel()!.querySelectorAll('button')].find((item) => item.textContent!.trim() === text)!.click();
    await settle();
  };
  const errors = () => [...el.querySelectorAll('.lc-form-field__error')].map((item) => item.textContent!.trim());
  const error = () => errors()[0] ?? null;
  return { host: fixture.componentInstance, el, input, settle, key, keys, paste, blur, button, open, select, pickTime, pickDay, press, error, errors };
}

describe('lc-date-time-input, mode calendrier', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [{ provide: LC_DATE_PICKER, useValue: 'calendar' }] }));
  afterEach(() => document.body.replaceChildren());

  it('un seul champ : la frappe continue remplit la date puis l\'heure, à la minute', async () => {
    const { host, input, keys } = await setup(HostComponent);
    expect(input.value).toBe('jj/mm/aaaa hh:mm');
    await keys('12112026');
    expect(input.value).toBe('12/11/2026 hh:mm');
    expect(host.value()).toBeNull();
    await keys('1437');
    expect(input.value).toBe('12/11/2026 14:37');
    expect(host.value()).toBe('2026-11-12T14:37');
  });

  it.each([
    ['12/11/2026 14:30', '2026-11-12T14:30'],
    ['5/3/2026 9:05', '2026-03-05T09:05'],
    ['12112026 14h30', '2026-11-12T14:30'],
  ])('« %s » tapé touche par touche, séparateurs compris (avec Maj, comme sur un clavier français), donne %s', async (text, expected) => {
    const { host, input, key, keys } = await setup(HostComponent);
    input.focus();
    for (const char of text) {
      if (char === '/') await key('Shift');
      await key(char);
    }
    expect(host.value()).toBe(expected);
    // Le jour repris alors que l'heure manque : le séparateur mène au mois, pas à la première zone vide.
    await key('Backspace');
    for (let index = 0; index < 4; index++) await key('ArrowLeft');
    await keys('13/12/2027 08:15');
    expect(host.value()).toBe('2027-12-13T08:15');
  });

  it('une heure d\'un chiffre se complète avec « : », « h » ou une espace ; minuit se tape', async () => {
    const { host, keys, key } = await setup(HostComponent);
    await keys('121120261h05');
    expect(host.value()).toBe('2026-11-12T01:05');
    for (let index = 0; index < 4; index++) await key('ArrowLeft');
    await keys('121120260:00');
    expect(host.value()).toBe('2026-11-12T00:00');
  });

  it('les flèches changent l\'heure sans changer le jour', async () => {
    const { host, input, key, settle } = await setup(HostComponent, (item) => item.value.set('2026-11-12T23:59'));
    input.focus();
    for (let index = 0; index < 3; index++) await key('ArrowRight');
    await key('ArrowUp');
    await settle();
    expect(host.value()).toBe('2026-11-12T00:59');
    await key('ArrowRight');
    await key('ArrowUp');
    expect(host.value()).toBe('2026-11-12T00:00');
  });

  it.each([
    ['12/11/2026 14:30', '2026-11-12T14:30'],
    ['12/11/2026 à 9 h 05', '2026-11-12T09:05'],
    ['14h', '2026-01-05T14:00'],
    ['12/11/2026 14h', '2026-11-12T14:00'],
    ['12/11/2026 à 14 h', '2026-11-12T14:00'],
    ['2026-11-12T14:30:00', '2026-11-12T14:30'],
    ['13/11/2026', '2026-11-13T08:00'],
    ['17:45', '2026-01-05T17:45'],
    ['12/11/2026 25:00', '2026-01-05T08:00'],
    ['2026-11-12T14:30:00Z', '2026-01-05T08:00'],
  ])('coller « %s » donne %s', async (text, expected) => {
    const { host, input, paste } = await setup(HostComponent, (item) => item.value.set('2026-01-05T08:00'));
    input.focus();
    await paste(text);
    expect(host.value()).toBe(expected);
  });

  it('une date sans heure est incomplète : valeur nulle et erreur dite sous le champ, aussi sans formulaire', async () => {
    const { host, input, keys, blur, error } = await setup(HostComponent);
    await keys('12112026');
    expect(error()).toBeNull();
    await blur();
    expect(host.value()).toBeNull();
    expect(error()).toBe("Indiquez l'heure et les minutes.");
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await keys('0900');
    expect(host.value()).toBe('2026-11-12T09:00');
    expect(error()).toBeNull();
  });

  it('dans un formulaire à signaux : la valeur entre et sort, l\'erreur rend le champ invalide', async () => {
    const { host, input, key, error, errors, blur, settle } = await setup(FormHostComponent);
    expect(input.value).toBe('12/11/2026 14:30');
    input.focus();
    for (let index = 0; index < 4; index++) await key('ArrowRight');
    await key('Backspace');
    await blur();
    expect(host.model().start).toBeNull();
    expect(host.f.start().invalid()).toBe(true);
    // Champ obligatoire : « Obligatoire. » ne s'ajoute pas, la date est déjà là.
    expect(errors()).toEqual(["Indiquez l'heure et les minutes."]);
    host.model.set({ start: '2026-12-01T08:15' });
    await settle();
    expect(input.value).toBe('01/12/2026 08:15');
    expect(error()).toBeNull();
  });

  it('dans un formulaire à signaux, la borne posée par le schéma désactive jours et heures du panneau', async () => {
    const { open, select } = await setup(FormHostComponent, (item) => item.earliest.set('2026-11-12T10:00'));
    await open();
    expect(panel()!.querySelector('td[data-date="2026-11-11"]')!.getAttribute('aria-disabled')).toBe('true');
    expect([...select().options].find((option) => !option.disabled)!.value).toBe('10:00');
  });

  it('après `reset()`, un champ obligatoire déjà visité ne montre plus son erreur', async () => {
    const { host, input, blur, error, settle } = await setup(FormHostComponent, (item) => item.model.set({ start: null }));
    input.focus();
    await blur();
    expect(error()).toBe('Obligatoire.');
    host.f().reset();
    await settle();
    expect(error()).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('passer du champ à son bouton n\'est pas le quitter ; quitter le bouton, si', async () => {
    const { host, keys, button, error, settle } = await setup(FormHostComponent, (item) => item.model.set({ start: null }));
    await keys('12112026');
    button()!.focus();
    await settle();
    expect(error()).toBeNull();
    expect(host.f.start().touched()).toBe(false);
    button()!.blur();
    await settle();
    expect(error()).toBe("Indiquez l'heure et les minutes.");
    expect(host.f.start().touched()).toBe(true);
  });

  it('un clic hors du panneau quitte le champ, même complet', async () => {
    const { host, open, settle, button } = await setup(FormHostComponent);
    await open();
    expect(host.f.start().touched()).toBe(false);
    document.body.click();
    await settle();
    expect(panel()).toBeNull();
    // Un clic dans le vide rend le focus au bouton : c'est lui que l'on quitte ensuite.
    if (document.activeElement === button()) button()!.blur();
    await settle();
    expect(host.f.start().touched()).toBe(true);
  });

  it('panneau : jour puis heure, il reste ouvert ; « Terminé » ferme et rend le focus au bouton', async () => {
    const { host, input, button, open, select, pickDay, pickTime, press } = await setup(HostComponent, (item) => item.value.set('2026-11-12T14:30'));
    expect(button()!.getAttribute('aria-label')).toBe("Changer la date et l'heure, 12 novembre 2026, 14:30");
    await open();
    expect(panel()!.getAttribute('aria-label')).toBe('Choisir une date et une heure');
    expect(panel()!.querySelector('label')!.htmlFor).toBe(select().id);
    expect(select().value).toBe('14:30');
    await pickDay('2026-11-20');
    expect(host.value()).toBe('2026-11-20T14:30');
    await pickTime('16:00');
    expect(host.value()).toBe('2026-11-20T16:00');
    expect(input.value).toBe('20/11/2026 16:00');
    expect(panel()).not.toBeNull();
    await press('Terminé');
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(button());
  });

  it('panneau refermé sans heure : le jour est gardé, l\'erreur est dite ; « Effacer » vide tout', async () => {
    const { host, input, open, pickDay, press, error } = await setup(HostComponent, (item) => item.min.set('2026-11-10T08:00'));
    await open();
    await pickDay(panel()!.querySelector<HTMLElement>('td[tabindex="0"]')!.dataset['date']!);
    expect(error()).toBeNull();
    await press('Terminé');
    expect(input.value).toMatch(/^\d\d\/\d\d\/\d{4} hh:mm$/);
    expect(error()).toBe("Indiquez l'heure et les minutes.");
    await open();
    await press('Effacer');
    expect(input.value).toBe('jj/mm/aaaa hh:mm');
    expect(host.value()).toBeNull();
    expect(error()).toBeNull();
  });

  it('liste des heures : toute la journée au pas demandé, plus l\'heure tapée hors du pas ; bornes du jour choisi seulement', async () => {
    const { host, open, select, settle, pickDay } = await setup(HostComponent, (item) => {
      item.value.set('2026-11-12T14:37');
      item.min.set('2026-11-12T09:30');
      item.max.set('2026-11-20T18:00');
    });
    await open();
    const times = () => [...select().options].map((option) => option.value);
    const enabled = () => [...select().options].filter((option) => !option.disabled).map((option) => option.value);
    expect(times()).toHaveLength(97);
    expect(select().value).toBe('14:37');
    expect(enabled()[0]).toBe('09:30');
    expect(enabled().at(-1)).toBe('23:45');
    await pickDay('2026-11-20');
    expect(enabled().at(-1)).toBe('18:00');
    host.minuteStep.set(60);
    await settle();
    expect(times()).toHaveLength(25);
    for (const invalid of [0, -5, NaN, 1440]) {
      host.minuteStep.set(invalid);
      await settle();
      expect(times()).toHaveLength(97);
    }
  });

  it('un jour sans aucune heure permise ne se choisit pas ; une borne sans heure vaut toute la journée', async () => {
    const { host, open, select, settle } = await setup(HostComponent, (item) => {
      item.value.set('2026-11-20T10:00');
      item.min.set('2026-11-12T23:50');
      item.max.set('2026-11-20');
    });
    await open();
    const disabled = (iso: string) => panel()!.querySelector(`td[data-date="${iso}"]`)!.getAttribute('aria-disabled') === 'true';
    expect([disabled('2026-11-12'), disabled('2026-11-13'), disabled('2026-11-20'), disabled('2026-11-21')]).toEqual([true, false, false, true]);
    expect([...select().options].every((option) => !option.disabled)).toBe(true);
    host.allDay.set(true);
    await settle();
    expect(disabled('2026-11-12')).toBe(false);
  });

  it('journée entière : l\'heure disparaît sans perdre la date, et revient', async () => {
    const { host, input, settle, open, pickDay } = await setup(HostComponent, (item) => item.value.set('2026-11-12T14:30'));
    host.allDay.set(true);
    await settle();
    expect(input.value).toBe('12/11/2026');
    expect(host.value()).toBe('2026-11-12T14:30');
    await open();
    expect(panel()!.querySelector('select')).toBeNull();
    await pickDay('2026-11-20');
    expect(panel()).toBeNull();
    host.allDay.set(false);
    await settle();
    expect(input.value).toBe('20/11/2026 14:30');
  });

  it('journée entière : une date déjà tapée sans heure devient valable, à minuit ; vidée, la valeur est nulle', async () => {
    const { host, input, settle, keys, key, blur, error } = await setup(HostComponent);
    await keys('12112026');
    await blur();
    host.allDay.set(true);
    await settle();
    expect(host.value()).toBe('2026-11-12T00:00');
    expect(error()).toBeNull();
    input.focus();
    await key('Backspace');
    await key('ArrowRight');
    await key('Backspace');
    await key('ArrowRight');
    await key('Backspace');
    await blur();
    expect(host.value()).toBeNull();
    expect(error()).toBeNull();
  });

  it('journée entière : « 14:mm » garde 14 h ; une heure seule collée est ignorée', async () => {
    const { host, input, settle, keys, paste } = await setup(HostComponent);
    await keys('1211202614');
    host.allDay.set(true);
    await settle();
    await paste('17:45');
    host.allDay.set(false);
    await settle();
    expect(input.value).toBe('12/11/2026 14:00');
  });

  it('désactivé ou en lecture seule : ni bouton ni saisie', async () => {
    const { host, input, button, settle, keys } = await setup(HostComponent, (item) => item.value.set('2026-11-12T14:30'));
    host.readonly.set(true);
    await settle();
    await keys('0101');
    expect(host.value()).toBe('2026-11-12T14:30');
    expect(button()).toBeNull();
    host.disabled.set(true);
    await settle();
    expect(input.disabled).toBe(true);
  });
});

describe('lc-date-time-input, mode natif', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [{ provide: LC_DATE_PICKER, useValue: 'native' }] }));

  it('champ `datetime-local`, puis `date` en journée entière : l\'heure est gardée', async () => {
    const { host, input, settle } = await setup(HostComponent, (item) => {
      item.value.set('2026-11-12T14:30');
      item.min.set('2026-11-01T08:00');
    });
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await settle();
    };
    expect([input.type, input.value, input.min]).toEqual(['datetime-local', '2026-11-12T14:30', '2026-11-01T08:00']);
    await type('2026-11-13T09:07');
    expect(host.value()).toBe('2026-11-13T09:07');
    host.allDay.set(true);
    await settle();
    expect([input.type, input.value, input.min]).toEqual(['date', '2026-11-13', '2026-11-01']);
    await type('2026-11-14');
    expect(host.value()).toBe('2026-11-14T09:07');
    host.allDay.set(false);
    await settle();
    expect([input.type, input.value]).toEqual(['datetime-local', '2026-11-14T09:07']);
    await type('');
    expect(host.value()).toBeNull();
  });
});

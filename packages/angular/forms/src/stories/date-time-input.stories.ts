import { Component, computed, signal } from '@angular/core';
import { FormField, MIN, createMetadataKey, form, metadata, validate } from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
// Le projet Vitest « storybook » ne charge pas les feuilles globales d'angular.json : on les charge ici pour mesurer le vrai rendu.
import '../../../../tokens/dist/css/lc-tokens.css';
import '../../../../tokens/dist/css/theme-default.css';
import '../../../../tokens/dist/css/theme-dark.css';
import '../../../../tokens/dist/css/base.css';
import '../../../styles/ui-angular.css';
import { commonArgTypes, fixedExample, withDatePicker } from '@lc/storybook';
import { LcDateTimeInputComponent, LcFormFieldComponent, LcSwitchComponent } from '@lionelcointot/ui-angular/forms';

/** Borne d'un champ `[formField]` : Angular la lit dans le schéma, pas dans le gabarit. */
const EARLIEST = createMetadataKey<string | undefined>();

@Component({
  selector: 'lc-date-time-input-demo',
  imports: [FormField, LcFormFieldComponent, LcDateTimeInputComponent, LcSwitchComponent],
  template: `
    <div style="display:grid;gap:var(--lc-sys-space-6);max-width:20rem;min-height:34rem;align-content:start">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span id="all-day">Journée entière</span>
        <button lcSwitch type="button" aria-labelledby="all-day" [(checked)]="allDay"></button>
      </div>
      <lc-form-field label="Début"><lc-date-time-input [formField]="f.start" [allDay]="allDay()" /></lc-form-field>
      <lc-form-field label="Fin"><lc-date-time-input [formField]="f.end" [allDay]="allDay()" /></lc-form-field>
      <p data-testid="value">{{ summary() }}</p>
    </div>
  `,
})
class DateTimeInputDemoComponent {
  protected readonly allDay = signal(false);
  protected readonly model = signal<{ start: string | null; end: string | null }>({ start: '2026-11-12T14:30', end: '2026-11-14T10:00' });
  protected readonly f = form(this.model, (path) => {
    metadata(path.end, EARLIEST, ({ valueOf }) => valueOf(path.start) ?? undefined);
    metadata(path.end, MIN, () => EARLIEST);
    validate(path.end, ({ value, valueOf }) => {
      // Journée entière : seuls les jours se comparent, l'heure cachée reste dans la valeur.
      const [start, end] = [valueOf(path.start), value()].map((moment) => (this.allDay() ? moment?.slice(0, 10) : moment));
      return start && end && end < start ? { kind: 'order', message: 'La fin est avant le début.' } : undefined;
    });
  });
  protected readonly summary = computed(() => `${this.model().start ?? 'aucun'} / ${this.model().end ?? 'aucune'}`);
}

/**
 * Date and time in one field (`lc-date-time-input`): the date field with two more segments (24-hour clock) and a time row under the calendar.
 * The value is a local ISO string (`yyyy-mm-ddThh:mm`) without a time zone, or `null` while the date or the time is missing. Any minute can be typed;
 * `minuteStep` only sets the pace of the list. `allDay` hides the time and keeps it. On a coarse pointer the field is the system's `datetime-local`.
 *
 * Import: `import { LcDateTimeInputComponent } from '@lionelcointot/ui-angular/forms';`
 */
const meta: Meta<LcDateTimeInputComponent> = {
  title: 'Forms/Date time input',
  component: LcDateTimeInputComponent,
  decorators: [moduleMetadata({ imports: [DateTimeInputDemoComponent, LcDateTimeInputComponent, LcFormFieldComponent] })],
  args: {
    allDay: false, minuteStep: 15, min: undefined, max: undefined, disabled: false, readonly: false, required: false, invalid: false, touched: false,
    size: 'medium', fillMode: 'solid', rounded: 'medium', ariaLabel: 'Date et heure',
  },
  argTypes: { size: commonArgTypes.size, fillMode: commonArgTypes.fillMode, rounded: commonArgTypes.rounded, min: { control: 'text' }, max: { control: 'text' } },
};
export default meta;
type Story = StoryObj<LcDateTimeInputComponent>;

const CALENDAR = withDatePicker('calendar');
const openedPanel = () => within(document.body).findByRole('dialog');
const closed = () => waitFor(() => expect(document.querySelector('lc-calendar-panel')).toBeNull());

/** Every input is bound: change them in the Controls panel (`min` and `max` take a local date and time such as 2026-11-30T18:00). */
export const Playground: Story = {
  // Contrôles sans effet dans l'état initial (bornes et pas lus par le panneau, erreur affichée après interaction) : vérifiés à la main.
  parameters: { controlsCheck: { stateDependent: ['min', 'max', 'minuteStep', 'invalid', 'touched'] } },
  render: (args) => ({
    props: { ...args, date: signal<string | null>('2026-11-12T14:30') },
    template: `
      <div style="max-width:20rem;min-height:34rem">
        <lc-date-time-input [(value)]="date" [allDay]="allDay" [minuteStep]="minuteStep" [min]="min || undefined" [max]="max || undefined" [disabled]="disabled"
          [readonly]="readonly" [required]="required" [invalid]="invalid" [touched]="touched" [size]="size" [fillMode]="fillMode" [rounded]="rounded"
          [ariaLabel]="ariaLabel" />
        <p style="margin-top:1rem">Valeur : {{ date() ?? 'aucune' }}</p>
      </div>`,
  }),
};

/** Real browser: a start and an end in a Signal Forms model, over several days; "Journée entière" hides both times and gives them back. */
export const StartAndEnd: Story = {
  parameters: fixedExample,
  render: () => ({ template: '<lc-date-time-input-demo />' }),
  decorators: [CALENDAR],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const start = await canvas.findByRole<HTMLInputElement>('textbox', { name: 'Début' });
    const end = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Fin' });
    const allDay = canvas.getByRole('switch', { name: 'Journée entière' });
    await userEvent.click(allDay);
    expect([start.value, end.value]).toEqual(['12/11/2026', '14/11/2026']);
    await userEvent.click(allDay);
    expect([start.value, end.value]).toEqual(['12/11/2026 14:30', '14/11/2026 10:00']);
  },
};

/** Real browser: the segments are typed in one go; a date left without a time says so under the field. */
export const TypedInOneGo: Story = {
  parameters: fixedExample,
  render: () => ({ template: '<div style="max-width:20rem"><lc-form-field label="Début"><lc-date-time-input /></lc-form-field></div>' }),
  decorators: [CALENDAR],
  play: async ({ canvasElement }) => {
    const input = await within(canvasElement).findByRole<HTMLInputElement>('textbox', { name: 'Début' });
    const selection = () => input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0);
    await userEvent.click(input);
    await userEvent.keyboard('12112026');
    expect(input.value).toBe('12/11/2026 hh:mm');
    expect(selection()).toBe('hh');
    input.blur();
    await waitFor(() => expect(canvasElement).toHaveTextContent("Indiquez l'heure et les minutes."));
    input.focus(); // la zone active, l'heure, est gardée
    expect(selection()).toBe('hh');
    await userEvent.keyboard('1437');
    expect(input.value).toBe('12/11/2026 14:37');
    await waitFor(() => expect(canvasElement).not.toHaveTextContent('Indiquez'));
    input.setSelectionRange(0, 0);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}5/3/2026 9:05');
    expect(input.value).toBe('05/03/2026 09:05');
  },
};

/** Real browser: the panel keeps the calendar of the date field, adds the time row and stays open until "Terminé"; a typed minute joins the list. */
export const Panel: Story = {
  parameters: fixedExample,
  render: () => ({ template: `<div style="max-width:20rem;min-height:34rem"><lc-date-time-input ariaLabel="Début" value="2026-11-12T14:37" /></div>` }),
  decorators: [CALENDAR],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: "Changer la date et l'heure, 12 novembre 2026, 14:37" }));
    const panel = await openedPanel();
    // `offset*` : la taille posée, sans l'échelle de l'animation d'ouverture.
    const width = (selector: string) => panel.querySelector<HTMLElement>(selector)!.offsetWidth;
    expect(width('.lc-calendar__footer')).toBe(width('.lc-calendar__grid')); // ni la ligne « Heure » ni le pied n'élargissent le panneau
    const time = within(panel).getByRole<HTMLSelectElement>('combobox', { name: 'Heure' });
    expect(time.value).toBe('14:37');
    expect(time.offsetHeight).toBeGreaterThanOrEqual(44);
    await userEvent.click(panel.querySelector('td[data-date="2026-11-20"]')!);
    await userEvent.selectOptions(time, '16:15');
    const input = canvas.getByRole<HTMLInputElement>('textbox');
    expect(input.value).toBe('20/11/2026 16:15');
    await userEvent.click(within(panel).getByRole('button', { name: 'Terminé' }));
    await closed();
    await waitFor(() => expect(canvas.getByRole('button', { name: /^Changer la date et l'heure, 20 / })).toHaveFocus());
  },
};

/** Field states: empty, with a value, all day, invalid, disabled, read-only (the last two without a button). */
export const States: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `
      <div style="display:grid;gap:var(--lc-sys-space-4);max-width:20rem">
        <lc-date-time-input ariaLabel="Vide" />
        <lc-date-time-input ariaLabel="Avec valeur" value="2026-11-12T14:30" />
        <lc-date-time-input ariaLabel="Journée entière" value="2026-11-12T14:30" allDay />
        <lc-date-time-input ariaLabel="Invalide" invalid touched />
        <lc-date-time-input ariaLabel="Désactivé" value="2026-11-12T14:30" disabled />
        <lc-date-time-input ariaLabel="Lecture seule" value="2026-11-12T14:30" readonly />
      </div>`,
  }),
  decorators: [CALENDAR],
  play: async ({ canvasElement }) => {
    expect(within(canvasElement).getAllByRole('button')).toHaveLength(4);
  },
};

/** Forced native mode: the browser's `input[type=datetime-local]`, and `input[type=date]` for a whole day. */
export const NativeMode: Story = {
  parameters: fixedExample,
  render: () => ({ template: '<lc-date-time-input-demo />' }),
  decorators: [withDatePicker('native')],
};

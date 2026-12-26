import { Component, signal } from '@angular/core';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcCodeInputComponent, LcFormFieldComponent } from '@lionelcointot/ui-angular/forms';

/**
 * Harnais de docs/specs/2026-12-champ-de-code.md, piloté par tools/qa/code-input-browser.mjs.
 * `#u1` (requis, 6 chiffres), `button#after`, `#u2` (16 par 4), `#u3` (15 par 5), puis les trois usages dans `#narrow` (280 px).
 * `window.__qa` : `value()` (modèle entier), `set(clé, v)` avec les clés u1, u2, u3.
 */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const keepCodeChar = (char: string) => (ALPHABET.includes(char.toUpperCase()) ? char.toUpperCase() : null);

@Component({
  selector: 'lc-qa-code-input',
  imports: [LcCodeInputComponent, LcFormFieldComponent, FormField],
  template: `
    <lc-form-field id="u1" label="Code à six chiffres" required>
      <lc-code-input [formField]="f.u1" />
    </lc-form-field>
    <button id="after" type="button">Ailleurs</button>
    <lc-form-field id="u2" label="Code de secours">
      <lc-code-input [formField]="f.u2" [length]="16" [groupSize]="4" [mapChar]="mapChar" />
    </lc-form-field>
    <lc-form-field id="u3" label="Code de récupération">
      <lc-code-input [formField]="f.u3" [length]="15" [groupSize]="5" [mapChar]="mapChar" />
    </lc-form-field>
    <div id="narrow" style="inline-size: 280px; margin-block-start: 1rem">
      <lc-form-field id="narrow-u1" label="Six, étroit"><lc-code-input [formField]="f.n1" /></lc-form-field>
      <lc-form-field id="narrow-u2" label="Seize, étroit"><lc-code-input [formField]="f.n2" [length]="16" [groupSize]="4" [mapChar]="mapChar" /></lc-form-field>
      <lc-form-field id="narrow-u3" label="Quinze, étroit"><lc-code-input [formField]="f.n3" [length]="15" [groupSize]="5" [mapChar]="mapChar" /></lc-form-field>
    </div>`,
})
class QaCodeInputComponent {
  protected readonly mapChar = keepCodeChar;
  protected readonly model = signal({ u1: '', u2: '', u3: '', n1: '123456', n2: 'ABCDEFGHJKMNPQRS', n3: 'ABCDEFGHJKMNPQR' });
  private readonly locked = signal(false);
  private readonly frozen = signal(false);
  protected readonly f = form(this.model, (p) => {
    required(p.u1, { message: 'Code requis' });
    disabled(p.u1, () => this.locked());
    readonly(p.u1, () => this.frozen());
  });

  constructor() {
    (window as unknown as { __qa: unknown }).__qa = {
      value: () => this.model(),
      set: (key: string, code: string) => this.model.update((m) => ({ ...m, [key]: code })),
      lock: (on: boolean) => this.locked.set(on),
      freeze: (on: boolean) => this.frozen.set(on),
    };
  }
}

const meta: Meta = {
  title: 'QA/Forms/Code input',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaCodeInputComponent] })],
  render: () => ({ template: `<lc-qa-code-input />` }),
};
export default meta;
export const Acceptance: StoryObj = {};

import { Component } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';

/**
 * Support de CA-1 à CA-8 de la spec 2026-12-defilement-du-texte (tâche T3) ; piloté par `node tools/qa/text-scroll-browser.mjs`.
 * Titres `#t-*` (`lcPageHeaderTitle`) et textes coupés `#x-*` (`lcTruncate`), tous dans une boîte de 200 px ; `-default` sans réglage (jetons du thème),
 * `-once`, `-bf`, `-loop` réglés sur l'élément (vite : 300 px/s, pause 300 ms), `-short` tient dans la boîte.
 */
@Component({
  selector: 'lc-qa-text-scroll',
  imports: [LcTruncateDirective, LcPageHeaderTitleDirective],
  template: `
    <div style="width:200px;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--lc-sys-space-4)">
      <h1 id="t-default" lcPageHeaderTitle>{{ long }}</h1>
      <h1 id="t-once" [lcPageHeaderTitle]="{ mode: 'once', speed: 300, pause: 300 }">{{ long }}</h1>
      <h1 id="t-bf" [lcPageHeaderTitle]="{ mode: 'back-and-forth', speed: 300, pause: 300 }">{{ long }}</h1>
      <h1 id="t-loop" [lcPageHeaderTitle]="{ mode: 'loop', speed: 300, pause: 300 }">{{ long }}</h1>
      <h1 id="t-short" lcPageHeaderTitle>Courte</h1>
      <div><span id="x-default" lcTruncate tabindex="0">{{ long }}</span></div>
      <div><span id="x-once" [lcTruncate]="{ mode: 'once', speed: 300, pause: 300 }">{{ long }}</span></div>
      <div><span id="x-bf" [lcTruncate]="{ mode: 'back-and-forth', speed: 300, pause: 300 }">{{ long }}</span></div>
      <div><span id="x-loop" [lcTruncate]="{ mode: 'loop', speed: 300, pause: 300 }">{{ long }}</span></div>
      <div><span id="x-short" lcTruncate>Court</span></div>
    </div>
  `,
})
class QaTextScrollComponent {
  protected readonly long = 'Fuite d’eau dans le local technique du sous-sol, côté parking de la résidence';
}

const meta: Meta = {
  title: 'QA/Motion/Text scroll acceptance',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [QaTextScrollComponent] })],
};
export default meta;
type Story = StoryObj;

export const Scroll: Story = { render: () => ({ template: '<lc-qa-text-scroll />' }) };

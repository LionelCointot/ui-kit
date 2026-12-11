import { Component } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcTruncateDirective } from '@lionelcointot/ui-angular';
import { LcPageHeaderTitleDirective } from '@lionelcointot/ui-angular/layout';

/**
 * Support de CA-1 à CA-8 (tâche T3) et CA-11, CA-12 (tâche T5) de la spec 2026-12-defilement-du-texte ; piloté par `node tools/qa/text-scroll-browser.mjs`.
 * Titres `#t-*` (`lcPageHeaderTitle`) et textes coupés `#x-*` (`lcTruncate`), tous dans une boîte de 200 px ; `-default` sans réglage (jetons du thème),
 * `-once`, `-bf`, `-loop` réglés sur l'élément (vite : 300 px/s, pause 300 ms), `-short` tient dans la boîte.
 * Textes coupés `#v-*` (T5) : `-loop` en `trigger: 'visible'`, `-short` qui tient, `-hover` en `trigger: 'hover'` explicite ; un grand vide `#spacer` sous eux
 * permet de les faire sortir de l'écran en défilant la page.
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
      <div><span id="v-loop" [lcTruncate]="{ trigger: 'visible', mode: 'loop', speed: 300, pause: 300 }">{{ long }}</span></div>
      <div><span id="v-short" [lcTruncate]="{ trigger: 'visible' }">Court</span></div>
      <div><span id="v-hover" [lcTruncate]="{ trigger: 'hover', mode: 'loop', speed: 300, pause: 300 }">{{ long }}</span></div>
    </div>
    <a id="z-link" href="#z-cible" data-lc-truncate-zone style="display:block;width:200px;padding:24px"><span id="z-text" lcTruncate>{{ long }}</span></a>
    <div id="spacer" style="block-size:300vh"></div>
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

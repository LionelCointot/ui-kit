import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcThemeToggleComponent } from '@lionelcointot/ui-angular';
import { LcNavItemComponent, LcNavListComponent } from '@lionelcointot/ui-angular/navigation';

// Fixture de la spec 2026-12-cadre-telephone, CT-CA-8 (`button[lcNavItem]`, `lc-theme-toggle labelled`) : pilotée par `node tools/qa/cadre-telephone-browser.mjs`, sans `play`.

/** `#collapse` replie ou déplie la navigation ; `#act` est le bouton de navigation, `lc-theme-toggle` la bascule avec libellé. */
@Component({
  selector: 'lc-nav-button-theme-qa',
  imports: [LcNavListComponent, LcNavItemComponent, LcThemeToggleComponent],
  template: `<nav aria-label="QA" style="max-width:16rem;padding:8px">
    <button id="collapse" type="button" (click)="collapsed.set(!collapsed())">Replier</button>
    <lc-nav-list [collapsed]="collapsed()">
      <button id="act" lcNavItem type="button" icon="log-out">Se déconnecter</button>
      <lc-theme-toggle [labelled]="true" />
    </lc-nav-list>
  </nav>`,
})
class NavButtonThemeQaComponent {
  protected readonly collapsed = signal(false);
}

const meta: Meta = {
  title: 'QA/Navigation/Nav button and theme',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [NavButtonThemeQaComponent] })],
};
export default meta;
type Story = StoryObj;

export const Acceptance: Story = { render: () => ({ template: `<lc-nav-button-theme-qa />` }) };

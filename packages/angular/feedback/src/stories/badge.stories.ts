import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcButtonComponent } from '@lionelcointot/ui-angular';
import { StoryMotionNoticeComponent, fixedExample, replayable, sizeOptions } from '@lc/storybook';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';

/** Demo of the `Animation` story (d17, d44): a status badge never animates, neither when it appears nor when its status changes. */
@Component({
  selector: 'lc-badge-animation-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LcBadgeComponent, LcButtonComponent, StoryMotionNoticeComponent],
  template: `
    <lc-story-motion-notice />
    <section #appear data-demo="d17">
      <p><button lcButton fillMode="outline" size="small" (click)="appearing.replay(appear)">Rejouer</button> Aucun mouvement, exprès.</p>
      @for (key of appearing.keys(); track key) {
        <lc-badge status="success">Opérationnel</lc-badge>
      }
    </section>
    <section #change data-demo="d44">
      <p><button lcButton fillMode="outline" size="small" (click)="changing.replay(change)">Rejouer</button> Le statut change sans mouvement, exprès.</p>
      <lc-badge [status]="degraded() ? 'warning' : 'success'">{{ degraded() ? 'Dégradé' : 'Opérationnel' }}</lc-badge>
    </section>`,
})
class BadgeAnimationDemoComponent {
  protected readonly degraded = signal(false);
  protected readonly appearing = replayable();
  protected readonly changing = replayable({ reset: () => this.degraded.set(false), play: () => this.degraded.set(true) });
}

const KINDS = [
  { kind: 'success', label: 'Opérationnel' },
  { kind: 'error', label: 'En panne' },
  { kind: 'warning', label: 'Dégradé' },
  { kind: 'highlight', label: 'Intermittent' },
  { kind: 'info', label: 'Maintenance prévue' },
  { kind: 'neutral', label: 'Inconnu' },
] as const;

/**
 * Text badge. With `status` it becomes a status pill: a colored badge with a role-specific icon, so the state never relies on color alone.
 * Six statuses (`success`, `error`, `warning`, `highlight`, `info`, `neutral`); the icon can be replaced; `themeColor` and `fillMode` are ignored then.
 *
 * Import: `import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';`
 */
const meta: Meta<LcBadgeComponent> = {
  title: 'Feedback/Badge',
  component: LcBadgeComponent,
  decorators: [moduleMetadata({ imports: [LcBadgeComponent, LcButtonComponent, BadgeAnimationDemoComponent] })],
  argTypes: {
    status: { control: 'select', options: [undefined, ...KINDS.map((item) => item.kind)] },
    size: { control: 'inline-radio', options: [...sizeOptions] },
    icon: { control: 'text' },
    // Sans effet avec `status` (le Playground le pose) : voir `HighlightRole` pour les deux entrées.
    themeColor: { control: false },
    fillMode: { control: false },
  },
  args: { status: 'success', size: 'medium', icon: undefined },
};
export default meta;
type Story = StoryObj<LcBadgeComponent>;

/** Every status input is bound: change them in the Controls panel. `themeColor` and `fillMode` apply without `status` only. */
export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<lc-badge [status]="status" [size]="size" [icon]="icon">Statut du service</lc-badge>`,
  }),
};

/** One distinct icon per status: the state stays readable in grayscale and for color-blind users. */
export const ByKind: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { kinds: KINDS },
    template: `<div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap;align-items:center">
      @for (item of kinds; track item.kind) { <lc-badge [status]="item.kind">{{ item.label }}</lc-badge> }</div>`,
  }),
};

/** Every status in `small`, `medium` and `large`. */
export const Sizes: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { kinds: KINDS },
    template: `<div style="display:grid;gap:var(--lc-sys-space-default)">
      @for (size of ['small', 'medium', 'large']; track size) {
        <div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap;align-items:center">
          @for (item of kinds; track item.kind) { <lc-badge [status]="item.kind" [size]="size">{{ item.label }}</lc-badge> }
        </div>
      }</div>`,
  }),
};

/** The `icon` input replaces the default icon of the status. */
export const CustomIcon: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap">
      <lc-badge status="highlight" icon="refresh-cw">Synchronisation</lc-badge>
      <lc-badge status="neutral" icon="git-branch">Branche principale</lc-badge></div>`,
  }),
};

/** Long texts: the text of a badge stays on one line, cut by "…" in every mode (scrolls on hover or focus, once on touch screens). A badge is never wider than `--lc-badge-max-width` nor than its container. */
export const LongTexts: Story = {
  name: 'Textes longs',
  parameters: fixedExample,
  render: () => ({
    props: { long: 'Résolution votée à la majorité de l’article 25 lors de l’assemblée générale extraordinaire de la copropriété' },
    template: `
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:var(--lc-sys-space-3)">
        <div style="width:10rem"><lc-badge>{{ long }}</lc-badge></div>
        <div style="width:10rem"><lc-badge fillMode="solid" themeColor="primary">{{ long }}</lc-badge></div>
        <div style="width:10rem"><lc-badge status="warning">{{ long }}</lc-badge></div>
        <div><lc-badge status="success">{{ long }}</lc-badge></div>
      </div>`,
  }),
};

const ANIMATION_CODE = `import { Component } from '@angular/core';
import { LcBadgeComponent } from '@lionelcointot/ui-angular/feedback';

@Component({
  selector: 'app-example',
  imports: [LcBadgeComponent],
  template: \`<lc-badge status="success">Opérationnel</lc-badge>\`,
})
export class ExampleComponent {}`;

/** A status badge does not move on purpose: it appears at once and a new status replaces the old one without any transition. "Rejouer" shows it again, then changes its status. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  render: () => ({ template: '<lc-badge-animation-demo />' }),
};

/** The `highlight` role is also available on `lc-badge` and `button[lcButton]`. */
export const HighlightRole: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { fills: ['solid', 'flat', 'outline'] },
    template: `<div style="display:grid;gap:var(--lc-sys-space-default)">
      <div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap;align-items:center">
        @for (fill of fills; track fill) { <lc-badge themeColor="highlight" [fillMode]="fill">Nouveau</lc-badge> }</div>
      <div style="display:flex;gap:var(--lc-sys-space-tight);flex-wrap:wrap;align-items:center">
        @for (fill of fills; track fill) { <button lcButton themeColor="highlight" [fillMode]="fill">Action</button> }</div></div>`,
  }),
};

import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { StoryMotionNoticeComponent, fixedExample, sizeOptions } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent, LC_DEFAULT_ICONS, LC_ICON_CATALOG, LC_LABELS_FR } from '@lionelcointot/ui-angular';

const ALL_NAMES = Object.keys(LC_DEFAULT_ICONS).sort();

const BY_FAMILY = Object.keys(LC_ICON_CATALOG)
  .sort()
  .reduce<{ title: string; names: string[] }[]>((groups, name) => {
    const title = LC_LABELS_FR.iconCatalog.families[LC_ICON_CATALOG[name].family];
    const group = groups.find((entry) => entry.title === title);
    if (group) group.names.push(name);
    else groups.push({ title, names: [name] });
    return groups;
  }, []);

type IconArgs = LcIconComponent & { filter: string };

/**
 * Inline SVG icon (`currentColor`), decorative by default and labelled when `label` is provided.
 * `size="inherit"` follows `--lc-icon-size` (set by buttons, for example) or the text size.
 * Register more icons with `provideLcIcons()`.
 *
 * Import: `import { LcIconComponent, provideLcIcons } from '@lionelcointot/ui-angular';`
 */
const meta: Meta<IconArgs> = {
  title: 'Foundations/Icons',
  component: LcIconComponent,
  decorators: [moduleMetadata({ imports: [LcIconComponent] })],
  args: { name: 'search', size: 'inherit', label: undefined },
  argTypes: {
    name: { control: 'select', options: ALL_NAMES },
    size: { control: 'inline-radio', options: ['inherit', ...sizeOptions] },
    label: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj<IconArgs>;

/** Every input is bound: pick a registered icon, a size and an optional accessible label. */
export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<div style="font-size:2rem"><lc-icon [name]="name" [size]="size" [label]="label" /></div>`,
  }),
};

/** All registered icons: type in the `filter` control to narrow the list by name, `size` changes the preview. */
export const Gallery: Story = {
  args: { filter: '', size: 'large' },
  argTypes: { name: { table: { disable: true } }, label: { table: { disable: true } }, filter: { control: 'text' } },
  render: (args) => ({
    props: {
      ...args,
      visible: (filter: string) => ALL_NAMES.filter((name) => name.includes((filter ?? '').trim().toLowerCase())),
    },
    template: `
      <p style="margin:0 0 var(--lc-sys-space-default)">{{ visible(filter).length }} / ${ALL_NAMES.length} icônes</p>
      <ul style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-4);margin:0;padding:0;list-style:none">
        @for (name of visible(filter); track name) {
          <li style="display:grid;justify-items:center;gap:var(--lc-sys-space-2);width:120px">
            <lc-icon [name]="name" [size]="size" /><code>{{ name }}</code></li>
        } @empty { <li>Aucune icône ne correspond.</li> }
      </ul>`,
  }),
};

/** The three fixed sizes, and `inherit` following the surrounding text. */
export const Sizes: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="display:flex;gap:var(--lc-sys-space-4);align-items:center">
      <lc-icon name="bell" size="small" /><lc-icon name="bell" size="medium" /><lc-icon name="bell" size="large" />
      <span style="font-size:2rem"><lc-icon name="bell" /></span></div>`,
  }),
};

/** With a `label`, the icon becomes an image for assistive technologies; without, it is hidden from them. */
export const AccessibleName: Story = {
  parameters: fixedExample,
  render: () => ({
    template: `<div style="display:flex;gap:var(--lc-sys-space-4);align-items:center">
      <lc-icon name="circle-alert" size="large" label="Attention" /><lc-icon name="circle-alert" size="large" /></div>`,
  }),
};

const ANIMATION_CODE = `import { Component, signal } from '@angular/core';
import { LcButtonComponent, LcIconComponent } from '@lionelcointot/ui-angular';

@Component({
  selector: 'app-example',
  imports: [LcButtonComponent, LcIconComponent],
  template: \`
    <button lcButton type="button" fillMode="flat" iconOnly [attr.aria-label]="visible() ? 'Masquer' : 'Afficher'" (click)="visible.set(!visible())">
      <lc-icon [name]="visible() ? 'eye-off' : 'eye'" />
    </button>
    <!-- data-lc-still : le changement est immédiat -->
    <lc-icon data-lc-still [name]="visible() ? 'eye-off' : 'eye'" />\`,
})
export class ExampleComponent {
  readonly visible = signal(false);
}`;

/** When `name` changes, the icons cross-fade; nothing moves on first display. `data-lc-still` keeps the change instant. */
export const Animation: Story = {
  parameters: { ...fixedExample, docs: { source: { code: ANIMATION_CODE } } },
  decorators: [moduleMetadata({ imports: [LcButtonComponent, StoryMotionNoticeComponent] })],
  render: () => ({
    props: { visible: false },
    template: `
      <lc-story-motion-notice />
      <button lcButton type="button" fillMode="flat" iconOnly [attr.aria-label]="visible ? 'Masquer' : 'Afficher'" (click)="visible = !visible">
        <lc-icon [name]="visible ? 'eye-off' : 'eye'" />
      </button>
      <button lcButton type="button" fillMode="flat" iconOnly [attr.aria-label]="visible ? 'Masquer, sans animation' : 'Afficher, sans animation'" (click)="visible = !visible">
        <lc-icon data-lc-still [name]="visible ? 'eye-off' : 'eye'" />
      </button>`,
  }),
};

/** The icons grouped by family (`LC_ICON_CATALOG`), each with its label from `LC_LABELS.iconCatalog`. Pick icons by name, store the name. */
export const ByFamily: Story = {
  parameters: {
    ...fixedExample,
    docs: {
      source: {
        code: `import { LC_ICON_CATALOG, LC_LABELS } from '@lionelcointot/ui-angular';

// LC_ICON_CATALOG[name].family -> 'water', 'electricity', ...
// inject(LC_LABELS).iconCatalog.families[family] and .icons[name] -> localised labels`,
      },
    },
  },
  render: () => ({
    props: { groups: BY_FAMILY, labels: LC_LABELS_FR.iconCatalog.icons },
    template: `
      @for (group of groups; track group.title) {
        <section style="margin-block-end:var(--lc-sys-space-default)">
          <h3 style="margin:0 0 var(--lc-sys-space-default)">{{ group.title }}</h3>
          <ul style="display:flex;flex-wrap:wrap;gap:var(--lc-sys-space-4);margin:0;padding:0;list-style:none">
            @for (name of group.names; track name) {
              <li style="display:grid;justify-items:center;gap:var(--lc-sys-space-2);width:120px;text-align:center">
                <lc-icon [name]="name" size="large" /><span>{{ labels[name] }}</span><code>{{ name }}</code></li>
            }
          </ul>
        </section>
      }`,
  }),
};

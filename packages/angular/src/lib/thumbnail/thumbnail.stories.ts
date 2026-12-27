import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fixedExample } from '@lc/storybook';
import { LcButtonComponent, LcIconComponent, LcThumbnailComponent } from '@lionelcointot/ui-angular';
import { LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective } from '@lionelcointot/ui-angular/navigation';

// Images fictives embarquées (SVG en data URI) : aucune dépendance réseau dans Storybook.
const picture = (fill: string): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${fill}"/><circle cx="130" cy="150" r="70" fill="#888888"/></svg>`);

const LIGHT = picture('#ffffff');
const DARK = picture('#000000');
const COLOUR = picture('#2a78d6');

/**
 * Thumbnail of a file: the preview edge to edge, an optional action on its top end corner (`[lcThumbnailAction]`), the name and free content under it.
 * The application names the action ("Retirer {nom}", "Actions pour {nom}") and decides what it does; open the image with `LcImageViewerService`.
 *
 * Import: `import { LcThumbnailComponent } from '@lionelcointot/ui-angular';`
 */
const meta: Meta<LcThumbnailComponent> = {
  title: 'Data/Thumbnail',
  component: LcThumbnailComponent,
  decorators: [moduleMetadata({ imports: [LcThumbnailComponent, LcButtonComponent, LcIconComponent, LcMenuComponent, LcMenuItemComponent, LcMenuTriggerDirective] })],
  args: { name: 'jardin.svg', src: COLOUR, icon: 'file-text', showName: true, openable: true },
};
export default meta;
type Story = StoryObj<LcThumbnailComponent>;

/** Every input is bound. An empty `src` shows the icon. */
export const Playground: Story = {
  parameters: { controlsCheck: { stateDependent: ['icon'] } },
  render: (args) => ({
    props: args,
    template: `<div style="inline-size:calc(var(--lc-sys-space-8) * 5)">
      <lc-thumbnail [name]="name" [src]="src || undefined" [icon]="icon" [showName]="showName" [openable]="openable">
        <button lcThumbnailAction lcButton iconOnly type="button" [attr.aria-label]="'Retirer ' + name"><lc-icon name="x" /></button>
      </lc-thumbnail>
    </div>`,
  }),
};

/** A grid: remove, a menu of actions, a light and a dark picture, a file without preview, an error in words under it. */
export const Grid: Story = {
  parameters: fixedExample,
  render: () => ({
    props: { light: LIGHT, dark: DARK, colour: COLOUR },
    template: `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--lc-thumbnail-min-size),1fr));gap:var(--lc-sys-space-tight);max-inline-size:calc(var(--lc-sys-space-8) * 20)">
      <lc-thumbnail name="neige.svg" [src]="light" showName openable>
        <button lcThumbnailAction lcButton iconOnly type="button" aria-label="Retirer neige.svg"><lc-icon name="x" /></button>
      </lc-thumbnail>
      <lc-thumbnail name="nuit.svg" [src]="dark" showName openable>
        <button lcThumbnailAction lcButton iconOnly type="button" aria-label="Actions pour nuit.svg" [lcMenuTriggerFor]="menu"><lc-icon name="ellipsis-vertical" /></button>
        <span>Ajoutée par Alex</span>
      </lc-thumbnail>
      <lc-thumbnail name="compte-rendu.pdf" showName>
        <button lcThumbnailAction lcButton iconOnly type="button" aria-label="Retirer compte-rendu.pdf"><lc-icon name="x" /></button>
      </lc-thumbnail>
      <lc-thumbnail name="atelier.svg" [src]="colour" showName>
        <span style="display:flex;gap:var(--lc-sys-space-1);color:var(--lc-sys-color-error)"><lc-icon name="circle-alert" />Envoi en échec</span>
      </lc-thumbnail>
    </div>
    <lc-menu #menu ariaLabel="Actions"><button lcMenuItem type="button">Renommer</button><button lcMenuItem type="button">Retirer</button></lc-menu>`,
  }),
};

# @lionelcointot/ui-angular

Composants Angular 22 du ui-kit (préfixe `lc`), pilotés par les design tokens de `@lionelcointot/ui-tokens`.
Standalone, `OnPush`, zoneless, signaux. Aucune logique ni vocabulaire métier.

## Installation

```bash
npm i @lionelcointot/ui-tokens @lionelcointot/ui-angular @angular/cdk
npm i echarts   # seulement si vous importez @lionelcointot/ui-angular/charts
npm i pdfjs-dist   # seulement si la visionneuse (overlay) montre des PDF
```

Node.js ≥ 24.15 est requis par Angular CLI 22.

### Styles (ordre d'import)

Dans `angular.json` (`styles`) ou dans la feuille globale de l'application :

```css
@import '@lionelcointot/ui-tokens/css/lc-tokens.css';     /* référence + tokens de composant */
@import '@lionelcointot/ui-tokens/css/theme-default.css'; /* thème clair (:root, [data-theme="default"]) */
@import '@lionelcointot/ui-tokens/css/theme-dark.css';    /* thème sombre ([data-theme="dark"]) */
@import '@lionelcointot/ui-tokens/css/base.css';          /* base : box-sizing, corps, focus, .lc-visually-hidden */
@import '@lionelcointot/ui-angular/styles/ui-angular.css'; /* directives sur éléments natifs (lcInput, lcSelect, lcCheckbox, lcRadio) */
```

Les composants à gabarit portent leurs styles encapsulés ; la feuille `ui-angular.css` ne stylise que les
directives posées sur des éléments natifs sans gabarit (`input[lcInput]`, `textarea[lcInput]`, `select[lcSelect]`,
`input[type=checkbox][lcCheckbox]`, `input[type=radio][lcRadio]`). Tous les styles n'utilisent que des variables CSS
(`--lc-<composant>-*` avec repli sur `--lc-sys-*`).

### Configuration

```ts
bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideLcUiKit({ locale: 'fr-FR', currency: 'EUR' }), // valeurs par défaut ; pose aussi data-lc-modality sur <html> (contour de focus au clavier seulement) et rend visible un appui très bref
    provideLcIcons({ 'mon-icone': '<svg …>…</svg>' }),     // facultatif : icônes supplémentaires
  ],
});
```

## Points d'entrée

| Point d'entrée | Contenu |
|---|---|
| `@lionelcointot/ui-angular` | types communs, `provideLcUiKit`, `LC_LABELS`, `LcFormatService`, pipes, `LcThemeService`, `button[lcButton]`, `a[lcButton]`, `lc-button-group`, `lc-icon`, `provideLcIcons`, `lc-spinner`, `lc-skeleton`, `lc-thumbnail` (vignette d'un fichier) |
| `…/forms` | `lc-form-field`, `input[lcInput]`, `textarea[lcInput]`, `select[lcSelect]`, `input[type=checkbox][lcCheckbox]`, `lc-radio-group` + `input[type=radio][lcRadio]`, `button[lcSwitch]`, `lc-number-input` (`format` : number, money, percent), `lc-date-input`, `lc-date-time-input` (date et heure dans un seul champ), `lc-password-input`, `lc-code-input` (code en cases), `lc-segmented-control`, `lc-combobox` (+ `[lcComboboxOption]`, `lcHighlight`, `lcFilterOptions`), `lc-slider`, `lc-file-upload`, `lc-file-slot` (emplacement de fichier en ligne), `lc-list-editor`, `form[formRoot]` (`LcFormErrorsDirective` : première erreur montrée à la validation) |
| `…/geo` | `provideLcGeo`, `LcGeoDataSource`, `lc-code-select` (région, département), `lc-commune-input`, `lc-address-input` (régions, départements, communes et adresses françaises depuis les API officielles ; importe `forms` ; [README](geo/README.md)) |
| `…/feedback` | `lc-alert`, `LcToastService` + `lc-toast-outlet`, `lc-badge`, `lc-progress-bar`, `lc-empty-state`, `lc-error-state` |
| `…/overlay` | `LcDialogService`, `lc-dialog`, `LC_DIALOG_DATA`, `LcDialogRef`, `lc-sheet` (feuille du bas ; `<dialog>` modal dans la *top layer* : un panneau CDK ouvert depuis la feuille peut rester caché), `[lcTooltip]`, `button[lcButton][lcLongPress]` (appui maintenu), `LcImageViewerService` (visionneuse plein écran d'images et de PDF ; PDF : dépendance pair optionnelle `pdfjs-dist`, donnée par l'application dans l'option `pdf`) |
| `…/layout` | `lc-app-shell`, `lc-page`, `lc-stack`, `lc-grid` + `lc-grid-item`, `lc-card` + `lc-card-header` (+ `a[lcCardLink]`, carte cliquable), `lc-divider` |
| `…/navigation` | `lc-tabs` + `lc-tab` (`lcTabContent`), `lc-nav-list`, `lc-nav-group`, `a[lcNavItem]`, `lc-menu`, `[lcMenuTriggerFor]`, `button[lcMenuItem]`, `button[lcPopover]` (panneau ancré) |
| `…/data` | `lc-table` (+ `lcCell`, `ng-template[lcTableFooter]`), `lc-tree-table`, `lc-description-list`, `lc-kpi-card`, `ol[lcActivityFeed]` + `li[lcActivityItem]` |
| `…/charts` | `lc-line-chart`, `lc-area-chart`, `lc-bar-chart`, `lc-segmented-bar`, `lc-sparkline`, `lc-chart`, `provideLcCharts`, `LcChartThemeService` (ECharts 6, dépendance pair optionnelle `echarts`) |
| `…/calendar` | `lc-event-calendar` (événements datés au mois, à la semaine, au jour) + `ng-template[lcCalendarEvent]` ; n'importe que le principal ([usage](#calendrier-dévénements)) |
| `…/theme-builder` | `lc-theme-builder`, `lc-theme-editor`, `lc-theme-contrast-report`, `lc-theme-preview` (éditeur de thème en direct, export `.tokens.json` / `.css` ; à charger à la demande ; requiert `echarts`) |

L'API détaillée est dans `docs/specs/2026-11-catalogue-composants.md` et `docs/specs/2026-11-graphiques.md`.

## Calendrier d'événements

```html
<lc-event-calendar ariaLabel="Calendrier" [events]="events()" [(date)]="day"
  (rangeChange)="load($event)" (daySelect)="showDay($event)" (eventSelect)="open($event)">
  <button lcButton type="button" lcCalendarActions>Ajouter</button>
  <ng-template lcCalendarEvent let-event>{{ event.title }}</ng-template>
</lc-event-calendar>
```

Dates en « AAAA-MM-JJ » (journée entière) ou « AAAA-MM-JJTHH:mm », sans fuseau. Les cases se partagent la hauteur de l'hôte ; le gabarit ne contient rien d'interactif.

`[(view)]` vaut `month` (défaut), `week` ou `day` ; `dayStart` et `dayEnd` (8 et 19) disent la part de la journée montrée à l'ouverture de la semaine et du jour. Le gabarit reçoit `place` : `bar` (mois et bande du haut) ou `block` (grille d'heures). Un bouton intégré remonte d'un niveau ; le contrôle qui choisit directement une vue est à l'application.

**Ce que l'application doit fournir**
- La liste du jour choisi (volet ou feuille), à partir de `daySelect` : seul accès aux événements en points (calendrier étroit) et derrière « + n ».
- La catégorie en mots, dans cette liste ou une légende, et dans `description` : la couleur et la forme ne disent rien seules.

## Formulaires (Signal Forms)

Les contrôles composites implémentent `FormValueControl<T>` (ou `FormCheckboxControl` pour `button[lcSwitch]`) de
`@angular/forms/signals` : ils fonctionnent avec `[formField]` et avec `[(value)]`. `ControlValueAccessor` n'est pas
fourni pour l'instant (formulaires réactifs non pris en charge par les contrôles composites).

```html
<lc-form-field label="Montant" hint="Hors frais" [state]="form.amount()" [errors]="serverErrors.amount">
  <lc-number-input format="money" [formField]="form.amount" />
</lc-form-field>
```

## Menu, tableau, graphiques : usage

```html
<button lcButton [lcMenuTriggerFor]="actions">Actions</button>
<lc-menu #actions ariaLabel="Actions du scénario">
  <button lcMenuItem icon="pencil" (click)="rename()">Renommer</button>
  <lc-divider />
  <button lcMenuItem destructive (click)="remove()">Supprimer</button>
</lc-menu>

<lc-table caption="Échéancier" [data]="rows" [columns]="columns" [trackBy]="byId" [groupBy]="byYear" [footer]="totals" [(sort)]="sort">
  <ng-template lcCell="status" let-row>…</ng-template>
</lc-table>

<lc-area-chart title="Capital restant dû" [data]="series" [yAxis]="{ format: 'money' }" [stale]="recomputing()" />
```

Les graphiques chargent ECharts (~563 Kio minifiés) : à placer dans un `@defer (on viewport)`.

## Toasts et retour de page

`LcToastService.show({ kind, message, action?, durationMs? })` : sans `durationMs`, 4 s plus 0,1 s par mot, 7 s pour `warning`, 5 s au moins avec une `action` ; `error` reste. Le survol et le focus mettent en pause. Un toast à action ne part pas tant que la dernière entrée de la personne est le clavier (`data-lc-modality`, posé par `provideLcUiKit()`), même quand `durationMs` est donné [proposé].

`lc-page` accueille un retour à gauche du titre, fourni par l'application avec son nom accessible ; sur téléphone, `lc-app-shell` cache alors le retour de son en-tête :

```html
<lc-page title="Tableau de bord">
  <a lcPageBack lcButton iconOnly fillMode="flat" themeColor="neutral" routerLink="/demandes" aria-label="Retour à Demandes"><lc-icon name="chevron-left" /></a>
</lc-page>
```

## Panneau ancré (`[lcPopover]`)

Pour un contenu libre (titre, texte, action, liens) sous un bouton, sans voile. Le gabarit est créé à l'ouverture et détruit à la fermeture ;
`lcPopoverLabel` nomme le panneau. Le panneau n'a que la marge du menu (4 px) : **le gabarit porte la sienne**.

```html
<button lcButton [lcPopover]="alerts" lcPopoverLabel="Alertes">Alertes</button>
<ng-template #alerts>
  <div style="padding: var(--lc-sys-space-2)">…</div>
</ng-template>
```

La position est calculée à l'ouverture : un contenu qui grandit ensuite ne la fait pas recalculer (la hauteur reste bornée et défile).

## Appui maintenu (`[lcLongPress]`)

L'action part une fois, quand le bouton a été tenu assez longtemps (souris, doigt, Entrée ou Espace) ; un anneau se remplit autour. Un clic sans maintien
(technologie d'assistance) arme, un second confirme. `(click)` ne sert pas sur ce bouton. **Sans l'import de `LcLongPressDirective`, `(lcLongPress)` ne fait rien, sans erreur.**

```html
<button lcButton themeColor="neutral" fillMode="outline" (lcLongPress)="remove()"><lc-icon name="trash-2" /> Supprimer</button>
```

Durée : `--lc-long-press-duration` (1000 ms) ; couleur de l'anneau : `--lc-long-press-color` (texte par défaut). Les deux se posent sur le bouton ou un parent.

L'annonce au lecteur d'écran suppose la feuille `base.css` des jetons (style `cdk-visually-hidden`) : sans elle, le texte annoncé s'affiche dans la page.

## Développement

```bash
npm run build                                   # tokens puis bibliothèque (dist/ui-angular)
npx ng test ui-angular --watch=false            # tests Vitest
npm run storybook                               # Storybook sur http://localhost:6006
```

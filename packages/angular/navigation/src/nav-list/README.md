# Sous-rubriques du menu latéral (`lc-nav-list`, `a[lcNavItem]`)

Une rubrique du menu peut porter des sous-rubriques, à autant de niveaux que l'application en donne. Elles s'ouvrent en panneaux en cascade à droite du menu, ou niveau par niveau dans la liste. Spec : `docs/specs/2026-12-sous-rubriques-du-menu.md`.

```html
<lc-nav-list subNav="flyout" [subItemTemplate]="row">
  <a lcNavItem routerLink="/home" icon="house">Accueil</a>
  <a lcNavItem routerLink="/docs" icon="file-text" [subItems]="docs">Documents</a>
  <button lcNavItem type="button" icon="settings" [subItems]="settings">Réglages</button>
</lc-nav-list>
<ng-template #row let-item let-active="active">{{ item.label }} <small>{{ item.data }}</small></ng-template>
```

```ts
const docs: readonly LcNavSubItem[] = [
  { label: 'Brouillons', icon: 'file-text', children: [{ label: 'En cours', routerLink: '/docs/drafts/current', data: 7 }] },
  { label: 'Tous les documents', routerLink: '/docs/all', children: [{ label: 'Récents', routerLink: '/docs/all/recent' }] },
  { label: 'Lettres', action: () => print() },
  { label: 'Archives' }, // ni adresse, ni action, ni enfants : ligne inerte
];
```

## Entrées et types
- `lc-nav-list` : `subNav: 'page' | 'flyout'` (défaut `page` : `subItems` est ignoré, la rubrique est un simple lien) ; `subItemTemplate: TemplateRef<LcNavSubItemContext>`, gabarit de l'intérieur d'une ligne, à tous les niveaux (non défini : icône et libellé). La flèche, l'élément (lien ou bouton) et ses attributs restent au kit.
- `a[lcNavItem]`, `button[lcNavItem]` : `subItems: readonly LcNavSubItem[]`, utilisé seulement dans une liste en `flyout`. Un lien avec `subItems` doit avoir un `routerLink` (avertissement en développement) ; sans adresse, utiliser `button[lcNavItem]`.
- `LcNavSubItem` : `label`, `icon?`, `routerLink?` (chaîne ou segments, résolue depuis la racine), `action?`, `children?`, `data?` (propre à l'application, lue par son gabarit seulement). Adresse et action ensemble : l'adresse l'emporte. `children: []` vaut absent.
- `LcNavSubItemContext` : `$implicit` (la sous-rubrique, avec `data`), `active` (page en cours ou l'un de ses ancêtres) et `icons` (une ligne du même niveau ou panneau a une icône : le gabarit réserve la place de l'icône par `.lc-nav-sub-item__icon-gap` sur les lignes qui n'en ont pas).
- Libellés (`LC_LABELS`) : `navSubItemsOf(nom)` (nom du bouton flèche), `navBackFrom(nom)` (nom de la ligne de retour).

## Deux formes
- **Cascade** : menu fixe sur le côté (hors tiroir de `lc-app-shell`) **et** fenêtre d'au moins 1 024 px. Panneaux du CDK (`@angular/cdk/menu`) ouverts au survol (150 ms), au toucher ou au clavier (flèche, bas, droite, Entrée) ; fermeture après 300 ms hors du menu, par Échap ou un clic ailleurs.
- **Niveau par niveau** : en tiroir, ou fenêtre plus étroite. La flèche remplace les rubriques par le niveau (ligne de retour, puis les lignes) ; une page ouverte vide la pile.
- Si la forme change (seuil franchi, tiroir), tout se ferme.

## Classes
- Flèche d'une rubrique : `button.lc-nav-item__arrow` (frère qui suit la rubrique) ; rubrique à sous-rubriques : `lc-nav-item--has-sub`.
- Panneau : `.lc-menu-panel.lc-nav-panel[role="menu"]`, `data-lc-nav-level`, `lc-nav-panel--icons` (colonne d'icône réservée), `.lc-nav-panel__title` (menu réduit).
- Ligne, dans les deux formes : `.lc-nav-sub-item`, `.lc-nav-sub-item--open` (son panneau est ouvert : fond léger, gras), `.lc-nav-sub-item--active` (la page en cours, seule ligne à fond coloré), `.lc-nav-sub-item--ancestor` (ancêtre de la page en cours : libellé en couleur principale, sans fond), flèche `.lc-nav-sub-item__arrow`, colonne d'icône `.lc-nav-sub-item__icon-gap`, libellé `.lc-nav-sub-item__label` (une ligne, coupé par des points de suspension).
- Niveau par niveau : `lc-nav-list--level`, `.lc-nav-list__level`, `button.lc-nav-list__back`, `ul.lc-nav-list__sub-list`, `button.lc-nav-sub-item__enter` (ligne qui a une adresse et des enfants : lien suivi de ce bouton).
- Styles des panneaux et des lignes : `styles/ui-angular.css` (feuille globale) ; aucun jeton nouveau.

## Limites
- Les sous-rubriques ne sont pas inscrites au registre de navigation (ni onglets, ni niveaux) ; une adresse relative n'est pas résolue (depuis la racine seulement).
- Menu réduit, écran tactile large : une rubrique-lien navigue (pas de flèche à toucher) ; une rubrique-bouton ouvre son panneau.
- Au-delà de trois niveaux, ou fenêtre très étroite, les panneaux se recouvrent ; pas de glissement animé entre deux niveaux ; la lecture d'`aria-current` sur un `menuitem` par les lecteurs d'écran n'est pas prouvée. WebKit et un vrai lecteur d'écran n'ont pas été essayés.
- Le premier panneau est écrit pour un menu à gauche de la page (panneau à droite de la colonne, à gauche seulement faute de place) ; un menu à droite ou en écriture de droite à gauche n'est pas essayé.
- L'intérieur d'une ligne (gabarit `subItemTemplate`) ne reçoit pas le pointeur : n'y mettre aucun élément cliquable, la ligne entière est l'élément (lien ou bouton).
- La sous-classe du déclencheur du CDK (`LcNavTrigger`) est validée avec le CDK 22.2 ; une mise à jour du CDK demande de rejouer `node tools/qa/nav-flyout-browser.mjs`.
- Le tiroir de `lc-app-shell` n'est pas fermé au choix d'une ligne : c'est l'application qui le ferme (`[(navOpen)]`).
- Contrôle navigateur : `node tools/qa/nav-flyout-browser.mjs` (après `npm run build`).

# Liste groupée (`lc-nav-list variant="grouped"`)

Le sommaire d'une page, comme les réglages : chaque `lc-nav-group` est une carte, chaque ligne une touche. Au choix, la ligne s'enfonce et le reste ; l'ancienne remonte. Rien ne glisse d'une ligne à l'autre. Spec : `docs/specs/2027-01-mouvement-des-pages.md`, §11.

```html
<nav aria-label="Sujets des réglages">
  <lc-nav-list variant="grouped" [opensPage]="phone()">
    <lc-nav-group label="Compte">
      <a lcNavItem routerLink="look" icon="sun" [value]="phone() ? 'Claire' : undefined">Apparence</a>
    </lc-nav-group>
  </lc-nav-list>
</nav>
```

- `opensPage` : au téléphone, où la ligne ouvre une autre page. Une flèche s'affiche, et aucune ligne ne reste enfoncée au retour.
- `value` : valeur courte en fin de ligne.
- Page chargée à la demande : la touche reste enfoncée jusqu'à son arrivée.
- Clavier : Tab et Entrée comme tout lien ; flèches, Début et Fin d'une ligne à l'autre.
- Ses lignes ne sont pas des rubriques : ni onglet, ni niveau, ni sens des pages. Ses lignes sont toujours dans un `lc-nav-group` ; `collapsed`, `subNav` et `subItems` n'y servent pas.

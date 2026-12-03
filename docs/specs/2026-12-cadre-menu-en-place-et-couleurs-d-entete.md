# Spec : cadre de l'application, menu latéral qui reste en place et couleurs de l'en-tête

- **Statut** : première version (2026-12-03), à relire par `architect` et `qa-engineer`. Code autorisé par l'utilisateur sans relecture de ce texte (citation en section 0) ; la demande de fusion reste ouverte tant qu'il n'a pas vu le résultat.
- **Auteur** : session principale
- **ADR liés** : 0001 (tokens à trois couches), 0009 (cible navigateurs Baseline 2024), 0010 (options groupées : une entrée seule reste à plat). Aucun ADR nouveau.
- **Spec voisine** : `2026-12-sous-rubriques-du-menu.md` (autre branche, non fusionnée ; aucune dépendance).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. Parce que j'ai du mal à voir comment ils peuvent avancer les maquettes alors qu'il manque des composants dans UIKit. »
  - 2026-12-02 : « finis le lot 2, puis après tu feras le lot 1. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-02, sur le travail de la nuit : « Oui, tu peux coder cette nuit et faire les autres points, il me semble. »
- **Besoin en trois phrases** :
  - Le menu latéral de `lc-app-shell` peut rester en place quand la page défile, au lieu de partir avec elle et de laisser une colonne vide sur une longue page.
  - Une application peut donner à l'en-tête du cadre une couleur de fond et une couleur de texte ; tout ce qu'elle y pose (texte, boutons plats, champ, avatar, filet, anneau de focus) reste lisible sans qu'elle redéfinisse elle-même les jetons `sys`.
  - Rien ne change pour une application qui n'emploie ni l'entrée ni les jetons nouveaux.
- **D'où vient le besoin** : deux applications qui consomment le kit portent aujourd'hui les mêmes règles de contournement dans leur propre feuille de style (menu collant sous l'en-tête ; jetons `sys` redéfinis sur l'en-tête). Elles les retireront une fois ce changement publié.
- **Décisions de la session, à confirmer par l'utilisateur sur le résultat** :
  - **S1** : le menu en place est une option, **éteinte par défaut**. Raison : une application qui porte déjà son contournement ne doit pas changer d'aspect à la mise à jour du kit.
  - **S2** : l'application ne donne que deux couleurs (fond, texte) ; le kit en déduit les teintes intermédiaires de l'en-tête (fond d'un champ, texte secondaire, filet). Deux autres couleurs, facultatives, règlent l'accent (bouton plein, avatar).
  - **S3** : hors téléphone, la barre de page (`lcPageHeader`) est sous l'en-tête et ne prend pas ses couleurs ; sur téléphone, où elle le remplace, elle les prend.
- **Laissé hors de cette passe, proposé à l'utilisateur** : la barre de page sans action ni sous-titre (titre étroit, posé sur la première ligne). La corriger change l'aspect des barres de page de toutes les applications : à décider avec lui.
- **Taille** : Tâche. **Jalon** : hors plan.
- **Angles ouverts** : [x] Architecture (une entrée et quatre jetons publics). [x] Écran (aspect de l'en-tête coloré : déjà vu par l'utilisateur dans une application, à reproduire à l'identique). [ ] Sécurité et données : fermé, aucune donnée.

## 1. Contexte et problème
`lc-app-shell` pose un en-tête collant en haut et, à partir de 1 024 px, un menu latéral dans le flux : sur une page longue, le menu défile avec elle. L'en-tête ne lit qu'un jeton à lui, `--lc-shell-header-background` ; son contenu lit les jetons `sys` de la page. Avec un fond sombre, le texte, les boutons plats et le champ de recherche sont donc sombres sur sombre.

## 2. Objectifs
- **O1** : option pour que le menu latéral reste en place, sous l'en-tête, à la hauteur restante de la fenêtre, avec son propre défilement.
- **O2** : en-tête coloré lisible à partir de deux couleurs données par l'application.
- **O3** : barre de page cohérente avec l'en-tête (S3), et fond de la barre de page réglable à part.
- **O4** : aucun changement de rendu ni de HTML sans l'entrée ni les jetons.

## 3. Hors périmètre
- La mise en page de la barre de page sans action (voir section 0).
- Verrouiller le schéma de couleurs d'une application (`color-scheme`) : reste dans l'application.
- Le panneau latéral droit (`aside`) : il ne colle pas plus qu'aujourd'hui.
- Un lien de retour au-dessus du titre d'une page de premier niveau : reste dans l'application.

## 4. Solution proposée
### 4.1 Menu en place
- Entrée `navSticky` sur `lc-app-shell`, booléenne, défaut `false` (`booleanAttribute`).
- Active seulement quand le menu est sur le côté (ni tiroir, ni `navMode="none"`) : le menu colle sous l'en-tête (`position: sticky`), prend la hauteur de la fenêtre moins celle de l'en-tête, et défile seul si son contenu dépasse (il a déjà `overflow-y: auto`).
- La hauteur retenue est celle de l'en-tête **tel qu'il est rendu** (il peut passer sur deux lignes), pas une constante. Si l'en-tête est masqué (`headerAway`), le menu colle en haut de la fenêtre.
- Menu réduit (`navCollapsed`) : même comportement.
- Classe posée sur le `nav` : `lc-shell__nav--sticky`.

### 4.2 Couleurs de l'en-tête
Quatre propriétés CSS publiques, toutes facultatives, sans valeur par défaut dans les jetons générés (leur absence est le cas « rien ne change ») :

| Propriété | Rôle | Sans elle |
|---|---|---|
| `--lc-shell-header-color` | couleur du texte et des icônes de l'en-tête ; **c'est elle qui déclenche** les teintes déduites | l'en-tête lit les jetons `sys` de la page, comme aujourd'hui |
| `--lc-shell-header-accent` | fond des éléments d'accent dans l'en-tête (bouton plein, avatar) | les jetons `primary` de la page |
| `--lc-shell-header-on-accent` | texte sur cet accent | idem |
| `--lc-shell-page-bar-background` | fond de la barre de page | `--lc-shell-header-background`, comme aujourd'hui |

Quand `--lc-shell-header-color` est définie, l'en-tête redéfinit **dans sa portée seulement** les rôles `sys` que son contenu lit, à partir du fond (`--lc-shell-header-background`) et de cette couleur :
- `surface`, `surface-raised` : le fond ; `surface-sunken` : le fond tiré de 12 % vers la couleur du texte ;
- `on-surface` : la couleur ; `on-surface-muted` : la couleur tirée de 15 % vers le fond ; `on-surface-subtle` : de 30 % ;
- `border` : le fond tiré de 25 % vers la couleur ; `border-strong` : de 65 % ;
- `focus-ring` : la couleur ;
- `primary`, `primary-container` : l'accent s'il est donné ; `on-primary`, `on-primary-container` : son texte.

Les mélanges se font par `color-mix(in srgb, …)` (Baseline 2023). Les panneaux qui s'ouvrent depuis l'en-tête (menus, fenêtres) sont rendus hors de lui : ils gardent les jetons de la page.

Sur téléphone, la barre de page qui remplace l'en-tête (`lc-shell__page-bar--top`) reçoit la même portée. Hors de ce cas, elle garde les jetons de la page.

Ces quatre propriétés sont écrites dans la documentation du composant (`CATALOGUE.md`, commentaire du composant) avec un exemple.

## 5. Cas limites
- `--lc-shell-header-color` définie sans `--lc-shell-header-background` propre : le fond reste celui du jeton par défaut ; la lisibilité est à la charge de l'application (le kit ne devine pas un fond).
- Accent donné sans couleur de texte d'en-tête : sans effet (l'accent n'a de sens que dans un en-tête coloré).
- Contrastes forcés : le filet de l'en-tête et l'anneau de focus restent visibles (couleurs du système).
- `navSticky` et fenêtre plus basse que le menu : le menu défile dans sa colonne ; la page défile à part.
- `navSticky` qui change à chaud, passage sous 1 024 px puis retour : pas d'état résiduel (pure classe et style).

## 6. Plan de test
- Unitaire (Vitest, jsdom) : classe `lc-shell__nav--sticky` selon l'entrée et le mode ; HTML inchangé sans l'entrée (référence figée) ; aucun test existant du cadre modifié.
- Navigateur réel (Chromium ; WebKit absent de l'environnement, non prouvé) : positions au défilement, valeurs calculées des jetons dans et hors de l'en-tête, contrastes calculés, contrastes forcés. Harnais sous `tools/qa/`, sur le modèle des suites navigateur existantes.

## 7. Critères d'acceptation
- [ ] **CA-1** (O4) : sans `navSticky` et sans les quatre propriétés, le HTML rendu par `lc-app-shell` est identique à celui d'avant le changement, et la position calculée du `nav` latéral est `static`.
- [ ] **CA-2** (O1) : 1 280 × 720, `navSticky`, page de 4 000 px de haut, défilement de 2 000 px : le haut du `nav` est au bas de l'en-tête (± 1 px), son bas au bas de la fenêtre (± 1 px), et la première rubrique est visible.
- [ ] **CA-3** (O1) : même montage, menu plus haut que la fenêtre (60 rubriques) : la dernière rubrique s'atteint en faisant défiler le `nav` seul, sans que la page bouge.
- [ ] **CA-4** (O1) : en-tête rendu sur deux lignes (contenu large dans une fenêtre de 1 024 px) : le haut du `nav` reste au bas de l'en-tête (± 1 px) après défilement.
- [ ] **CA-5** (O1) **a** : fenêtre de 390 px, ou `navMode="drawer"` : `navSticky` ne change rien (le tiroir reste `position: fixed`, mêmes dimensions qu'aujourd'hui). **b** : menu réduit et `navSticky` : CA-2 tient avec la largeur réduite.
- [ ] **CA-6** (O4) : sans `--lc-shell-header-color`, les valeurs calculées, dans l'en-tête, de `--lc-sys-color-surface`, `-surface-raised`, `-surface-sunken`, `-on-surface`, `-on-surface-muted`, `-on-surface-subtle`, `-border`, `-border-strong`, `-focus-ring`, `-primary`, `-on-primary`, `-primary-container`, `-on-primary-container` sont celles de l'hôte du cadre, en thème clair et en thème sombre.
- [ ] **CA-7** (O2) : avec un fond sombre et `--lc-shell-header-color` claire : la couleur calculée du texte de l'en-tête, de l'icône d'un bouton plat et de l'anneau de focus est la couleur donnée ; le filet du bas de l'en-tête est le mélange à 25 % ; le rapport de contraste entre le texte saisi d'un champ posé dans l'en-tête et le fond de ce champ est d'au moins 4,5.
- [ ] **CA-8** (O2) : un menu ouvert depuis un bouton de l'en-tête coloré a, pour `--lc-sys-color-surface` et `--lc-sys-color-on-surface`, les valeurs de la page et non celles de l'en-tête.
- [ ] **CA-9** (O2) : avec `--lc-shell-header-accent` et `--lc-shell-header-on-accent`, un bouton plein posé dans l'en-tête a ce fond et ce texte ; sans elles, il garde le `primary` de la page.
- [ ] **CA-10** (O3) **a** : 390 px, page avec barre de page qui remplace l'en-tête : la barre a les mêmes valeurs calculées que l'en-tête coloré (CA-7, texte et filet). **b** : 1 280 px : la barre de page sous l'en-tête a les jetons de la page. **c** : `--lc-shell-page-bar-background` donnée : c'est le fond calculé de la barre ; sans elle, celui de `--lc-shell-header-background`.
- [ ] **CA-11** (contrainte) : dans les feuilles de style modifiées, aucune couleur littérale ; les pourcentages de mélange sont les seuls nombres ajoutés ; en contrastes forcés, le filet de l'en-tête a une épaisseur non nulle.
- [ ] **CA-12** (non-régression) : `npx ng test ui-angular --watch=false`, `npm test --workspace @lionelcointot/ui-tokens`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` passent ; les tests existants de `app-shell` passent sans avoir été modifiés ; les suites de `npm run qa` qui passent sur `main` passent encore.

## 8. Découpage en tâches
- [ ] **T1** : entrée `navSticky`, hauteur de l'en-tête rendue, styles (CA-1 à CA-5).
- [ ] **T2** : portée de couleurs de l'en-tête et de la barre de page, `--lc-shell-page-bar-background`, documentation, une story « en-tête coloré, menu en place » (CA-6 à CA-12).

## 9. Risques et questions ouvertes
- **S1 à S3 à confirmer** par l'utilisateur.
- **Pourcentages des mélanges** : repris d'une application où l'utilisateur a déjà vu ce rendu ; non réglables dans cette version.
- **Propriétés sans valeur par défaut** : elles n'apparaissent pas dans les jetons générés ; seule la documentation les annonce.
- **Non prouvé** : WebKit, lecteur d'écran (aucun changement de rôle ni de nom attendu).

## 10. Relectures et écarts
- Écarts à la livraison : (à remplir)

# Spec : pied libre de `lc-table`, toujours visible en option

- **Statut** : v1 (2026-12-03), lot 3 de `2026-12-reste-a-faire-du-kit.md`, sujet 4 de `2026-12-lot-saisie-en-tableau-cadrage.md`. À relire par `architect` avant le code.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs : `position: sticky`, Baseline), 0010 (une entrée booléenne, à plat), 0013 (pied ignoré en cartes, point 2 : levé ici pour le pied libre).
- **Specs liées** : `2026-12-cartes-repliables-dans-le-tableau.md` (D3 : le pied attendait la réponse sur le total), cadrage section 4 (options A, B, C).
- **Dessin** : `docs/design/explorations/2026-12-saisie-en-tableau/T4c-chevron-a-gauche-equilibre.html` ligne 113 et `T4c-replie-390.png` (choisi par l'utilisateur) : la bande du total sous les cartes.

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03), à la question « le total doit-il rester toujours visible à l'écran pendant qu'on fait défiler, ou suffit-il qu'il soit en bas de la liste ? » : **« Toujours visible »**.
- **Règle de l'utilisateur** : un composant du kit décrit un comportement, jamais un usage ; ce qui dépend de l'application est un réglage.
- **Constat** :
  - le pied actuel (`footer`, `table.component.ts` ligne 222, `tfoot` lignes 161-176) n'affiche que des totaux par colonne, en texte, et il est ignoré en cartes (ligne 286) ;
  - il est dans la boîte qui défile (`.lc-table__scroll`, `overflow: auto`) : collant, il ne collerait qu'au bas de cette boîte, jamais à celui de la fenêtre ;
  - en cartes, la boîte ne défile plus (`table-cards.css` ligne 85, `overflow: visible`) ;
  - sur téléphone, la barre d'onglets de `lc-app-shell` flotte en bas ; la place qu'elle prend est `--lc-shell-tabbar-space` (`styles/ui-angular.css` ligne 327).
- **Taille** : tâche. **Angles** : architecture légère (gabarit et entrée nouveaux), écran (dessin T4c déjà choisi). Sécurité : sans objet.

## 1. Solution (option C du cadrage, avec A pour « toujours visible »)
- **Gabarit** `ng-template[lcTableFooter]` (directive `LcTableFooterDirective`, point d'entrée `data`) : contenu libre écrit par l'application (le total, son écart, sa couleur, `role="status"` si elle veut une annonce). Rendu par `lc-table` **après** la boîte qui défile, dans `div.lc-table__footer`, **dans les deux présentations** (tableau et cartes). Sans gabarit, rien n'est rendu.
- **Entrée** `stickyFooter = input(false, booleanAttribute)` : le pied libre colle au bas de la zone qui défile de la page tant que le tableau est à l'écran (`position: sticky`, `inset-block-end`) ; il suit le tableau et s'en va avec lui. Décalage du bas : `max(var(--lc-shell-tabbar-space, 0px), env(safe-area-inset-bottom, 0px))`, pour rester au-dessus de la barre d'onglets et de la zone sûre de l'iPhone. `data` ne dépend pas de `layout` : seul le nom de la variable CSS est partagé.
- **Fond** du pied (pour que les lignes ne se voient pas dessous pendant le défilement) : jeton `--lc-table-footer-background`, repli sur `--lc-sys-color-background` ; marge intérieure en `--lc-sys-space-*`. Aucune couleur, taille ni durée en dur.
- **Pied par colonnes existant** (`footer`) : inchangé (en tableau seulement, ignoré en cartes avec son avertissement). Les deux peuvent coexister en tableau : `tfoot` dans la boîte, pied libre sous elle.
- Le kit ne calcule rien et n'ajoute aucun libellé ; la JSDoc conseille `role="status"` pour un contenu qui change.
- **Hors périmètre** : la couleur du verdict, le calcul du total (application) ; un `tfoot` collant (option A seule) ; `lc-data-table` et `lc-tree-table`.

## 2. Critères d'acceptation
- [ ] **CA-1** : avec un `ng-template lcTableFooter`, `lc-table` rend son contenu dans `.lc-table__footer`, après `.lc-table__scroll`, en tableau et avec `cards` ; sans gabarit, aucun `.lc-table__footer`.
- [ ] **CA-2** : sans `stickyFooter`, le pied n'est pas collant (`position` calculée différente de `sticky`).
- [ ] **CA-3** (navigateur) : avec `stickyFooter`, un tableau plus haut que la fenêtre, défilé à mi-hauteur : le bas du pied est au bas de la fenêtre (± 1 px) ; défilé jusqu'à la fin du tableau : le pied est à sa place sous le tableau ; tableau entièrement hors de la vue : le pied aussi.
- [ ] **CA-4** (navigateur) : même essai en cartes, à 390 px de large.
- [ ] **CA-5** (navigateur) : avec `:root.lc-has-tabbar` et `--lc-shell-tabbar-space` posée, le bas du pied collé est à `--lc-shell-tabbar-space` du bas de la fenêtre (± 1 px).
- [ ] **CA-6** : le fond du pied suit `--lc-table-footer-background` quand l'application le pose, sinon `--lc-sys-color-background`.
- [ ] **CA-7** : le pied par colonnes (`footer`) garde son rendu et son avertissement en cartes (tests existants verts, aucun affaibli).
- [ ] **CA-8** (navigateur) : axe sans violation sur la story, en clair et en sombre.
- [ ] **CA-9** (contraintes) : `LcTableFooterDirective` s'importe de `data` ; aucun import nouveau entre points d'entrée ; `npm run catalogue:check` et `npm run tokens:build` passent.
- [ ] **CA-10** (story) : une story `name: 'Sticky footer'` dans `Data/Table` reprend T4c : cartes repliables, assez de lignes pour défiler, la bande du total sous les lignes, collée en bas.

## 3. Tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-10.
- [ ] **T1** (`senior-developer`) : directive, rendu, entrée, styles, jeton, story, export, catalogue.

## 4. Relectures et écarts
- (à remplir)

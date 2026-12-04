# Spec : pied libre de `lc-table`, toujours visible en option

- **Statut** : v3 (2026-12-03), choix de l'utilisateur sur le fond porté (section 0) ; lot 3 de `2026-12-reste-a-faire-du-kit.md`, sujet 4 de `2026-12-lot-saisie-en-tableau-cadrage.md`. **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs : `position: sticky`, Baseline), 0010 (une entrée booléenne, à plat), 0013 (pied ignoré en cartes, point 2 : levé ici pour le pied libre).
- **Specs liées** : `2026-12-cartes-repliables-dans-le-tableau.md` (D3 : le pied attendait la réponse sur le total), cadrage section 4 (options A, B, C).
- **Dessin** : `docs/design/explorations/2026-12-saisie-en-tableau/T4c-chevron-a-gauche-equilibre.html` ligne 113 et `T4c-replie-390.png` (choisi par l'utilisateur) : la bande du total sous les cartes. (dossier supprimé le 2026-12-04, voir l'historique git)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03), à la question « le total doit-il rester toujours visible à l'écran pendant qu'on fait défiler, ou suffit-il qu'il soit en bas de la liste ? » : **« Toujours visible »**.
- **Règle de l'utilisateur** : un composant du kit décrit un comportement, jamais un usage ; ce qui dépend de l'application est un réglage.
- **Constat** :
  - le pied actuel (`footer`, `table.component.ts` ligne 222, `tfoot` lignes 161-176) n'affiche que des totaux par colonne, en texte, et il est ignoré en cartes (ligne 286) ;
  - il est dans la boîte qui défile (`.lc-table__scroll`, `overflow: auto`) : collant, il ne collerait qu'au bas de cette boîte, jamais à celui de la fenêtre ;
  - en cartes, la boîte ne défile plus (`table-cards.css` ligne 85, `overflow: visible`) ;
  - sur téléphone, la barre d'onglets de `lc-app-shell` flotte en bas ; la place qu'elle prend est `--lc-shell-tabbar-space` (`styles/ui-angular.css` ligne 327).
- **Taille** : tâche. **Angles** : architecture légère (gabarit et entrée nouveaux), écran (dessin T4c déjà choisi). Sécurité : sans objet.
- **Fond, après captures** (2026-12-03) : remarque de l'utilisateur, mot pour mot : « je remarque un fond gris un peu moche sur ça » ; à la question « A : bande grise autour du total. B : pas de fond gris, le total flotte au-dessus des lignes », réponse : **« B mais il faut pas que la tuille colle le bord »**. Lu comme : pas de bande de fond ; le contenu du pied garde les marges de la page (sur la capture, la story du shell n'avait pas de marge de page, et la bande touchait les bords de l'écran).

## 1. Solution (option C du cadrage, avec A pour « toujours visible »)
- **Gabarit** `ng-template[lcTableFooter]` (directive `LcTableFooterDirective`, point d'entrée `data`) : contenu libre écrit par l'application (le total, son écart, sa couleur, `role="status"` si elle veut une annonce). Rendu par `lc-table` **après** la boîte qui défile, dans `div.lc-table__footer`, **dans les deux présentations** (tableau et cartes). Sans gabarit, rien n'est rendu.
- **Entrée** `stickyFooter = input(false, booleanAttribute)`, **pour le pied libre seulement** (le `tfoot` de `footer` ne colle jamais ; JSDoc l'écrit) : le pied libre colle au bas de la zone qui défile de la page tant que le tableau est à l'écran (`position: sticky`, `inset-block-end`) ; il suit le tableau et s'en va avec lui. Décalage du bas : `max(var(--lc-shell-tabbar-space, 0px), env(safe-area-inset-bottom, 0px))`, pour rester au-dessus de la barre d'onglets et de la zone sûre de l'iPhone. `data` ne dépend pas de `layout` : seul le nom de la variable CSS est partagé.
- **Zone qui défile** (vérifié par `architect` à la lecture du CSS) : dans `lc-app-shell`, c'est la fenêtre (`.lc-shell__body` et `.lc-shell__main` sans `overflow`) ; dans `lc-table`, seule `.lc-table__scroll` a un `overflow`, et le pied est à côté d'elle.
- **Limite**, écrite dans la JSDoc et en commentaire CSS : si un ancêtre de `lc-table` a un `overflow` autre que `visible` (carte, dialogue, volet), le pied colle au bas de cet ancêtre, ou se comporte comme un pied normal ; jamais d'erreur.
- **Fond** (v3, choix B de l'utilisateur) : aucun par défaut ; seul le contenu de l'application (la bande du total) se voit, et les lignes passent dessous, comme sous la barre d'onglets. Jeton `--lc-table-footer-background`, `transparent` par défaut, pour une application qui veut une bande. Filet haut : jeton `--lc-table-footer-border-color`, `transparent` par défaut. Pas de marge intérieure sur les côtés : le pied a la largeur du tableau, donc les marges de la page (le contenu ne touche jamais le bord de l'écran si la page a des marges). Marge en haut et en bas en `--lc-sys-space-*` ; `z-index: var(--lc-sys-z-sticky)` quand il colle. Aucune couleur, taille ni durée en dur.
- **États** : le pied libre est rendu dans tous les états (`loading`, vide compris) ; son contenu est celui de l'application, qui décide.
- **Pied par colonnes existant** (`footer`) : inchangé (en tableau seulement, ignoré en cartes avec son avertissement). Les deux peuvent coexister en tableau : `tfoot` dans la boîte, pied libre sous elle.
- **ADR 0013, point 2** : le pied libre, et lui seul, est rendu en cartes ; `footer` reste ignoré en cartes (CA-7). Écrit ici, sans amender l'ADR.
- Le kit ne calcule rien et n'ajoute aucun libellé ; la JSDoc conseille `role="status"` pour un contenu qui change.
- **Hors périmètre** : la couleur du verdict, le calcul du total (application) ; un `tfoot` collant (option A seule) ; `lc-data-table` et `lc-tree-table`.

## 2. Critères d'acceptation
- [x] **CA-1** : avec un `ng-template lcTableFooter`, `lc-table` rend son contenu dans `.lc-table__footer`, après `.lc-table__scroll`, en tableau et avec `cards` ; sans gabarit, aucun `.lc-table__footer`.
- [x] **CA-2** : sans `stickyFooter`, `getComputedStyle(pied).position` n'est pas `sticky` ; avec, il l'est. Le `tfoot` de `footer` n'est jamais collant.
- [x] **CA-3** (navigateur, fenêtre de hauteur fixée, nombre de lignes compté pour dépasser) : avec `stickyFooter`, défilé à mi-hauteur : le bas du pied est au bas de la fenêtre (± 1 px) et `elementFromPoint` au centre du pied rend le pied ou un descendant (il recouvre les lignes) ; défilé jusqu'à la fin du tableau : le pied est à sa place sous le tableau ; tableau entièrement hors de la vue : le pied aussi. Même essai avec `stickyHeader` (boîte bornée qui défile en dedans) : le pied reste sous la boîte.
- [x] **CA-4** (navigateur) : même essai en cartes, à 390 px de large, hauteur fixée et nombre de cartes compté.
- [x] **CA-5** (navigateur) : à 390 px, avec `--lc-shell-tabbar-space` posée sur `:root`, le bas du pied collé est à cette distance du bas de la fenêtre (± 1 px) ; et dans un vrai `lc-app-shell` avec sa barre d'onglets, le pied collé est au-dessus de la barre, ni caché ni recouvert.
- [x] **CA-6** (v3) : sans jeton, le fond du pied est transparent ; il suit `--lc-table-footer-background` quand l'application le pose ; le bord gauche et le bord droit du pied sont ceux du tableau (± 1 px).
- [x] **CA-6b** : en état `loading` et en état vide, le pied libre est rendu.
- [x] **CA-7** : le pied par colonnes (`footer`) garde son rendu et son avertissement en cartes (tests existants verts, aucun affaibli).
- [x] **CA-8** (navigateur) : axe sans violation sur la story, en clair et en sombre.
- [x] **CA-9** (contraintes) : `LcTableFooterDirective` s'importe de `data` ; aucun import nouveau entre points d'entrée ; `npm run catalogue:check` et `npm run tokens:build` passent.
- [x] **CA-10b** (story) : dans la story du shell, le tableau est dans une `lc-page` : à 390 px, la bande du total et les cartes sont à au moins 16 px des bords de l'écran.
- [x] **CA-10** (story) : une story `name: 'Sticky footer'` dans `Data/Table` reprend T4c : cartes repliables, assez de lignes pour défiler, la bande du total sous les lignes, collée en bas.

## 3. Tâches
- [x] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-10.
- [x] **T1** (`senior-developer`) : directive, rendu, entrée, styles, jeton, story, export, catalogue.

## 4. Relectures et écarts
- **v1, 2026-12-03, `architect`** : « tient avec corrections » ; portées en v2 : fond opaque fondu dans la page (repli sur le fond du shell, pas sur `background`), filet en option, `z-index` collant, limite des ancêtres à `overflow`, `stickyFooter` pour le pied libre seulement, états `loading` et vide, CA-2 à CA-5 précisés (vrai shell, `stickyHeader`, mesures déterministes), point 2 de l'ADR 0013. Écart à la recommandation : pas de filet par défaut, parce que le dessin choisi (T4c) n'en a pas ; un jeton le permet.
- **Code, 2026-12-03, `code-reviewer`** : APPROUVÉ (commit 4ae44a9), trois remarques mineures ; texte de la story rendu cohérent et calculé, commentaire reformulé (il ne peut pas quitter la story : CA-10 cherche `lcTableFooter` dans son corps), écart entre les cartes et la bande gardé (T4c en a un). Choix du développeur accepté : jetons `--lc-table-footer-*` non déclarés dans `table.tokens.json` (déclarés, ils seraient fixés sur `:root` et la chaîne de repli ne jouerait plus ; précédent : `2026-12-relief.md` ligne 152).
- **Écart** : dans la story hors du shell, le pied garde le repli `surface-sunken`, un peu plus sombre que le fond de Storybook (`background`) ; poser le jeton dans la story ferait échouer CA-6, qui vérifie la chaîne de repli sur cette story. Le bon usage (même fond que la page) est montré par la story dans le shell. Vérifié par la session sur captures à 390 px : pied collé au-dessus de la barre d'onglets, même fond que `main` (rgb 240,239,236). Non vérifié : WebKit, iPhone réel.
- **v3, 2026-12-03, utilisateur** : fond gris refusé (« un peu moche »), choix B « mais il faut pas que la tuille colle le bord » ; portés : fond transparent par défaut, CA-6 réécrit, CA-10b (marges de page dans la story du shell). Remplace l'écart précédent sur la story hors du shell, qui n'a plus lieu d'être.
- **Livraison, 2026-12-04** : T0 et T1 faits, les critères ouverts sont prouvés. Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - CA-9 : `npm run tokens:build` passe (dans `npm run build`).
  - CA-10 : le banc `table-sticky-footer` tourne sur la story « Sticky footer » elle-même (30 lignes, tableau plus haut que la fenêtre, pied collé au bas de la fenêtre, cartes à 390 px : lignes CA-3 et CA-4 du journal).
  - La story « Sticky footer in shell » n'était pas nommée par la spec ; elle sert CA-5 et CA-10b, et son code affiché suit les contrôles (`5e2bf84`).

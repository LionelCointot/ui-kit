# Spec : trois retouches (barre d'onglets et clavier, bouton « Filtres », contrôle segmenté)

- **Statut** : Livrée sur la branche `feat/retouches-saisie-filtres-segmente`, essai sur téléphone fait par l'utilisateur le 2026-12-02 (iPhone : la barre se retire quand le clavier s'ouvre), fusionnée dans `main` (PR #24)
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0009 (cible navigateurs Baseline 2024), 0010 (options groupées), 0011 (mouvement).
- **Spec liée** : `2026-12-cadre-telephone.md` (K4, `lcTabbar: 'hidden'`).

## 0. Fiche de cadrage
- **Demande** : trois remarques de l'utilisateur, faites le 2026-12-02 en essayant un écran de saisie d'un consommateur sur téléphone, puis sa décision du même jour, en réponse à une question à choix : ces changements se préparent sur une branche du kit, avec une demande de fusion qu'il valide.
- **Besoin en trois phrases** :
  - Sur téléphone, la barre d'onglets du bas gêne quand on écrit dans un champ : elle doit se retirer pendant la saisie.
  - Le tableau affiche un bouton « Filtres » même quand aucune colonne n'a de filtre : il n'ouvre alors rien d'utile.
  - Le contrôle segmenté a deux apparences ; l'utilisateur n'en veut qu'une, la pastille qui glisse.
- **Décisions prises pendant le cadrage** :
  - 2026-12-02, utilisateur : le contrôle segmenté n'a plus que l'apparence « pastille qui glisse ».
  - 2026-12-02, session principale : le clavier est détecté par le focus d'un champ de saisie, pas par la taille de la fenêtre (section 8).
- **Taille** : Tâche (trois petits changements indépendants, un commit chacun).
- **Jalon** : hors plan ; **laissé à une autre spec** : le sous-menu flottant du menu latéral (« menu à deux modes »), demandé le même jour.
- **Angles ouverts** :
  - [x] Architecture : une entrée publique retirée (`fillMode` de `lc-segmented-control`), rupture franche sans alias (décision du 2026-11-21).
  - [x] Écran : l'apparence par défaut du contrôle segmenté change ; la barre d'onglets sort et revient.
  - [ ] Sécurité et données : fermé. Aucune donnée.

## 1. Contexte et problème
- **R1, barre d'onglets** : `lc-app-tabbar` est en `position: fixed` en bas de l'écran. Quand le clavier du téléphone s'ouvre, elle reste affichée au-dessus de lui et prend la place du champ. Aujourd'hui un consommateur doit la cacher route par route (`lcTabbar: 'hidden'`), ce qui ne couvre pas un champ posé sur une page à onglets (recherche, filtre).
- **R2, bouton « Filtres »** : sous la largeur étroite, `lc-data-table` affiche toujours le bouton qui ouvre la feuille des filtres (`data-table.component.html`, bloc `lc-data-table__tools`), même si aucune colonne ne déclare `filter`.
- **R3, contrôle segmenté** : `fillMode` vaut `outline` (segments bordés, défaut) ou `solid` (piste creusée, pastille levée qui glisse). Deux apparences pour un même composant, et le défaut n'est pas celle que l'utilisateur veut voir.

## 2. Objectifs
- **O1** : sur téléphone, la barre d'onglets sort vers le bas tant qu'un champ de saisie a le focus, et revient quand il le perd.
- **O2** : pas de bouton « Filtres » quand aucune colonne n'a de filtre.
- **O3** : une seule apparence du contrôle segmenté, celle de `solid` aujourd'hui ; l'entrée `fillMode` disparaît.

## 3. Hors périmètre (non-objectifs)
- Mesurer le clavier réel (`visualViewport`, API `VirtualKeyboard`) : voir section 8.
- Changer `lcTabbar: 'hidden'` : la donnée de route reste, pour les pages où la barre n'a pas sa place même sans saisie.
- Redessiner la pastille ou ses jetons.
- Le sous-menu flottant du menu latéral (autre spec).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui se sert d'une application faite avec le kit, sur téléphone. **Second** : le développeur d'un consommateur, qui n'a plus à cacher la barre à la main sur chaque page de saisie.

## 5. Solution proposée
### 5.1 R1 : barre d'onglets pendant la saisie
- `lc-app-shell` suit le focus du document (`focusin`, `focusout`). Un **champ de saisie** est : un `textarea` ; un `input` dont le type n'est pas `button`, `submit`, `reset`, `checkbox`, `radio`, `range`, `color`, `file`, `image`, `hidden` ; un élément `isContentEditable`. Un champ `readonly` ou `disabled` ne compte pas. Un `select` ne compte pas.
- Tant qu'un champ de saisie a le focus **et** que la barre d'onglets est affichée (largeur de téléphone), la barre prend l'état « sortie » déjà utilisé par `lcTabbar: 'hidden'` : translation vers le bas, `visibility: hidden`, `inert`.
- Passer d'un champ à un autre ne fait pas revenir la barre entre les deux : `focusout` puis `focusin` arrivent dans la même tâche, aucun rendu ne passe entre eux. Le focus réel (`document.activeElement`) est relu au premier rendu (`autofocus`) et à chaque navigation.
- **Ce qui ne change pas pendant la saisie** : la place réservée en bas du contenu (`--lc-shell-tabbar-space`, classe `lc-has-tabbar`), la position des toasts, l'en-tête du cadre (`headerAway`). Seule la barre bouge : aucun saut de mise en page sous les doigts.
- `LcPageNav.tabbarHidden` garde son sens (donnée de route). L'état « saisie en cours » est interne au cadre ; aucune entrée publique nouvelle, aucun réglage.
- Mouvement : la transition existante de la barre (durée et courbe du thème) ; `prefers-reduced-motion` suit la règle du kit (ADR 0011).

### 5.2 R2 : bouton « Filtres »
- Le bouton n'est rendu que si au moins une colonne visible déclare `filter`.
- S'il n'y a ni bouton « Filtres » ni tri (aucune colonne triable), la ligne d'outils ne laisse aucun espace vide ; le compteur de lignes reste.
- Le rendu large (entonnoirs dans les en-têtes) ne change pas.

### 5.3 R3 : contrôle segmenté
- L'entrée `fillMode` de `lc-segmented-control` est retirée. L'apparence unique est celle de `solid` : piste creusée, pastille levée qui glisse vers le choix. La coche de l'option active sans icône est retirée (décision de l'utilisateur, 2026-12-24).
- La classe `lc-segmented-control--solid` et les règles de la variante `outline` disparaissent ; les règles de `solid` deviennent les règles de base. Les jetons `--lc-segmented-control-*` qui ne servaient qu'à `outline` sont retirés, les autres gardent leur nom.
- `indicatorProgress` : la pastille suit la position (comportement de `solid` aujourd'hui).
- Dans le kit : stories, `theme-builder`, README de `forms`, `CATALOGUE.md` (régénéré), tests.
- **Rupture pour les consommateurs** : une liaison `[fillMode]` sur `lc-segmented-control` ne compile plus ; un attribut statique `fillMode="…"` compile encore et n'a plus d'effet (à retirer). Un consommateur qui ne passait rien compile sans changement et change d'apparence. Jetons retirés : `--lc-segmented-control-radius`, `--lc-segmented-control-selected-bg`, `--lc-segmented-control-selected-fg`.

## 6. Cas limites et gestion des erreurs
- R1, champ dans une surcouche (dialogue, feuille du bas) : même règle, le focus est suivi sur tout le document.
- R1, clavier fermé par la touche « retour » d'Android sans que le champ perde le focus : la barre reste sortie jusqu'à la perte du focus. Limite acceptée (section 8).
- R1, clavier physique sur une fenêtre étroite : la barre sort aussi pendant la saisie. Sans gravité.
- R1, navigation pendant la saisie : à l'arrivée sur la nouvelle page, l'état est relu ; sans champ en focus, la barre revient.
- R1, rendu serveur : aucun accès à `document` hors navigateur.
- R2, colonnes filtrables masquées puis affichées : le bouton suit.
- R3, direction droite à gauche, tailles `sm` à `lg`, `fullWidth`, option désactivée, contrastes forcés : comme `solid` aujourd'hui.

## 7. Sécurité, performance, observabilité
Deux écouteurs passifs sur le document, posés une fois par cadre et retirés à sa destruction. Rien d'autre.

## 8. Alternatives envisagées
- **Mesurer le clavier par `visualViewport`** (hauteur visible comparée à la hauteur de la fenêtre). Plus juste quand le clavier se ferme sans perte de focus. Écarté : dépend d'un seuil en pixels, se confond avec un zoom, et aucun test automatique n'a de clavier logiciel pour le prouver. À reprendre si l'essai sur un vrai téléphone montre la limite d'Android gênante.
- **API `VirtualKeyboard`, `interactive-widget`** : hors de la cible Baseline 2024 (ADR 0009).
- **Garder `fillMode` et changer seulement le défaut** : écarté par l'utilisateur (une seule apparence).

## 9. Plan de test
- **R1** : tests unitaires de `lc-app-shell` (largeur de téléphone simulée) : focus d'un `input` texte, d'un `textarea`, d'un élément éditable ; puis `checkbox`, bouton, `select`, champ `readonly` (la barre reste) ; passage d'un champ à l'autre (jamais d'état « revenue » entre les deux) ; perte du focus ; largeur d'ordinateur (rien). Vérifier aussi que `lc-has-tabbar` et `headerAway` ne changent pas. Un test en navigateur réel (`tools/qa`, comme `cadre-telephone-browser.mjs`) à 390 px : rectangle de la barre hors de l'écran champ en focus, dans l'écran ensuite.
- **R2** : tests unitaires de `lc-data-table` en rendu étroit : bouton absent sans colonne filtrable, présent avec ; tri seul ; ni tri ni filtre.
- **R3** : tests du contrôle segmenté mis à jour (plus de cas `outline`), test de types ou de gabarit prouvant que `fillMode` n'est plus une entrée ; stories et captures existantes de la pastille inchangées.
- **Non prouvable ici** : le clavier logiciel d'un vrai iPhone ou Android. L'utilisateur l'essaie sur son téléphone avant la fusion.

## 10. Critères d'acceptation
- [x] **CA-1 (R1)** : à largeur de téléphone, le focus d'un champ de saisie (définition 5.1) fait sortir la barre d'onglets (hors de l'écran, `inert`, cachée du lecteur d'écran) ; la perte du focus la fait revenir.
- [x] **CA-2 (R1)** : le focus d'une case à cocher, d'un bouton, d'un `select`, d'un champ `readonly` ou `disabled` ne fait pas sortir la barre.
- [x] **CA-3 (R1)** : en passant d'un champ de saisie à un autre, la barre ne revient à aucun moment.
- [x] **CA-4 (R1)** : pendant la saisie, la place réservée en bas du contenu, la position des toasts et l'en-tête du cadre ne changent pas ; au-dessus de la largeur de téléphone, rien ne change.
- [x] **CA-5 (R1)** : `lcTabbar: 'hidden'` se comporte comme avant.
- [x] **CA-6 (R2)** : en rendu étroit, sans colonne filtrable, le bouton « Filtres » n'est pas dans le DOM ; avec au moins une, il y est et ouvre la feuille comme avant.
- [x] **CA-7 (R2)** : sans filtre ni tri, la ligne d'outils ne montre que le compteur, sans espace vide au-dessus.
- [x] **CA-8 (R3)** : `lc-segmented-control` n'a plus d'entrée `fillMode` ; sans réglage, il a l'apparence de `solid` d'avant (styles calculés de la piste et de la pastille égaux à ceux de `fillMode="solid"` avant le changement).
- [x] **CA-9 (R3)** : aucune occurrence de `lc-segmented-control--solid` ni de règle propre à `outline` dans le paquet ; `CATALOGUE.md` est à jour (`catalogue:check`).
- [x] **CA-10 (non-régression, avec deux écarts d'environnement : section 12)** : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `node --test tools/qa/*.test.mjs` et `npm run build-storybook` passent ; aucun test retiré sans son remplaçant, aucun `skip` ni `only`.
- [x] **CA-11 (consommateurs, capture remplacée : section 12)** : le front de copro-ticket se construit et ses tests passent avec ce kit, sans modification (il ne passe `fillMode` à aucun contrôle segmenté) ; l'écart d'apparence y est montré par une capture avant et après.

## 11. Découpage en tâches
- [x] **T1** : R2, bouton « Filtres » (S, CA-6, CA-7). `fix(data)`.
- [x] **T2** : R1, barre d'onglets pendant la saisie (M, CA-1 à CA-5). `fix(layout)`.
- [x] **T3** : R3, contrôle segmenté (M, CA-8, CA-9). `feat(forms)!`.
- [x] **T4** : non-régression et consommateurs (CA-10, CA-11).

## 12. Écarts constatés à l'implémentation
- **R1, relecture du focus** : la spec disait « relu après le changement de focus ». Le code pose l'état à chaque `focusin` et `focusout` (même tâche, donc aucun rendu entre les deux) et relit `document.activeElement` au premier rendu et à chaque navigation. Même effet visible, moins de code.
- **R1, limites connues** : un champ retiré du DOM sans navigation (par un `@if`) alors qu'il a le focus laisse la barre sortie jusqu'au prochain changement de focus (corrigé le 2026-12-03 (`d0dacd2`)) ; une navigation vers la même adresse, ou une route `lcPageTransition: false`, ne relit pas le focus ; le clavier d'Android fermé par « retour » sans perte de focus (section 6). Aucune n'empêche de naviguer : toucher hors du champ ramène la barre.
- **R1, un champ `readonly` ne fait pas sortir la barre**, comme écrit en 5.1 : vérifié aussi dans un consommateur (un faux champ de recherche en lecture seule qui ouvre un dialogue).
- **R3** : la story `SolidWithIcons` devient `WithIconsFullWidth`. Le jeton interne `--_indicator-radius`, lu par la pastille, est gardé.
- **CA-10** : 177 fichiers, 2 982 tests verts (7 sautés, comme avant), `npm run build`, `catalogue:check` et `build-storybook` verts sur la tête de la branche. `node --test tools/qa/*.test.mjs` : 99 verts, 2 rouges qui ne viennent pas de ce changement : `motion-probe.test.mjs` (le moteur Chromium attendu par le Playwright du dépôt n'est pas installé sur le poste de vérification) et « CA-8 [J1f-1] » (il lit une copie locale du consommateur, périmée sur ce poste). Suites navigateur relancées avec le Chromium du poste (révision voisine de celle attendue) : `tabbar-typing-browser.mjs` (CA-1, CA-2) et `indicators-browser.mjs` (pastille du contrôle segmenté) vertes ; les autres suites de `npm run qa` ne touchent pas ces trois composants et n'ont pas été relancées.
- **CA-11** : copro-ticket (tête de `main`, clone neuf) se construit avec ce kit sans modification, 106 et 18 fichiers de tests verts (2 007 et 197 tests), thèmes vérifiés ; aucun de ses 9 fichiers qui utilisent le contrôle segmenté ne passe `fillMode`. La capture avant et après n'a pas été faite dans copro-ticket : l'écart d'apparence se voit dans Storybook (stories du contrôle segmenté). Un second consommateur, construit avec ce kit, passe ses 191 contrôles de parcours ; la barre y sort à 390 px quand un champ de saisie a le focus (haut de la barre égal à la hauteur de la fenêtre, `inert`) et revient à la perte du focus.
- **Essai sur un vrai téléphone** : fait par l'utilisateur le 2026-12-02 sur iPhone, dans un consommateur construit avec ce kit : la barre disparaît quand le clavier s'ouvre. **Non prouvé** : Android ; WebKit en test automatique.

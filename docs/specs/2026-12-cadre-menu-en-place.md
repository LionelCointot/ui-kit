# Spec : cadre de l'application, menu latéral qui reste en place

- **Statut** : **implémentée le 2026-12-03** (T0 et T1) et fusionnée dans `main` ; S1 validé par l'utilisateur le 2026-12-03. Deuxième version (2026-12-03), corrigée après relecture par `architect` et `qa-engineer` (section 10). Code autorisé par l'utilisateur sans relecture de ce texte (citation en section 0) ; la demande de fusion reste ouverte tant qu'il n'a pas vu le résultat.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs Baseline 2024), 0010 (options groupées : une entrée seule reste à plat). Aucun ADR nouveau.
- **Specs voisines** : `2026-12-cadre-couleurs-d-entete.md` (brouillon sans code, sorti de cette passe) ; `2026-12-sous-rubriques-du-menu.md` (autre branche, non fusionnée : elle touche aussi `app-shell.component.ts`, `tools/qa/run.mjs` et `tools/qa/criteres.json` ; git fusionne les deux sans conflit, et une fusion d'essai hors dépôt est verte : construction, 3 066 tests unitaires, les deux suites navigateur, liste des critères, catalogue).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. Parce que j'ai du mal à voir comment ils peuvent avancer les maquettes alors qu'il manque des composants dans UIKit. »
  - 2026-12-02 : « finis le lot 2, puis après tu feras le lot 1. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-02, sur le travail de la nuit : « Oui, tu peux coder cette nuit et faire les autres points, il me semble. »
- **Besoin en deux phrases** :
  - Le menu latéral de `lc-app-shell` peut rester en place quand la page défile, au lieu de partir avec elle et de laisser une colonne vide sur une longue page.
  - Rien ne change pour une application qui n'emploie pas l'entrée nouvelle.
- **D'où vient le besoin** : deux applications qui consomment le kit portent aujourd'hui la même règle de contournement dans leur propre feuille de style (menu collant sous l'en-tête, hauteur d'en-tête recopiée en dur). Elles la retireront une fois ce changement publié.
- **Décision de la session, à confirmer par l'utilisateur sur le résultat** :
  - **S1** : le menu en place est une option, **éteinte par défaut**. Raison : une application qui porte déjà son contournement ne doit pas changer d'aspect à la mise à jour du kit.
- **Taille** : Tâche. **Jalon** : hors plan.
- **Angles ouverts** : [x] Architecture (une entrée publique). [ ] Écran : fermé, aucun dessin à choisir (le menu garde son aspect, seul son comportement au défilement change). [ ] Sécurité et données : fermé, aucune donnée.

## 1. Contexte et problème
`lc-app-shell` pose un en-tête collant en haut et, à partir de 1 024 px, un menu latéral dans le flux : sur une page longue, le menu défile avec elle et la colonne devient vide.

## 2. Objectifs
- **O1** : option pour que le menu latéral reste en place, sous l'en-tête, sur toute la hauteur restante de la fenêtre, avec son propre défilement.
- **O2** : aucun changement de rendu ni de HTML sans l'entrée.

## 3. Hors périmètre
- Les couleurs de l'en-tête (spec voisine, en attente d'une décision).
- Le panneau latéral droit (`aside`) : il ne colle pas plus qu'aujourd'hui.
- La barre de page sans action ni sous-titre (titre étroit) : la corriger change l'aspect de toutes les applications, à décider avec l'utilisateur.

## 4. Solution proposée
- Entrée `navSticky` sur `lc-app-shell`, booléenne, défaut `false` (`booleanAttribute`).
- Active seulement quand le menu est sur le côté (ni tiroir, ni `navMode="none"`). Classe posée sur le `nav` : `lc-shell__nav--sticky`.
- Règle : `position: sticky` ; haut collé au bas de l'en-tête ; `align-self: flex-start` (le `nav` est un enfant étiré d'une rangée flex : sans cela il a la hauteur du contenu et ne colle à rien) ; **hauteur** égale à celle de la fenêtre moins celle de l'en-tête (`block-size`, et non un maximum : la colonne et son filet vont jusqu'en bas même pour un menu court). Le `nav` a déjà `overflow-y: auto` : un menu plus haut défile seul.
- **Hauteur de l'en-tête** : celle de l'en-tête tel qu'il est rendu, bordure comprise (il peut passer sur deux lignes), pas une constante. Une restructuration en CSS seul n'est pas possible (l'en-tête et le corps sont frères dans la colonne de l'hôte) : un `ResizeObserver` sur l'en-tête écrit une propriété privée sur l'hôte. Il n'est créé que si `navSticky` est vrai, se libère à la destruction, et son absence (environnement de test sans `ResizeObserver`) ne casse rien. En-tête masqué (`headerAway`) : hauteur 0, le menu colle en haut de la fenêtre.
- Menu réduit (`navCollapsed`) : même comportement, largeur réduite.
- Documentation : commentaire de l'entrée (repris par `CATALOGUE.md`), avec la limite : un `overflow` posé par l'application sur un ancêtre du cadre empêche le collage.

## 5. Cas limites
- Fenêtre plus basse que le menu : le menu défile dans sa colonne, la page défile à part.
- `navSticky` qui change à chaud, passage sous 1 024 px puis retour : pas d'état résiduel.
- En-tête qui change de hauteur (contenu qui passe à la ligne quand la fenêtre rétrécit) : le menu suit sans rechargement.
- Application qui porte déjà sa propre règle de collage sur `.lc-shell__nav` et n'emploie pas l'entrée : rien ne change pour elle (aucune règle nouvelle ne s'applique sans la classe `--sticky`).

## 6. Plan de test
- **Référence** : le HTML rendu par `lc-app-shell` sur `main`, capturé dans six états et commité **avant** tout code (`app-shell.dom-reference.acceptance.spec.ts`).
- **Unitaire** (Vitest, jsdom) : référence HTML ; classe `lc-shell__nav--sticky` selon l'entrée et le mode.
- **Navigateur réel** (Chromium ; WebKit absent de l'environnement, non prouvé) : petit harnais `tools/qa/cadre-menu/` (application minimale, paramètres d'URL de structure seulement : `?sticky`, `?collapsed`, `?navMode=side|drawer|none`, `?rows=60`, `?page=4000`, `?wide-header`, `?bar`, `?sub`) et suite `tools/qa/cadre-menu-browser.mjs`, inscrite dans `tools/qa/run.mjs` et `tools/qa/criteres.json`. Mouvement réduit, attente de la fin des animations avant toute mesure.
- **Base de comparaison de `npm run qa`** : `main` à `7af2156`, mesuré le 2026-12-03 : en échec `statique` (un test qui lit un dépôt voisin, quand il est présent), `axe-autres`, `motion`, `page-transitions`, `fidelite` ; instables `axe` et `perf`.

## 7. Critères d'acceptation
- [x] **CA-1** (O2) **a** (unitaire) : sans `navSticky`, le `outerHTML` normalisé de `lc-app-shell` (attributs d'encapsulation et identifiants générés retirés) dans six états (large, large réduit, tiroir fermé, tiroir ouvert, `navMode="none"`, avec barre de page) est égal à la référence capturée sur `main` et commitée avant le code. **b** (navigateur) : 1 280 px, sans `navSticky` : le `nav` a `position: static`.
- [x] **CA-2** (O1) : 1 280 × 720, `navSticky`, page de 4 000 px. Précondition : après `scrollTo(0, 2000)`, `scrollY` vaut 2 000. Alors le haut du `nav` est au bas de l'en-tête (± 1 px), son bas au bas de la fenêtre (± 1 px), et la première rubrique a son rectangle dans celui du `nav` et dans la fenêtre. **b** : mêmes mesures sans défilement (menu court, 10 rubriques) : le bas du `nav` est au bas de la fenêtre (± 1 px).
- [x] **CA-3** (O1) : même montage, 60 rubriques. Précondition : `nav.scrollHeight > nav.clientHeight`. Avec `scrollY` à 2 000, après `nav.scrollTop = nav.scrollHeight`, `scrollY` vaut toujours 2 000 et la dernière rubrique est dans le rectangle du `nav` (± 1 px) et dans la fenêtre.
- [x] **CA-4** (O1) **a** : `?wide-header` à 1 024 px. Précondition : la hauteur de l'en-tête vaut au moins 1,5 fois celle sans ce paramètre. Après défilement, le haut du `nav` est au bas de l'en-tête (± 1 px). **b** : chargement à 1 280 px, puis fenêtre ramenée à 1 024 px sans rechargement : même égalité.
- [x] **CA-5** (O1) **a** : à 390 px, et avec `navMode="drawer"`, `navSticky` vrai et faux donnent le même `position: fixed` et le même rectangle du `nav` (tiroir ouvert). **b** (unitaire) : la classe `lc-shell__nav--sticky` est absente en tiroir et avec `navMode="none"`, présente sinon quand l'entrée est vraie. **c** : menu réduit et `navSticky` : la largeur du `nav` est la largeur réduite et CA-2 tient. **d** : `navMode="side"` à 390 px sur une sous-page dont la barre de page remplace l'en-tête (`headerAway`) : après défilement, le haut du `nav` est en haut de la fenêtre (± 1 px).
- [x] **CA-6** (cas limite) : basculer `navSticky` vrai, faux, vrai, puis la fenêtre 1 280, 800, 1 280 px : la `position` calculée du `nav` vaut `sticky`, `static` ou `fixed` selon l'état du moment, et le `nav` ne porte aucun attribut `style`.
- [x] **CA-7** (contrainte) : dans les lignes ajoutées de `app-shell.component.css`, aucune couleur littérale et aucune taille en dur ; l'entrée est documentée dans le commentaire du composant et `npm run catalogue:check` passe.
- [x] **CA-8** (non-régression) : `npx ng test ui-angular --watch=false`, `npm test --workspace @lionelcointot/ui-tokens`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` passent ; `git diff main...HEAD` ne modifie ni ne supprime aucune ligne des tests existants de `app-shell` ; `node tools/qa/criteres.mjs --check` passe ; les suites de `npm run qa` en échec sont au plus celles de la base (section 6).

## 8. Découpage en tâches
- [x] **T0** (`qa-engineer`) : référence HTML capturée sur `main` et commitée ; harnais et tests d'acceptation, qui échouent tant que l'entrée n'existe pas.
- [x] **T1** (`senior-developer`) : entrée `navSticky`, mesure de l'en-tête, styles, documentation, une story « menu en place » (CA-1 à CA-8).

## 9. Risques et questions ouvertes
- **S1** : Décision de l'utilisateur du 2026-12-03 (`2026-12-reste-a-faire-du-kit.md` §3) : « Validé tel quel ».
- **Un `overflow` posé par l'application sur un ancêtre du cadre** empêche le collage : documenté, non testable par le kit.
- **Non prouvé** : WebKit.

## 10. Relectures et écarts
- **Première version, `architect`, 2026-12-03** : tient avec corrections. Repris : entrée booléenne à plat (ADR 0010) ; pas de restructuration possible en CSS seul, mesure de l'en-tête par `ResizeObserver`, bordure comprise, créé seulement si l'entrée est vraie ; `align-self: flex-start` indispensable ; `headerAway` couvert par une hauteur nulle ; les transitions de page et la barre d'onglets ne gênent pas ; limite de l'`overflow` d'un ancêtre à documenter. **Écarté** : `max-block-size` à la place de `block-size` (la colonne d'un menu court doit aller jusqu'en bas, CA-2b). La partie « couleurs de l'en-tête » de la première version sort de cette passe (spec voisine) : c'est un motif nouveau, qui demande un ADR et une décision de l'utilisateur.
- **Première version, `qa-engineer`, 2026-12-03** : testable avec corrections. Repris : CA-1 scindé (HTML en unitaire, position en navigateur) avec une référence capturée sur `main` avant le code ; préconditions et tolérances chiffrées (CA-2 à CA-5) ; passage de 1 280 à 1 024 px à chaud (CA-4b) ; `headerAway` (CA-5d) ; bascule à chaud sans état résiduel (CA-6) ; harnais séparé, les harnais existants ayant un contrat figé ; base de comparaison de `npm run qa` écrite.
- **Livraison, 2026-12-03** : `qa-engineer` GO sur `dbe476a`, puis de nouveau sur `c25dcd7` après la reprise de la revue (3 006 tests unitaires, `ui-tokens` 191, suite navigateur `cadre-menu` 40 OK et 0 KO, contrôle statique 4 sur 4, catalogue à jour, Storybook construit ; `npm run qa` : mêmes échecs que la base écrite en section 6, `page-transitions` passe, `dom` a échoué une fois sur deux passages sur un test de navigation que ce diff ne touche pas). `code-reviewer` : approuvé avec réserves sur `dbe476a`, constats repris dans `7811104`, approuvé sur `c25dcd7`. `cadreur` : conforme avec écarts. Une application consommatrice qui porte son propre contournement, vérifiée sur un clone neuf avec le kit de cette branche : installation, vérification du thème, construction et tests au vert, sans rien changer chez elle.
- Écarts à la livraison :
  1. **Observateur** : la section 4 dit « créé seulement si `navSticky` est vrai » ; le livré est plus strict, il n'est créé que si le menu est sur le côté (ni tiroir, ni `navMode="none"`), par le même calcul que la classe (`stickyNav`).
  2. **Hauteur de l'en-tête** : lue dans l'entrée de l'observateur (`borderBoxSize`, bordure comprise, 0 quand l'en-tête est masqué), pas par une mesure forcée de la mise en page.
  3. **Propriété `--lc-shell-header-height`** : interne, écrite par le composant sur l'hôte ; une valeur posée par l'application est écrasée. Elle porte le préfixe des propriétés publiques du cadre : le commentaire de la feuille de style le dit, et elle n'est pas un point de réglage.
  4. **CA-7, tenu en partie** : les lignes ajoutées contiennent `0px` (repli exigé par `calc()`) et `100dvh` (unité relative, déjà employée par le cadre). Aucune couleur littérale, aucune autre taille.
  5. **Tests hors plan de la section 6** : tests unitaires de l'observateur (`app-shell.nav-sticky.spec.ts`), contrôle statique `tools/qa/cadre-menu.static.test.mjs`, inscription dans `tools/qa/criteres.json` et `tools/qa/run.mjs`.
  6. **Story** : `StickyNavigation` ; pas d'argument `navSticky` dans le Playground.
  7. **Non prouvé** : WebKit et Safari ; un `overflow` posé par l'application sur un ancêtre du cadre (limite documentée) ; thème sombre non mesuré à part (aucune couleur ajoutée).
  8. Le brouillon `2026-12-cadre-couleurs-d-entete.md` voyage sur cette branche : document seul, aucun code.

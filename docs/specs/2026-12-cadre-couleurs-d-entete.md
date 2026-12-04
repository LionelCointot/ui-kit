# Spec : cadre de l'application, couleurs de l'en-tête données par le thème

- **Statut** : v3 (2026-12-03), corrections de `architect` et de `qa-engineer` portées (section 5) ; lot 3 de `2026-12-reste-a-faire-du-kit.md`. Le brouillon v1 (quatre propriétés à poser en style par l'application) est remplacé. **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0001 (tokens à trois couches). **ADR 0014** (à écrire avec cette spec) : « portée de couleurs locale d'un composant ».

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03, à « faire porter ces couleurs par le kit, ou laisser chaque application garder ses quelques lignes de style ? » : **« Ben c'est du style non? C'est purement du thème normalement »**.
  - Q2 (barre de page sous l'en-tête) : réponse illisible (« So »). **À reposer le matin** ; en attendant, défaut choisi pour ne rien changer aux applications d'aujourd'hui (section 1.3).
- **Besoin en deux phrases** :
  - Le **thème** d'une application (son fichier `*.tokens.json`) donne à l'en-tête de `lc-app-shell` un fond, une couleur de texte et un accent ; tout ce que l'en-tête contient (texte, boutons plats, champ, avatar, filet, anneau de focus) suit seul. L'application n'écrit plus de style.
  - Rien ne change pour une application qui n'emploie pas les jetons nouveaux, **y compris celles qui portent déjà leur propre contournement**.
- **D'où vient le besoin** : deux applications redéfinissent aujourd'hui, dans leur feuille de style, une douzaine de jetons `sys` sur `.lc-shell__header` (l'une ne pose que le fond, l'autre pose le bloc entier avec des `color-mix`).
- **Faits vérifiés par la session (2026-12-03)** :
  - `lc-tokens build` émet les jetons `sys` **et tout jeton écrit dans le fichier du thème** (`productThemeFilter`, `packages/tokens/lib/tokens.mjs` lignes 67-68), sous `[data-theme="<nom>"]` ;
  - mais `lc-tokens check` **refuse** aujourd'hui un jeton `shell.*` dans un thème (« Token inconnu », `packages/tokens/theme/validate.js` lignes 58-66 ; seul `shell.nav-duration` est connu), et une valeur de thème est un littéral, jamais une référence `{…}` (`theme/values.js`) ;
  - un jeton **déclaré par le kit** (`packages/tokens/src/components/*.tokens.json`) a toujours une valeur sur `:root`, résolue sur `:root` : il ne peut donc pas servir de déclencheur « absent = rien ne change » ;
  - aujourd'hui la barre de page prend le fond de l'en-tête (`app-shell.component.css` ligne 61) et le texte de la page.
- **Taille** : fonctionnalité. **Angles** : architecture (motif nouveau, ADR), écran (lisibilité, contraste). Sécurité : sans objet.

## 1. Solution
### 1.1 Jetons du thème
Écrits par l'application dans son fichier de thème, sous `shell`, en **littéraux** (comme toute valeur de thème) ; émis par `lc-tokens build` ; **admis par `lc-tokens check`** (liste fermée de jetons de composant qu'un thème peut poser, type couleur) :

| Jeton du thème | Propriété CSS | Rôle | Valeur donnée par le kit |
|---|---|---|---|
| `shell.header-background` | `--lc-shell-header-background` | fond de l'en-tête | oui (existant, inchangé) |
| `shell.header-color` | `--lc-shell-header-color` | texte et icônes ; **sa présence déclenche la portée** | non |
| `shell.header-accent` | `--lc-shell-header-accent` | fond des éléments d'accent (bouton plein) | non |
| `shell.header-on-accent` | `--lc-shell-header-on-accent` | texte sur cet accent | non |

- « Non » : le kit ne lui donne pas de valeur sur `:root` (précédents : `--lc-table-footer-*`, `--lc-shell-aside-width`) ; ces propriétés sont écrites dans la JSDoc de `lc-app-shell` et reprises par le catalogue.
- **Sans `shell.header-color`** : l'en-tête lit les jetons de la page, comme aujourd'hui, à la valeur près.
- L'éditeur de thème du kit (`theme-builder`) n'est pas touché.

### 1.2 Portée de couleurs locale (ADR 0014)
Quand `--lc-shell-header-color` existe, l'en-tête redéfinit **pour ses descendants** treize rôles `sys` de couleur, à partir du fond et de la couleur du thème :

| Rôle `sys` dans l'en-tête | Valeur |
|---|---|
| `surface`, `surface-raised` | le fond |
| `surface-sunken` | fond mélangé vers le texte (12 %) |
| `on-surface` | la couleur |
| `on-surface-muted` | couleur mélangée vers le fond (15 %) |
| `on-surface-subtle` | couleur mélangée vers le fond (30 %) |
| `border`, `line` | fond mélangé vers le texte (25 %) |
| `border-strong` | fond mélangé vers le texte (65 %) |
| `primary`, `primary-container` | l'accent (défaut : `primary-container` de la page) |
| `on-primary`, `on-primary-container` | le texte sur l'accent (défaut : `on-primary-container` de la page) |
| `focus-ring` | la couleur |

- **Forces des mélanges** : cinq propriétés **privées** de la règle de portée (`--_mix-*`), aux valeurs ci-dessus (celles qu'une application emploie déjà). Elles ne sont pas des jetons publics tant qu'aucun thème ne demande à les régler. Elles sont écrites une seule fois côté outil (constante du paquet `tokens`, lue par `lc-tokens check`) ; un test compare la constante et le CSS.
- **Mécanisme** :
  1. l'hôte copie les rôles de la page dans des alias privés (`--_page-*`) ; chaque teinte est calculée dans un intermédiaire privé, invalide quand le déclencheur manque ;
  2. la portée écrit `--lc-sys-color-x: var(--_teinte-x, var(--_page-x))` : sans déclencheur, la valeur de la page ;
  3. `color` de l'en-tête est reposé sur la teinte du texte **sans repli** : sans déclencheur la déclaration est invalide et `color` reste hérité, comme aujourd'hui ;
  4. les règles de portée ont une **spécificité nulle** (`:where()`), dans la feuille globale `styles/ui-angular.css` (dans la feuille du composant, l'encapsulation leur donnerait 0,2,0 et elles écraseraient les applications) : une application qui redéfinit déjà des `sys` sur `.lc-shell__header` garde la main ;
  5. **jetons de composant** : un jeton `--lc-<composant>-*` de couleur a sa valeur résolue sur `:root` et ne suit pas la portée. Liste **fermée** des composants posables dans un en-tête qui en lisent : `input` (`--lc-input-background`, `--lc-input-border`, `--lc-input-border-invalid`). Chacun est redéclaré dans la portée par le même motif (alias de la valeur de la page sur l'hôte, puis `var(--_teinte, var(--_page-input-…))`) : sans déclencheur, la valeur de la page, y compris celle qu'un thème ou une application a posée. `border-invalid` garde la valeur de la page (rôle de statut, non redéfini) ; il est dans la liste pour que le test ci-dessous reste simple. Un test statique échoue si un jeton de couleur de `input.tokens.json` manque dans la portée.
- Les panneaux ouverts depuis l'en-tête (menus, feuilles, calendrier) sont rendus hors de lui : ils gardent les jetons de la page.
- **Barre de page** (`lc-shell__page-bar`) : elle garde le fond de l'en-tête, comme aujourd'hui ; quand la portée est déclenchée, elle la reçoit aussi, sur téléphone comme sur grand écran (sinon son texte, celui de la page, serait illisible sur un fond d'en-tête sombre).
- **Contrastes forcés** (`forced-colors: active`) : la portée ne s'applique pas.

### 1.3 Limites écrites
- **Migration à moitié** : une application qui garde son contournement **et** pose `shell.header-color` cumule les deux (ses règles gagnent sur les rôles qu'elle redéfinit, la portée s'applique au reste, par exemple à une barre de page qu'elle a rendue transparente). Le contournement se retire dans la même passe que l'ajout du jeton. Non garanti, non testé.
- Une portée déclenchée l'emporte, dans l'en-tête, sur un jeton `--lc-input-*` posé par le thème.
- Barre de page aux couleurs de la page sous un en-tête coloré : pas dans cette version (question Q2, section 4).

### 1.4 Contraste
- `lc-tokens check`, quand le thème pose `shell.header-color` : texte, texte discret (15 %) et texte sur accent contre leur fond, mélanges calculés hors navigateur (interpolation sRGB, mêmes forces), seuil 4,5. Le message d'échec nomme les deux jetons.
- Sans `shell.header-color` : sortie de `check` identique à aujourd'hui.

### 1.5 Hors périmètre
- Verrouiller le schéma de couleurs d'une application (`color-scheme`).
- La mise en page de la barre de page sans action ni sous-titre.
- Une portée pour un autre composant (l'ADR décrit le motif ; aucun autre consommateur aujourd'hui).
- Des jetons `shell.page-bar-*` (attendent Q2) ; des forces de mélange réglables par le thème.
- Retirer les contournements des applications (fait chez elles, après la livraison).

## 2. Critères d'acceptation
Banc : `tools/qa/cadre-couleurs/` (application de harnais sur le modèle de `tools/qa/cadre-menu/` : shell réel, en-tête avec texte, bouton plat `lcButton fillMode="flat"`, bouton plein, champ `lc-input` **modifiable**, avatar, menu, barre de page ; paramètres d'URL). Chromium ; clair et sombre ; 1280 px et 360 px. Valeurs de démonstration : fond `#101828`, texte `#f8fafc`, accent `#f59e0b`, texte sur accent `#111827`. Une valeur de jeton se lit par une sonde (`background: var(--jeton)`) normalisée, pas par `getPropertyValue`.

- [x] **CA-1** (rien ne change) : sans `--lc-shell-header-color`, les valeurs calculées des treize rôles, de `color`, et du fond, de la bordure et du texte du champ, relevées sur l'en-tête et la barre de page, sont **égales** (égalité stricte) au fichier de référence `tools/qa/cadre-couleurs/reference.json`, **capturé sur le code d'avant T1 et commité avant T1** ; cas : clair, sombre, avec et sans `--lc-shell-header-background: #101828`, et avec un thème qui pose `--lc-input-background` (le champ de l'en-tête garde cette valeur).
- [x] **CA-2** (application qui porte déjà son contournement) : avec la feuille `tools/qa/cadre-couleurs/contournement.css` chargée après `ui-angular.css` (elle redéfinit les treize rôles et `color` sur `.lc-shell__header, .lc-shell__page-bar--top`, mélanges 12, 15, 30, 25, 65 %, valeurs de démonstration, noms génériques), sans `shell.header-color` : mêmes valeurs calculées que la référence capturée avec cette feuille, champ modifiable compris.
- [x] **CA-3** : avec le fond et le texte de démonstration, dans l'en-tête : chaque rôle vaut l'attendu du tableau 1.2 (mélanges calculés dans le test, ± 2 par canal) ; `color` calculé du texte de l'en-tête = la couleur.
- [x] **CA-4** : contraste d'au moins 4,5 (calculé après composition sur le fond de l'en-tête) pour le texte, le texte discret et le texte du champ modifiable, fond du champ compris, dans les deux sens (fond `#101828` et texte `#f8fafc` ; fond `#f8fafc` et texte `#101828`) ; après un vrai `Tab`, l'anneau de focus a la couleur de l'en-tête (± 2).
- [x] **CA-5** : le bouton plein prend l'accent et le texte sur accent de démonstration ; sans eux, `primary-container` et `on-primary-container` de la page. L'avatar ne lit pas les rôles d'accent (sa teinte est mélangée à `surface-raised`, son texte vient de `on-surface`) : il suit le fond et le texte de l'en-tête et reste lisible (contraste d'au moins 4,5).
- [x] **CA-6** : un menu ouvert depuis l'en-tête (rendu dans le `body`) lit les rôles de la page.
- [x] **CA-7** (barre de page) : à 360 px (barre qui remplace l'en-tête) et à 1280 px, portée déclenchée : la barre a les mêmes rôles que l'en-tête et son fond.
- [x] **CA-8** : sous `forced-colors: active`, les rôles lus dans l'en-tête sont égaux à ceux de l'hôte et `color` n'est pas la couleur du thème.
- [x] **CA-9a** (paquet `tokens`) : un fichier de thème avec les quatre jetons `shell.header-*` en littéraux passe `lc-tokens check` et `lc-tokens build` ; le CSS émis contient les quatre propriétés sous `[data-theme="<nom>"]`. Une référence `{…}` reste refusée.
- [x] **CA-9b** (banc) : ce CSS construit, chargé seul (aucune ligne de style de l'application), fait tenir CA-3.
- [x] **CA-10** (`lc-tokens check`) : texte `#777777` sur fond `#888888` : échec, message contenant `shell.header-color` et `shell.header-background` ; texte `#f8fafc` sur `#101828` : passe ; thème sans `shell.header-color` : sortie identique à aujourd'hui.
- [x] **CA-11** (jetons de composant) : statique : chaque jeton de couleur de `input.tokens.json` est redéclaré dans la portée ; navigateur : `--lc-input-background` lu dans l'en-tête vaut le fond local quand la portée est déclenchée, celui de la page sinon et hors de l'en-tête.
- [x] **CA-12** (contraintes, statique) : dans le bloc de portée de `styles/ui-angular.css` : aucune couleur en dur ; chaque sélecteur entièrement sous `:where()` ; les cinq forces du CSS égales à la constante de l'outil. `npm run tokens:build` et `npm run catalogue:check` passent ; les trois propriétés nouvelles sont dans la JSDoc de `lc-app-shell` et le catalogue.
- [x] **CA-13** (story) : `name: 'Themed header'` dans `app-shell.stories.ts` : en-tête sombre (les quatre propriétés posées sur un conteneur de la story : la chaîne « thème construit » est prouvée par CA-9b), avec texte, bouton plat, champ modifiable, avatar et barre de page ; axe sans violation, clair et sombre.
- [x] **CA-14** (alignement) : pour les valeurs de démonstration, le contraste calculé par `lc-tokens check` et celui mesuré dans le navigateur sur les mêmes paires diffèrent de moins de 0,1.
- Prouvé sous Chromium seulement ; WebKit non prouvé.

## 3. Tâches
- [x] **T0a** (`qa-engineer`) : harnais, `contournement.css`, capture de `reference.json` sur le code actuel ; CA-1 et CA-2 passent. **Commité avant T1.**
- [x] **T0b** (`qa-engineer`) : CA-3 à CA-14 (ils échouent sur la mesure, pas sur le harnais).
- [x] **T1** (`senior-developer`) : portée (alias, intermédiaires, `:where()`), barre de page, jetons du champ, constante des forces.
- [x] **T2** (`senior-developer`) : jetons admis et contraste dans `lc-tokens check`, story, JSDoc, catalogue.

## 4. À reposer à l'utilisateur
- Q2 : sur grand écran, la barre de page sous un en-tête coloré garde-t-elle les couleurs de l'en-tête (cette version), ou prend-elle celles de la page ? Le second choix ajoute deux jetons `shell.page-bar-*`.

## 5. Relectures et écarts
**v1, `architect`, 2026-12-03 (tient avec corrections)**
1. Une propriété personnalisée dont la valeur référence une variable absente, sans repli, devient invalide ; elle n'hérite pas de son parent. Écriture qui tient : alias privés de la page sur l'hôte, intermédiaires privés, `var(--_teinte-x, var(--_page-x))`.
2. Collision avec les applications existantes : une redéclaration posée avec la spécificité de l'encapsulation (0,2,0) écraserait les redéfinitions des applications sur `.lc-shell__header` (0,1,0). Spécificité nulle (`:where()`, feuille globale) ou couche, prouvée par un critère (CA-2).
3. `color` de l'en-tête : à reposer sur le rôle `on-surface` local.
4. Les jetons de composant résolus à la racine ne suivent pas (`--lc-input-background`, `--lc-input-border`…) : à redéclarer dans la portée. Vérifié à l'écran dans une application : son champ de recherche d'en-tête n'est lisible que parce qu'il est en lecture seule.
5. ADR nécessaire : aucun composant du kit ne redéfinit aujourd'hui un `--lc-sys-*`.
6. Barre de page hors téléphone : avec un fond d'en-tête sombre, elle garderait le texte de la page sur ce fond.
7. Précédents de propriétés sans valeur dans les jetons générés : `--lc-shell-nav-duration`, `--lc-shell-aside-width`.

**v1, `qa-engineer`, 2026-12-03 (testable avec corrections)**
- Une valeur calculée de jeton se lit par une sonde (`background: var(--jeton)`) puis une normalisation (canvas), pas par `getPropertyValue` ; attendus calculés dans le test par interpolation sRGB ; contraste calculé après composition sur le fond de l'en-tête ; focus par un vrai `Tab`.

**v2, 2026-12-03, session** : les couleurs passent du style de l'application au thème (décision de l'utilisateur) ; déclencheur = jeton non déclaré par le kit (un jeton déclaré a toujours une valeur sur `:root`) ; forces de mélange en jetons ; bloc généré pour les jetons de composant ; contrôle de contraste dans `lc-tokens check` ; défaut de la barre de page = comportement d'aujourd'hui.

**v2, `architect`, 2026-12-03 (tient avec corrections)** ; portées en v3 :
1. (bloquant) `lc-tokens check` refuse un jeton `shell.*` et toute référence dans un thème : les quatre jetons sont admis en littéraux (1.1, CA-9a) ; l'exemple par référence est retiré.
2. Bloc généré pour 41 jetons de composant : remplacé par une liste fermée (`input`, 3 jetons), avec alias et repli, et un test statique (1.2 point 5, CA-11).
3. Forces de mélange en jetons publics : remplacées par des propriétés privées, une constante côté outil et un test d'égalité.
4. Le mécanisme tient à la lecture ; à prouver en navigateur (CA-1 à CA-3).
5. Barre de page : le défaut est bien le comportement d'aujourd'hui ; jetons `page-bar-*` retirés jusqu'à Q2 ; limite de migration à moitié écrite (1.3).
6. Contraste hors navigateur : gardé, réduit aux paires à 4,5.

**v2, `qa-engineer`, 2026-12-03 (testable avec corrections)** ; portées en v3 : fichier de référence capturé et commité avant T1 ; harnais `tools/qa/cadre-couleurs/` et feuille de contournement à noms génériques ; valeurs de démonstration ; CA-9 scindé ; CA-14 (alignement) ; formulation de CA-8. Écart à la recommandation : la story pose les propriétés sur un conteneur (pas de thème de démonstration construit dans Storybook), la chaîne étant prouvée par CA-9b.

**v3, session** : `color` reposé sans repli (sans déclencheur, il reste hérité) ; CA-1 mesure aussi un thème qui pose un jeton du champ, et CA-2 un champ modifiable (une redéclaration nue dans la portée l'emporterait sur une valeur héritée, quelle que soit sa spécificité).

**Tests, `qa-engineer`, 2026-12-03** : `lc-avatar` ne lit ni `primary` ni `primary-container` : CA-5 corrigé (l'avatar suit le fond et le texte, pas l'accent). Contrats posés par les tests, écrits en tête de chaque fichier : repères `/* lc-scope:start */` et `/* lc-scope:end */` dans `styles/ui-angular.css`, constante `SCOPE_MIX` dans `packages/tokens/lib/scope-mix.mjs`, lignes de rapport de `lc-tokens check` (`shell.header-color / shell.header-background`, `shell.header-color-muted / …`, `shell.header-on-accent / shell.header-accent`). CA-8 ne prouve que la valeur lue des rôles sous contrastes forcés, pas le rendu.

**Code, 2026-12-03, `code-reviewer` (approuvé avec réserves) et `architect` (tient avec corrections)**, commits `39ac5df` et `0c5ffad` ; aucun bloquant.
- Portés dans le code : une couleur translucide est refusée pour les quatre jetons (elle passait sans contrôle de contraste) ; accent posé seul ou texte sur accent posé seul : la paire est contrôlée avec la valeur de la page pour l'absent, comme le fait le CSS ; branche morte retirée ; test du développeur en double retiré.
- Portés dans l'ADR 0014 : couleurs opaques, repli de l'accent, texte le plus pâle non contrôlé, alias posés sur l'hôte, `theme-builder` du navigateur qui ne connaît pas ces jetons, rouge d'erreur de la page dans l'en-tête.
- Choix du développeur accepté par `architect` : les jetons sont admis dans `packages/tokens/lib/check.mjs` (outil), pas dans `packages/tokens/theme/validate.js` (module partagé avec le navigateur).
- Accepté : `tools/catalogue-shell-header.md`, note écrite à la main ajoutée au catalogue (précédent : `tools/catalogue-motion-v2.md`) ; elle peut diverger de la JSDoc, `catalogue:check` ne le voit pas.
- Non vérifié : WebKit, iPhone ; un champ en erreur dans un en-tête coloré ; l'essai dans une application réelle avec un thème construit (le banc le prouve sur le harnais, CA-9b).
- **Écart au workflow** : le code (T0 à T2) a été écrit dans la nuit du 2026-12-03, avant que l'utilisateur ait validé cette spec et l'ADR 0014 (« Proposée »). Sans le jeton `shell.header-color` dans un thème, rien ne change (CA-1, CA-2) ; la validation et la question Q2 restent à demander.
- **Livraison, 2026-12-04** : T0 à T2 faits, les critères ouverts sont prouvés. Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - CA-10, « sortie identique à aujourd'hui » : comparée à la version principale sur un thème sans `shell.header-color`, les 33 lignes de `lc-tokens check` sont identiques.
  - CA-12 : `npm run tokens:build` passe (dans `npm run build`, refait sur un clone neuf).
  - CA-13 : axe vert en clair et en sombre sur la story « Themed header », par un lancement ciblé (`axe layout-app-shell--themed-header`) ; la story n'est dans aucune liste automatique d'axe, elle est couverte par la mesure sur toutes les stories (`axe -`). Son code affiché, d'abord un fragment HTML qui ne compilait pas, est corrigé (`a05624f`).
  - CA-3 : le test lit 14 rôles (l'anneau de focus compris) quand la spec en dit treize ; mesuré à 1280 px seulement.

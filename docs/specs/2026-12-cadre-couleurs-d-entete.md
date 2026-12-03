# Spec : cadre de l'application, couleurs de l'en-tête données par le thème

- **Statut** : v2 (2026-12-03), réécrite après les décisions de l'utilisateur ; lot 3 de `2026-12-reste-a-faire-du-kit.md`. À relire par `architect` (avec l'ADR 0014) et `qa-engineer` avant le code. Le brouillon v1 (quatre propriétés à poser en style par l'application) est remplacé ; ses relectures restent en section 5.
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
  - un fichier de thème peut déjà porter un jeton de composant : `lc-tokens build` émet les jetons `sys` **et tout jeton écrit dans le fichier du thème** (`productThemeFilter`, `packages/tokens/lib/tokens.mjs` lignes 67-68), sous `[data-theme="<nom>"]`, avec ses références (`outputReferences`) ;
  - un jeton **déclaré par le kit** (`packages/tokens/src/components/*.tokens.json`) a toujours une valeur sur `:root`, résolue sur `:root` : il ne peut donc pas servir de déclencheur « absent = rien ne change » ;
  - aujourd'hui la barre de page prend le fond de l'en-tête (`app-shell.component.css` ligne 61) et le texte de la page.
- **Taille** : fonctionnalité. **Angles** : architecture (motif nouveau, ADR), écran (lisibilité, contraste). Sécurité : sans objet.

## 1. Solution
### 1.1 Jetons du thème
Écrits par l'application dans son fichier de thème, sous `shell` ; émis par `lc-tokens build` comme les autres :

| Jeton du thème | Propriété CSS | Rôle | Déclaré par le kit |
|---|---|---|---|
| `shell.header-background` | `--lc-shell-header-background` | fond de l'en-tête | oui (existant, inchangé) |
| `shell.header-color` | `--lc-shell-header-color` | texte et icônes ; **sa présence déclenche la portée** | non |
| `shell.header-accent` | `--lc-shell-header-accent` | fond des éléments d'accent (bouton plein, avatar) | non |
| `shell.header-on-accent` | `--lc-shell-header-on-accent` | texte sur cet accent | non |
| `shell.page-bar-background` | `--lc-shell-page-bar-background` | fond de la barre de page hors téléphone | non |
| `shell.page-bar-color` | `--lc-shell-page-bar-color` | texte de la barre de page hors téléphone | non |

- « Non déclaré » : le kit ne lui donne pas de valeur (précédents : `--lc-table-footer-*`, `--lc-shell-aside-width`) ; ces propriétés sont écrites dans la JSDoc de `lc-app-shell`, reprises par le catalogue, et acceptées par `lc-tokens check`.
- **Sans `shell.header-color`** : l'en-tête lit les jetons de la page, comme aujourd'hui, au pixel près.

### 1.2 Portée de couleurs locale (ADR 0014)
Quand `--lc-shell-header-color` existe, l'en-tête redéfinit **pour ses descendants** les rôles `sys` de couleur, à partir du fond et de la couleur du thème :

| Rôle `sys` dans l'en-tête | Valeur |
|---|---|
| `surface`, `surface-raised` | le fond |
| `surface-sunken` | fond mélangé vers le texte |
| `on-surface` | la couleur |
| `on-surface-muted`, `on-surface-subtle` | couleur mélangée vers le fond (deux forces) |
| `border`, `border-strong`, `line` | fond mélangé vers le texte (deux forces ; `line` comme `border`) |
| `primary`, `primary-container` | l'accent (défaut : `primary-container` de la page) |
| `on-primary`, `on-primary-container` | le texte sur l'accent (défaut : `on-primary-container` de la page) |
| `focus-ring` | la couleur |

- **Forces des mélanges** : jetons déclarés par le kit dans `shell.tokens.json` (`shell.scope-sunken-mix`, `scope-muted-mix`, `scope-subtle-mix`, `scope-border-mix`, `scope-border-strong-mix` ; valeurs de départ 12 %, 15 %, 30 %, 25 %, 65 %, celles qu'une application emploie déjà), réglables par le thème. Aucun pourcentage en dur dans le CSS.
- **Mécanisme** (corrections 1 à 4 de `architect` sur la v1) :
  1. l'hôte copie les rôles de la page dans des alias privés (`--_page-*`) et calcule chaque teinte dans un intermédiaire privé ; un intermédiaire dont une variable manque est invalide ;
  2. la portée écrit `--lc-sys-color-x: var(--_teinte-x, var(--_page-x))` : sans déclencheur, la valeur de la page ;
  3. la portée repose `color` sur le rôle `on-surface` local ;
  4. les règles de portée ont une **spécificité nulle** (`:where()`, dans la feuille globale `styles/ui-angular.css`) : une application qui redéfinit déjà des `sys` sur `.lc-shell__header` garde la main ;
  5. les jetons de composant de type couleur déclarés sur `:root` (ceux du champ, de la carte…) sont **redéclarés dans la portée** par un bloc **généré** à partir des jetons (chaque `--lc-<composant>-*` dont la valeur référence un rôle `sys` de couleur), pour qu'ils se résolvent avec les rôles locaux ; un contrôle échoue si le bloc généré est périmé.
- Les panneaux ouverts depuis l'en-tête (menus, feuilles) sont rendus hors de lui : ils gardent les jetons de la page.
- **Sur téléphone**, la barre de page qui remplace l'en-tête (`lc-shell__page-bar--top`) reçoit la même portée que l'en-tête.

### 1.3 Barre de page hors téléphone
- **Défaut (rien ne change)** : sans jeton `shell.page-bar-*`, elle garde le fond de l'en-tête, comme aujourd'hui ; si la portée de l'en-tête est déclenchée, elle la reçoit aussi (sinon son texte, celui de la page, serait illisible sur un fond d'en-tête sombre).
- **Avec `shell.page-bar-background`** (et `shell.page-bar-color`, défaut : `on-surface` de la page) : elle a sa propre portée, calculée de la même façon ; un thème qui veut « la barre aux couleurs de la page » pose `page-bar-background: {sys.color.surface}`.
- La question Q2 (« par défaut aux couleurs de la page ? ») reste à reposer à l'utilisateur ; changer le défaut serait une ligne.

### 1.4 Contraste
- La portée sort du contrôle de contraste par construction : `lc-tokens check` reçoit donc un contrôle de plus quand le thème pose `shell.header-color` (et de même pour la barre de page) : texte, texte discret et texte sur accent contre leurs fonds, mélanges calculés avec les forces du thème, seuil 4,5 ; filet fort contre le fond, seuil 3.

### 1.5 Hors périmètre
- Verrouiller le schéma de couleurs d'une application (`color-scheme`).
- La mise en page de la barre de page sans action ni sous-titre.
- Une portée de couleurs pour un autre composant que l'en-tête et la barre de page (l'ADR décrit le motif ; aucun autre consommateur aujourd'hui).
- Retirer les contournements des applications (fait chez elles, après la livraison).

## 2. Critères d'acceptation
- [ ] **CA-1** (rien ne change, thèmes clair et sombre) : sans `--lc-shell-header-color`, chaque rôle `sys` de couleur lu dans l'en-tête et dans la barre de page est égal à celui de l'hôte ; les captures de mesure (fond, texte, filet, champ, bouton plat, avatar) sont identiques avant et après, y compris avec seulement `--lc-shell-header-background` posé.
- [ ] **CA-2** (application qui porte déjà son contournement) : une feuille qui redéfinit les `sys` sur `.lc-shell__header, .lc-shell__page-bar--top` (bloc type des applications, sans les jetons nouveaux) donne les mêmes couleurs calculées avant et après.
- [ ] **CA-3** : avec `--lc-shell-header-background: #101828` et `--lc-shell-header-color: #f8fafc`, dans l'en-tête : `on-surface` vaut la couleur, `surface` le fond, les teintes déduites valent les mélanges attendus (calcul sRGB dans le test, ± 2 par canal) ; `color` calculé du texte de l'en-tête = la couleur.
- [ ] **CA-4** : contraste d'au moins 4,5 pour le texte, le texte discret et le texte d'un champ **modifiable** posé dans l'en-tête (fond du champ compris), dans les deux sens (fond sombre et texte clair ; fond clair et texte sombre) ; l'anneau de focus (vrai `Tab`) a la couleur de l'en-tête.
- [ ] **CA-5** : accent : un bouton plein et un avatar dans l'en-tête prennent `--lc-shell-header-accent` et `--lc-shell-header-on-accent` ; sans eux, `primary-container` et `on-primary-container` de la page.
- [ ] **CA-6** : un menu ouvert depuis l'en-tête (rendu dans le `body`) lit les jetons de la page.
- [ ] **CA-7** (barre de page) : téléphone, barre qui remplace l'en-tête : mêmes rôles que l'en-tête ; hors téléphone sans jeton `page-bar` : fond de l'en-tête et rôles de l'en-tête ; avec `--lc-shell-page-bar-background` : son fond, son texte, ses teintes.
- [ ] **CA-8** : contrastes forcés (`forced-colors: active`) : aucune couleur de portée ne s'applique.
- [ ] **CA-9** (thème) : un fichier de thème avec `shell.header-background`, `shell.header-color`, `shell.header-accent`, `shell.header-on-accent` passe `lc-tokens build` ; le CSS émis contient les quatre propriétés sous `[data-theme]` ; chargé dans une page avec le shell, CA-3 tient sans une ligne de style de l'application.
- [ ] **CA-10** (`lc-tokens check`) : un thème dont le texte d'en-tête a un contraste inférieur à 4,5 sur son fond échoue, avec un message qui nomme les deux jetons ; un thème correct passe ; un thème sans `shell.header-color` n'est pas concerné.
- [ ] **CA-11** (bloc généré) : chaque jeton de composant de type couleur dont la valeur référence un rôle `sys` de couleur est redéclaré dans la portée ; le contrôle échoue si on ajoute un tel jeton sans régénérer.
- [ ] **CA-12** (contraintes) : aucun pourcentage ni couleur en dur dans le CSS de portée ; règles de portée de spécificité nulle ; `npm run tokens:build`, `npm run catalogue:check` passent ; les propriétés nouvelles sont dans la JSDoc de `lc-app-shell` et le catalogue ; aucun test existant affaibli.
- [ ] **CA-13** (story) : une story `name: 'Themed header'` dans les stories du shell : en-tête sombre donné par un thème de démonstration, avec texte, bouton plat, champ de recherche modifiable, avatar, et la barre de page ; axe sans violation, clair et sombre.

## 3. Tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-13 (CA-1 et CA-2 d'abord : ils doivent passer avant et après).
- [ ] **T1** (`senior-developer`) : jetons de force, portée (alias, intermédiaires, `:where()`), barre de page, bloc généré et son contrôle.
- [ ] **T2** (`senior-developer`) : contrôle de contraste dans `lc-tokens check`, story, JSDoc, catalogue.

## 4. À reposer à l'utilisateur
- Q2 : hors téléphone, la barre de page sous l'en-tête garde-t-elle par défaut les couleurs de l'en-tête (aujourd'hui, gardé), ou celles de la page ?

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

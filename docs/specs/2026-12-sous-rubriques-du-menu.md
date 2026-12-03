# Spec : sous-rubriques du menu latéral (à plusieurs niveaux, rendu au choix de l'application)

- **Statut** : Brouillon, deuxième version (réécrite après les réponses de l'utilisateur du 2026-12-02, relue par `architect` et `cadreur`) ; reste le dessin (`ui-ux-designer`), puis la validation de l'utilisateur avant tout code
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement). Aucun ADR nouveau.
- **Exploration** : `docs/design/explorations/2026-12-sous-menu-flottant/` (trois dessins A, B, C et leur brief).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur, 2026-12-02) :
  - en réponse à une question sur le panneau au survol d'une rubrique, les deux modes étant « panneau au survol » et « page de rubrique au clic » : « Faire evoluer ui lit pour proposer s'2 mode » ;
  - après avoir vu les trois dessins et sélectionné C dans le formulaire : « Non je voulais pas cliquer sur C », puis : « Vue que c'est un composant generique, si je dis pas de betise on peut donner des items quo oeuvent avoir des sous items etc...avec un template pour le visuel non? Ainsi chaque projet consomateur peuvent si ils le souhaitent customiser le rendu non? »
  - en réponse à quatre propositions de la première version (rendu par défaut en liste simple ; le clic ouvre toujours la page ; un seul niveau ; réglage pour tout le menu) : « Par rapport au menu, ben oui, c'est une liste simple avec le nom des items et les icônes s'il en a passé. Car pour moi, les items ont un label et une icône classe. Mais je te laisserai regarder en profondeur l'implémentation. Ben, le clic sur le nom de la rubrique ouvre sa page s'il a mis un URL, sinon, ou qu'il a câblé un événement sur le clic qui fait quelque chose, mais s'il a rien fait, il se passe rien. Pour le troisième point, ben, normalement ça se fait de manière automatique, non? Pour les sous-rubriques, ça devrait être un peu récursif ou quelque chose comme ça, non? Après, si la personne met 4000 niveaux, ben c'est son problème. Et le quatrième point, je comprends pas. »
- **Besoin en trois phrases** :
  - Une rubrique du menu latéral peut avoir des sous-rubriques, qui peuvent en avoir à leur tour, sans limite de niveaux.
  - L'application donne ses sous-rubriques au kit (libellé, icône facultative, adresse ou action, enfants) ; le kit s'occupe d'ouvrir, de fermer, du clavier et de la page en cours.
  - Chaque application peut fournir son propre gabarit pour dessiner une ligne.
- **Ce que l'utilisateur a dit** (rien d'autre n'est décidé par lui) :
  - le kit propose les deux modes : « panneau au survol » et « page de rubrique au clic » (le menu ne montre pas les sous-rubriques, la page de la rubrique les montre, comme aujourd'hui) ;
  - des éléments avec des sous-éléments, et un gabarit pour le visuel, que chaque projet peut remplacer ;
  - rendu par défaut : une liste simple, libellé et icône si elle est fournie ;
  - clic sur une rubrique : sa page si elle a une adresse, son action si elle en a une, sinon rien ;
  - sous-rubriques récursives, profondeur libre ;
  - il n'a pas voulu choisir le dessin C ;
  - l'utilisateur délègue l'implémentation à la session.
- **Lecture de la session** : aucun des trois dessins n'est retenu tel quel ; le rendu par défaut qu'il décrit ressemble au dessin A, avec l'icône en plus.
- **Décisions de la session, à confirmer par l'utilisateur sur l'essai** :
  - **S1, accès sans souris** : en mode panneau, une rubrique qui a des sous-rubriques porte une petite flèche qui les ouvre, au clic, au doigt ou au clavier. Raison : au survol seul, elles seraient inatteignables au doigt, au clavier et au lecteur d'écran. **Exception à « s'il a rien fait, il se passe rien »** : une rubrique sans adresse, mais avec des sous-rubriques, les ouvre quand on clique dessus (elle est elle-même la flèche) ; si l'application y a aussi câblé une action, l'action s'exécute en plus.
  - **S2, un seul panneau** : les niveaux suivants s'affichent en liste imbriquée dans le même panneau, pas en panneaux qui s'ouvrent les uns à côté des autres.
  - **S3, en mode panneau, là où un panneau flottant ne convient pas** (téléphone, tablette, tiroir, écran tactile) : les sous-rubriques se déplient sous la rubrique, dans le menu. Ce n'est pas un troisième mode.
  - **S4, gabarit d'une ligne** : le gabarit de l'application dessine l'intérieur d'une ligne (ce qu'on voit d'une sous-rubrique), pas le panneau entier. Le kit garde la liste, l'imbrication, le clavier et la page en cours. Limite : pas de panneau en colonnes ni de grand panneau à cartes (dessin C) ; aucun consommateur n'en demande.
  - **S5, deux choix pour tout le menu** (le « quatrième point », non compris) : l'application fait deux choix une seule fois, pour tout le menu, et non rubrique par rubrique. Premier choix : le mode (panneau, ou page de rubrique). Second choix : l'aspect d'une ligne. Conséquence : on ne peut pas avoir une rubrique en panneau et une autre sans, dans le même menu.
  - **S6** : les rubriques du haut s'écrivent comme aujourd'hui ; seules les sous-rubriques se donnent en liste (section 8).
- **Taille** : Fonctionnalité.
- **Jalon** : hors plan.
- **Angles ouverts** :
  - [x] Architecture : nouvelles entrées publiques sur l'élément et la liste de navigation, panneau en surcouche, dépliage en place, inscription au registre de navigation.
  - [x] Écran : panneau, liste imbriquée, deux largeurs de menu, tiroir, clair et sombre.
  - [ ] Sécurité et données : fermé. Aucune donnée, aucun `innerHTML`.

## 1. Contexte et problème
Le menu latéral est déclaratif : chaque rubrique est un `a[lcNavItem]` (lien) ou un `button[lcNavItem]` (action) dans `lc-nav-list`. Un lien s'inscrit au registre `LcNavRegistry`, que lisent `lc-app-shell` et la barre d'onglets ; un bouton ne s'y inscrit pas (`nav-item.component.ts`, constructeur). Une rubrique n'a aucune notion de sous-rubrique : une application qui en a les montre dans la page de la rubrique, ce qui coûte un clic et un chargement de page. `lc-nav-group` (groupe titré, repliable) ne répond pas au besoin : il allonge le menu au lieu de le garder court, et n'a qu'un niveau.

## 2. Objectifs
- **O1** : une rubrique déclare ses sous-rubriques, à autant de niveaux que l'application veut ; rien ne change pour les applications existantes, qui n'en déclarent pas.
- **O2** : en mode panneau, à la souris sur un écran large, les sous-rubriques sont atteignables en un geste depuis le menu, sans quitter la page en cours.
- **O3** : le dessin d'une ligne est remplaçable par l'application, sans réécrire l'ouverture, la fermeture, le clavier ni la page en cours.
- **O4** : en mode panneau, tout ce que la souris atteint, le clavier, le doigt et le lecteur d'écran l'atteignent aussi, par la flèche de S1.
- **O5** : sans gabarit, une ligne montre son libellé, et son icône si elle est fournie.
- **O6** : le clic sur une rubrique ou une sous-rubrique ouvre sa page si elle a une adresse, exécute son action si elle en a une, sinon ne fait rien (exception de S1).
- **O7** : l'application choisit entre deux modes : page de rubrique (comme aujourd'hui) ou panneau.

## 3. Hors périmètre (non-objectifs)
- Des panneaux en cascade (un par niveau) ; un panneau en colonnes ou à cartes.
- Intitulés de groupe et compteurs dans le rendu par défaut : le gabarit et `data` les permettent.
- Un composant « page de rubrique » ou « carte cliquable » : la page de la rubrique reste à l'application.
- Inscrire les sous-rubriques au registre de navigation, ou les montrer dans la barre d'onglets.
- Le clic qui épingle le panneau (dessin B) ; une zone de tolérance en triangle pour le trajet du pointeur.
- Une adresse relative pour une sous-rubrique : `routerLink` y est résolu depuis la racine.
- Donner tout le menu en données (section 8).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui travaille toute la journée dans une application de gestion et passe souvent d'une sous-rubrique à une autre. **Second** : le développeur d'une application, qui déclare ses sous-rubriques une fois et choisit le mode et le dessin d'une ligne.
**Consommateur identifié** (source : la session, qui tient cette maquette) : une application de gestion en cours de maquettage chez l'utilisateur, dont le menu a neuf rubriques et plusieurs rubriques de plus de deux sous-rubriques ; la session prévoit d'y essayer les deux modes côte à côte, et un gabarit local.
- À la souris : elle survole « Documents », le panneau s'ouvre, elle clique « Brouillons ».
- Elle clique « Documents » : sa page s'ouvre si la rubrique a une adresse ; son action s'exécute si elle en a une ; sans adresse, ses sous-rubriques s'ouvrent.
- Au clavier : Tab jusqu'à la flèche de « Documents », Entrée, flèche bas, Entrée.
- En mode page de rubrique : le menu est celui d'aujourd'hui, sans flèche ni panneau.
- Au doigt, dans le tiroir : elle touche le chevron de « Documents », les sous-rubriques se déplient dessous.

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
- Le niveau 0 reste déclaratif (`a[lcNavItem]`, `button[lcNavItem]`) ; les niveaux suivants sont des données. `lc-app-shell` et la barre d'onglets ne changent pas.
- **`LcNavSubDirective`**, posée par `hostDirectives` sur `LcNavItemComponent` (aucun import de plus pour le consommateur) : elle n'agit qu'en mode `flyout`, si la rubrique a des sous-rubriques. Elle porte le bouton de dépliage (S1), l'état « ouvert », le survol et ses minuteries, et choisit la forme : panneau en surcouche, ou liste dépliée en place.
- **`LcNavSubListComponent`** (interne, récursif) : la liste `ul` d'un niveau, ses éléments, leurs enfants, le clavier, la page en cours. Le même composant sert dans le panneau et en place.
- **`LcNavListComponent`** : le mode, le gabarit d'une ligne, et une seule variable « panneau ouvert » (un panneau à la fois ; quand un panneau est déjà ouvert, le suivant s'ouvre sans délai). Pas de service.
- Le chevron est un bouton **frère** de la rubrique dans le DOM, jamais imbriqué dans le lien.
- Surcouche du CDK (`Overlay`, `ComponentPortal`) utilisée directement depuis `navigation`, sans importer le point d'entrée `overlay`, comme `lcMenuTrigger` ; position reliée à la rubrique, à droite du menu (à gauche en écriture de droite à gauche) ; fermeture animée par `lcDetachAnimated`. Ni *anchor positioning* ni `popover` déclaratif (ADR 0009).
- **Registre de navigation** : inchangé. Une rubrique sans adresse s'écrit `button[lcNavItem]`, qui ne s'inscrit pas (règle d'aujourd'hui) ; elle n'apparaît donc pas dans la barre d'onglets. Un `a[lcNavItem]` qui a des sous-rubriques et pas de `routerLink` avertit en développement et renvoie vers `button` (un `a` sans `href` n'est pas atteignable au clavier).

### 5.2 Modèle de données
```ts
/** Sous-rubrique du menu. Récursive : la profondeur est celle que l'application donne. */
export interface LcNavSubItem<T = unknown> {
  readonly label: string;
  /** Nom d'icône, comme l'entrée `icon` de `lcNavItem`. */
  readonly icon?: string;
  /** Adresse, résolue depuis la racine : chaîne ou tableau de segments. */
  readonly routerLink?: string | readonly unknown[];
  /** Action au clic, pour une sous-rubrique sans adresse. */
  readonly action?: () => void;
  readonly children?: readonly LcNavSubItem<T>[];
  /** Donnée propre à l'application (phrase, compteur…), lue seulement par son gabarit. */
  readonly data?: T;
}
```
Une sous-rubrique est rendue en lien si elle a `routerLink`, en bouton si elle a `action` ; si elle n'a que des enfants, elle est le bouton qui les déplie ; sans rien, c'est un texte sans action (« il se passe rien »). Avec `routerLink` et `action` ensemble : l'adresse l'emporte, avertissement en développement.

### 5.3 API / interfaces
- `a[lcNavItem]`, `button[lcNavItem]` : nouvelle entrée `subItems: readonly LcNavSubItem[]` (défaut : aucune).
- `lc-nav-list` (S5) : nouvelle entrée `subNav: 'page' | 'flyout'` (défaut `page`) ; nouvelle entrée facultative `subItemTemplate: TemplateRef<LcNavSubItemContext>`, gabarit d'une ligne, dont le contexte donne la sous-rubrique (`$implicit`) et si elle est la page en cours ou l'un de ses ancêtres (`active`).
- En mode `page`, ou sans `subItems`, la rubrique est exactement celle d'aujourd'hui : `subItems` est ignoré (une application peut lire la même liste pour dessiner sa page de rubrique).
- Jetons : `--lc-nav-flyout-width`, `--lc-nav-sub-indent`, avec repli sur des jetons `sys`. Les délais d'ouverture et de fermeture sont des constantes nommées de la directive, comme pour `lcTooltip` ; les animations lisent les jetons `--lc-overlay-*` par `lcAnimate`.
- Libellés (`LC_LABELS`) : nom du bouton de dépliage (« Sous-rubriques de {rubrique} »), nom du panneau, français et anglais.
- Pas d'objet de réglages : deux entrées sur la liste (ADR 0010, seuil de trois). Si une troisième apparaît (largeur, délais, position), elles se regroupent en `LcNavSubSettings` dans la même passe.

### 5.4 Interface utilisateur
- **Rendu par défaut d'une ligne** : l'icône si elle est fournie, puis le libellé. Rien d'autre.
- **Gabarit de l'application (S4)** : il remplace l'intérieur de la ligne ; le lien ou le bouton, le `li`, l'imbrication et le chevron d'un niveau à enfants restent au kit.
- Tout ce qui suit vaut en mode `flyout`, pour une rubrique qui a des sous-rubriques.
- **Clic sur la rubrique** : comportement natif de l'élément. Un lien (`a[lcNavItem]`) navigue et ferme le panneau. Un bouton (`button[lcNavItem]`) ouvre ou referme ses sous-rubriques ; si l'application y a câblé un `(click)`, il s'exécute aussi (le kit ne peut pas savoir s'il existe).
- **Bouton de dépliage (S1)** : pour un lien, un chevron à droite de la rubrique ; Entrée, Espace ou clic ouvre, et le focus va sur la première ligne. Pour un bouton, la rubrique est elle-même le bouton de dépliage, sans second bouton. Le bouton de dépliage porte `aria-expanded`, et `aria-controls` seulement quand c'est ouvert.
- **Forme de l'ouverture** :
  - panneau en surcouche : `(min-width: 1024px) and (hover: hover) and (pointer: fine)` vrai au moment d'ouvrir (le seuil est celui où `lc-app-shell` passe au tiroir), ou menu réduit aux icônes (il n'y a pas la place de déplier) ;
  - sinon (S3), liste dépliée sous la rubrique, dans le menu.
- **Menu réduit aux icônes** : le bouton de dépliage reste présent et atteignable au clavier ; sa forme dans une colonne d'icônes est à dessiner (section 12).
- **Survol (panneau)** : le pointeur reste sur la rubrique le temps du délai d'ouverture (150 ms) ; si un panneau est déjà ouvert, celui de la rubrique survolée le remplace tout de suite. Un espace transparent relie la rubrique au panneau. **Fermeture** : pointeur sorti de la rubrique et du panneau depuis le délai de fermeture (300 ms), Échap, clic sur un lien du panneau, clic ailleurs, défilement du menu. Le focus seul n'ouvre rien.
- **Niveaux suivants (S2)** : une ligne qui a des enfants porte un chevron ; ses enfants s'affichent dessous, en retrait. Le retrait est plafonné (au-delà de quatre niveaux, il ne grandit plus).
- **Page en cours** : la ligne dont l'adresse correspond porte `aria-current="page"` et le style de l'élément actif ; ses ancêtres portent `aria-current="true"` et un style d'ancêtre ; à l'ouverture, les branches qui contiennent la page en cours sont dépliées. La rubrique de niveau 0 est active si elle-même ou l'un de ses descendants l'est (sinon l'indicateur glissant de la liste disparaît sur une sous-page).
- **Clavier, dans les sous-rubriques** : haut et bas parcourent les lignes visibles ; droite déplie une ligne fermée ou va sur son premier enfant ; gauche replie ou remonte au parent ; Début et Fin vont aux extrémités ; Échap ferme le panneau (ou replie la rubrique) et rend le focus au bouton de dépliage ; Tab ou Maj+Tab hors du panneau le ferme et laisse le navigateur continuer depuis la rubrique. Un panneau fermé n'est jamais atteint par Tab.
- **Attributs** : navigation à dévoilement, ni `role="menu"` ni `role="tree"`. Le panneau est un `nav` nommé d'après la rubrique ; chaque niveau est un `ul`.
- **Menu réduit aux icônes, mode `flyout`** : le panneau porte en tête le nom de la rubrique (capture `A-1280-icones.png`) ; une rubrique à panneau n'a alors pas de `title`.
- **Mouvement** : fondu et léger glissement du panneau, dépliage en hauteur en place, jetons du kit ; aucun mouvement avec « réduire les animations » (ADR 0011).

## 6. Cas limites et gestion des erreurs
- Rubrique en bas du menu : le panneau remonte pour rester dans la fenêtre ; plus haut que la fenêtre, il défile.
- Sous-rubriques qui changent pendant que c'est ouvert : l'affichage suit ; liste devenue vide : il se ferme et le bouton de dépliage disparaît.
- Zoom à 200 % sur un écran de 1 280 px : la fenêtre passe sous 1 024 px, les sous-rubriques se déplient en place.
- Écran tactile large avec le menu réduit aux icônes : le panneau s'ouvre au toucher du bouton de dépliage, jamais au survol.
- Contrastes forcés : bord visible du panneau.
- Sous-rubrique sans adresse, sans action et sans enfants : texte sans action, non atteignable au clavier.
- `a[lcNavItem]` avec `subItems` et sans `routerLink` : avertissement en développement.
- Profondeur : aucune limite dans le code ; seul le retrait est plafonné.
- Rubrique hors d'une `lc-nav-list` : pas de mode, `subItems` ignoré.

## 7. Sécurité, performance, observabilité
- Aucun `innerHTML` ; le gabarit de l'application est un `TemplateRef` rendu par Angular.
- La surcouche n'est créée qu'à la première ouverture ; une liste repliée n'est pas rendue. Échap et le clic extérieur passent par les flux du CDK de la surcouche : aucun écouteur sur `document`.
- WCAG 1.4.13 (contenu au survol) : le panneau peut être survolé, se ferme par Échap sans déplacer le pointeur, et ne disparaît pas tant qu'il est survolé ou qu'il a le focus.

## 8. Alternatives envisagées
- **Menu entièrement piloté par des données** (`[items]` sur `lc-nav-list`) : c'est une lecture possible de la demande (« donner des items »). Non retenu (S6) : il faudrait réécrire l'inscription au registre que lisent `lc-app-shell` et la barre d'onglets, et le menu des applications existantes ; le modèle de l'utilisateur ne l'exige pas. **Dette acceptée** : deux écritures pour un même concept (`<a lcNavItem icon routerLink>` au niveau 0, `{ label, icon, routerLink }` ensuite).
- **Un panneau par niveau, en cascade** : minuteries et positions multipliées, clavier d'arbre de menu, pour une profondeur qu'aucun consommateur n'a. Non retenu (S2).
- **Gabarit du panneau entier** (première version) : l'application devait refaire la récursion, le clavier et la page en cours, et pouvait casser l'accessibilité. Remplacé par le gabarit d'une ligne (S4).
- **Action d'une sous-rubrique par une sortie de la rubrique** : ne dit pas quel niveau a été choisi sans que l'application le recherche ; une fonction dans la donnée est plus directe.
- **Sous-rubriques projetées** (des liens enfants de la rubrique) : un lien dans un lien n'est pas du HTML valide.
- **Sans bouton de dépliage** (survol et flèche droite seulement, première version) : laissait le doigt et le lecteur d'écran sans accès dès qu'une rubrique n'a pas d'adresse.
- **`role="menu"`, `role="tree"`** : ils imposent le mode « application » des lecteurs d'écran, pour une simple liste de liens.
- **Délais en jetons CSS** : aucun précédent dans le kit ; l'info-bulle les tient en constantes.
- **`lc-nav-group` repliable** : existe déjà, reste disponible ; un seul niveau, et il allonge le menu.

## 9. Plan de test
- **Unitaires** (Vitest) : rubrique sans `subItems`, et mode `page` avec `subItems` (DOM d'aujourd'hui) ; bouton de dépliage (lien ; bouton, avec et sans `(click)`) ; dépliage en place ; mode `flyout` : ouverture après le délai (horloge simulée), remplacement immédiat, fermetures ; trois niveaux de profondeur, puis douze sans erreur ; clavier, vérification par vérification ; rendu par défaut avec et sans icône ; gabarit d'une ligne avec `data` et `active` ; `aria-current` de la ligne et de ses ancêtres, branches dépliées à l'ouverture, rubrique active par un descendant ; action d'une sous-rubrique ; menu réduit ; pas de panneau quand la media query est fausse (simulée) ; registre de navigation inchangé.
- **Architecture** : aucun fichier de `navigation/src` n'importe le point d'entrée `overlay`.
- **Navigateur réel** (`tools/qa`, Chromium et WebKit) : survol réel, trajet du pointeur de la rubrique au panneau sans fermeture, boîte du panneau dans la fenêtre pour chaque rubrique en 1 280 × 720 et 1 024 × 600, dépliage dans le tiroir à 768 px et au doigt (émulation tactile), Tab et Maj+Tab hors du panneau, clair et sombre, « réduire les animations ».
- **Stories** : Playground et stories d'acceptation (rendu par défaut, gabarit d'une ligne, trois niveaux, menu réduit, rubrique sans adresse).
- **Consommateurs** : un consommateur existant se construit et passe ses tests sans modification.
- **Non prouvable ici** : un vrai lecteur d'écran ; un vrai écran tactile ; Safari, qui saute les liens à Tab sans réglage du système.

## 10. Critères d'acceptation
Entre parenthèses : l'objectif servi, ou « contrainte » (règle du dépôt).
- [ ] **CA-1** (O1, O7) : sans `subItems`, ou en mode `page`, le DOM et le comportement d'une rubrique sont ceux d'aujourd'hui (ni chevron, ni `aria-expanded`, ni panneau) ; le registre de navigation reçoit les mêmes inscriptions qu'aujourd'hui.
- [ ] **CA-2** (O4) : en mode `flyout`, un lien avec `subItems` est suivi d'un bouton de dépliage nommé d'après lui ; Entrée, Espace ou clic ouvre ses sous-rubriques et place le focus sur la première ; le bouton porte `aria-expanded` (faux, puis vrai), et `aria-controls` seulement ouvert.
- [ ] **CA-3** (O6, S1) : en mode `flyout`, le clic sur un lien navigue ; le clic sur un `button[lcNavItem]` avec `subItems` ouvre puis referme ses sous-rubriques, et son `(click)` éventuel est appelé une fois par clic ; ce bouton porte lui-même `aria-expanded`, sans second bouton.
- [ ] **CA-4** (O2) : à la souris, le panneau s'ouvre 150 ms après l'arrivée du pointeur sur la rubrique ; il reste ouvert tant que le pointeur est sur la rubrique, sur le panneau ou entre les deux ; il se ferme 300 ms après leur sortie. Un seul panneau à la fois.
- [ ] **CA-5** (O4, S3) : quand `(min-width: 1024px) and (hover: hover) and (pointer: fine)` est faux et que le menu n'est pas réduit, les sous-rubriques se déplient sous la rubrique, dans le menu et dans le tiroir ; aucun panneau.
- [ ] **CA-6** (O5) : rendu par défaut : une ligne par sous-rubrique, dans l'ordre donné, icône si fournie puis libellé.
- [ ] **CA-7** (O6) : une sous-rubrique avec `routerLink` est un lien qui navigue (et ferme le panneau) ; avec `action`, un bouton qui l'appelle une fois (et ferme le panneau) ; avec seulement `children`, le bouton qui les déplie ; sans rien, un texte hors de l'ordre de Tab, dont le clic ne fait rien.
- [ ] **CA-8** (O1) : trois niveaux donnés sont rendus en trois listes imbriquées dans un seul panneau ; chaque niveau à enfants se déplie et se replie ; douze niveaux se rendent sans erreur.
- [ ] **CA-9** (O4) **a** : haut et bas parcourent les lignes visibles ; Début et Fin vont aux extrémités. **b** : droite déplie ou descend, gauche replie ou remonte. **c** : Échap ferme et rend le focus au bouton de dépliage. **d** : Tab et Maj+Tab hors du panneau le ferment. **e** : un panneau fermé n'est jamais atteint par Tab ; le focus seul n'ouvre rien.
- [ ] **CA-10** (O2, O4) : la ligne de la page en cours porte `aria-current="page"`, ses ancêtres `aria-current="true"` ; à l'ouverture, ses branches sont dépliées ; la rubrique de niveau 0 est marquée active quand la page en cours est l'un de ses descendants.
- [ ] **CA-11** (O3) : un gabarit posé sur la liste remplace l'intérieur de chaque ligne, à tous les niveaux ; il reçoit la sous-rubrique (avec `data`) et `active` ; CA-7 à CA-10 restent vrais avec lui.
- [ ] **CA-12** (O4) : menu réduit aux icônes : le bouton de dépliage reste atteignable au clavier et ouvre le panneau, qui porte le nom de la rubrique ; au plus une info-bulle visible pour la rubrique.
- [ ] **CA-13** (O2, contrainte ADR 0011) : pour chaque rubrique, en 1 280 × 720 et 1 024 × 600, la boîte du panneau est dans la fenêtre (mesure en navigateur) ; avec « réduire les animations », aucune transition.
- [ ] **CA-14** (contrainte) : aucune taille ni couleur en dur (contrôle statique) ; les jetons et les entrées sont décrits dans le README du point d'entrée `navigation` et dans `CATALOGUE.md` ; libellés par `LC_LABELS`.
- [ ] **CA-15** (O1, non-régression) : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` et `npm run qa` passent ; les tests et les stories existants passent sans modification ; un consommateur existant du kit se construit et passe ses tests sans modification.

## 11. Découpage en tâches
- [ ] **T1** : modèle récursif, entrées `subItems`, `subNav`, `subItemTemplate` ; mode `page` inchangé (CA-1).
- [ ] **T2** : liste récursive : rendu par défaut, lien, bouton, texte, dépliage des niveaux, page en cours et ancêtres, rubrique active par un descendant (CA-6, CA-7, CA-8, CA-10).
- [ ] **T3** : bouton de dépliage et dépliage en place, clic de la rubrique (CA-2, CA-3, CA-5).
- [ ] **T4** : panneau en surcouche : souris, délais, fermetures, positions, un panneau à la fois, menu réduit (CA-4, CA-12, CA-13).
- [ ] **T5** : clavier (CA-9) ; gabarit d'une ligne, jetons, libellés (CA-11, CA-14).
- [ ] **T6** : stories, catalogue, README, suite navigateur, non-régression (CA-15).

## 12. Risques et questions ouvertes
- **S1 à S6 à confirmer** par l'utilisateur, sur l'essai dans une application (mode commutable, gabarit local).
- **Un arrêt de Tab de plus par rubrique à sous-rubriques** (le chevron) : coût accepté pour l'accès au clavier et au lecteur d'écran.
- **Seuil de 1 024 px écrit deux fois** (cadre et liste de navigation, qui ne peut pas importer `layout`) : à lever si le cadre publie un jour son état « tiroir ».
- **Faux départs à la souris** : en traversant le menu en diagonale, une autre rubrique peut prendre le survol ; à juger à l'essai.
- **Non vérifié à l'écriture de cette version** : `isUrlActive` avec un tableau de segments ; la façon dont `lc-app-shell` rend une rubrique-bouton dans le tiroir.
- **Dessin** : les captures de l'exploration montrent un seul niveau, sans chevron ni icônes dans le panneau ; à compléter par `ui-ux-designer` (liste imbriquée, chevron, dépliage en place, bouton de dépliage du menu réduit) avant le code.

## 13. Relectures et écarts
- **Première version, `cadreur` et `architect`, 2026-12-02** : relectures intégrées, puis rendues caduques par les réponses de l'utilisateur.
- **Deuxième version, `architect`, 2026-12-02** (sur les réponses de l'utilisateur) : première version « à revoir », contredite sur cinq points. Repris : le clic suit l'élément natif ; fonction `action` dans la donnée ; bouton de dépliage frère de la rubrique, `aria-expanded` sur lui ; dépliage en place là où il n'y a pas de panneau ; un seul panneau, listes imbriquées ; gabarit d'une ligne ; clavier à dévoilement ; `aria-current` des ancêtres et rubrique active par un descendant ; niveau 0 déclaratif, dette des deux écritures ; réglage sur la liste. **Écart avec sa proposition** : la flèche droite depuis la rubrique est retirée (il la disait facultative).
- **Deuxième version, `cadreur`, 2026-12-02** : à corriger d'abord. Repris : les deux modes de l'utilisateur rétablis (`page`, `flyout`), le dépliage dans le menu n'est plus un mode mais la forme du panneau là où il ne convient pas (S3) ; l'exception de S1 écrite comme telle ; CA-3 rendu vérifiable (un bouton ouvre toujours, son `(click)` s'exécute en plus) ; registre de navigation laissé inchangé ; menu réduit : le bouton de dépliage reste ; objectifs O5 à O7 ; douze niveaux ; `depth` retiré du gabarit ; S5 et S6 reformulées ; ce que l'utilisateur a dit séparé de la lecture de la session. **Non repris** : sortir de la spec les délais, « un seul panneau » et l'en-tête du panneau en menu réduit (ils sont testés par CA-4 et CA-12).
- `qa-engineer` et `ui-ux-designer` sur cette version : à faire.
- Écarts à la livraison : (à remplir)

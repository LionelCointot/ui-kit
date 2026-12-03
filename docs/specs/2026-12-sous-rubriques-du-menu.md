# Spec : sous-rubriques du menu latéral (menus en cascade, niveau par niveau sur téléphone)

- **Statut** : troisième version (2026-12-03), écrite après le refus de la liste dépliée et la validation du dessin en cascade. Code autorisé par l'utilisateur sans relecture de ce texte (citation en section 0) ; la demande de fusion reste ouverte, il décide après essai.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement). Aucun ADR nouveau.
- **Dessins** : `docs/design/explorations/2026-12-sous-menu-flottant/` : `K1-cascade-1280.png` (validé), `K2-bord-1024.png`, `K3-reduit-1280.png`, `K4-T1-niveau-par-niveau-390.png` (retenu), `K4-T1-tiroir-768.png`, `K5-sombre-1280.png`, et `brief.md`, section « Menus en cascade ». Les fichiers `A`, `B`, `C` et `N*` sont des pistes refusées, gardées comme trace.
- **Essai technique** (2026-12-03, Chromium réel, Angular 22 sans zone, CDK 22.2.6) : les panneaux en cascade tiennent sur `@angular/cdk/menu` ; résultats repris en 5.1 et en 12.

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02, sur les deux modes « panneau au survol » et « page de rubrique au clic » : « Faire evoluer ui lit pour proposer s'2 mode » ;
  - 2026-12-02 : « Vue que c'est un composant generique, si je dis pas de betise on peut donner des items quo oeuvent avoir des sous items etc...avec un template pour le visuel non? Ainsi chaque projet consomateur peuvent si ils le souhaitent customiser le rendu non? »
  - 2026-12-02 : « Par rapport au menu, ben oui, c'est une liste simple avec le nom des items et les icônes s'il en a passé. Car pour moi, les items ont un label et une icône classe. Mais je te laisserai regarder en profondeur l'implémentation. Ben, le clic sur le nom de la rubrique ouvre sa page s'il a mis un URL, sinon, ou qu'il a câblé un événement sur le clic qui fait quelque chose, mais s'il a rien fait, il se passe rien. Pour le troisième point, ben, normalement ça se fait de manière automatique, non? Pour les sous-rubriques, ça devrait être un peu récursif ou quelque chose comme ça, non? Après, si la personne met 4000 niveaux, ben c'est son problème. Et le quatrième point, je comprends pas. »
  - 2026-12-02, devant le dessin d'une liste dépliée dans un seul panneau : « Ben non, c'est pas trop comme ça que c'est censé présenter. C'est un peu comme quand on est sous macOS ou Windows, on peut avoir une arborescence, mais qui te déplace de gauche à droite. Je sais pas si tu vois ce que je veux dire. C'est comme ça que je voyais la chose. Pas une liste dépliante à l'intérieur du truc. »
  - 2026-12-02, sur les deux formes sans survol : « Alors, du coup, oui, on va prendre le T1 sur mobile. »
  - 2026-12-02, devant `K1-cascade-1280.png` : « Ah oui, oui, c'est bien ça, et tu as bien regardé et tu as bien dit euh, qu'il fallait corriger la flèche. Donc pour moi, c'est bon. »
  - 2026-12-02, sur le travail de la nuit : « Oui, tu peux coder cette nuit et faire les autres points, il me semble. Donc, le menu, ce que tu es en train de faire actuellement, et le point 1 que j'ai oublié. »
- **Besoin en trois phrases** :
  - Une rubrique du menu latéral peut avoir des sous-rubriques, qui peuvent en avoir à leur tour, sans limite de niveaux.
  - À l'ordinateur, chaque niveau s'ouvre dans son propre panneau, à droite du précédent, comme les menus de macOS ou de Windows ; sur téléphone, le menu montre un niveau à la fois, avec un retour en haut.
  - L'application donne ses sous-rubriques au kit et peut fournir son gabarit pour dessiner une ligne ; le kit s'occupe d'ouvrir, de fermer, du clavier et de la page en cours.
- **Ce que l'utilisateur a dit** (rien d'autre n'est décidé par lui) :
  - deux modes : « panneau au survol » et « page de rubrique au clic » ;
  - des éléments avec des sous-éléments, récursifs, profondeur libre, et un gabarit pour le visuel ;
  - rendu par défaut : libellé, et icône si elle est fournie ;
  - clic sur le nom : sa page s'il y a une adresse, son action s'il y en a une, sinon rien ;
  - menus en cascade, de gauche à droite ; pas de liste dépliée dans le panneau ;
  - sur mobile : T1, niveau par niveau ;
  - le dessin K1 est bon, une fois la flèche corrigée (les flèches des lignes ouvertes pointent vers la droite, comme les autres).
- **Décisions de la session, à confirmer par l'utilisateur sur l'essai** :
  - **S1, bouton flèche** : en mode panneau, une rubrique qui a des sous-rubriques est suivie d'un petit bouton flèche. Il les ouvre au clic, au doigt et au clavier. Raison : le survol seul laisse le doigt, le clavier et le lecteur d'écran sans accès. **Exception à « s'il a rien fait, il se passe rien »** : une rubrique ou une ligne sans adresse, mais avec des sous-rubriques, les ouvre quand on clique dessus.
  - **S2, quelle forme où** : fenêtre d'au moins 1 024 px de large : panneaux en cascade. En dessous (téléphone, tablette, tiroir) : niveau par niveau dans le menu. Un écran tactile large a donc la cascade, ouverte au toucher de la flèche. Ce n'est pas un troisième mode : c'est la forme que prend le mode panneau.
  - **S3, le kit n'invente aucune ligne** : « Tous les documents », sur les dessins, est une sous-rubrique donnée par l'application. Une ligne qui a une adresse et des enfants est un lien, suivi de sa flèche dans la forme niveau par niveau.
  - **S4, gabarit d'une ligne** : le gabarit de l'application dessine l'intérieur d'une ligne, pas le panneau. Le kit garde les panneaux, le clavier et la page en cours.
  - **S5, deux choix pour tout le menu** : le mode (page de rubrique, ou panneau) et l'aspect d'une ligne se choisissent une fois, sur la liste, pas rubrique par rubrique.
  - **S6** : les rubriques du haut s'écrivent comme aujourd'hui ; seules les sous-rubriques se donnent en liste de données.
  - **S7, en-tête du niveau sur téléphone** : comme sur le dessin K4, la ligne du haut montre une flèche vers la gauche et le nom du niveau affiché ; la toucher revient au niveau précédent.
  - **S8, Échap** : ferme un seul niveau à la fois (comportement de la brique d'Angular, et de Windows).
- **Taille** : Fonctionnalité. **Jalon** : hors plan.
- **Angles ouverts** : [x] Architecture (entrées publiques nouvelles, première dépendance à `@angular/cdk/menu`). [x] Écran (dessins K1 à K5). [ ] Sécurité et données : fermé, aucune donnée, aucun `innerHTML`.

## 1. Contexte et problème
Le menu latéral est déclaratif : chaque rubrique est un `a[lcNavItem]` (lien) ou un `button[lcNavItem]` (action) dans `lc-nav-list`. Un lien s'inscrit au registre `LcNavRegistry`, que lisent `lc-app-shell` et la barre d'onglets ; un bouton ne s'y inscrit pas. Une rubrique n'a aucune notion de sous-rubrique : une application qui en a les montre dans la page de la rubrique, ce qui coûte un clic et un chargement. `lc-nav-group` (groupe titré, repliable) n'a qu'un niveau et allonge le menu. `lc-menu` (menu d'actions ouvert au clic sous un bouton, avec un fond transparent qui capte le clic extérieur) n'a ni sous-menu, ni lien, ni survol.

## 2. Objectifs
- **O1** : une rubrique déclare ses sous-rubriques, à autant de niveaux que l'application veut ; rien ne change pour une application qui n'en déclare pas.
- **O2** : à l'ordinateur, chaque niveau s'ouvre dans un panneau à droite du précédent ; à la souris, on atteint une sous-rubrique sans quitter la page en cours.
- **O3** : sur une fenêtre étroite, le menu montre un niveau à la fois, avec un retour en haut.
- **O4** : le dessin d'une ligne est remplaçable par l'application, sans réécrire l'ouverture, le clavier ni la page en cours.
- **O5** : tout ce que la souris atteint, le clavier, le doigt et le lecteur d'écran l'atteignent aussi.
- **O6** : sans gabarit, une ligne montre son libellé, et son icône si elle est fournie.
- **O7** : le clic sur une rubrique ou une ligne ouvre sa page si elle a une adresse, exécute son action si elle en a une, sinon ne fait rien (exception de S1).
- **O8** : l'application choisit entre deux modes : page de rubrique (comme aujourd'hui) ou panneau.

## 3. Hors périmètre (non-objectifs)
- Refonder `lc-menu` sur la brique de menu du CDK : il reste tel quel (section 8).
- Un composant public « menu en cascade » hors du menu latéral : aucun consommateur.
- Intitulés de groupe, séparateurs, compteurs dans le rendu par défaut : le gabarit et `data` les permettent.
- Inscrire les sous-rubriques au registre de navigation, ou les montrer dans la barre d'onglets.
- Une adresse relative pour une sous-rubrique : `routerLink` y est résolu depuis la racine.
- Donner tout le menu en données ; un composant « page de rubrique ».
- Ouvrir d'office les panneaux qui mènent à la page en cours.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui travaille toute la journée dans une application de gestion et passe souvent d'une sous-rubrique à une autre. **Second** : le développeur d'une application, qui déclare ses sous-rubriques une fois et choisit le mode et le dessin d'une ligne.
**Consommateur identifié** (source : la session) : une application de gestion en cours de maquettage chez l'utilisateur, dont le menu a neuf rubriques, plusieurs avec plus de deux sous-rubriques ; la session y fera un essai (mode commutable, gabarit local).
- À la souris : elle survole « Documents », un panneau s'ouvre à droite du menu ; elle survole « Brouillons », un deuxième panneau s'ouvre à droite du premier ; elle clique « En cours ».
- Au clavier : Tab jusqu'à la flèche de « Documents », Entrée, bas, droite, Entrée.
- Sur téléphone, dans le tiroir : elle touche la flèche de « Documents » ; la liste est remplacée par les sous-rubriques de « Documents » ; elle touche « Brouillons », puis « En cours ».
- En mode page de rubrique : le menu est celui d'aujourd'hui.

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
- **Ajout, sans toucher à `lc-menu`**. `lc-menu`, `lcMenuItem` et `lcMenuTriggerFor` gardent leur code et leurs tests. Les panneaux en cascade sont construits directement sur `@angular/cdk/menu` (`CdkMenu`, `CdkMenuItem`, `CdkMenuTrigger`, `CdkTargetMenuAim`), paquet déjà installé (`@angular/cdk`), jamais encore importé par le kit. Ils reprennent l'apparence du menu : classe globale `.lc-menu-panel`, mêmes hauteurs de ligne, survol et focus que `lc-menu-item`.
- **Niveau 0 inchangé** : `nav`, liens et boutons `lcNavItem` ; ni `role="menu"` ni `role="menubar"` sur le menu latéral. Seuls les panneaux portent `role="menu"`, et leurs lignes `role="menuitem"` (posés par le CDK).
- **Bouton flèche (S1)** : bouton **frère** de la rubrique dans le DOM (jamais dans le lien), créé seulement en mode `flyout` pour une rubrique qui a des sous-rubriques. Il porte le déclencheur du CDK (`aria-haspopup="menu"`, `aria-expanded`). Le survol de la rubrique et le clic d'un `button[lcNavItem]` passent par lui.
- **Composant interne de panneau, récursif** : rend un niveau (`cdkMenu`) et, pour chaque ligne à enfants, le déclencheur du niveau suivant. Non exporté.
- **Ce que le CDK fait seul** (prouvé à l'essai) : pile des panneaux, un seul chemin ouvert, ouverture au survol des niveaux 2 et suivants, visée du pointeur en diagonale (`cdkTargetMenuAim`), flèches haut, bas, droite, gauche à partir du niveau 2, Échap, Tab, fermeture au clic extérieur sans fond, navigation d'un `a[cdkMenuItem][routerLink]`, toucher, position des niveaux 2 et suivants avec inversion au bord de la fenêtre.
- **Ce que le kit écrit** (une vingtaine de lignes à l'essai) : ouverture du premier panneau au survol de la rubrique (150 ms ; tout de suite si un panneau est déjà ouvert), sans que le clic suivant ne le referme ; fermeture 300 ms après la sortie du pointeur de la rubrique et de tous les panneaux ; position du premier panneau (`cdkMenuPosition`) ; flèche droite sur le bouton flèche ; flèche gauche au premier panneau.
- **Niveau par niveau (S2)** : code nouveau dans `lc-nav-list`, le CDK n'y aide pas. La liste tient une pile de niveaux ; quand elle n'est pas vide, les rubriques projetées sont masquées et la liste rend le niveau du haut de la pile : en-tête de retour, puis les lignes. Aucune surcouche.
- **Choix de la forme** : au moment d'ouvrir, `matchMedia('(min-width: 1024px)')` (seuil où `lc-app-shell` passe au tiroir). Vrai : cascade. Faux : niveau par niveau. Si la fenêtre change de côté du seuil, les panneaux se ferment et la pile se vide.
- **Registre de navigation** : inchangé. Un `a[lcNavItem]` avec des sous-rubriques et sans `routerLink` avertit en développement et renvoie vers `button` (un `a` sans `href` n'est pas atteignable au clavier).
- `navigation` n'importe toujours aucun autre point d'entrée secondaire (ni `overlay` ni `layout`).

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
`routerLink` et `action` ensemble : l'adresse l'emporte, avertissement en développement. `children` vide vaut absent.

### 5.3 API / interfaces
- `a[lcNavItem]`, `button[lcNavItem]` : nouvelle entrée `subItems: readonly LcNavSubItem[]` (défaut : aucune).
- `lc-nav-list` (S5) : nouvelle entrée `subNav: 'page' | 'flyout'` (défaut `page`) ; nouvelle entrée facultative `subItemTemplate: TemplateRef<LcNavSubItemContext>`, gabarit de l'intérieur d'une ligne ; contexte : la sous-rubrique (`$implicit`) et `active` (elle est la page en cours, ou l'un de ses ancêtres).
- En mode `page`, sans `subItems`, ou hors d'une `lc-nav-list` : la rubrique est exactement celle d'aujourd'hui, `subItems` est ignoré (l'application peut lire la même liste pour dessiner sa page de rubrique).
- Jeton : `--lc-nav-flyout-width` (16 rem par défaut), largeur d'un panneau. Les délais (150 ms, 300 ms) sont des constantes nommées, comme pour `lcTooltip`.
- Libellés (`LC_LABELS`, français et anglais) : nom du bouton flèche (« Sous-rubriques de {rubrique} »), nom du retour (« {niveau}, retour au niveau précédent »).
- Pas d'objet de réglages : deux entrées sur la liste (ADR 0010, seuil de trois).

### 5.4 Interface utilisateur
**Une ligne, dans les deux formes**
- Rendu par défaut : l'icône si elle est fournie, puis le libellé ; une flèche vers la droite si la ligne a des enfants, **toujours vers la droite**, ouverte ou non. Dès qu'une ligne d'un niveau a une icône, la colonne d'icône est réservée pour toutes les lignes de ce niveau.
- Gabarit de l'application (S4) : remplace l'icône et le libellé ; la flèche, l'élément (lien ou bouton) et ses attributs restent au kit.
- Page en cours : la ligne dont l'adresse correspond porte `aria-current="page"` et le fond coloré de l'élément actif. La rubrique de niveau 0 est marquée active si elle-même ou l'un de ses descendants l'est ; par un descendant seul, son `aria-current` vaut `true`.
- Ligne sans adresse, sans action et sans enfants : présente, mais inerte (`aria-disabled="true"`), le clic ne fait rien et ne ferme rien.

**Forme en cascade (fenêtre d'au moins 1 024 px)**, dessins K1, K2, K3, K5
- Le premier panneau s'ouvre à droite de la liste de navigation, son haut aligné sur la rubrique ; s'il ne tient pas en hauteur, il remonte pour rester dans la fenêtre. Chaque panneau suivant s'ouvre à droite de sa ligne ; s'il n'a pas la place, à gauche, par-dessus les panneaux précédents (K2).
- Chemin ouvert : la ligne dont le panneau est ouvert garde un fond léger et un libellé gras, distinct du fond coloré de la page en cours.
- **Souris** : pointeur sur la rubrique ou sur sa flèche pendant 150 ms : le premier panneau s'ouvre ; si un panneau d'une autre rubrique est ouvert, il est remplacé tout de suite. Pointeur sur une ligne à enfants : son panneau s'ouvre ; un trajet en diagonale vers ce panneau ne l'échange pas contre celui d'une ligne croisée. Pointeur hors de la rubrique et de tous les panneaux pendant 300 ms : tout se ferme. Clic ailleurs : tout se ferme. Le focus seul n'ouvre rien.
- **Clic** : sur une rubrique-lien, elle navigue et tout se ferme. Sur un `button[lcNavItem]` à sous-rubriques : ouvre ou referme son panneau ; son `(click)` éventuel s'exécute aussi. Sur une ligne avec adresse : navigue, tout se ferme (qu'elle ait des enfants ou non). Sur une ligne avec action : l'action s'exécute une fois, tout se ferme. Sur une ligne qui n'a que des enfants : ouvre son panneau.
- **Clavier** : la flèche est le seul arrêt de Tab ajouté. Sur la flèche : Entrée, Espace, bas ou droite ouvrent le premier panneau, focus sur sa première ligne. Dans un panneau : haut et bas parcourent, Début et Fin vont aux extrémités ; droite ouvre le panneau d'une ligne à enfants, focus sur sa première ligne ; gauche ferme le panneau et rend le focus à la ligne parente, ou à la flèche depuis le premier panneau ; Entrée active la ligne ; Échap ferme un niveau (S8) et rend le focus de la même façon ; Tab ferme tout et continue après la flèche.
- **Toucher** (écran tactile large) : toucher la flèche ouvre le premier panneau, toucher une ligne à enfants ouvre le suivant, toucher ailleurs ferme tout.
- **Menu réduit aux icônes** (K3) : pas de flèche visible dans le rail ; le premier panneau s'ouvre au survol de l'icône et porte en tête le nom de la rubrique. Le bouton flèche reste dans l'ordre de Tab : masqué à l'œil, il apparaît quand il a le focus. Une rubrique à panneau n'a alors pas de `title`.
- **Mouvement** : apparition des panneaux avec les jetons de surcouche du kit ; rien avec « réduire les animations » (ADR 0011).

**Forme niveau par niveau (fenêtre de moins de 1 024 px)**, dessins K4-T1
- Toucher la flèche d'une rubrique (ou un `button[lcNavItem]` à sous-rubriques) remplace les rubriques par son niveau : en tête, la ligne de retour (S7 : flèche vers la gauche et nom du niveau affiché, un filet dessous), puis les lignes.
- Une ligne avec adresse est un lien qui navigue ; avec action, un bouton qui l'exécute ; avec seulement des enfants, un bouton qui entre dans son niveau ; avec adresse et enfants, un lien suivi d'un bouton flèche (S3).
- Structure : une liste `ul` de liens et de boutons dans le `nav`, sans `role="menu"`. Tab parcourt les lignes ; pas de touches fléchées.
- **Focus** : en entrant dans un niveau, il va sur la ligne de retour ; au retour, il revient sur l'élément qui avait ouvert le niveau.
- Après une navigation, le niveau affiché reste affiché tant que la liste existe ; aucun retour automatique au niveau 0.
- Changement de niveau sans animation propre dans cette version (voir 12).

## 6. Cas limites et gestion des erreurs
- Sous-rubriques qui changent pendant que c'est ouvert : l'affichage suit ; liste devenue vide : tout se ferme, la flèche disparaît, la pile se vide.
- Zoom à 200 % sur un écran de 1 280 px : la fenêtre passe sous 1 024 px, forme niveau par niveau.
- Écran tactile large, menu réduit aux icônes : une rubrique-lien navigue vers sa page (pas de flèche à toucher) ; une rubrique-bouton ouvre son panneau. **Limite acceptée.**
- À 1 024 px, le troisième panneau recouvre le premier (K2) ; très étroit, un panneau peut recouvrir son parent. Aucun panneau ne sort de la fenêtre. **Limite acceptée.**
- Clic sur une rubrique en haut à gauche : exactement un panneau s'ouvre (à l'essai, un panneau pas encore placé pouvait passer sous le pointeur et ouvrir le niveau suivant ; à empêcher et à prouver).
- Contrastes forcés : bord visible des panneaux.
- Profondeur : aucune limite dans le code.
- `aria-current` sur un `menuitem` : conservé dans le DOM ; sa lecture par les lecteurs d'écran n'est pas prouvée. **Limite.**

## 7. Sécurité, performance, observabilité
- Aucun `innerHTML` ; le gabarit de l'application est un `TemplateRef` rendu par Angular.
- Un panneau n'est créé qu'à son ouverture. L'écouteur de sortie du pointeur n'existe sur `document` que tant qu'un panneau est ouvert.
- WCAG 1.4.13 (contenu au survol) : un panneau peut être survolé, se ferme par Échap sans déplacer le pointeur, et ne disparaît pas tant qu'il est survolé ou qu'il a le focus.

## 8. Alternatives envisagées
- **Un seul panneau, niveaux dépliés dedans** (deuxième version de cette spec) : refusé par l'utilisateur (« Pas une liste dépliante à l'intérieur du truc »).
- **Refonder `lc-menu` sur `@angular/cdk/menu`** (proposition de la contre-expertise `architect`) : non retenu dans cette passe. `lcMenuTriggerFor` ouvre avec un fond transparent qui absorbe le clic extérieur ; le menu du CDK n'a pas de fond, le clic extérieur ferme et atteint ce qui est dessous : le comportement d'un consommateur changerait. À proposer à part, avec ses propres tests.
- **Un composant public `lc-menu-tree`** : pas de consommateur hors du menu latéral ; le composant de panneau reste interne et pourra être exporté le jour où un besoin apparaît.
- **Dépliage en place sur téléphone (T2)** : l'utilisateur a choisi T1.
- **Menu entièrement piloté par des données** : il faudrait réécrire l'inscription au registre et le menu des applications existantes. Dette acceptée : deux écritures (`<a lcNavItem>` au niveau 0, données ensuite).
- **`role="tree"`, ou navigation à dévoilement dans les panneaux** : le CDK donne le clavier de menu complet ; refaire un autre modèle coûterait le code que l'essai évite.
- **Choix de la forme par `(hover: hover) and (pointer: fine)`** : un écran tactile large a la place pour la cascade, et le CDK y gère le toucher ; la largeur seule suffit.

## 9. Plan de test
- **Unitaires** (Vitest) : CA-1 ; rendu d'une ligne (icône, colonne réservée, flèche, gabarit, `data`, `active`) ; nature de chaque ligne (lien, bouton, inerte) ; forme choisie selon `matchMedia` simulé ; pile de niveaux (entrer, revenir, focus, vidage) ; page en cours et rubrique active par un descendant ; avertissements de développement ; registre inchangé.
- **Navigateur réel** (`tools/qa`, Chromium ; WebKit si la suite le permet) : survol et délais, remplacement immédiat, trajet en diagonale, sortie du pointeur, clic extérieur, un seul panneau au clic en haut à gauche, positions à 1 280 × 720 et 1 024 × 600 (boîtes dans la fenêtre, panneau 1 à droite de la liste), clavier complet, toucher (émulation), menu réduit, niveau par niveau à 390 et 768 px, « réduire les animations », clair et sombre.
- **Architecture** : aucun fichier de `navigation/src` n'importe `overlay` ni `layout`.
- **Stories** : Playground et stories d'acceptation (rendu par défaut, gabarit, trois niveaux, menu réduit, rubrique sans adresse, fenêtre étroite).
- **Consommateurs** : un consommateur existant du kit, sur un clone neuf, se construit et passe ses tests sans modification.
- **Non prouvable ici** : un vrai lecteur d'écran ; un vrai écran tactile ; Safari, qui saute les liens à Tab sans réglage du système.

## 10. Critères d'acceptation
Entre parenthèses : l'objectif servi, ou « contrainte ».
- [ ] **CA-1** (O1, O8) : sans `subItems`, en mode `page`, ou hors d'une `lc-nav-list`, le DOM et le comportement d'une rubrique et de la liste sont ceux d'aujourd'hui (ni flèche, ni `aria-haspopup`, ni panneau) ; le registre de navigation reçoit les mêmes inscriptions.
- [ ] **CA-2** (O5, S1) : en mode `flyout`, une rubrique avec `subItems` est suivie d'un bouton flèche, frère dans le DOM, nommé « Sous-rubriques de {rubrique} », avec `aria-haspopup="menu"` et `aria-expanded` (faux, puis vrai ouvert).
- [ ] **CA-3** (O2) : fenêtre ≥ 1 024 px, trois niveaux donnés : survol de la rubrique, puis d'une ligne à enfants, puis d'une ligne à enfants du deuxième panneau : trois panneaux `role="menu"` distincts sont ouverts ; le bord gauche de chacun est à droite du bord gauche du précédent ; le premier commence au bord droit de la liste de navigation.
- [ ] **CA-4** (O2) : le premier panneau s'ouvre 150 ms après l'arrivée du pointeur (pas avant) ; avec un panneau déjà ouvert, celui de la rubrique survolée le remplace sans ce délai ; tout se ferme 300 ms après la sortie du pointeur de la rubrique et des panneaux, et rien ne se ferme tant que le pointeur est dans un panneau.
- [ ] **CA-5** (O2) : trajet en diagonale d'une ligne à enfants vers son panneau, en croisant une ligne voisine à enfants : le panneau visé reste ouvert, celui de la voisine ne s'ouvre pas.
- [ ] **CA-6** (O7) : clic sur une rubrique-lien : navigation, zéro panneau. Clic sur un `button[lcNavItem]` avec `subItems` : un panneau, puis zéro au clic suivant ; son `(click)` est appelé une fois par clic. Ouverte au survol, une rubrique-bouton cliquée garde son panneau ouvert.
- [ ] **CA-7** (O7) : dans un panneau, une ligne avec `routerLink` est un lien qui navigue et ferme tout (avec ou sans enfants) ; avec `action`, l'action est appelée une fois et tout se ferme ; avec seulement `children`, le clic ouvre son panneau ; sans rien, `aria-disabled="true"`, le clic ne change rien.
- [ ] **CA-8** (O5) **a** : sur la flèche, Entrée, Espace, bas et droite ouvrent le premier panneau, focus sur sa première ligne. **b** : haut, bas, Début, Fin dans un panneau. **c** : droite ouvre le niveau suivant, focus sur sa première ligne ; gauche le ferme, focus sur la ligne parente ; gauche au premier panneau ferme tout, focus sur la flèche. **d** : Échap ferme un seul niveau et rend le focus à son parent. **e** : Tab ferme tout ; le focus seul n'ouvre rien ; un panneau fermé n'est jamais atteint par Tab.
- [ ] **CA-9** (O2, contrainte) : en 1 280 × 720 et 1 024 × 600, pour chaque rubrique et trois niveaux ouverts, chaque panneau est entièrement dans la fenêtre ; un clic sur la flèche de la première rubrique ouvre exactement un panneau ; clic hors des panneaux : zéro panneau, sans élément de fond dans le DOM.
- [ ] **CA-10** (O6) : rendu par défaut : une ligne par sous-rubrique, dans l'ordre donné, icône si fournie puis libellé ; si une ligne du niveau a une icône, les libellés de ce niveau sont alignés ; une ligne à enfants porte une flèche qui pointe vers la droite, ouverte ou non.
- [ ] **CA-11** (O4) : un gabarit posé sur la liste remplace l'intérieur de chaque ligne, à tous les niveaux et dans les deux formes ; il reçoit la sous-rubrique (avec `data`) et `active` ; CA-7 et CA-8 restent vrais avec lui.
- [ ] **CA-12** (O2, O5) : la ligne de la page en cours porte `aria-current="page"` ; la rubrique de niveau 0 est marquée active quand la page en cours est l'un de ses descendants (`aria-current="true"`), et l'indicateur de la liste se pose sur elle.
- [ ] **CA-13** (O5) : menu réduit, fenêtre ≥ 1 024 px : le survol de l'icône ouvre le premier panneau, qui porte le nom de la rubrique en tête ; le bouton flèche est atteint par Tab et ouvre le panneau ; la rubrique n'a pas de `title`.
- [ ] **CA-14** (O3) : fenêtre < 1 024 px : activer la flèche ne crée aucun panneau ; les rubriques ne sont plus visibles ni atteignables par Tab ; la liste montre la ligne de retour, qui porte le nom du niveau, puis ses lignes ; le focus est sur la ligne de retour.
- [ ] **CA-15** (O3) : niveau par niveau, trois niveaux : entrer deux fois puis revenir deux fois rend les rubriques ; à chaque retour le focus revient sur l'élément qui avait ouvert le niveau ; une ligne avec adresse et enfants est un lien suivi d'un bouton flèche ; une ligne avec adresse navigue, une ligne avec action l'appelle une fois.
- [ ] **CA-16** (O1) : douze niveaux se rendent sans erreur dans les deux formes.
- [ ] **CA-17** (contrainte) : passer de ≥ 1 024 px à moins (ou l'inverse) ferme les panneaux et vide la pile ; avec « réduire les animations », aucune transition sur les panneaux.
- [ ] **CA-18** (contrainte) : aucune taille, couleur ni durée en dur dans les styles ; jeton et entrées décrits dans le README de `navigation` et dans `CATALOGUE.md` ; libellés par `LC_LABELS`, français et anglais ; aucun import de `overlay` ni de `layout` depuis `navigation/src`.
- [ ] **CA-19** (O1, non-régression) : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` et `npm run qa` passent ; les tests et les stories existants passent sans modification (dont `menu.component.spec.ts` et les tests de `nav-item`) ; un consommateur existant se construit et passe ses tests sans modification.

## 11. Découpage en tâches
- [ ] **T1** : modèle `LcNavSubItem`, entrées `subItems`, `subNav`, `subItemTemplate`, mode `page` inchangé ; rendu d'une ligne ; bouton flèche ; panneaux en cascade sur le CDK (souris, clic, clavier, positions, menu réduit, page en cours) ; libellés et jeton (CA-1 à CA-13, CA-16 pour la cascade, CA-18).
- [ ] **T2** : forme niveau par niveau dans `lc-nav-list`, choix de la forme et bascule (CA-14, CA-15, CA-16, CA-17).
- [ ] **T3** : stories, `CATALOGUE.md`, README, non-régression (CA-18, CA-19).

## 12. Risques et questions ouvertes
- **S1 à S8 à confirmer** par l'utilisateur, sur l'essai.
- **Première utilisation de `@angular/cdk/menu` dans le kit** : l'essai l'a compilé à la volée, pas par la chaîne de construction du kit ; à prouver par `npm run build` et les suites navigateur.
- **Niveau par niveau sans glissement** : le dessin suggère un glissement latéral ; cette version change de niveau d'un coup. À ajouter si l'utilisateur le demande à l'essai.
- **Niveau resté affiché après une navigation** : en rouvrant le tiroir, on retrouve le niveau où l'on était, pas les rubriques. À juger à l'essai.
- **Fermeture du tiroir** quand on choisit une ligne du niveau : à vérifier dans `lc-app-shell` (il ferme aujourd'hui le tiroir à la navigation ou au clic d'un lien ; une ligne-action ne navigue pas).
- **Seuil de 1 024 px écrit deux fois** (cadre et liste de navigation, qui ne peut pas importer `layout`).
- **Un arrêt de Tab de plus par rubrique à sous-rubriques.**
- **Non prouvé** : lecteur d'écran (annonce des panneaux, `aria-current` sur `menuitem`), vrai écran tactile, WebKit pour le survol.

## 13. Relectures et écarts
- **Première et deuxième versions, 2026-12-02** (`cadreur`, `architect`) : intégrées, puis rendues caduques par le refus de la liste dépliée. Reste acquis : les deux modes `page` et `flyout`, le gabarit d'une ligne, le modèle récursif, le bouton flèche frère de la rubrique, le registre inchangé, le niveau 0 déclaratif.
- **Contre-expertise `architect`, 2026-12-02** : amélioration de l'existant sur `@angular/cdk/menu`, pas de nouveau composant public. Écart : `lc-menu` n'est pas refondé dans cette passe (section 8).
- **Essai technique, 2026-12-03** : huit points mesurés dans Chromium ; non vérifiés par l'essai : styles réels du kit, WebKit, construction AOT, `lcNavItem` combiné au déclencheur.
- Relectures de cette version : (à remplir)
- Écarts à la livraison : (à remplir)

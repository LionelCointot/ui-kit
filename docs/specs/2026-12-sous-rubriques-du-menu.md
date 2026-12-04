# Spec : sous-rubriques du menu latéral (menus en cascade, niveau par niveau sur téléphone)

- **Statut** : troisième version (2026-12-03), écrite après le refus de la liste dépliée et la validation du dessin en cascade, puis corrigée après relecture par `architect`, `cadreur` et `qa-engineer` (section 13). Code autorisé par l'utilisateur sans relecture de ce texte (citation en section 0) . **Fusionnée dans `main` ; S1 à S11 validés tels quels par l'utilisateur le 2026-12-03.**
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement). Aucun ADR nouveau.
- **Dessins** : `docs/design/explorations/2026-12-sous-menu-flottant/` (supprimé le 2026-12-03, voir l'historique git) : `K1-cascade-1280.png` (validé), `K2-bord-1024.png`, `K3-reduit-1280.png`, `K4-T1-niveau-par-niveau-390.png` (retenu), `K4-T1-tiroir-768.png`, `K5-sombre-1280.png`, et `brief.md`, section « Menus en cascade ». Les fichiers `A`, `B`, `C` et `N*` sont des pistes refusées, gardées comme trace.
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
  - **S2, quelle forme où** : menu fixe sur le côté, dans une fenêtre d'au moins 1 024 px de large : panneaux en cascade. Dans un tiroir, ou dans une fenêtre plus étroite : niveau par niveau dans le menu. L'utilisateur a dit « T1 sur mobile » ; la session étend la cascade à l'écran tactile large (elle s'y ouvre au toucher de la flèche), parce qu'il a la place des panneaux.
  - **S3, le kit n'invente aucune ligne** : « Tous les documents » et « Tous les brouillons », sur les dessins, sont des sous-rubriques données par l'application ; sur les dessins, « Brouillons » n'a donc pas d'adresse à elle. Le brief du dessin en faisait une règle du kit (« première ligne du niveau : la page du parent ») : non repris, le kit ne sait pas écrire ce libellé. Cas non dessiné : une ligne à qui l'application donne une adresse **et** des enfants est un lien, suivi de sa flèche dans la forme niveau par niveau.
  - **S4, gabarit d'une ligne** : le gabarit de l'application dessine l'intérieur d'une ligne, pas le panneau. Le kit garde les panneaux, le clavier et la page en cours.
  - **S5, deux choix pour tout le menu** : le mode (page de rubrique, ou panneau) et l'aspect d'une ligne se choisissent une fois, sur la liste, pas rubrique par rubrique.
  - **S6** : les rubriques du haut s'écrivent comme aujourd'hui ; seules les sous-rubriques se donnent en liste de données.
  - **S7, en-tête du niveau sur téléphone** : comme sur le dessin K4, la ligne du haut montre une flèche vers la gauche et le nom du niveau affiché ; la toucher revient au niveau précédent.
  - **S8, Échap** : ferme un seul niveau à la fois (comportement de la brique d'Angular, et de Windows).
  - **S9, retour aux rubriques** : sur téléphone, après avoir choisi une ligne (changement de page), le menu revient aux rubriques ; en rouvrant le tiroir on retrouve le menu de départ.
  - **S10, clic qui ne referme pas** : un clic sur la flèche ou sur une rubrique sans adresse ouvre son panneau et ne le referme jamais ; on referme en sortant le pointeur, par Échap ou en cliquant ailleurs. Raison : le panneau s'ouvre déjà au survol, un clic qui le refermerait aussitôt surprendrait.
  - **S11, détails repris du brief ou de l'accessibilité, non dits par l'utilisateur** : délais de 150 ms (ouverture) et 300 ms (fermeture) ; tolérance au trajet en diagonale ; le focus seul n'ouvre rien ; une ligne sans adresse, sans action et sans enfants est inerte ; une rubrique active par l'une de ses sous-rubriques ; flèche masquée mais atteignable au clavier dans le menu réduit.
- **Taille** : Fonctionnalité. **Jalon** : hors plan.
- **Angles ouverts** : [x] Architecture (entrées publiques nouvelles, premier usage de `@angular/cdk/menu`, un signal de plus dans le registre de navigation). [x] Écran (dessins K1 à K5). [ ] Sécurité et données : fermé, aucune donnée, aucun `innerHTML`.

## 1. Contexte et problème
Le menu latéral est déclaratif : chaque rubrique est un `a[lcNavItem]` (lien) ou un `button[lcNavItem]` (action) dans `lc-nav-list`. Un lien s'inscrit au registre `LcNavRegistry`, que lisent `lc-app-shell` et la barre d'onglets ; un bouton ne s'y inscrit pas. Une rubrique n'a aucune notion de sous-rubrique : une application qui en a les montre dans la page de la rubrique, ce qui coûte un clic et un chargement. `lc-nav-group` (groupe titré, repliable) n'a qu'un niveau et allonge le menu. `lc-menu` (menu d'actions ouvert au clic sous un bouton, avec un fond transparent qui capte le clic extérieur) n'a ni sous-menu, ni lien, ni survol.

## 2. Objectifs
- **O1** : une rubrique déclare ses sous-rubriques, à autant de niveaux que l'application veut ; rien ne change pour une application qui n'en déclare pas.
- **O2** : à l'ordinateur, chaque niveau s'ouvre dans un panneau à droite du précédent ; à la souris, on atteint une sous-rubrique sans quitter la page en cours ; cela vaut aussi quand le menu est réduit aux icônes (K3).
- **O3** : sur une fenêtre étroite, le menu montre un niveau à la fois, avec un retour en haut.
- **O4** : le dessin d'une ligne est remplaçable par l'application, sans réécrire l'ouverture, le clavier ni la page en cours.
- **O5** : tout ce que la souris atteint, le clavier, le doigt et le lecteur d'écran l'atteignent aussi.
- **O6** : sans gabarit, une ligne montre son libellé, et son icône si elle est fournie.
- **O7** : le clic sur une rubrique ou une ligne ouvre sa page si elle a une adresse, exécute son action si elle en a une, sinon ne fait rien (exception de S1).
- **O8** : le kit propose deux modes : page de rubrique (comme aujourd'hui) ou panneau.
- **O9** : on voit où l'on est : la ligne de la page en cours est marquée, et sa rubrique aussi (K1).

## 3. Hors périmètre (non-objectifs)
- Refonder `lc-menu` sur la brique de menu du CDK : il reste tel quel (section 8).
- Un composant public « menu en cascade » hors du menu latéral : aucun consommateur.
- Intitulés de groupe, séparateurs, compteurs dans le rendu par défaut : le gabarit et `data` les permettent.
- Inscrire les sous-rubriques au registre de navigation, ou les montrer dans la barre d'onglets.
- Une adresse relative pour une sous-rubrique : `routerLink` y est résolu depuis la racine.
- Donner tout le menu en données ; un composant « page de rubrique ».
- Ouvrir d'office les panneaux qui mènent à la page en cours.
- Fermer le tiroir de `lc-app-shell` quand on choisit une ligne : le cadre ne le ferme pas non plus pour une rubrique aujourd'hui, c'est l'application qui le fait (`[(navOpen)]`). Le cadre n'est pas modifié sur ce point.
- Un glissement latéral entre deux niveaux sur téléphone (section 12).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui travaille toute la journée dans une application de gestion et passe souvent d'une sous-rubrique à une autre. **Second** : le développeur d'une application, qui déclare ses sous-rubriques une fois et choisit le mode et le dessin d'une ligne.
**Consommateur identifié** (source : la session) : une application de gestion dont plusieurs rubriques ont plus de deux sous-rubriques ; un essai y est prévu (mode commutable, gabarit local).
- À la souris : elle survole « Documents », un panneau s'ouvre à droite du menu ; elle survole « Brouillons », un deuxième panneau s'ouvre à droite du premier ; elle clique « En cours ».
- Au clavier : Tab jusqu'à la flèche de « Documents », Entrée, bas, droite, Entrée.
- Sur téléphone, dans le tiroir : elle touche la flèche de « Documents » ; la liste est remplacée par les sous-rubriques de « Documents » ; elle touche « Brouillons », puis « En cours ».
- En mode page de rubrique : le menu est celui d'aujourd'hui.

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
- **Ajout, sans toucher à `lc-menu`**. `lc-menu`, `lcMenuItem` et `lcMenuTriggerFor` gardent leur code et leurs tests. Les panneaux en cascade sont construits directement sur `@angular/cdk/menu` (`CdkMenu`, `CdkMenuItem`, `CdkMenuTrigger`, `CdkTargetMenuAim`), sous-paquet de `@angular/cdk` (déjà dépendance du kit), jamais encore importé. Ils reprennent l'apparence du menu : classe globale `.lc-menu-panel` (bord, ombre, largeur minimale, bord en contrastes forcés), mêmes hauteurs de ligne, survol et focus que `lc-menu-item`.
- **Niveau 0 inchangé** : `nav`, liens et boutons `lcNavItem` ; ni `role="menu"` ni `role="menubar"` sur le menu latéral. Seuls les panneaux portent `role="menu"`, et leurs lignes `role="menuitem"` (posés par le CDK).
- **Bouton flèche (S1)** : bouton **frère** de la rubrique, juste après elle dans le DOM (jamais dans le lien), créé seulement en mode `flyout` pour une rubrique qui a des sous-rubriques (`ViewContainerRef` de l'hôte). La liste est une colonne : le bouton est superposé à la fin de la rangée de sa rubrique (pas une ligne de plus), dans `lc-nav-list` comme dans `lc-nav-group`. Dans le menu réduit il est masqué par rognage, pas par `display: none` : le CDK mesure son rectangle pour placer le panneau, et il doit rester atteignable par Tab. En cascade il porte le déclencheur du CDK (`aria-haspopup="menu"`, `aria-expanded`) ; le survol de la rubrique et le clic d'un `button[lcNavItem]` passent par lui. À prouver en premier dans la tâche T1 : le déclencheur du CDK sur ce bouton créé à la volée (l'essai ne l'a pas vérifié).
- **Composant interne de panneau, récursif** : rend un niveau (`cdkMenu`) et, pour chaque ligne à enfants, le déclencheur du niveau suivant. Non exporté.
- **Ce que le CDK fait seul** (prouvé à l'essai) : pile des panneaux, un seul chemin ouvert, ouverture au survol des niveaux 2 et suivants, visée du pointeur en diagonale (`cdkTargetMenuAim`), flèches haut, bas, droite, gauche à partir du niveau 2, Échap, Tab, fermeture au clic extérieur sans fond, navigation d'un `a[cdkMenuItem][routerLink]`, toucher, position des niveaux 2 et suivants avec inversion au bord de la fenêtre.
- **Ce que le kit écrit** : ouverture du premier panneau au survol de la rubrique (150 ms ; tout de suite si un panneau est déjà ouvert) ; clic qui ouvre sans jamais refermer (S10) ; fermeture 300 ms après la sortie du pointeur de la rubrique et de tous les panneaux ; Échap qui ferme un panneau ouvert au survol alors que le focus est ailleurs ; position du premier panneau (`cdkMenuPosition`) ; flèche droite sur le bouton flèche ; flèche gauche au premier panneau.
- **Niveau par niveau** : code nouveau dans `lc-nav-list`, le CDK n'y aide pas. La liste tient une pile de niveaux ; quand elle n'est pas vide, l'hôte porte la classe `lc-nav-list--level`, les rubriques projetées sont masquées par une règle CSS (`display: none`, aucun élément ajouté autour de `<ng-content>`), et la liste rend le niveau du haut de la pile : ligne de retour, puis les lignes. Les lignes d'un niveau sont un balisage interne, jamais des `[lcNavItem]` (qui s'inscriraient au registre). Aucune surcouche. L'indicateur de la liste est replacé quand la pile change.
- **Choix de la forme** : cascade si la liste n'est pas dans un tiroir **et** si `matchMedia('(min-width: 1024px)')` est vrai ; sinon niveau par niveau. « Dans un tiroir » : `lc-app-shell` publie son état `isDrawer()` dans `LcNavRegistry` (noyau, déjà lu par `navigation` et `layout`), signal `drawer`, faux par défaut ; hors d'un cadre, la largeur décide seule. Raison : le tiroir est au-dessus des surcouches du CDK et retient le focus ; un panneau y serait caché et hors d'atteinte. Si la forme change (seuil franchi, tiroir), les panneaux se ferment et la pile se vide.
- **Rubrique active par un descendant** : dans `lcNavItem`, un calcul `descendantActive` parcourt `subItems` (`router.createUrlTree`, puis `isUrlActive`, comme `routeActive`). `isActive = active() ?? (routeActive() || descendantActive())` : la classe et l'indicateur suivent. `aria-current` vaut `ariaCurrentWhenActive()` si la rubrique est active par elle-même, `true` si elle ne l'est que par un descendant. Si l'application force `[active]`, les descendants sont ignorés comme l'URL. La même fonction sert au `active` du gabarit et à la ligne en cours des panneaux. Ce calcul ne tourne qu'en mode `flyout`.
- **Registre de navigation** : mêmes inscriptions qu'aujourd'hui ; seul ajout, le signal `drawer`. Un `a[lcNavItem]` avec des sous-rubriques et sans `routerLink` avertit en développement et renvoie vers `button`.
- `navigation` n'importe toujours aucun autre point d'entrée secondaire (ni `overlay` ni `layout`).

### 5.2 Modèle de données
```ts
/** Sous-rubrique du menu. Récursive : la profondeur est celle que l'application donne. */
export interface LcNavSubItem {
  readonly label: string;
  /** Nom d'icône, comme l'entrée `icon` de `lcNavItem`. */
  readonly icon?: string;
  /** Adresse, résolue depuis la racine : chaîne ou tableau de segments. */
  readonly routerLink?: string | readonly unknown[];
  /** Action au clic, pour une sous-rubrique sans adresse. */
  readonly action?: () => void;
  readonly children?: readonly LcNavSubItem[];
  /** Donnée propre à l'application (phrase, compteur…), lue seulement par son gabarit. */
  readonly data?: unknown;
}

/** Contexte du gabarit d'une ligne. */
export interface LcNavSubItemContext {
  readonly $implicit: LcNavSubItem;
  /** La ligne est la page en cours, ou l'un de ses ancêtres. */
  readonly active: boolean;
}
```
`routerLink` et `action` ensemble : l'adresse l'emporte, avertissement en développement. `children` vide vaut absent.

### 5.3 API / interfaces
- `a[lcNavItem]`, `button[lcNavItem]` : nouvelle entrée `subItems: readonly LcNavSubItem[]` (défaut : aucune).
- `lc-nav-list` (S5) : nouvelle entrée `subNav: 'page' | 'flyout'` (défaut `page`) ; nouvelle entrée facultative `subItemTemplate: TemplateRef<LcNavSubItemContext>`, gabarit de l'intérieur d'une ligne.
- En mode `page`, sans `subItems`, ou hors d'une `lc-nav-list` : la rubrique est exactement celle d'aujourd'hui, `subItems` est ignoré (l'application peut lire la même liste pour dessiner sa page de rubrique).
- Exportés par `@lionelcointot/ui-angular/navigation` : `LcNavSubItem`, `LcNavSubItemContext`. Le composant de panneau reste interne.
- Aucun jeton nouveau : la largeur d'un panneau est celle de `.lc-menu-panel`. Les délais (150 ms, 300 ms) sont des constantes nommées, non exportées, comme pour `lcTooltip`.
- Libellés (`LC_LABELS`, français et anglais) : nom du bouton flèche (« Sous-rubriques de {rubrique} »), nom accessible de la ligne de retour (« {niveau}, retour au niveau précédent »).
- Pas d'objet de réglages : deux entrées sur la liste (ADR 0010, seuil de trois).
- **Noms fixés, sur lesquels les tests s'appuient** :
  - bouton flèche d'une rubrique : `button.lc-nav-item__arrow`, frère qui suit immédiatement la rubrique ;
  - panneau : `.lc-menu-panel.lc-nav-panel[role="menu"]`, avec `data-lc-nav-level="1"`, `"2"`… et `aria-label` = libellé de la rubrique ou de la ligne parente ; `lc-nav-panel--icons` quand la colonne d'icône est réservée ; titre visible du premier panneau en menu réduit : `.lc-nav-panel__title` (`aria-hidden="true"`, hors des lignes) ;
  - ligne, dans les deux formes : `.lc-nav-sub-item` ; `--open` quand son panneau est ouvert ; `--active` quand elle est la page en cours, et elle seule ; `--ancestor` quand elle est un ancêtre de la page en cours ; flèche d'une ligne à enfants : `.lc-nav-sub-item__arrow`, une icône `chevron-right`, sans rotation ;
  - niveau par niveau : classe d'hôte `lc-nav-list--level` ; conteneur `.lc-nav-list__level` ; ligne de retour `button.lc-nav-list__back` ; liste `ul.lc-nav-list__sub-list` ; bouton flèche d'une ligne qui a une adresse et des enfants : `button.lc-nav-sub-item__enter`.

### 5.4 Interface utilisateur
**Une ligne, dans les deux formes**
- Rendu par défaut : l'icône si elle est fournie, puis le libellé ; une flèche vers la droite si la ligne a des enfants, **toujours vers la droite**, ouverte ou non. Dès qu'une ligne d'un niveau a une icône, la colonne d'icône est réservée pour toutes les lignes de ce niveau.
- Gabarit de l'application (S4) : remplace l'icône et le libellé ; la flèche, l'élément (lien ou bouton) et ses attributs restent au kit.
- Page en cours : la ligne dont l'adresse correspond porte `aria-current="page"` et le fond coloré de l'élément actif, qu'elle garde au survol et au focus ; elle est la seule ligne à fond coloré (K1). Ses ancêtres ont seulement le libellé dans la couleur principale, sans fond. La rubrique de niveau 0 est marquée active (5.1).
- Ligne sans adresse, sans action et sans enfants : présente, mais inerte (`aria-disabled="true"`), le clic ne fait rien et ne ferme rien.

**Forme en cascade**, dessins K1, K2, K3, K5
- Le premier panneau s'ouvre à droite de la colonne du menu, qu'il touche sans la recouvrir : son bord gauche est au bord droit du `nav` qui contient la liste (à défaut de `nav`, au bord droit de `lc-nav-list`), à 1 px près ; sa première ligne est à la hauteur de la rubrique ; s'il ne tient pas en hauteur, il remonte pour rester dans la fenêtre. Chaque panneau suivant s'ouvre à droite du panneau de sa ligne, sans le recouvrir, avec un jour d'au plus `--lc-sys-space-2` ; s'il n'a pas la place, à gauche, par-dessus les panneaux précédents (K2).
- Chemin ouvert : la ligne dont le panneau est ouvert garde un fond léger et un libellé gras, distinct du fond coloré de la page en cours.
- **Souris** : pointeur sur la rubrique ou sur sa flèche pendant 150 ms : le premier panneau s'ouvre ; si un panneau d'une autre rubrique est ouvert, il est remplacé tout de suite. Pointeur sur une ligne à enfants : son panneau s'ouvre ; un trajet en diagonale vers ce panneau ne l'échange pas contre celui d'une ligne croisée. Pointeur hors de la rubrique et de tous les panneaux pendant 300 ms : tout se ferme. Clic ailleurs : tout se ferme. Le focus seul n'ouvre rien.
- **Clic** : sur une rubrique-lien, elle navigue et tout se ferme. Sur la flèche, ou sur un `button[lcNavItem]` à sous-rubriques : le panneau s'ouvre, ou reste ouvert s'il l'était (S10) ; le `(click)` éventuel du bouton s'exécute aussi. Sur une ligne avec adresse : navigue, tout se ferme (qu'elle ait des enfants ou non). Sur une ligne avec action : l'action s'exécute une fois, tout se ferme. Sur une ligne qui n'a que des enfants : ouvre son panneau.
- **Clavier** : la flèche est le seul arrêt de Tab ajouté. Sur la flèche : Entrée, Espace, bas ou droite ouvrent le premier panneau, focus sur sa première ligne. Dans un panneau : haut et bas parcourent, Début et Fin vont aux extrémités ; droite ouvre le panneau d'une ligne à enfants, focus sur sa première ligne ; gauche ferme le panneau et rend le focus à la ligne parente, ou à la flèche depuis le premier panneau ; Entrée active la ligne ; Échap ferme un niveau (S8) et rend le focus de la même façon ; Tab ferme tout, et le focus va sur l'élément atteignable qui suit la flèche dans la page. Panneau ouvert au survol, focus ailleurs : Échap ferme tout sans déplacer le pointeur ni le focus.
- **Toucher** (écran tactile large) : toucher la flèche ouvre le premier panneau, toucher une ligne à enfants ouvre le suivant, toucher ailleurs ferme tout.
- **Menu réduit aux icônes** (K3) : pas de flèche visible dans le rail ; le premier panneau s'ouvre au survol de l'icône et montre en tête le nom de la rubrique. Le bouton flèche reste dans l'ordre de Tab : masqué à l'œil, il redevient visible quand il a le focus. Une rubrique à panneau n'a alors pas de `title`.
- **Mouvement** : apparition des panneaux avec les jetons de surcouche du kit ; rien avec « réduire les animations » (ADR 0011).

**Forme niveau par niveau**, dessins K4-T1
- Activer la flèche d'une rubrique (ou un `button[lcNavItem]` à sous-rubriques) remplace les rubriques par son niveau : en tête, la ligne de retour (S7 : flèche vers la gauche et nom du niveau affiché, un filet dessous), puis les lignes.
- Une ligne avec adresse est un lien qui navigue ; avec action, un bouton qui l'exécute ; avec seulement des enfants, un bouton qui entre dans son niveau ; avec adresse et enfants, un lien suivi d'un bouton flèche (S3).
- Structure : une liste `ul` de liens et de boutons dans le `nav`, sans `role="menu"`. Tab parcourt les lignes ; pas de touches fléchées.
- **Focus** : en entrant dans un niveau, il va sur la ligne de retour ; au retour, il revient sur l'élément qui avait ouvert le niveau.
- **Après un changement de page** (S9) : la pile se vide, le menu montre de nouveau les rubriques. Une ligne-action ne change pas de page : le niveau reste affiché.
- Changement de niveau sans animation propre dans cette version (section 12).

## 6. Cas limites et gestion des erreurs
- Sous-rubriques qui changent pendant que c'est ouvert : l'affichage suit ; liste devenue vide : tout se ferme, la flèche disparaît, la pile se vide.
- Zoom à 200 % sur un écran de 1 280 px : la fenêtre passe sous 1 024 px, forme niveau par niveau.
- Écran tactile large, menu réduit aux icônes : une rubrique-lien navigue vers sa page (pas de flèche à toucher) ; une rubrique-bouton ouvre son panneau. **Limite acceptée.**
- À 1 024 px, le troisième panneau recouvre le premier (K2) ; très étroit, un panneau peut recouvrir son parent. Aucun panneau ne sort de la fenêtre pour trois niveaux. **Limite acceptée.**
- Clic sur la flèche de la première rubrique : exactement un panneau s'ouvre (à l'essai, un panneau pas encore placé pouvait passer sous le pointeur et ouvrir le niveau suivant ; à empêcher et à prouver).
- Contrastes forcés : bord visible des panneaux (règle existante de `.lc-menu-panel`).
- Profondeur : aucune limite dans le code ; au-delà de quelques niveaux, les panneaux se recouvrent.
- `aria-current` sur un `menuitem` : conservé dans le DOM ; sa lecture par les lecteurs d'écran n'est pas prouvée. **Limite.**
- Tiroir forcé (`navMode="drawer"`) sur une fenêtre large : niveau par niveau.

## 7. Sécurité, performance, observabilité
- Aucun `innerHTML` ; le gabarit de l'application est un `TemplateRef` rendu par Angular.
- Un panneau n'est créé qu'à son ouverture. Les écouteurs posés sur `document` (sortie du pointeur, Échap) n'existent que tant qu'un panneau est ouvert.
- WCAG 1.4.13 (contenu au survol) : un panneau peut être survolé, se ferme par Échap sans déplacer le pointeur, et ne disparaît pas tant qu'il est survolé ou qu'il a le focus.

## 8. Alternatives envisagées
- **Un seul panneau, niveaux dépliés dedans** (deuxième version de cette spec) : refusé par l'utilisateur (« Pas une liste dépliante à l'intérieur du truc »).
- **Refonder `lc-menu` sur `@angular/cdk/menu`** (proposition de la contre-expertise `architect`) : non retenu dans cette passe. `lcMenuTriggerFor` ouvre avec un fond transparent qui absorbe le clic extérieur ; le menu du CDK n'a pas de fond, le clic extérieur ferme et atteint ce qui est dessous : le comportement d'un consommateur changerait. À proposer à part, avec ses propres tests.
- **Un composant public `lc-menu-tree`** : pas de consommateur hors du menu latéral ; le composant de panneau reste interne et pourra être exporté le jour où un besoin apparaît.
- **Dépliage en place sur téléphone (T2)** : l'utilisateur a choisi T1.
- **Menu entièrement piloté par des données** : il faudrait réécrire l'inscription au registre et le menu des applications existantes. Dette acceptée : deux écritures (`<a lcNavItem>` au niveau 0, données ensuite).
- **`role="tree"`, ou navigation à dévoilement dans les panneaux** : le CDK donne le clavier de menu complet ; refaire un autre modèle coûterait le code que l'essai évite.
- **Choix de la forme par la largeur seule, ou par `(hover: hover) and (pointer: fine)`** : la largeur seule place des panneaux derrière un tiroir forcé ; le test du pointeur prive un écran tactile large de la cascade alors que le CDK y gère le toucher.
- **Jeton `--lc-nav-flyout-width`, type générique `LcNavSubItem<T>`** : retirés, aucun usage ne les demande.
- **Garder le niveau affiché après un changement de page** : en rouvrant le tiroir, on retrouverait un niveau sans rapport avec la page ; remplacé par S9.

## 9. Plan de test
- **Unitaires** (Vitest, jsdom : ni géométrie, ni survol réel ; `matchMedia` et minuteries simulés) : CA-1, CA-2, CA-7, CA-10a, CA-11, CA-12a et c, CA-13c, CA-14a, CA-15, CA-16 (niveau par niveau), CA-17a, CA-20, CA-23.
- **Navigateur réel** (`tools/qa`, Chromium, harnais Angular dédié ou stories) : CA-3 à CA-6, CA-8, CA-9, CA-10b et c, CA-12b, CA-13a et b, CA-14b, CA-16 (cascade), CA-17b et c, CA-21, CA-22.
- **Statiques** : CA-18. **Commandes de non-régression** : CA-19.
- **Référence du DOM d'aujourd'hui** (CA-1) : relevée par `qa-engineer` sur la branche avant tout code, gardée dans le test.
- **Stories** : Playground et stories d'acceptation (rendu par défaut, gabarit, trois niveaux, menu réduit, rubrique sans adresse, fenêtre étroite) ; elles passent les contrôles d'accessibilité et de mouvement de `npm run qa`.
- **Hors critères automatisés, par la session principale avant la demande de fusion** : un consommateur existant du kit, sur un clone neuf, se construit et passe ses tests sans modification.
- **Non prouvable ici** : WebKit (absent de cet environnement), un vrai lecteur d'écran, un vrai écran tactile (l'émulation de Chromium prouve le chemin du toucher, pas l'écran).

## 10. Critères d'acceptation
Entre parenthèses : l'objectif servi, ou « contrainte ». Jeu de données commun : trois niveaux, des icônes sur un niveau seulement, une ligne à adresse, une à action, une inerte, une à adresse et enfants.
- [x] **CA-1** (O1, O8) **a** : dans une liste en mode `flyout`, une rubrique sans `subItems` a le même HTML qu'avant ce changement. **b** : en mode `page`, une rubrique avec `subItems` a le même HTML qu'avant. **c** : hors d'une `lc-nav-list`, une rubrique avec `subItems` a le même HTML qu'avant. **d** : le HTML de `lc-nav-list` sans niveau ouvert est le même qu'avant ; le registre de navigation ne reçoit que les rubriques de niveau 0, jamais une sous-rubrique.
- [x] **CA-2** (O5, S1) : en mode `flyout`, une rubrique avec `subItems` est immédiatement suivie de `button.lc-nav-item__arrow`, nommé « Sous-rubriques de {rubrique} » ; en cascade il porte `aria-haspopup="menu"` et `aria-expanded="false"`, puis `"true"` ouvert.
- [x] **CA-3** (O2) : cascade, 1 280 × 720 : survol de la rubrique, puis d'une ligne à enfants, puis d'une ligne à enfants du deuxième panneau : trois `[role="menu"]` sont ouverts, de niveaux 1, 2, 3 ; le bord gauche de chacun est au bord droit du précédent ou à sa droite, à 8 px au plus ; le bord gauche du premier est au bord droit du `nav` qui contient la liste (± 1 px) ; le haut de la première ligne du premier panneau est celui de la rubrique (± 2 px).
- [x] **CA-4** (O2) **a** : aucun panneau 100 ms après l'arrivée du pointeur sur la rubrique, un panneau à 300 ms. **b** : un panneau étant ouvert, le survol d'une autre rubrique à sous-rubriques montre le sien, et lui seul, en moins de 100 ms. **c** : pointeur sorti de la rubrique et des panneaux : encore ouvert à 200 ms, zéro panneau à 450 ms ; pointeur immobile dans un panneau pendant 1 s : rien ne se ferme. **d** : panneau ouvert au survol, Échap : zéro panneau, sans déplacer le pointeur.
- [x] **CA-5** (O2) : trajet en ligne droite, en vingt pas de 15 ms, du centre d'une ligne à enfants au bas de son panneau, en croisant une ligne voisine à enfants : à l'arrivée et 600 ms après, le panneau visé est ouvert et celui de la voisine ne l'est pas.
- [x] **CA-6** (O7, S10) **a** : clic sur une rubrique-lien : navigation, zéro panneau. **b** : clic sur un `button[lcNavItem]` avec `subItems` : un panneau ; second clic : toujours un panneau ; son `(click)` est appelé une fois par clic. **c** : panneau ouvert au survol, clic sur la flèche : toujours un panneau.
- [x] **CA-7** (O7) dans un panneau **a** : une ligne avec `routerLink` est un lien ; son activation navigue et ferme tout, qu'elle ait des enfants ou non. **b** : avec `action` : appelée une fois, tout se ferme. **c** : avec seulement `children` : le clic ouvre son panneau. **d** : sans rien : `aria-disabled="true"`, le clic ne change ni la page ni les panneaux.
- [x] **CA-8** (O5) **a** : sur la flèche, Entrée, Espace, bas et droite ouvrent chacune le premier panneau, focus sur sa première ligne. **b** : bas, haut, Fin, Début déplacent le focus dans le panneau. **c** : droite sur une ligne à enfants ouvre le niveau suivant, focus sur sa première ligne ; gauche le ferme, focus sur la ligne parente ; gauche au premier panneau ferme tout, focus sur la flèche. **d** : Échap ferme un seul niveau et rend le focus à son parent. **e** : Tab ferme tout et le focus est sur l'élément atteignable qui suit la flèche ; parcourir la page à Tab, panneaux fermés, n'ouvre rien et n'atteint aucune ligne de panneau.
- [x] **CA-9** (O2, contrainte) **a** : en 1 280 × 720 et 1 024 × 600, pour chaque rubrique à sous-rubriques du jeu de données et trois niveaux ouverts, chaque panneau est entièrement dans la fenêtre. **b** : clic sur la flèche de la première rubrique : exactement un panneau, encore un seul 500 ms après. **c** : clic hors des panneaux : zéro panneau ; aucun `.cdk-overlay-backdrop` dans le DOM à aucun moment.
- [x] **CA-10** (O6) **a** : rendu par défaut : une `.lc-nav-sub-item` par sous-rubrique, dans l'ordre donné, icône si fournie puis libellé. **b** : un niveau dont une ligne a une icône porte `lc-nav-panel--icons`, et ses libellés commencent à la même abscisse (± 1 px). **c** : une ligne à enfants porte `.lc-nav-sub-item__arrow` (icône `chevron-right`), sans rotation, panneau ouvert ou non.
- [x] **CA-11** (O4) : un gabarit posé sur la liste remplace l'intérieur de chaque ligne, à tous les niveaux, en cascade et niveau par niveau ; il reçoit la sous-rubrique (avec `data`) et `active` ; les cas de CA-7 passent avec lui.
- [x] **CA-12** (O9) **a** : la ligne de la page en cours porte `aria-current="page"` et `lc-nav-sub-item--active`. **b** : la page en cours étant une sous-rubrique de troisième niveau dont l'adresse ne prolonge pas celle de sa rubrique, la rubrique porte `lc-nav-item--active` et `aria-current="true"`, et la zone visible de l'indicateur de la liste (sa boîte une fois rognée) a le même haut et la même hauteur qu'elle (± 1 px) ; si l'adresse de la rubrique est un préfixe de la page, la rubrique est active par elle-même, comme aujourd'hui (`aria-current` = `ariaCurrentWhenActive`). **c** : `[active]="false"` sur la rubrique : elle n'est pas active, quels que soient ses descendants. **d** : les ancêtres de la page en cours portent `lc-nav-sub-item--ancestor` et pas `--active` ; la couleur de fond de la ligne de la page en cours est la même, survolée ou non, et aucune autre ligne du chemin ouvert n'a cette couleur de fond.
- [x] **CA-13** (O2, O5) menu réduit, cascade **a** : le survol de l'icône ouvre le premier panneau ; il porte `aria-label` = nom de la rubrique et montre `.lc-nav-panel__title` avec ce nom. **b** : le bouton flèche est atteint par Tab, a alors une boîte visible (non rognée), et Entrée ouvre le panneau. **c** : la rubrique n'a pas d'attribut `title`.
- [x] **CA-14** (O3) fenêtre de 390 px **a** : activer la flèche ne crée aucun `[role="menu"]` ; l'hôte porte `lc-nav-list--level` ; `button.lc-nav-list__back` montre le nom du niveau, a pour nom accessible « {niveau}, retour au niveau précédent », et a le focus ; les lignes du niveau suivent dans `ul.lc-nav-list__sub-list`. **b** : les rubriques ne sont plus affichées (boîte nulle) et Tab ne les atteint pas.
- [x] **CA-15** (O3) **a** : entrer deux fois puis revenir deux fois rend les rubriques (plus de classe `lc-nav-list--level`) ; à chaque retour le focus est sur l'élément qui avait ouvert le niveau. **b** : une ligne avec adresse et enfants est un lien suivi de `button.lc-nav-sub-item__enter` ; une ligne avec seulement des enfants est un bouton qui entre dans son niveau ; une ligne avec action l'appelle une fois ; une ligne sans rien porte `aria-disabled="true"`. **c** : après une navigation, la pile est vide et les rubriques sont affichées.
- [x] **CA-16** (O1) : douze niveaux donnés : dans chaque forme, on atteint le douzième en ouvrant un niveau après l'autre, son libellé est affiché, sans erreur dans la console.
- [x] **CA-17** (contrainte) **a** : quand la forme change (seuil de 1 024 px franchi dans un sens ou dans l'autre), les panneaux sont fermés et la pile est vide. **b** : avec « réduire les animations », un panneau qui s'ouvre n'a aucune animation en cours (`animation-name: none`, `getAnimations()` vide) et ses durées ne dépassent pas celle que la règle globale du kit impose (0,01 ms). **c** : dans `lc-app-shell` avec `navMode="drawer"`, fenêtre de 1 280 px : activer la flèche ouvre le niveau dans la liste, aucun `[role="menu"]`.
- [x] **CA-18** (contrainte) **a** : dans les feuilles de style ajoutées ou modifiées, aucune couleur littérale, aucune durée littérale, aucune longueur en `px`, `rem` ou `em` hors `var(--lc-…)`. **b** : aucun fichier de `navigation/src` n'importe `overlay` ni `layout` ; le gabarit interne des niveaux ne rend aucun `[lcNavItem]`. **c** : les deux libellés existent en français et en anglais dans `LC_LABELS`. **d** : entrées, types et noms de classes décrits dans le README de `navigation` ; `npm run catalogue:check` passe.
- [ ] **CA-19** (O1, non-régression ; **tenu en partie**, voir les écarts en section 13) : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` et `npm run qa` passent ; `menu.component.spec.ts`, `nav-item.component.spec.ts`, `nav-item.registry.acceptance.spec.ts`, `nav-group.component.spec.ts` et les stories existantes de `navigation` passent sans avoir été modifiés.
- [x] **CA-20** (O1) : sous-rubriques d'une rubrique vidées pendant que son panneau, ou son niveau, est ouvert : zéro panneau, pile vide, plus de bouton flèche.
- [x] **CA-21** (O5, limite) : écran tactile, 1 280 px, menu réduit : toucher une rubrique-lien navigue sans ouvrir de panneau ; toucher une rubrique-bouton à sous-rubriques ouvre son panneau.
- [x] **CA-22** (contrainte) : en contrastes forcés, un panneau ouvert a un bord d'épaisseur non nulle.
- [x] **CA-23** (contrainte) : en développement, `routerLink` et `action` sur une même sous-rubrique avertissent une fois et la ligne est un lien ; un `a[lcNavItem]` avec `subItems` et sans `routerLink`, en mode `flyout`, avertit ; `children: []` ne donne ni flèche ni panneau.

## 11. Découpage en tâches
- [x] **T1** : modèle, entrées `subItems`, `subNav`, `subItemTemplate`, mode `page` inchangé ; bouton flèche ; choix de la forme (signal `drawer` du registre, publié par le cadre) ; rendu d'une ligne ; panneaux en cascade sur le CDK (souris, clic, clavier, positions, menu réduit) ; page en cours et rubrique active par un descendant ; libellés (CA-1 à CA-13, CA-16 cascade, CA-17b, CA-20 cascade, CA-21 à CA-23).
- [x] **T2** : forme niveau par niveau dans `lc-nav-list`, bascule de forme, retour aux rubriques après un changement de page (CA-14, CA-15, CA-16, CA-17a et c, CA-20, CA-11 pour cette forme).
- [x] **T3** : stories, `CATALOGUE.md`, README, non-régression (CA-18, CA-19).

## 12. Risques et questions ouvertes
- **S1 à S11** : Décision de l'utilisateur du 2026-12-03 (`2026-12-reste-a-faire-du-kit.md` §3) : « Validé tel quel ».
- **Première utilisation de `@angular/cdk/menu` dans le kit** : l'essai l'a compilé à la volée, pas par la chaîne de construction du kit ; à prouver par `npm run build` et les suites navigateur.
- **Niveau par niveau sans glissement** : le dessin suggère un glissement latéral ; cette version change de niveau d'un coup. À ajouter si l'utilisateur le demande à l'essai.
- **Ligne à adresse et à enfants sur téléphone** (lien suivi d'une flèche) : cas non dessiné.
- **Le tiroir ne se ferme pas tout seul** quand on choisit une ligne : comme pour une rubrique aujourd'hui, c'est l'application qui le ferme.
- **L'intérieur d'une ligne ne reçoit pas le pointeur** (`pointer-events: none` sur le contenu, pour que le survol d'une ligne ne soit pas pris pour une sortie) : un gabarit d'application ne peut pas y mettre d'élément cliquable. C'est voulu : la ligne est déjà un lien ou un bouton.
- **Un arrêt de Tab de plus par rubrique à sous-rubriques** ; dans le menu réduit, un bouton masqué qui apparaît au focus.
- **Non prouvé** : lecteur d'écran (annonce des panneaux, `aria-current` sur `menuitem`), vrai écran tactile, WebKit.

## 13. Relectures et écarts
- **Première et deuxième versions, 2026-12-02** (`cadreur`, `architect`) : intégrées, puis rendues caduques par le refus de la liste dépliée. Reste acquis : les deux modes `page` et `flyout`, le gabarit d'une ligne, le modèle récursif, le bouton flèche frère de la rubrique, le registre sans sous-rubrique, le niveau 0 déclaratif.
- **Contre-expertise `architect`, 2026-12-02** : amélioration de l'existant sur `@angular/cdk/menu`, pas de nouveau composant public. Écart : `lc-menu` n'est pas refondé dans cette passe (section 8).
- **Essai technique, 2026-12-03** : huit points mesurés dans Chromium ; non vérifiés par l'essai : styles réels du kit, WebKit, construction AOT, déclencheur sur un bouton créé à la volée.
- **Troisième version, `architect`, 2026-12-03** : tient avec corrections. Repris : forme choisie selon le tiroir et la largeur, par un signal du registre (un panneau s'ouvrait derrière un tiroir forcé) ; bouton flèche superposé à la rangée, rogné et non retiré en menu réduit ; bord de référence du premier panneau ; clic qui ne referme pas (contradiction levée, S10) ; le cadre ne ferme pas le tiroir à la navigation (prémisse fausse corrigée) et la liste n'est jamais détruite, d'où S9 ; rubriques masquées par une classe d'hôte, sans élément ajouté ; lignes d'un niveau hors registre ; indicateur replacé quand la pile change ; calcul de la rubrique active par un descendant ; titre du panneau hors des lignes, `aria-label` sur le panneau ; `title` retiré en menu réduit ; jeton de largeur et type générique retirés. **Non repris** : retirer le bouton flèche masqué du menu réduit (il est le seul accès au clavier).
- **Troisième version, `cadreur`, 2026-12-03** : rien d'oublié, à corriger d'abord. Repris : S9 à S11 (ce que la session ajoute est dit comme tel) ; S2 reformulée (extension à l'écran tactile large assumée) ; S3 dit qu'elle s'écarte du brief du dessin, et nomme le cas non dessiné ; objectif O9 (page en cours) et menu réduit rattaché à O2 ; O8 reformulé ; consommateur décrit sans détail.
- **Troisième version, `qa-engineer`, 2026-12-03** : critères découpés (a, b, c), tolérances et trajectoire fixées, noms de classes fixés en 5.3, répartition unitaire et navigateur en 9, CA-20 à CA-23 ajoutés pour les cas limites, vérification d'un consommateur sortie des critères automatisés. WebKit absent de l'environnement : non prouvé.
- **Code livré, `ui-ux-designer`, 2026-12-03** (captures de l'écran réel face aux dessins) : conforme après corrections. Repris : seule la page en cours a le fond coloré, même survolée (les ancêtres l'avaient aussi) ; premier panneau au bord de la colonne et aligné sur la rubrique ; panneaux suivants sans recouvrement. **Non repris** : élargir le tiroir du cadre (hors de cette spec).
- **Code livré, `code-reviewer`, 2026-12-03** : changements requis, repris (minuterie de la visée libérée, panneaux des autres rubriques fermés à l'ouverture, focus rendu quand le niveau se vide, écouteurs créés seulement en mode `flyout`).
- **Code livré, `qa-engineer`, 2026-12-03** : cinq contrôles de ses tests corrigés (ils contredisaient la spec ou mesuraient mal) ; un test instable diagnostiqué (le test visait un panneau pas encore placé) ; bloquant : les deux délais du menu doivent être inscrits à la liste des valeurs de mouvement admises, comme ceux de l'info-bulle.
- **Verdict final, `qa-engineer`, 2026-12-03** : GO. `npx ng test ui-angular --watch=false` : 3 041 passés, 1 échec hors du diff (`page-back-gesture.spec.ts`, instable, vert rejoué seul), 7 ignorés hors de cette spec ; `npm test --workspace @lionelcointot/ui-tokens` : 191 ; `npm run build`, `npm run catalogue:check`, `npm run build-storybook` : passent ; suite navigateur du menu (`tools/qa/nav-flyout-browser.mjs`) : 81 contrôles, 0 échec, deux fois de suite. Ajouts du testeur : CA-12d (couleur de la page en cours), passage d'une rubrique à une autre (un seul chemin ouvert), premier rendu à 390 px sans panneau, trois panneaux tenus à 1 024 px.
- **Livraison, `cadreur`, 2026-12-03** : les 23 critères sont couverts par le code et par un test ; aucun ajout fonctionnel hors de la spec ; aucun nom de projet ni terme de métier ; S1 à S11 respectées par le code. Écarts ci-dessous.
- **Audit de simplification, `code-reviewer`, 2026-12-03** : rien de mort ni de trop. Repris : le commentaire de `collapsed` (faux pour une rubrique à panneau), deux classes de gabarit sans règle ni lecteur, le type interne de la pile sorti de l'API publique, un calcul répété par ligne. Non repris, à dessein : fusionner les trois règles de survol et de focus (elles diffèrent), retirer des tests unitaires proches des tests d'acceptation (chacun prouve un cas que l'autre ne prouve pas).

### Écarts à la livraison
1. **Visée en diagonale** : la section 5.1 nomme `CdkTargetMenuAim`. Le code livre une visée du kit (`LcNavMenuAim`, `nav-sub.ts`) : celle du CDK compare trois points pris un sur trois et manque un trajet court. Elle réutilise le délai de fermeture de 300 ms.
2. **Déclencheur** : sous-classe `LcNavTrigger` de `CdkMenuTrigger` (`nav-sub.ts`), pour un clic qui ouvre sans jamais refermer (S10), un panneau qui ne reçoit pas le pointeur avant d'être placé, et l'alignement de la première ligne sur la rubrique. Ce dernier point repose sur l'ordre des rappels de rendu du CDK : à revoir à chaque montée de version du CDK.
3. **Liste des valeurs de mouvement admises** (`packages/tokens/lib/motion.static.test.mjs`) : cinq entrées ajoutées, les deux délais (150 ms et 300 ms) et trois minuteries, sur le modèle de l'info-bulle. Ce sont des délais d'intention, pas des durées d'animation.
4. **Lignes inertes** (ni adresse, ni action, ni enfants) : elles restent dans l'ordre de Tab, annoncées désactivées.
5. **Ligne qui a une action et des enfants** (cas que la spec ne décrit pas) : niveau par niveau, l'activer exécute l'action sans entrer dans le niveau ; en cascade, l'activer exécute l'action et ferme tout, et son panneau s'ouvre quand même au survol.
6. **Un seul chemin ouvert pour toute la page** : la flèche tient la liste des rubriques ouvertes au niveau du module, partagée par toutes les listes de la page. Aucun test à plusieurs listes. **Gardé le 2026-12-03 (`c379fa9`)** : c'est un choix (un panneau ouvert fait ouvrir le suivant sans délai, où que soit la liste), pas un défaut ; un test à deux listes le prouve maintenant.
7. **Nom accessible de la flèche** : lu dans le libellé affiché de la rubrique au moment du rendu de la liste ; un libellé qui change seul, sans autre changement de la liste, n'est pas suivi. **Corrigé le 2026-12-03 (`c379fa9`)** : un `MutationObserver` relit le libellé.
8. **Hors du périmètre annoncé en 11**, livrés avec la fonctionnalité : le harnais `tools/qa/nav-flyout/` et sa suite dans `tools/qa/run.mjs`, trois fichiers de tests unitaires du développeur (`nav-sub.spec.ts`, `nav-level.spec.ts`, `nav-fixes.spec.ts`), l'entrée de `tools/qa/storybook-browser.mjs`, la ligne de `CLAUDE.md`.
9. **CA-19, tenu en partie** : `npm run qa` ne passe pas en entier. Suites en échec, **déjà en échec sur la base** (`git merge-base main HEAD`) : `statique` (un test qui lit un dépôt voisin), `axe-autres` (3 stories), `motion` (2 stories), `page-transitions`, `fidelite`. Deux suites instables, vertes rejouées : `axe` (contraste mesuré en pleine animation, aucune story de navigation) et `perf` (médiane à 502 ms pour un seuil de 500). Aucune ne touche la navigation ; la suite du menu y passe.
10. **Risque levé** : la première utilisation de `@angular/cdk/menu` passe par la chaîne de construction du kit (`npm run build`) et par les suites navigateur.
11. **Vérifié hors critères** : une application qui consomme le kit, sur un clone neuf avec le kit de cette branche : installation, thèmes, construction et tests unitaires passent ; ses parcours de bout en bout n'ont pas tourné (pas de serveur d'API dans l'environnement).
12. **Limite constatée à l'essai dans une application** : un gabarit de ligne fourni par l'application ne sait pas si les lignes voisines ont une icône (son contexte ne donne que la ligne et `active`). Dans un niveau où certaines lignes ont une icône et d'autres non, les libellés ne s'alignent pas, alors que le rendu par défaut réserve la place. En cascade, la classe `lc-nav-panel--icons` du panneau permet de le rattraper par une règle de style ; niveau par niveau, rien ne le permet. Correction proposée, non faite : ajouter `icons` au contexte du gabarit. **Corrigé le 2026-12-03 (`732f95e`)** : `LcNavSubItemContext.icons`, à employer avec `.lc-nav-sub-item__icon-gap`.
13. **Toujours non prouvé** : WebKit, lecteur d'écran, vrai écran tactile (seule l'émulation de Chromium), sens d'écriture de droite à gauche. S1 à S11 sont validés tels quels par l'utilisateur (2026-12-03, `2026-12-reste-a-faire-du-kit.md` §3).

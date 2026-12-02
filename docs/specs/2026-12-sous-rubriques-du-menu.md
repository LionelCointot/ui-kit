# Spec : sous-rubriques du menu latéral (panneau au survol, rendu au choix de l'application)

- **Statut** : Brouillon relu (`cadreur`, `architect`), à valider par l'utilisateur avant tout code
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement). Aucun ADR nouveau.
- **Exploration** : `docs/design/explorations/2026-12-sous-menu-flottant/` (trois dessins A, B, C et leur brief).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur, 2026-12-02) :
  - en réponse à une question sur le panneau au survol d'une rubrique, les deux modes étant « panneau au survol » et « page de rubrique au clic » : « Faire evoluer ui lit pour proposer s'2 mode » ;
  - après avoir vu les trois dessins : « Vue que c'est un composant generique, si je dis pas de betise on peut donner des items quo oeuvent avoir des sous items etc...avec un template pour le visuel non? Ainsi chaque projet consomateur peuvent si ils le souhaitent customiser le rendu non? »
- **Besoin en trois phrases** :
  - Une rubrique du menu latéral peut avoir des sous-rubriques ; l'application choisit entre deux modes : sans panneau (comme aujourd'hui), ou avec un panneau qui montre les sous-rubriques au survol.
  - L'application donne ses sous-rubriques au kit ; le kit s'occupe d'ouvrir, de fermer et du clavier.
  - Chaque application peut fournir son propre gabarit pour dessiner le contenu du panneau.
- **Ce que l'utilisateur a dit** :
  - 2026-12-02 : le kit propose les deux modes.
  - 2026-12-02 : souhait formulé en question (« … non ? ») : des éléments avec des sous-éléments, et un gabarit pour le visuel, que chaque projet peut personnaliser. La spec le retient.
  - 2026-12-02 : le dessin C a été sélectionné par erreur, puis annulé. **Aucun des trois dessins n'est retenu par l'utilisateur.** La question sur le rendu par défaut a été fermée sans réponse.
- **Propositions de la session, à confirmer par l'utilisateur (rien n'est décidé)** :
  - **P1, rendu par défaut** : quand l'application ne fournit pas de gabarit, le panneau montre une simple liste de liens (dessin A). Tout le reste (petits intitulés, compteurs, cartes avec une phrase comme le dessin C) se fait par le gabarit de l'application.
  - **P2, clic sur la rubrique** : il ouvre toujours la page de la rubrique, comme aujourd'hui ; le panneau est un raccourci en plus, pas un remplacement. Le clic qui garde le panneau ouvert (dessin B) n'est pas proposé.
  - **P3, un seul niveau** : une rubrique a des sous-rubriques, une sous-rubrique n'en a pas (l'utilisateur a écrit « des sous items etc... »). D'autres niveaux pourront s'ajouter plus tard sans rien casser.
  - **P4, réglage pour tout le menu** : le mode et le gabarit se choisissent une fois pour le menu de l'application, pas rubrique par rubrique.
- **Choix de la session à connaître** : les rubriques restent écrites comme aujourd'hui (un lien par rubrique) ; seules les sous-rubriques sont données en liste. Donner tout le menu en données obligerait les applications existantes à réécrire le leur (section 8).
- **Taille** : Fonctionnalité.
- **Jalon** : hors plan.
- **Angles ouverts** :
  - [x] Architecture : nouvelles entrées publiques sur l'élément et la liste de navigation, nouveau panneau en surcouche.
  - [x] Écran : nouveau panneau, deux largeurs de menu (large, réduit aux icônes), clair et sombre.
  - [ ] Sécurité et données : fermé. Aucune donnée, aucun `innerHTML`.

## 1. Contexte et problème
Le menu latéral est déclaratif : chaque rubrique est un lien `a[lcNavItem]` dans `lc-nav-list`, inscrit au registre `LcNavRegistry` que lisent `lc-app-shell` et la barre d'onglets. Une rubrique n'a aujourd'hui aucune notion de sous-rubrique : une application qui en a les montre dans la page de la rubrique, ce qui coûte un clic et un chargement de page pour atteindre une sous-rubrique connue. `lc-nav-group` (groupe titré, repliable) ne répond pas au besoin : il allonge le menu au lieu de le garder court.

## 2. Objectifs
- **O1** : une rubrique déclare ses sous-rubriques ; sans réglage, rien ne change pour les applications existantes.
- **O2** : en mode panneau, à la souris sur un écran large, les sous-rubriques sont atteignables en un geste depuis le menu, sans quitter la page en cours.
- **O3** : le contenu du panneau est remplaçable par l'application, sans réécrire l'ouverture, la fermeture ni le clavier.
- **O4** : au clavier, tout ce que la souris atteint l'est aussi. **Limite connue** : avec un lecteur d'écran en mode navigation, les flèches ne sont pas transmises à la page ; le panneau n'y est pas atteignable, la rubrique mène à sa page, où l'application montre ses sous-rubriques.

## 3. Hors périmètre (non-objectifs)
- Plusieurs niveaux de sous-rubriques (P3).
- Le panneau sur écran tactile, dans le tiroir (sous 1 024 px) et sur téléphone : la rubrique y ouvre sa page.
- Intitulés de groupe et compteurs dans le rendu par défaut : aucun consommateur ne les demande ; le gabarit les permet.
- Un composant « page de rubrique » ou « carte cliquable » : la page de la rubrique reste à l'application.
- Inscrire les sous-rubriques au registre de navigation, ou les montrer dans la barre d'onglets.
- Le clic qui épingle le panneau (dessin B) ; une zone de tolérance en triangle pour le trajet du pointeur.

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui travaille toute la journée dans une application de gestion, à la souris, et passe souvent d'une sous-rubrique à une autre. **Second** : le développeur d'une application, qui déclare ses sous-rubriques une fois et choisit le mode et le rendu.
**Consommateur identifié** : une application de gestion en cours de maquettage chez l'utilisateur, dont le menu a neuf rubriques et plusieurs rubriques de plus de deux sous-rubriques ; elle essaiera les deux modes côte à côte, et un gabarit à elle.
- Elle survole « Documents », le panneau s'ouvre, elle clique « Brouillons ».
- Elle clique « Documents » sans attendre : la page de la rubrique s'ouvre, comme aujourd'hui.
- Au clavier : Tab jusqu'à « Documents », flèche droite, flèche bas, Entrée.

## 5. Solution proposée
### 5.1 Vue d'ensemble de l'architecture
- Le contrat reste déclaratif : pas de second menu piloté par des données. `LcNavRegistry`, `lc-app-shell` et la barre d'onglets ne changent pas.
- **`LcNavFlyoutDirective`**, posée par `hostDirectives` sur `LcNavItemComponent` (aucun import de plus pour le consommateur) : survol, minuteries, surcouche, clavier d'ouverture, attributs ARIA de la rubrique. Elle n'agit que si l'élément est un lien (pas un `<button>`), dans une `lc-nav-list` en mode `flyout`, avec au moins une sous-rubrique.
- **`LcNavFlyoutPanelComponent`** (interne) : le `nav` nommé, la liste par défaut ou le gabarit de l'application, les flèches, Début et Fin.
- **`LcNavListComponent`** : le mode, le gabarit, et une seule variable « panneau ouvert » (un panneau à la fois ; quand un panneau est déjà ouvert, le suivant s'ouvre sans délai). Pas de service.
- Surcouche du CDK (`Overlay`, `ComponentPortal`) utilisée directement depuis `navigation`, sans importer le point d'entrée `overlay` (règle des points d'entrée), comme `lcMenuTrigger` ; position reliée à la rubrique, à droite du menu (à gauche en écriture de droite à gauche) ; fermeture animée par `lcDetachAnimated`. Ni *anchor positioning* ni `popover` déclaratif (ADR 0009).

### 5.2 Modèle de données
```ts
/** Sous-rubrique d'une rubrique du menu. Un seul niveau ; `children` pourra s'ajouter sans rien casser. */
export interface LcNavSubItem<T = unknown> {
  readonly label: string;
  /** Même forme que `routerLink` : chaîne ou tableau de segments. */
  readonly routerLink: string | readonly unknown[];
  /** Donnée propre à l'application (phrase, icône, compteur…), lue seulement par son gabarit. */
  readonly data?: T;
}
```

### 5.3 API / interfaces
- `a[lcNavItem]` : nouvelle entrée `subItems: readonly LcNavSubItem[]` (défaut : aucune).
- `lc-nav-list` : nouvelle entrée `subNav: 'page' | 'flyout'` (défaut `page`) ; nouvelle entrée facultative `subItemsTemplate: TemplateRef<LcNavFlyoutContext>` (P4), dont le contexte donne les sous-rubriques (`$implicit`) et le libellé de la rubrique (`label`).
- En mode `page`, `subItems` est ignoré : la rubrique est exactement celle d'aujourd'hui. En mode `flyout`, une rubrique qui a des sous-rubriques montre un chevron à droite de son libellé.
- Jeton : `--lc-nav-flyout-width`, avec repli sur un jeton `sys`. Les délais d'ouverture et de fermeture sont des constantes nommées de la directive, comme pour `lcTooltip` (délais d'interaction, pas des durées visuelles) ; les animations lisent les jetons `--lc-overlay-*` par `lcAnimate`.
- Libellés (`LC_LABELS`) : nom accessible du panneau (« Sous-rubriques de {rubrique} »), français et anglais.
- Pas d'objet de réglages : deux entrées par élément (ADR 0010, seuil de trois). Si une troisième apparaît (largeur, délais, position), elles se regroupent en `LcNavFlyoutSettings` dans la même passe.

### 5.4 Interface utilisateur
- **Rendu par défaut (P1)** : dessin A de l'exploration. Une liste de liens, rien d'autre. La sous-rubrique de la page en cours est marquée (`aria-current="page"`, style de l'élément actif), par préfixe d'adresse (`RouterLinkActive`, `{ exact: false }`), indépendamment des réglages de la rubrique.
- **Gabarit de l'application** : il remplace la liste. Le kit ne suppose rien de son contenu : un clic sur un lien ou un bouton du panneau le ferme, et les flèches parcourent ses liens et ses boutons actifs, quels qu'ils soient.
- **Quand le panneau existe** : mode `flyout`, rubrique avec sous-rubriques, et `(min-width: 1024px) and (hover: hover) and (pointer: fine)` vrai au moment d'ouvrir (le seuil est celui où `lc-app-shell` passe au tiroir). Sinon la rubrique se comporte comme aujourd'hui, sans chevron actif ni `aria-expanded`.
- **Ouverture** : le pointeur reste sur la rubrique le temps du délai d'ouverture (150 ms) ; si un panneau est déjà ouvert, celui de la rubrique survolée le remplace tout de suite. Un espace transparent relie la rubrique au panneau, pour que le trajet du pointeur ne le ferme pas. **Fermeture** : pointeur sorti de la rubrique et du panneau depuis le délai de fermeture (300 ms), Échap, clic sur un lien du panneau, clic ailleurs, défilement du menu.
- **Clic sur la rubrique (P2)** : ouvre sa page et ferme le panneau.
- **Clavier** : Tab atteint la rubrique, jamais un panneau fermé. Flèche droite (gauche en écriture de droite à gauche) ouvre le panneau et place le focus sur son premier lien ; flèches haut et bas, Début, Fin parcourent les liens ; Échap ou la flèche inverse ferme et rend le focus à la rubrique ; Tab ou Maj+Tab hors du panneau le ferme, rend le focus à la rubrique, puis laisse le navigateur continuer depuis elle. Le focus seul n'ouvre rien.
- **Attributs** : navigation à dévoilement, pas un `role="menu"`. La rubrique reste un lien ; en mode `flyout` elle porte `aria-expanded`, et `aria-controls` seulement panneau ouvert. Le panneau est un `nav` nommé d'après la rubrique.
- **Menu réduit aux icônes** : le panneau porte en tête le nom de la rubrique (capture `A-1280-icones.png`) ; une rubrique à panneau n'a alors pas de `title` (pas d'info-bulle en double).
- **Mouvement** : fondu et léger glissement, jetons des surcouches ; aucun mouvement avec « réduire les animations » (ADR 0011).

## 6. Cas limites et gestion des erreurs
- Rubrique en bas du menu : le panneau remonte pour rester dans la fenêtre ; plus haut que la fenêtre, il défile.
- Sous-rubriques qui changent pendant que le panneau est ouvert : le panneau suit ; liste devenue vide : il se ferme.
- Zoom à 200 % sur un écran de 1 280 px : la fenêtre passe sous 1 024 px, il n'y a plus de panneau (tiroir).
- Contrastes forcés : bord visible du panneau.
- `button[lcNavItem]` (action, hors registre) : `subItems` est ignoré, avertissement en développement (`isDevMode()`).
- Rubrique hors d'une `lc-nav-list` : pas de panneau.

## 7. Sécurité, performance, observabilité
- Aucun `innerHTML` ; le gabarit de l'application est un `TemplateRef` rendu par Angular.
- La surcouche n'est créée qu'à la première ouverture. Échap et le clic extérieur passent par les flux du CDK de la surcouche (`keydownEvents`, `outsidePointerEvents`) : aucun écouteur sur `document`, pas de fond qui bloquerait le survol des autres rubriques.
- WCAG 1.4.13 (contenu au survol) : le panneau peut être survolé, se ferme par Échap sans déplacer le pointeur, et ne disparaît pas tant qu'il est survolé ou qu'il a le focus.

## 8. Alternatives envisagées
- **Menu entièrement piloté par des données** (`[items]` avec enfants sur `lc-nav-list`) : c'est une lecture possible de la demande (« donner des items »). Non retenu : il doublerait le contrat déclaratif actuel (`a[lcNavItem]`, registre, barre d'onglets) et obligerait les applications existantes à choisir entre deux façons d'écrire leur menu. Les sous-rubriques, elles, sont bien des données.
- **Sous-rubriques projetées** (des liens enfants de la rubrique) : un lien dans un lien n'est pas du HTML valide ; données et gabarit donnent la même liberté plus simplement.
- **Gabarit par rubrique** : non retenu (P4) ; une application qui veut un rendu différent pour une rubrique le fait dans son gabarit, qui reçoit le libellé.
- **Délais en jetons CSS** : le kit n'a aucun précédent de délai d'interaction lu dans un jeton ; l'info-bulle les tient en constantes. Même choix ici.
- **`role="menu"`** : il impose le mode « application » des lecteurs d'écran et ferait de la rubrique un bouton alors qu'elle mène à une page.
- **Dessins B et C comme rendu par défaut** : non proposés. Aucun dessin n'est retenu par l'utilisateur ; A est la proposition de la session (P1). B change le sens du clic (P2). C demande une phrase par sous-rubrique : une application le fait par son gabarit, avec `data`.
- **`lc-nav-group` repliable** : existe déjà, reste disponible ; il allonge le menu, ce que le panneau évite.

## 9. Plan de test
- **Unitaires** (Vitest) : mode `page` (DOM d'aujourd'hui, `subItems` ignoré) ; mode `flyout` : ouverture après le délai (horloge simulée), remplacement immédiat d'une rubrique à l'autre, fermetures ; clavier, vérification par vérification ; rendu par défaut ; gabarit de l'application avec `data` ; `aria-current` ; menu réduit ; pas de panneau quand la media query est fausse (simulée) ; `button[lcNavItem]`.
- **Architecture** : aucun fichier de `navigation/src` n'importe le point d'entrée `overlay` (contrôle statique ; réutiliser celui de `tools/qa` s'il existe).
- **Navigateur réel** (`tools/qa`, Chromium et WebKit) : survol réel, trajet du pointeur de la rubrique au panneau sans fermeture, boîte du panneau dans la fenêtre pour chaque rubrique en 1 280 × 720 et 1 024 × 600, Tab et Maj+Tab hors du panneau, clair et sombre, « réduire les animations ».
- **Stories** : Playground et stories d'acceptation (rendu par défaut, gabarit d'application, menu réduit).
- **Non prouvable ici** : un vrai lecteur d'écran (dont l'annonce d'`aria-expanded` sur un lien) ; un écran tactile avec souris branchée ; Safari, qui saute les liens à Tab sans réglage du système.

## 10. Critères d'acceptation
- [ ] **CA-1** : sans `subItems`, ou en mode `page`, le DOM et le comportement d'une rubrique sont ceux d'aujourd'hui (ni chevron, ni `aria-expanded`, ni panneau).
- [ ] **CA-2** : en mode `flyout`, à la souris, le panneau s'ouvre 150 ms après l'arrivée du pointeur sur la rubrique et montre ses sous-rubriques ; il reste ouvert tant que le pointeur est sur la rubrique, sur le panneau ou entre les deux ; il se ferme 300 ms après leur sortie. Un seul panneau à la fois.
- [ ] **CA-3** : le clic sur une sous-rubrique navigue et ferme le panneau ; le clic sur la rubrique ouvre sa page (P2).
- [ ] **CA-4 a** : flèche droite sur la rubrique : panneau ouvert, focus sur son premier lien. **b** : flèches haut et bas, Début, Fin parcourent les liens. **c** : Échap et flèche gauche ferment et rendent le focus à la rubrique. **d** : Tab et Maj+Tab hors du panneau le ferment et rendent le focus à la rubrique. **e** : un panneau fermé n'est jamais atteint par Tab ; le focus seul n'ouvre rien.
- [ ] **CA-5** : en mode `flyout`, la rubrique porte `aria-expanded` (faux, puis vrai), et `aria-controls` seulement panneau ouvert ; le panneau est un `nav` nommé d'après la rubrique ; la sous-rubrique en cours porte `aria-current="page"`.
- [ ] **CA-6** : rendu par défaut (P1) : une liste de liens, un par sous-rubrique, dans l'ordre donné.
- [ ] **CA-7** : un gabarit posé sur la liste remplace le contenu du panneau ; il reçoit les sous-rubriques (avec `data`) et le libellé ; pour un gabarit qui contient des liens, CA-3 et CA-4 s'appliquent à ces liens.
- [ ] **CA-8** : pas de panneau quand `(min-width: 1024px) and (hover: hover) and (pointer: fine)` est faux ; la rubrique y ouvre sa page.
- [ ] **CA-9** : menu réduit : le panneau porte le nom de la rubrique ; au plus une info-bulle visible pour la rubrique.
- [ ] **CA-10** : pour chaque rubrique, en 1 280 × 720 et 1 024 × 600, la boîte du panneau est dans la fenêtre (mesure en navigateur) ; avec « réduire les animations », aucune transition.
- [ ] **CA-11** : aucune taille ni couleur en dur (contrôle statique) ; `--lc-nav-flyout-width` et les deux entrées sont décrits dans le README du point d'entrée `navigation` et dans `CATALOGUE.md` ; libellés par `LC_LABELS`.
- [ ] **CA-12 (non-régression)** : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` et `npm run qa` passent ; les tests et les stories existants passent sans modification ; un consommateur existant du kit se construit et passe ses tests sans modification.

## 11. Découpage en tâches
- [ ] **T1** : modèle, entrées `subItems`, `subNav`, `subItemsTemplate`, mode `page` inchangé (CA-1).
- [ ] **T2** : directive et panneau : surcouche, souris, délais, fermetures, positions, un panneau à la fois (CA-2, CA-3, CA-8, CA-10).
- [ ] **T3** : clavier et attributs (CA-4, CA-5).
- [ ] **T4** : rendu par défaut, gabarit, menu réduit, jeton, libellés (CA-6, CA-7, CA-9, CA-11).
- [ ] **T5** : stories, catalogue, README, suite navigateur, non-régression (CA-12).

## 12. Risques et questions ouvertes
- **P1 à P4 à confirmer** par l'utilisateur (section 0), ainsi que la limite d'O4 (lecteur d'écran en mode navigation).
- **Seuil de 1 024 px écrit deux fois** (cadre et liste de navigation, qui ne peut pas importer `layout`) : à lever si le cadre publie un jour son état « tiroir ».
- **Faux départs à la souris** : en traversant le menu en diagonale, une autre rubrique peut prendre le survol. L'espace transparent et le délai de fermeture en couvrent l'essentiel ; à juger à l'essai.

## 13. Relectures et écarts
- **`cadreur`, 2026-12-02** : à corriger d'abord. Repris : rien n'est écrit comme décidé au-delà de ce que l'utilisateur a dit ; aucun dessin n'est donné pour retenu ; P1 à P3 reformulées, P4 ajoutée ; `data` pour le gabarit ; chevron en mode panneau seulement ; consommateur identifié ; critères rendus vérifiables.
- **`architect`, 2026-12-02** : favorable avec réserves. Repris : condition de largeur par media query (le tiroir n'est pas connu de la liste) ; CDK direct sans import d'`overlay` ; limite des lecteurs d'écran en mode navigation ; délais en constantes ; découpage directive, panneau, liste ; flux du CDK pour Échap et le clic extérieur ; Tab hors du panneau ; `aria-controls` panneau ouvert ; pas de `title` en menu réduit ; retrait des intitulés, compteurs, `close()`, jetons de délai, zoom à 400 %. **Désaccord tranché par la session** : le gabarit se pose sur la liste (P4), pas sur chaque rubrique.
- `qa-engineer` et `ui-ux-designer` : à faire après la validation de l'utilisateur.
- Écarts à la livraison : (à remplir)

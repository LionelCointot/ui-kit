# Spec : sous-rubriques du menu latéral (panneau au survol, rendu au choix de l'application)

- **Statut** : Brouillon, à valider par l'utilisateur avant tout code
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement).
- **Exploration** : `docs/design/explorations/2026-12-sous-menu-flottant/` (trois dessins A, B, C et leur brief).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur, 2026-12-02) :
  - en réponse à une question sur le panneau au survol d'une rubrique : « Faire evoluer ui lit pour proposer s'2 mode » ;
  - après avoir vu les trois dessins : « Vue que c'est un composant generique, si je dis pas de betise on peut donner des items quo oeuvent avoir des sous items etc...avec un template pour le visuel non? Ainsi chaque projet consomateur peuvent si ils le souhaitent customiser le rendu non? »
- **Besoin en trois phrases** :
  - Une rubrique du menu latéral peut avoir des sous-rubriques ; l'application choisit entre deux modes : le clic ouvre la page de la rubrique (comme aujourd'hui), ou en plus un panneau s'ouvre au survol avec les sous-rubriques.
  - L'application donne ses sous-rubriques au kit ; le kit s'occupe d'ouvrir, de fermer, du clavier et des lecteurs d'écran.
  - Le kit a un rendu par défaut du panneau, et chaque application peut fournir son propre gabarit pour le présenter autrement.
- **Décisions prises pendant le cadrage** :
  - 2026-12-02, utilisateur : le kit propose les deux modes.
  - 2026-12-02, utilisateur : des rubriques avec sous-rubriques, et un gabarit pour le rendu, au choix de chaque application.
  - Le dessin C (grand panneau de cartes) n'est **pas** retenu comme rendu imposé : sélection faite par erreur, annulée par l'utilisateur le même jour.
- **Propositions à confirmer par l'utilisateur** (aucune n'est décidée) :
  - **P1, rendu par défaut** : une liste de liens (dessin A) ; si l'application fournit un petit intitulé de groupe ou un compteur pour une sous-rubrique, il s'affiche, sinon la liste reste nue.
  - **P2, clic sur la rubrique** : il ouvre toujours la page de la rubrique, dans les deux modes. Le panneau est un raccourci en plus. Le clic qui épingle le panneau (dessin B) n'est pas proposé.
  - **P3, un seul niveau** : une rubrique a des sous-rubriques, une sous-rubrique n'en a pas. Un gabarit d'application peut dessiner autre chose dans le panneau.
- **Taille** : Fonctionnalité.
- **Jalon** : hors plan.
- **Angles ouverts** :
  - [x] Architecture : nouvelle entrée publique sur l'élément de navigation, nouveau panneau en surcouche.
  - [x] Écran : nouveau panneau, deux largeurs de menu (large, réduit aux icônes), clair et sombre.
  - [ ] Sécurité et données : fermé. Aucune donnée, aucun `innerHTML`.

## 1. Contexte et problème
Le menu latéral est déclaratif : chaque rubrique est un lien `a[lcNavItem]` dans `lc-nav-list`, inscrit au registre `LcNavRegistry` que lisent `lc-app-shell` et la barre d'onglets. Une rubrique n'a aujourd'hui aucune notion de sous-rubrique : une application qui en a les montre dans la page de la rubrique, ce qui coûte un clic et un chargement de page pour atteindre une sous-rubrique connue. `lc-nav-group` (groupe titré, repliable) ne répond pas au besoin : il allonge le menu au lieu de le garder court.

## 2. Objectifs
- **O1** : une rubrique déclare ses sous-rubriques ; sans réglage, rien ne change pour les applications existantes.
- **O2** : en mode « panneau », à la souris sur un écran large, les sous-rubriques sont atteignables en un geste depuis le menu, sans quitter la page en cours.
- **O3** : le rendu du panneau est remplaçable par l'application, sans réécrire l'ouverture, la fermeture, le clavier ni l'accessibilité.
- **O4** : au clavier et au lecteur d'écran, tout ce que la souris atteint l'est aussi.

## 3. Hors périmètre (non-objectifs)
- Plusieurs niveaux de sous-rubriques dans le rendu par défaut (P3).
- Le panneau sur écran tactile, dans le tiroir (sous 1 024 px) et sur téléphone : sans survol, la rubrique ouvre sa page, où l'application montre ses sous-rubriques.
- Un composant « page de rubrique » ou « carte cliquable » : la page de la rubrique reste à l'application.
- Inscrire les sous-rubriques au registre de navigation, ou les montrer dans la barre d'onglets.
- Le clic qui épingle le panneau (dessin B).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la personne qui travaille toute la journée dans une application de gestion, à la souris, et passe souvent d'une sous-rubrique à une autre. **Second** : le développeur d'une application, qui déclare ses sous-rubriques une fois et choisit le mode et le rendu.
- Elle survole « Documents », le panneau s'ouvre, elle clique « Brouillons ».
- Elle clique « Documents » sans attendre : la page de la rubrique s'ouvre, comme aujourd'hui.
- Au clavier : Tab jusqu'à « Documents », flèche droite, flèche bas, Entrée.

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Le contrat reste déclaratif : pas de second menu piloté par des données. Une rubrique reste un lien `a[lcNavItem]` ; elle reçoit en plus, en entrée, la liste de ses sous-rubriques.
- Le mode se choisit sur `lc-nav-list`, pour tout le menu : `page` (défaut, comportement d'aujourd'hui) ou `flyout` (panneau au survol).
- Le panneau est une surcouche du CDK (`Overlay`, position reliée à la rubrique, à droite du menu ; à gauche en écriture de droite à gauche), comme les autres surcouches du kit (ADR 0009 : ni *anchor positioning* ni `popover` déclaratif).

### 5.2 Modèle de données
```ts
/** Sous-rubrique d'une rubrique du menu. */
export interface LcNavSubItem {
  readonly label: string;
  /** Même forme que `routerLink` : chaîne ou tableau de segments. */
  readonly routerLink: string | readonly unknown[];
  /** Petit intitulé de groupe ; les sous-rubriques qui se suivent avec le même intitulé sont regroupées (P1). */
  readonly group?: string;
  /** Compteur ou courte mention affichée à droite (P1). */
  readonly badge?: string;
}
```

### 5.3 API / interfaces
- `a[lcNavItem]` : nouvelle entrée `subItems: readonly LcNavSubItem[]` (défaut : aucune). Avec au moins une sous-rubrique, la rubrique montre un chevron à droite du libellé, dans les deux modes.
- `a[lcNavItem]` : nouvelle entrée `subItemsTemplate: TemplateRef<LcNavFlyoutContext>` (facultative). Le gabarit remplace le contenu du panneau ; son contexte donne les sous-rubriques (`$implicit`), le libellé de la rubrique et une fonction `close()`. Le kit garde le cadre du panneau, l'ouverture, la fermeture, le focus et les attributs ARIA.
- `lc-nav-list` : nouvelle entrée `subNav: 'page' | 'flyout'` (défaut `page`). Un gabarit commun à toutes les rubriques peut aussi se poser sur la liste (`subItemsTemplate`) ; celui d'une rubrique l'emporte.
- Jetons : `--lc-nav-flyout-width`, `--lc-nav-flyout-open-delay`, `--lc-nav-flyout-close-delay`, avec repli sur les jetons `sys` (durées et tailles du thème). Les délais sont lus par le composant dans les jetons, jamais écrits en dur.
- Libellés (`LC_LABELS`) : nom accessible du panneau (« Sous-rubriques de {rubrique} »), français et anglais.
- Aucun changement de `LcNavRegistry`, de `lc-app-shell` ni de la barre d'onglets.

### 5.4 Interface utilisateur
- **Rendu par défaut (P1)** : dessin A de l'exploration. Une liste de liens ; intitulés de groupe et compteurs seulement s'ils sont fournis ; la sous-rubrique de la page en cours est marquée (`aria-current="page"` et style de l'élément actif).
- **Menu réduit aux icônes** : le panneau porte en tête le nom de la rubrique (capture `A-1280-icones.png`) ; l'info-bulle native du libellé ne s'affiche pas en même temps.
- **Ouverture** : le pointeur reste sur la rubrique le temps du délai d'ouverture (150 ms d'exemple) ; en passant d'une rubrique à l'autre, le panneau suit sans nouveau délai. **Fermeture** : le pointeur a quitté la rubrique et le panneau depuis le délai de fermeture (300 ms d'exemple), Échap, clic sur une sous-rubrique, clic ailleurs, ou navigation.
- **Clic sur la rubrique (P2)** : ouvre sa page et ferme le panneau.
- **Clavier** : Tab atteint la rubrique, jamais un panneau fermé. Flèche droite (gauche en écriture de droite à gauche) ouvre le panneau et place le focus sur son premier lien ; flèches haut et bas, Début, Fin parcourent les liens ; Échap ou la flèche inverse ferme et rend le focus à la rubrique ; Tab hors du dernier lien ferme le panneau et continue dans le menu. Le focus seul n'ouvre rien.
- **Lecteur d'écran** : navigation à dévoilement, pas un `role="menu"`. La rubrique reste un lien, avec `aria-expanded` et `aria-controls` en mode `flyout` ; le panneau est un `nav` nommé d'après la rubrique, avec une liste de liens.
- **Quand le panneau n'existe pas** : mode `page` ; appareil sans survol ou à pointeur grossier (`(hover: hover) and (pointer: fine)` faux) ; menu en tiroir ; rubrique sans sous-rubrique. La rubrique se comporte alors comme aujourd'hui, sans `aria-expanded`.
- **Mouvement** : fondu et léger glissement, jetons des surcouches ; aucun mouvement avec « réduire les animations » (ADR 0011).

## 6. Cas limites et gestion des erreurs
- Rubrique en bas du menu : le panneau remonte pour rester dans la fenêtre ; plus haut que la fenêtre, il défile.
- Fenêtre trop étroite pour le panneau à côté du menu : il se réduit à la place disponible ; sous 1 024 px il n'existe pas (tiroir).
- Sous-rubriques qui changent pendant que le panneau est ouvert : le panneau suit ; liste devenue vide : il se ferme.
- Gabarit sans aucun élément atteignable au clavier : la flèche droite ouvre le panneau et laisse le focus sur la rubrique ; avertissement en développement (`isDevMode()`).
- Zoom à 200 % et 400 % : le panneau reste dans la fenêtre ou cède la place au tiroir.
- Contrastes forcés : bord visible du panneau.
- `button[lcNavItem]` (action, hors registre) : `subItems` est ignoré, avertissement en développement.
- Rendu serveur : aucun accès à `window` ni à `matchMedia` hors navigateur ; pas de panneau.

## 7. Sécurité, performance, observabilité
- Aucun `innerHTML` ; le gabarit de l'application est un `TemplateRef` rendu par Angular.
- La surcouche n'est créée qu'à la première ouverture ; aucun écouteur global tant qu'aucun panneau n'est ouvert.
- WCAG 1.4.13 (contenu au survol) : le panneau peut être survolé, se ferme par Échap sans déplacer le pointeur, et ne disparaît pas tant qu'il est survolé ou qu'il a le focus.

## 8. Alternatives envisagées
- **Menu piloté par des données** (`[items]` avec enfants sur `lc-nav-list`) : écarté, il doublerait le contrat déclaratif actuel (`a[lcNavItem]`, registre, barre d'onglets) et obligerait les applications existantes à choisir entre deux façons d'écrire leur menu.
- **Sous-rubriques projetées** (des `a[lcNavSubItem]` enfants de la rubrique) : écarté pour ce lot. Un lien dans un lien n'est pas du HTML valide, et le contenu devrait être déplacé dans une surcouche ; les données et un gabarit donnent la même liberté plus simplement.
- **`role="menu"`** : écarté, il impose le mode « application » des lecteurs d'écran et ferait de la rubrique un bouton alors qu'elle mène à une page.
- **Dessins B et C comme rendu imposé** : écartés. B change le sens du clic (P2). C demande une phrase par sous-rubrique et couvre l'écran ; une application qui le veut le fait par son gabarit.
- **`lc-nav-group` repliable** : existe déjà, reste disponible ; il allonge le menu, ce que le panneau évite.

## 9. Plan de test
- **Unitaires** (Vitest) : mode `page` inchangé (aucun `aria-expanded`, aucun panneau) ; mode `flyout` : ouverture après le délai (horloge simulée), suivi d'une rubrique à l'autre, fermeture (délai, Échap, clic ailleurs, navigation, clic sur une sous-rubrique) ; clavier complet ; rendu par défaut avec et sans intitulés et compteurs ; gabarit de rubrique, gabarit de liste, priorité ; `aria-current` ; menu réduit ; pas de panneau sans survol (media query simulée) ni en tiroir ; `button[lcNavItem]`.
- **Navigateur réel** (`tools/qa`, Chromium et WebKit) : survol réel, trajet du pointeur de la rubrique au panneau sans fermeture, panneau dans la fenêtre pour la dernière rubrique, focus rendu à la rubrique, à 1 280 et 1 024 px, clair et sombre, « réduire les animations ».
- **Stories** : Playground et stories d'acceptation (rendu par défaut, intitulés et compteurs, gabarit d'application, menu réduit).
- **Non prouvable ici** : un vrai lecteur d'écran ; un écran tactile avec souris branchée.

## 10. Critères d'acceptation
- [ ] **CA-1** : sans `subItems`, et avec `subItems` en mode `page`, le DOM et le comportement d'une rubrique sont ceux d'aujourd'hui, à un chevron près quand elle a des sous-rubriques.
- [ ] **CA-2** : en mode `flyout`, à la souris, le panneau d'une rubrique s'ouvre après le délai d'ouverture et montre ses sous-rubriques ; il reste ouvert tant que le pointeur est sur la rubrique ou sur le panneau ; il se ferme après le délai de fermeture.
- [ ] **CA-3** : le clic sur une sous-rubrique navigue et ferme le panneau ; le clic sur la rubrique ouvre sa page (P2).
- [ ] **CA-4** : clavier : ouverture, parcours, fermeture et retour du focus comme décrit en 5.4 ; un panneau fermé n'est jamais dans l'ordre de tabulation.
- [ ] **CA-5** : la rubrique porte `aria-expanded` et `aria-controls` en mode `flyout` seulement ; le panneau est un `nav` nommé ; la sous-rubrique en cours porte `aria-current="page"`.
- [ ] **CA-6** : rendu par défaut (P1) : liste nue sans intitulé ni compteur fournis ; intitulés de groupe et compteurs affichés quand ils le sont.
- [ ] **CA-7** : un gabarit fourni sur la rubrique ou sur la liste remplace le contenu du panneau ; il reçoit les sous-rubriques, le libellé et `close()` ; le clavier et la fermeture fonctionnent sur ses liens.
- [ ] **CA-8** : pas de panneau sur un appareil sans survol, en tiroir, ni au rendu serveur ; la rubrique y ouvre sa page.
- [ ] **CA-9** : menu réduit : le panneau porte le nom de la rubrique ; pas d'info-bulle en double.
- [ ] **CA-10** : le panneau ne sort jamais de la fenêtre (dernière rubrique, zoom à 200 %) ; « réduire les animations » : aucun mouvement.
- [ ] **CA-11** : aucune durée, taille ni couleur en dur ; jetons `--lc-nav-flyout-*` documentés ; libellés par `LC_LABELS`.
- [ ] **CA-12 (non-régression et consommateurs)** : `npx ng test ui-angular --watch=false`, `npm run build`, `npm run catalogue:check`, `npm run build-storybook` et `npm run qa` passent ; un consommateur existant se construit et passe ses tests sans modification.

## 11. Découpage en tâches
- [ ] **T1** : modèle, entrées `subItems` et `subNav`, chevron, mode `page` inchangé (CA-1).
- [ ] **T2** : panneau en surcouche, souris, délais, fermeture, positions (CA-2, CA-3, CA-8, CA-10).
- [ ] **T3** : clavier et ARIA (CA-4, CA-5).
- [ ] **T4** : rendu par défaut, gabarit d'application, menu réduit, jetons, libellés (CA-6, CA-7, CA-9, CA-11).
- [ ] **T5** : stories, catalogue, README, suite navigateur, non-régression et consommateurs (CA-12).

## 12. Risques et questions ouvertes
- **P1, P2 et P3 à confirmer** par l'utilisateur (section 0).
- **Faux départs à la souris** : en traversant le menu en diagonale vers le panneau, une autre rubrique peut prendre le survol. Le délai de fermeture en couvre l'essentiel ; une zone de tolérance en triangle (dessin B) s'ajoute seulement si l'essai le montre nécessaire.
- **Entrées sur `a[lcNavItem]`** : deux entrées de la même fonction (`subItems`, `subItemsTemplate`) ; l'ADR 0010 demande un objet de réglages à partir de trois. À surveiller si une troisième s'ajoute.
- **Lecture des délais dans les jetons** : à faire comme les surcouches existantes du kit ; à confirmer à la relecture d'architecture.

## 13. Relectures et écarts
(à remplir : `architect`, `qa-engineer`, `cadreur`, `ui-ux-designer`, puis écarts à la livraison)

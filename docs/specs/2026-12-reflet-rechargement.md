# Spec : reflet de rechargement des composants de données

- **Statut** : Validée (utilisateur, 2026-11-29)
- **Auteur** : session principale
- **Date** : 2026-11-29
- **ADR liés** : [0012 État des composants de données](../adr/0012-etat-des-donnees.md) (`stale`), [0011 Système de mouvement](../adr/0011-systeme-de-mouvement.md) (mouvement réduit) ; remplace le rendu de rechargement décidé le 2026-11-28 dans [`2026-12-squelette-automatique.md`](2026-12-squelette-automatique.md) §5.4

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « En parallèle de ui kit le chargement rechargement d'une donnée (actuellement il y a une barre qui défile vite) il faut plutôt un rendu reflet sur les valeurs je sais pas si tu vois ce que je veux dire ? »
- **Décisions** (2026-11-29, utilisateur) :
  - D-1 « Reflet sur les valeurs » : les valeurs actuelles restent lisibles, un reflet clair les balaie lentement jusqu'à l'arrivée des nouvelles ;
  - D-2 tous les composants de données du kit qui ont l'état `stale`.
  - D-3 (2026-11-29, après le prototype T1, utilisateur) : « le texte qui brille » : le reflet passe dans les chiffres et les mots eux-mêmes (dégradé du texte), rien autour. Le texte s'éclaircit au passage de la bande, mais jamais sous 4,5:1 (la couleur la plus claire de la bande est choisie pour garder ce contraste).
- **Contrainte héritée** (décision du 2026-11-28) : le texte garde un contraste d'au moins 4,5:1 pendant le rechargement. C'est la raison pour laquelle l'atténuation à 60 % avait été remplacée par la barre.
- **Taille** : Tâche (rendu commun d'un état existant, aucune API changée).
- **Angles ouverts** :
  - [x] Écran (rendu visible dans tous les composants de données) ;
  - [ ] Architecture : fermé (le mécanisme reste la classe commune `lc-reloading` de `styles/motion.css`, sans nouvelle entrée) ;
  - [ ] Sécurité : fermé (rien de lu ni d'écrit).

## 1. Contexte et problème
Pendant un rechargement (`[stale]="true"` avec une donnée déjà prête), huit composants posent la classe `lc-reloading` : `lc-kpi-card`, `lc-table`, `lc-tree-table`, `lc-description-list`, `lc-timeline-bar`, `lc-sparkline`, `lc-message-thread`, et le cadre des graphiques. `lc-data-table` n'utilise pas `lc-table` et n'a pas d'état de rechargement. `styles/motion.css` dessine alors, en haut du composant, une fine barre indéterminée qui défile vite. L'utilisateur la trouve agitée et éloignée de la donnée.

## 2. Objectifs
- **O1** : pendant un rechargement, un reflet clair balaie lentement les valeurs affichées, et non une barre au-dessus du composant.
- **O2** : le texte reste lisible à chaque instant, avec un contraste d'au moins 4,5:1.
- **O3** : même rendu partout, réglable par le thème, immobile en mouvement réduit.

## 3. Hors périmètre
- Le premier chargement (`undefined` ou `[loading]`) reste le squelette, inchangé.
- `lc-progress-bar` (une progression réelle) ne change pas.
- Aucun nouveau paramètre d'entrée : l'état reste `stale` (ADR-0012).

## 4. Utilisateurs et cas d'usage
| Acteur | Cas | Résultat attendu |
|---|---|---|
| Personne qui lit l'écran | Clique « Actualiser » sur le tableau de bord | Les chiffres restent en place et un reflet les traverse lentement ; puis les nouvelles valeurs arrivent (comptage habituel) et le reflet s'arrête |
| Personne en mouvement réduit | Même cas | Rien ne bouge ; les valeurs portent un léger voile fixe, toujours lisibles ; `aria-busy` reste posé |

## 5. Solution proposée
### 5.1 Mécanisme
- `styles/motion.css` remplace la barre `.lc-reloading::after` par un **reflet porté par les valeurs**.
  - Une bande diagonale plus claire traverse la zone de valeurs de gauche à droite, en boucle lente.
  - Durée : un jeton `--lc-sys-motion-shimmer-duration`, de l'ordre de 1,6 s, à fixer sur la maquette.
  - Courbe : `standard`.
  - Écart entre deux passages : un jeton.
  - Le reflet est une lumière posée **sous le texte ou à côté de lui**, jamais une couleur de texte qui pâlit : le contraste ne change pas (O2).
- **Cibles** :
  - **Texte** (carte, tableaux, liste de descriptions, fil de messages) : le reflet passe sur les zones de valeurs marquées par le composant, avec une classe commune `lc-reloading__value` posée sur ses éléments de valeur (chiffre de la carte, cellules, valeurs de la liste, bulles). Le fond de ces zones reçoit le dégradé animé ; le texte garde sa couleur.
  - **Graphiques, frise, mini-graphique** (dessinés en canvas ou en SVG) : le reflet passe sur la zone de tracé, sous forme d'une couche translucide au-dessus du dessin. Il n'y a pas de texte à protéger dans le tracé ; les étiquettes restent hors de la couche.
- **Jetons** (`sys`, réglables par thème) :
  - couleur du reflet ;
  - opacité maximale ;
  - largeur de la bande ;
  - durée ;
  - pause.
  
  Valeurs par défaut des thèmes du kit, à fixer sur la maquette.
- **Mouvement réduit** : aucun mouvement. Le reflet est remplacé par un voile fixe, très léger, sur les zones de valeurs, et le contraste du texte reste d'au moins 4,5:1.
- **Accessibilité** : `aria-busy="true"` sur l'hôte, inchangé. Le reflet est décoratif, sans contenu ni annonce.

### 5.2 Interface
Une maquette dans Storybook, en clair et en sombre, montre :
- une `lc-kpi-card` en rangée ;
- un `lc-data-table` ;
- un `lc-line-chart`.

L'utilisateur juge le rendu sur une capture animée, ou sur la story, avant la généralisation.

## 6. Cas limites
- Le rechargement se termine au milieu d'un passage : le reflet s'arrête net, avec la classe retirée, puis les nouvelles valeurs jouent leur arrivée habituelle (comptage, cascade).
- Valeur « — » ou cellule vide : rien à balayer, sans erreur.
- Très grand tableau : le reflet ne s'anime que sur les lignes visibles (zone de défilement), sans un calque par cellule hors écran.

## 7. Sécurité, performance
Animation de `background-position` ou de `transform` d'un pseudo-élément, sans relayout. Le coût doit rester négligeable sur un tableau de 30 lignes visibles : à mesurer dans le banc QA.

## 8. Alternatives envisagées
- **Squelette à la place des valeurs** : écarté par l'utilisateur.
- **Reflet sur toute la carte** : écarté par l'utilisateur.
- **Texte en dégradé (`background-clip: text`)** : d'abord écarté (O2), puis **retenu** par l'utilisateur après le prototype (D-3), avec une couleur de bande bornée pour garder 4,5:1. Le premier prototype (bande grise sous le texte, cellule par cellule) faisait tache et rayures.

## 9. Plan de test
- Vitest : la classe `lc-reloading__value` est posée sur les zones de valeurs des huit composants quand `stale` est vrai et la donnée prête, et retirée ensuite.
- Navigateur (suite QA) :
  - `getAnimations()` montre une animation de reflet en mouvement normal, et aucune en mouvement réduit ;
  - contraste du texte mesuré au milieu du passage, d'au moins 4,5:1 ;
  - aucun relayout.
- `motion.static.test` : aucune valeur en dur.
- Captures avant et après, montrées à l'utilisateur.

## 10. Critères d'acceptation
- [x] **CA-1** En `stale`, sur les huit composants, aucune barre en haut ; un reflet balaie les zones de valeurs (animation visible par `getAnimations()`). Prouvé par `tools/qa/reloading-browser.mjs` (sept composants animés, aucune barre ; `lc-sparkline` n'a aucun texte quand sa donnée est prête : son tracé est atténué à l'opacité du jeton, 0,5) et par les specs Vitest `reloading.acceptance.spec.ts` des trois points d'entrée.
- [x] **CA-2** Au milieu d'un passage, le texte des valeurs garde son contraste d'au moins 4,5:1 (mesure en clair et en sombre). Prouvé en borne : texte, pic de la bande et mélange à 50 % tiennent 4,5:1 sur le fond réel (carte, tableau, chaque tuile pleine, bulle envoyée), pire cas 4,57:1 (tuile success, sombre).
- [x] **CA-3** Mouvement réduit : aucune animation, texte en couleur pleine légèrement teintée (à la place du voile, décision D-3), contraste d'au moins 4,5:1, `aria-busy` présent (pire 4,76:1 en clair, 5,72:1 en sombre) ; contraste forcé : texte plein, rien d'animé ; texte sélectionné lisible (4,5:1).
- [x] **CA-4** Durée, couleur, angle, largeur, bords et pause viennent de jetons ; aucune valeur en dur (`motion.static.test`) ; aucun relayout pendant l'animation (0 passe de mise en page en 1,5 s, compteur `LayoutCount`).
- [x] **CA-5** L'utilisateur valide le rendu sur la maquette Storybook (clair et sombre).
- [x] **CA-6** Tests unitaires, `npm run build`, `catalogue:check` et suite navigateur verts.

## 11. Découpage en tâches
- [x] **T1** Prototype sur la carte, le tableau et le graphique, avec les jetons et le mouvement réduit ; story et captures. Validation de l'utilisateur (CA-5).
- [x] **T2** Généralisation aux huit composants, tests et suite navigateur, catalogue, écart daté dans la spec du squelette automatique. Couvre CA-1 à CA-4 et CA-6.
- [ ] **T3** copro-ticket : rafraîchissement du kit, et vérification du tableau de bord et de la file en rechargement.

## 12. Risques et questions ouvertes
- La durée exacte et l'opacité sont à régler à l'œil sur la maquette (T1).
- Le reflet sur un fond de tuile pleine colorée (variante pleine de la carte) : la couleur du reflet suit le fond, avec un jeton par thème au besoin.

## 13. Relectures et écarts
- 2026-11-29, prototype T1 (`feat/reflet-rechargement`, `24b6351`, `bd26b98`) : bande grise sous les valeurs ; jugé raté (tache grise, rayures par colonne, rectangle visible). Décision D-3 : le texte brille.
- 2026-11-29, prototype v2 (`f90d91f`, texte qui brille par `background-clip: text`, bande unique calée sur la fenêtre) : trop discret selon l'utilisateur, en clair comme en sombre. Décision D-4 : reflet plus marqué, la règle de 4,5:1 restant en vigueur ; piste : pic de la bande en couleur d'accent (changement de teinte) plutôt qu'en éclaircissement vers le fond.
- 2026-11-29, prototype v3 (`9e72e93`, teinte d'accent au passage, bande calée sur la fenêtre) : couleur gardée, animation refusée (« il va trop vite »). Décision D-5 sur vidéo de référence de l'utilisateur : un reflet par valeur, bande verticale étroite (≈ 3 caractères) aux bords doux, passage ≈ 0,9 s puis pause ≈ 0,3 s (cycle ≈ 1,2 s), toutes les valeurs en même temps.
- 2026-11-29, prototype v5 (`5cd3aef`) validé par l'utilisateur (« Oui ») : texte qui change de teinte (accent) au passage d'une bande légèrement oblique (102deg) par valeur, ≈ 2-3 caractères, cycle 1,2 s (pause 0,25) ; tuile pleine primary : ambre en clair, violet profond en sombre ; contraste ≥ 4,85:1 partout. Jetons `sys.motion.shimmer-*` (couleur, couleur sur tuile pleine, largeur, bord, angle, durée, pause).
- 2026-11-29, T2 : reflet calé sur le texte posé sur les huit composants (cellules de `lc-table` et `lc-tree-table` dans un span de la largeur du texte, totaux et sous-totaux compris ; valeurs de `lc-description-list` ; étiquettes, bornes et légende de `lc-timeline-bar` ; texte des bulles de `lc-message-thread` ; légende de `lc-line-chart`). Écarts : `lc-sparkline` n'affiche aucun texte quand sa donnée est prête, donc aucun reflet ; `lc-data-table` n'a pas `stale` (exclu par la spec du squelette automatique, D-2 : il garde son chargement par sa source), donc rien à faire ; le tracé des graphiques (canvas) ne reçoit rien, seule la légende brille ; `lc-sparkline` n'a aucun texte, son tracé est atténué (jeton `reloading-trace-opacity`, 0,5) pendant le rechargement. **Seules les cellules en texte simple brillent** (`cellText`, totaux) : une cellule à modèle `lcCell` (`lc-table`, `lc-tree-table`) garde son DOM et ne reçoit aucun reflet, pour que le contrat de `lcCell` ne change pas et qu'un badge ou un bloc ne devienne pas illisible. Contraste forcé (`forced-colors`) : texte plein, rien d'animé ; texte sélectionné : paire `primary` / `on-primary`. Tuiles pleines : une couleur de reflet par variante et par thème (`shimmer-color-<couleur>`), 4,5:1 tenu sur chaque fond ; limite : sur la tuile `error` en clair (texte blanc sur rouge, 4,80:1 seulement) le reflet est un crème à 4,62:1, à peine distinct du blanc, et en sombre le violet profond reste proche du noir du texte.

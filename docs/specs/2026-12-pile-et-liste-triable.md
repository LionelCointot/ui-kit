# Spec : pile de cartes et liste triable

- **Statut** : Brouillon
- **Auteur** : session principale
- **Date** : 2026-11-29
- **ADR liés** : 0009 (cible navigateurs, CDK par défaut), 0010 (options groupées), 0011 (mouvement)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « J'aimerais rajouter un peu comme des tuiles superposables (à la notification d'iOS) déroulantes, et en fonction de la place disponible la dernière, s'il y a des tuiles en dessous, se superpose. Ça sera une card stack, et de plus list editor devrait être un sortable list et ne plus avoir de flèche pour monter ou descendre mais utiliser le drag pour déplacer, c'est plus intuitif. De plus plus besoin du badge désactivé car si le bouton actif n'est pas à vrai alors il est désactivé. »
- **Besoin en trois phrases** :
  1. Le bloc « À traiter » du tableau de bord du gestionnaire (copro-ticket) a la place pour 3 tuiles ; au-delà, les tuiles s'empilent sous la 3e et défilent comme un carrousel vertical.
  2. L'éditeur de liste du Paramétrage se réordonne en faisant glisser une ligne, sans flèches.
  3. Son badge « Désactivé » disparaît, l'interrupteur montrant déjà l'état.
- **Décisions prises pendant le cadrage** (utilisateur, 2026-11-29) :
  - jalon J1b ouvert « maintenant », avant J2 ;
  - usage de la pile : bloc « À traiter » (« il y a la place pour 3 lignes mais s'il y en a plus ça va s'empiler sur la 3e ligne ») ;
  - mécanique : ni A, ni B, ni C ; « il faut pousser ceux du haut et défiler comme un carrousel mais vers le haut » : direction D (`docs/design/explorations/2026-12-pile-de-cartes/d-carrousel-vertical.html`) ;
  - hauteur du bloc fixe ;
  - pas de glisser à la souris pour la pile (molette, doigt, clavier) ;
  - liste triable : poignée, et au clavier Espace saisit, les flèches déplacent, Espace pose ;
  - vérification entièrement automatique, et on teste le fonctionnement, pas les pixels (règles du 2026-11-29).
- **Taille** : Fonctionnalité
- **Jalon** : J1b du plan de copro-ticket ; **laissé à un autre jalon** : les tuiles de tranche 2 du tableau de bord (« Non lues », « Sans réponse au-delà du délai cible »), jalon J3.
- **Angles ouverts** :
  - [x] Architecture : nouveau composant du kit, et changement de contrat de `lc-list-editor` (sortie `move`).
  - [x] Écran : nouveau comportement visible dans deux écrans.
  - [ ] Sécurité et données : fermé ; aucune donnée, aucun droit ni aucune entrée nouvelle, l'ordre et l'état restent écrits par l'application comme aujourd'hui.

## 1. Contexte et problème
- Le bloc « À traiter » montre aujourd'hui 2 tuiles et en aura 4 en tranche 2. La place est prévue pour 3 : sans pile, le bloc grandit et décale la page.
- `lc-list-editor` réordonne par deux boutons « monter » et « descendre » par ligne, et affiche un badge « Désactivé » à côté d'un interrupteur qui dit déjà la même chose. copro-ticket masque en plus certains boutons par une surcharge `::ng-deep` pour garder « Autre » en dernier.

## 2. Objectifs
- **O1** : une pile de cartes du kit (`lc-card-stack`) qui montre un nombre fixe de rangées et empile les suivantes, façon notifications iOS, avec un carrousel vertical au défilement.
- **O2** : le bloc « À traiter » de copro-ticket l'utilise, à hauteur fixe.
- **O3** : `lc-list-editor` se réordonne par glisser-déposer, sans flèches, et au clavier.
- **O4** : plus de badge « Désactivé » dans `lc-list-editor`.
- **O5** : copro-ticket n'a plus de surcharge `::ng-deep` dans le Paramétrage pour garder « Autre » en dernier.

## 3. Hors périmètre (non-objectifs)
- Glisser la pile à la souris (décision du 2026-11-29).
- Pile qui boucle (la dernière carte revenant devant la première).
- Les tuiles de tranche 2 du tableau de bord (jalon J3) : la pile est en place, mais avec 2 tuiles elle reste à plat.
- Glisser-déposer entre deux listes, ou d'une liste vers ailleurs.
- Tests visuels par captures (plus tard).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : la gestionnaire et la responsable du cabinet (tableau de bord), la responsable (Paramétrage).

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Gestionnaire | Avec 4 tuiles ou plus, fait défiler le bloc « À traiter » | Les tuiles montent d'une rangée, la tuile du haut sort, la suivante sort de la pile |
| Gestionnaire | Touche une tuile | La file s'ouvre avec le filtre de la tuile, comme aujourd'hui |
| Gestionnaire au clavier | Tab puis flèches dans la pile | Les flèches avancent ou reculent d'une rangée ; Tab ne passe que par les tuiles visibles |
| Responsable | Fait glisser une ligne d'une liste du Paramétrage | La ligne prend sa nouvelle place, l'ordre est enregistré |
| Responsable au clavier | Espace sur la poignée, flèches, Espace | Même résultat, annoncé au lecteur d'écran |

## 5. Solution proposée

### 5.1 `lc-card-stack` (point d'entrée `layout`)
- **Usage** : `<lc-card-stack [rows]="3" [ariaLabel]="…">` qui projette ses cartes, chacune marquée `lcCardStackItem` (directive), dans l'ordre.
- **Repos** : les `rows` premières cartes sont posées en rangées ; s'il y en a plus, les suivantes forment une pile sous la dernière rangée, dont 2 bords au plus sont visibles.
- **Hauteur fixe** : le composant garde la hauteur de ses rangées au repos. Elle ne change pas quand une carte plus haute (la tuile pleine) sort par le haut.
- **Carrousel** :
  - molette ou doigt vers le haut : toute la liste monte d'une rangée en suivant le geste, puis s'aligne sur une rangée ; la carte du haut sort en s'effaçant ; la suivante quitte la pile pour la dernière rangée ;
  - vers le bas : l'inverse ;
  - pas de boucle ; au bout, dans un sens ou dans l'autre, le geste est rendu à la page, qui défile ;
  - un geste horizontal est toujours rendu à la page.
- **Clavier** : flèches bas et haut sur une carte, avancer ou reculer d'une rangée en gardant le focus sur une carte visible ; Tab ne parcourt que les cartes visibles (les autres sont `inert`).
- **Accessibilité** : `role="group"`, `aria-roledescription` et le nom venus de `LC_LABELS` (« pile de cartes », anglais fourni) ; une région de lecture annonce la position (« Carte 2 sur 5, 2 autres dessous »).
- **Peu de cartes** : `rows` cartes ou moins, la pile est à plat : ni pile, ni carrousel, ni annonce.
- **Mouvement réduit** : pas de suivi du doigt ni de glissement ; le changement de rangée est immédiat.
- **Jetons** : `--lc-card-stack-gap`, `-peek` (bord visible d'une carte empilée), `-scale` (réduction par niveau de la pile), avec repli sur `sys` ; durées et courbes du système de mouvement (ADR 0011).
- **Sorties** : `positionChange` (index de la première carte visible).

### 5.2 `lc-list-editor` (point d'entrée `forms`)
- **Glisser-déposer** : une poignée ⠿ par ligne (CDK `DragDrop`, ADR 0009), seule zone de saisie du glisser ; au doigt et à la souris.
- **Clavier** :
  - Espace ou Entrée sur la poignée saisit la ligne ;
  - flèches haut et bas la déplacent, Échap annule, Espace ou Entrée la pose ;
  - chaque étape est annoncée (libellés `LC_LABELS`).
- **Contrat** :
  - `move` émet `{ id, index }`, le nouvel index dans la liste, au lieu de `{ id, direction }` ; `LcListEditorDirection` disparaît (aucune rétrocompatibilité, règle du 2026-11-21) ;
  - `LcListEditorItem` gagne `pinned?: boolean` : une ligne épinglée n'a pas de poignée, ne bouge pas, et aucune ligne ne peut passer de l'autre côté d'elle ;
  - les boutons « monter » et « descendre » disparaissent.
- **État** : le badge « Désactivé » disparaît ; l'interrupteur porte l'état. Le badge des lignes protégées (`locked`) reste.
- `locked` (ni renommable ni désactivable) reste réordonnable, comme aujourd'hui.

### 5.3 copro-ticket
- **Tableau de bord** (`staff-home-page`) : les tuiles du bloc « À traiter » sont placées dans `lc-card-stack [rows]="3"`. En tranche 1, avec 2 tuiles, rien ne change à l'écran.
- **Paramétrage** (`settings-lists`) :
  - « Autre » est `pinned` ;
  - les deux surcharges `::ng-deep` disparaissent ;
  - `move` traite l'index (le port et l'API reçoivent l'ordre complet comme aujourd'hui, à vérifier en T4).

### 5.4 Interface
Direction choisie par l'utilisateur : **D**, `docs/design/explorations/2026-12-pile-de-cartes/d-carrousel-vertical.html`, avec la hauteur fixe. Les directions A, B et C sont dans le même dossier. L'éditeur de liste n'a pas de maquette : comportement décrit en §5.2.

## 6. Cas limites et gestion des erreurs
- Cartes ajoutées ou retirées pendant que la pile est avancée : la position est ramenée dans les bornes, et la pile revient à plat si les cartes sont `rows` ou moins.
- Geste interrompu (`touchcancel`) : la liste revient à sa rangée.
- Focus sur une carte qui sort : il passe à la première carte visible.
- Liste triable occupée (`busy`) ou désactivée : poignées inactives.
- Glisser lâché hors de la liste, ou au même endroit : aucun `move`.
- Une seule ligne mobile : poignée sans effet, aucun `move`.

## 7. Sécurité, performance, observabilité
- **Sécurité et données** : angle fermé (§0).
- **Performance** : le suivi du doigt ne déplace que des transformations (`transform`, `opacity`), sans recalcul de mise en page à chaque image.
- **Observabilité** : sans objet (composants d'interface).

## 8. Alternatives envisagées
- Directions A (seule la 3e place tourne), B (la pile se déroule), C (carrousel horizontal) : écartées par l'utilisateur au profit de D.
- Garder les flèches à côté du glisser : écarté par l'utilisateur. Le clavier passe par la poignée, ce qui respecte WCAG 2.1.1 ; l'alternative au geste de glisser (WCAG 2.5.7) passe aussi par la poignée au clavier.
- Écrire le glisser à la main plutôt que par le CDK : écarté (ADR 0009, CDK par défaut).

## 9. Plan de test
Tout est automatique, et rien ne mesure de pixels (règles du 2026-11-29).
- **Kit, Vitest** :
  - `lc-card-stack` : à plat avec `rows` cartes ou moins ; position après molette, après doigt (évènements tactiles simulés) et après clavier ; bornes où le geste est rendu à la page (pas de `preventDefault`) ; cartes cachées `inert` ; annonce ; mouvement réduit ; cartes ajoutées ou retirées ;
  - `lc-list-editor` : déplacement au clavier, qui émet `{ id, index }` ; dépôt du CDK, qui émet `{ id, index }` ; ligne `pinned` sans poignée et infranchissable ; plus de flèches ni de badge « Désactivé » ; `busy` et `disabled`.
- **copro-ticket** :
  - test unitaire de la page : les tuiles d'action sont dans `lc-card-stack` ;
  - test du Paramétrage : « Autre » est `pinned`, l'index est traduit dans l'ordre envoyé à l'API ;
  - les parcours existants du Paramétrage et du tableau de bord passent, adaptés au glisser s'ils utilisaient les flèches.

## 10. Critères d'acceptation
- [ ] CA-1 (O1) : avec `rows` cartes ou moins, `lc-card-stack` les pose à plat, sans pile, sans carrousel ni annonce.
- [ ] CA-2 (O1) : avec plus de `rows` cartes, un défilement vers le haut (molette ou doigt) avance d'une rangée, et vers le bas recule d'une rangée ; au bout, le geste n'est pas retenu (`defaultPrevented` faux) et aucune position ne change.
- [ ] CA-3 (O1) : flèches bas et haut sur une carte : avance ou recul d'une rangée, focus sur une carte visible ; les cartes hors des rangées visibles sont `inert`.
- [ ] CA-4 (O1) : la pile a `role="group"`, une `aria-roledescription` et un nom tirés de `LC_LABELS` ; chaque changement de position est annoncé dans une région de lecture.
- [ ] CA-5 (O1) : mouvement réduit : aucune animation n'est créée, la position change quand même.
- [ ] CA-6 (O1) : cartes ajoutées ou retirées : la position reste dans les bornes ; à `rows` cartes ou moins, la pile revient à plat.
- [ ] CA-7 (O2) : dans copro-ticket, les tuiles du bloc « À traiter » sont dans `lc-card-stack` avec `rows` = 3.
- [ ] CA-8 (O3) : `lc-list-editor` n'a plus de boutons « monter » ni « descendre » ; chaque ligne mobile a une poignée.
- [ ] CA-9 (O3) : au clavier, sur la poignée : Espace saisit, flèche bas déplace, Espace pose → `move` émet `{ id, index }` avec le nouvel index ; Échap annule sans `move`.
- [ ] CA-10 (O3) : un dépôt du CDK à un nouvel index émet `move` `{ id, index }` ; au même index, rien.
- [ ] CA-11 (O3) : une ligne `pinned` n'a pas de poignée, et aucun déplacement ne la franchit.
- [ ] CA-12 (O4) : aucune ligne n'affiche de badge « Désactivé » ; le badge d'une ligne `locked` reste.
- [ ] CA-13 (O5) : dans copro-ticket, « Autre » est `pinned`, le Paramétrage ne contient plus de `::ng-deep`, et l'ordre envoyé à l'API suit l'index reçu.
- [ ] CA-14 (tout) : `npm run qa` du kit (hors échecs déjà connus, tâche à part) et `scripts/check.sh` de copro-ticket complets et verts.

## 11. Découpage en tâches
- [ ] T1 (kit, `lc-card-stack`) : composant, directive `lcCardStackItem`, jetons, libellés, stories (dont une « 5 cartes » et une « 3 cartes »), tests unitaires (S à M, CA-1 à CA-6).
- [ ] T2 (kit, `lc-list-editor`) : poignée et CDK, déplacement au clavier, contrat `move`, `pinned`, retrait des flèches et du badge « Désactivé », stories et tests mis à jour (M, CA-8 à CA-12).
- [ ] T3 (kit) : catalogue régénéré, `npm run qa`, fusion sur main du kit (S, CA-14 en partie).
- [ ] T4 (copro-ticket) : `deps:refresh` ; pile dans le bloc « À traiter » ; « Autre » épinglé, surcharges retirées, traduction de l'index ; tests ; `scripts/check.sh` (S, CA-7, CA-13, CA-14).

## 12. Risques et questions ouvertes
- **Choix par défaut à confirmer** : nom `lc-card-stack`, entrée `rows`, sortie `positionChange` ; annonce de position ; Entrée en plus d'Espace pour saisir et poser.
- **Risques** :
  - le défilement au doigt dans une page qui défile aussi : la règle « au bout, la page reprend » est prouvée en Chromium simulé, pas sur un vrai iPhone ;
  - le CDK `DragDrop` n'a pas de clavier natif : le déplacement au clavier est écrit par le kit.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|

# Spec : pile de cartes et liste triable

- **Statut** : Implémentée le 2026-11-29 (kit : main `40a8698` ; copro-ticket : PR #13)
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
  - mécanique : ni A, ni B, ni C ; « il faut pousser ceux du haut et défiler comme un carrousel mais vers le haut » : direction D (`docs/design/explorations/2026-12-pile-de-cartes/d-carrousel-vertical.html` (supprimé le 2026-12-03, voir l'historique git)) ;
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
- Tests visuels par captures (retiré du plan par l'utilisateur le 2026-12-03).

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
- **Usage** : `<lc-card-stack [rows]="3" [ariaLabel]="…" [(position)]="…">` qui projette ses cartes, chacune marquée `lcCardStackItem` (directive, lue par `contentChildren`, réactive aux `@for`), dans l'ordre. `position = model(0)` : index de la première carte visible ; il donne la sortie `positionChange` et permet de remettre la pile en haut.
- **Repos** : les `rows` premières cartes sont posées en rangées ; s'il y en a plus, les suivantes forment une pile sous la dernière rangée, dont 2 bords au plus sont visibles.
- **Hauteur fixe** : le composant garde la hauteur de ses `rows` premières cartes au repos (fonction pure `restBlockSize(hauteurs, rows, écart)`, écrite sur l'hôte en `--lc-card-stack-block-size` par un `ResizeObserver` des seules cartes du repos). Elle ne change ni avec la position ni quand une carte plus haute que les autres (la tuile pleine « À qualifier ») sort par le haut.
- **Carrousel** :
  - molette ou doigt vers le haut : toute la liste monte d'une rangée en suivant le geste, puis s'aligne sur une rangée ; la carte du haut sort en s'effaçant ; la suivante quitte la pile pour la dernière rangée ;
  - vers le bas : l'inverse ;
  - pas de boucle ; au bout, dans un sens ou dans l'autre, le geste est rendu à la page, qui défile ; la décision se prend au premier `touchmove` (un défilement commencé n'est plus annulable), écouteurs `touchmove` et `wheel` non passifs, `touch-action` reste `auto` ;
  - un geste horizontal est toujours rendu à la page.
- **Clavier** : flèches bas et haut sur une carte, avancer ou reculer d'une rangée en gardant le focus sur une carte visible ; Tab ne parcourt que les cartes visibles (les autres sont `inert`).
- **Accessibilité** : `role="group"`, `aria-roledescription` et le nom venus de `LC_LABELS` (« pile de cartes », anglais fourni) ; une région de lecture annonce la position, comme dans la maquette D (« Tuiles 2 à 4 sur 5 »).
- **Peu de cartes** : `rows` cartes ou moins, la pile est à plat : ni pile, ni carrousel, ni annonce.
- **Mouvement réduit** : pas de suivi du doigt ni de glissement ; le changement de rangée est immédiat.
- **Jetons** : `--lc-card-stack-gap`, `-peek` (bord visible d'une carte empilée), `-scale` (réduction par niveau de la pile), avec repli sur `sys` ; durées et courbes du système de mouvement (ADR 0011).
- **Mouvement (ADR 0011)** : `lc-card-stack` est propriétaire de `transform` et `opacity` de ses cartes. Les cartes d'une pile n'ont pas `lcReveal` ; la pile porte `lcReveal` sur son hôte par `hostDirectives` (précédent T10b de l'ADR 0011) et compte pour un seul rang dans le `lcStagger` de la page (à vérifier dans `stagger.ts` en T1). Précision datée à ajouter à l'ADR 0011.
- **Bords visibles** : 2 au plus, comme dans la maquette D.

### 5.2 `lc-list-editor` (point d'entrée `forms`)
- **Glisser-déposer** : une poignée ⠿ par ligne (CDK `DragDrop`, ADR 0009, premier usage de `@angular/cdk/drag-drop` dans le kit), seule zone de saisie du glisser ; au doigt et à la souris. La poignée est un `<button>` (`cdkDragHandle`) ; `cdkDragDisabled` si `busy`, `disabled` ou `pinned`. Le CDK possède `transform` pendant le geste : `lcFlip` est coupé pendant un glisser.
- **Clavier** :
  - Espace sur la poignée saisit la ligne ;
  - flèches haut et bas la déplacent, Échap annule, Espace la pose ;
  - Alt + flèche, qui existe déjà depuis n'importe quel contrôle de la ligne, reste (déplacement d'un cran, posé tout de suite) ;
  - chaque étape est annoncée (libellés `LC_LABELS`).
- **Contrat** :
  - `move` émet `{ id, index }` au lieu de `{ id, direction }`, **seulement à la pose** ; `index` est la position dans `items` tel que fourni (ligne épinglée comprise) ; `LcListEditorDirection` disparaît de l'API, de `forms/src/public-api.ts`, des stories et de `CATALOGUE.md` (aucune rétrocompatibilité, règle du 2026-11-21) ;
  - ordre local : le composant tient un ordre d'aperçu (`linkedSignal` sur `items`) pendant le geste et après le dépôt, jusqu'au prochain `items()` ; si l'application refuse, elle republie `items` inchangé ;
  - `LcListEditorItem` gagne `pinned?: boolean`, réservé à une ligne en **fin de liste** (le cas « Autre ») : sans poignée, elle reste dernière (`cdkDropListSortPredicate` refuse toute place après elle) ; `locked` n'implique pas `pinned` ;
  - les boutons « monter » et « descendre » disparaissent.
- **État** : le badge « Désactivé » disparaît ; l'interrupteur porte l'état. Le badge des lignes protégées (`locked`) reste.
- `locked` (ni renommable ni désactivable) reste réordonnable, comme aujourd'hui.

### 5.3 copro-ticket
- **Tableau de bord** (`staff-home-page`) : les tuiles du bloc « À traiter » sont placées dans `lc-card-stack [rows]="3"`. En tranche 1, avec 2 tuiles, rien ne change à l'écran.
- **Paramétrage** (`settings-lists`) :
  - « Autre » est `pinned` ;
  - les deux surcharges `::ng-deep` disparaissent ;
  - « Autre » est `locked` et `pinned` ; `move()` devient `moveItemInArray(editable(), from, event.index)` : l'index complet égale celui de `editable()` puisque « Autre » est dernière ; l'API reçoit l'ordre complet comme aujourd'hui.

### 5.4 Interface
Direction choisie par l'utilisateur : **D**, `docs/design/explorations/2026-12-pile-de-cartes/d-carrousel-vertical.html` (supprimé le 2026-12-03, voir l'historique git), avec la hauteur fixe. Les directions A, B et C sont dans le même dossier. L'éditeur de liste n'a pas de maquette : comportement décrit en §5.2.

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
- Défilement natif à ancrage (`overflow-y: auto`, `scroll-snap-type: y mandatory`) : écarté, l'effet de pile (cartes sous la dernière rangée) demanderait une animation liée au défilement, postérieure à Baseline 2024 (ADR 0009).

## 9. Plan de test
Tout est automatique, et rien ne mesure de pixels (règles du 2026-11-29).
- **Kit, Vitest** :
  - `lc-card-stack` : à plat avec `rows` cartes ou moins ; position après molette, après doigt (évènements tactiles simulés) et après clavier ; bornes où le geste est rendu à la page (pas de `preventDefault`) ; cartes cachées `inert` ; annonce ; mouvement réduit ; cartes ajoutées ou retirées ;
  - `lc-list-editor` : déplacement au clavier, qui émet `{ id, index }` ; dépôt du CDK, qui émet `{ id, index }` ; ligne `pinned` sans poignée et infranchissable ; plus de flèches ni de badge « Désactivé » ; `busy` et `disabled`.
- **Kit, navigateur réel** (Chromium, tactile émulé, suite existante la plus proche) : le doigt avance et recule la pile, et au bout la page défile ; un glisser réel par la poignée réordonne une liste.
- **Tests statiques** : `layout` n'importe aucun autre point d'entrée secondaire ; `LcListEditorDirection` absent du dépôt ; une carte de pile n'a pas `lcReveal`.
- **copro-ticket** :
  - test unitaire de la page : les tuiles d'action sont dans `lc-card-stack` ;
  - test du Paramétrage : « Autre » est `pinned`, l'index est traduit dans l'ordre envoyé à l'API ;
  - les parcours existants du Paramétrage et du tableau de bord passent, adaptés au glisser s'ils utilisaient les flèches.

## 10. Critères d'acceptation
- [x] CA-1 (O1) : avec `rows` cartes ou moins, `lc-card-stack` les pose à plat, sans pile, sans carrousel ni annonce.
- [x] CA-2 (O1) : avec plus de `rows` cartes, un défilement vers le haut (molette ou doigt) avance d'une rangée, et vers le bas recule d'une rangée ; au bout, le geste n'est pas retenu (`defaultPrevented` faux) et aucune position ne change.
- [x] CA-3 (O1) : flèches bas et haut sur une carte : avance ou recul d'une rangée, focus sur une carte visible ; les cartes hors des rangées visibles sont `inert`.
- [x] CA-4 (O1) : la pile a `role="group"`, une `aria-roledescription` et un nom tirés de `LC_LABELS` ; chaque changement de position est annoncé dans une région de lecture.
- [x] CA-5 (O1) : mouvement réduit : aucune animation n'est créée et le geste ne déplace rien pendant qu'il dure ; la position change quand même à la fin du geste.
- [x] CA-6 (O1) : cartes ajoutées ou retirées : la position reste dans les bornes ; à `rows` cartes ou moins, la pile revient à plat.
- [x] CA-6b (O1) : un geste interrompu (`touchcancel`) laisse la position inchangée ; un geste horizontal est rendu à la page ; si la carte qui a le focus sort, le focus passe à la première carte visible.
- [x] CA-6c (O1, O2) : la hauteur de la pile se calcule sur les seules cartes du repos (`restBlockSize`, testée sur des nombres) et ne change pas après un changement de position (`ResizeObserver` simulé) ; aucune mesure de pixels.
- [x] CA-6d (O1) : dans la pile, une carte reste un lien : son activation suit son `href` (la file filtrée, dans copro-ticket).
- [x] CA-7 (O2) : dans copro-ticket, les tuiles du bloc « À traiter » sont dans `lc-card-stack` avec `rows` = 3.
- [x] CA-8 (O3) : `lc-list-editor` n'a plus de boutons « monter » ni « descendre » ; chaque ligne mobile a une poignée.
- [x] CA-9 (O3) : au clavier, sur la poignée : Espace saisit, flèches haut et bas déplacent sans émettre, Espace pose → un seul `move` `{ id, index }` ; Échap annule sans `move` ; chaque étape est annoncée ; Alt + flèche déplace d'un cran et émet tout de suite.
- [x] CA-10 (O3) : un dépôt du CDK à un nouvel index émet `move` `{ id, index }` et l'ordre local suit jusqu'au prochain `items()` ; au même index ou hors de la liste, rien ; poignées inactives si `busy` ou `disabled` ; une ligne `locked` reste réordonnable.
- [x] CA-11 (O3) : une ligne `pinned` n'a pas de poignée, et aucun déplacement ne la franchit.
- [x] CA-12 (O4) : aucune ligne n'affiche de badge « Désactivé » ; le badge d'une ligne `locked` reste.
- [x] CA-13 (O5) : dans copro-ticket, « Autre » est `pinned`, le Paramétrage ne contient plus de `::ng-deep`, et l'ordre envoyé à l'API suit l'index reçu (cas écrits à la main : première ligne vers la 3e place, dernière ligne mobile vers la 1re).
- [x] CA-14 (tout) : `npm run catalogue:check` et `npm run qa` du kit verts, hors échecs connus listés dans la tâche #36 du jalon J2 (`axe-autres` : curseur désactivé et theme-builder ; `motion` CA-31 de `layout-app-shell--animation`) ; `scripts/check.sh` de copro-ticket complet et vert.

## 11. Découpage en tâches
- [x] T1 (kit, `lc-card-stack`) : composant, directive `lcCardStackItem`, jetons, libellés, stories (dont une « 5 cartes » et une « 3 cartes »), tests unitaires (S à M, CA-1 à CA-6).
- [x] T2 (kit, `lc-list-editor`) : poignée et CDK, déplacement au clavier, contrat `move`, `pinned`, retrait des flèches et du badge « Désactivé », stories et tests mis à jour (M, CA-8 à CA-12).
- [x] T3 (kit) : catalogue régénéré, `npm run qa`, fusion sur main du kit (S, CA-14 en partie).
- [x] T4 (copro-ticket) : `deps:refresh` ; pile dans le bloc « À traiter » ; « Autre » épinglé, surcharges retirées, traduction de l'index ; tests ; `scripts/check.sh` (S, CA-7, CA-13, CA-14).

## 12. Risques et questions ouvertes
- **Choix par défaut, tranchés par la session principale à la relecture (à contester à la validation)** : nom `lc-card-stack` et `lc-list-editor` gardé ; `rows`, `position = model(0)` ; annonce de la maquette D ; Espace seul pour saisir et poser, Alt + flèche gardé ; `pinned` réservé à la fin de liste ; pas d'essai du défilement natif.
- **Risques** :
  - le défilement au doigt dans une page qui défile aussi : la règle « au bout, la page reprend » est prouvée en Chromium simulé, pas sur un vrai iPhone ;
  - le CDK `DragDrop` n'a pas de clavier natif : le déplacement au clavier est écrit par le kit.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-11-29 | `cadreur` | spec | Écarts, intégrés | Annonce de la maquette, Espace seul, `positionChange` remplacé par `position = model(0)`, `pinned` en fin de liste, CA de hauteur fixe, de lien, de geste interrompu ; liste des échecs connus nommée dans CA-14. |
| 2026-11-29 | `qa-engineer` | plan de test | Constats intégrés | CA-6b à CA-6d, CA-9 et CA-10 complétés ; suite navigateur pour le geste réel ; tests à réécrire : `list-editor.component.spec.ts` (kit), `settings-lists.component.spec.ts` (copro-ticket) ; l'e2e du Paramétrage ne change pas. |
| 2026-11-29 | `architect` | conception | Réserves, intégrées | Propriétaire de `transform` et `opacity` (pile, CDK) et précision de l'ADR 0011 ; ordre local et `move` à la pose ; index dans `items` ; `restBlockSize` ; décision au premier `touchmove` ; défilement natif écarté au §8 ; tests statiques. |
| 2026-11-29 | `code-reviewer` | T1, T2, T4 | Approuvé, réserves traitées (T1, T2) | T1 : clic avalé après un glisser (l'écouteur de capture n'écoutait pas), molette d'une rangée par rafale, constante morte retirée. T2 : icône `grip-vertical` ajoutée au kit, `dragging` remis à faux au dépôt, Alt + flèche en pleine saisie pose la ligne. T4 : `republished` peut-être redondant, garde de `findIndex`, laissés pour plus tard. |

**Écarts constatés à l'implémentation** (2026-11-29) :
- `lc-card-stack` porte `lcReveal` par `hostDirectives` comme `lc-card` : déclaré dans `HOST_ENTERS` de `tools/qa/motion-reveal.static.test.mjs`.
- CA-5 en Vitest : jsdom n'a pas `getAnimations` ; le test espionne `Element.prototype.animate`. Les animations CSS réelles ne sont vérifiées qu'en navigateur (suite `card-stack-sortable`).
- `lc-list-editor` : refuser un `move` demande de republier une **copie** de `items` (la même référence ne réinitialise pas l'ordre local).
- CA-14 : `npm run qa` après fusion, seuls échecs préexistants (`axe-autres` contrastes, `motion` `layout-app-shell--animation`, `perf` `lc-tree-table` et `unit` CA-T15 sous charge) ; un premier `ng test` sur main fusionnée a eu 4 échecs non reproduits au second passage (2 800 tests verts).
- Le glisser réel n'est prouvé qu'en Chromium (souris, doigt émulé), pas sur un vrai iPhone.

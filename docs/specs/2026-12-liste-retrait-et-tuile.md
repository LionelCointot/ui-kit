# Spec : `lc-list-editor`, retrait en option et déplacement par la tuile entière

- **Statut** : v3 (2026-12-03), glisser depuis l'espace vide de la tuile ajouté après essai à 390 px ; lot 3 de `2026-12-reste-a-faire-du-kit.md`, sujet 6 de `2026-12-lot-saisie-en-tableau-cadrage.md`.
- **Auteur** : session principale
- **ADR liés** : 0009 (CDK par défaut), 0010 (options), 0011 (mouvement).
- **Specs liées** : `2026-12-pile-et-liste-triable.md` (le glisser par la poignée et le clavier actuels).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03, après la page « Questions en images » : `lc-list-editor` actuel et maquette avec corbeille) : « Alors oui, par contre, il faudrait rajouter cette fonctionnalité de retrait pour la liste. Par contre, pour le déplacement, il faudrait faire un peu comme ce que fait Kendo. C'est des sortable lists. Et donc, c'est beaucoup mieux. Car là, on est obligé de cliquer sur les petits points pour déplacer, alors qu'en fait, on aimerait déplacer toute la tuile n'importe où. »
- Puis, à « au doigt sur téléphone : la tuile se déplace dès qu'on pose le doigt, ou après un appui court d'environ un tiers de seconde ? » : **« Après un appui court »**.
- **Décisions déjà écrites** (`2026-12-reste-a-faire-du-kit.md` §3) : retrait éteint par défaut, refus expliqué par ligne (sur le modèle de `locked` / `lockedReason`) ; à la souris, départ immédiat ; au doigt, appui court puis déplacement, le glisser sans attendre fait défiler ; le délai est un réglage ; clavier actuel gardé (Espace puis flèches, Alt + flèche).
- **Référence Kendo UI** (paquet `@progress/kendo-angular-sortable` 27.0.0, lu dans la session) : l'élément entier se déplace ; un appui sur un élément interactif (lien, champ, bouton) ne lance pas le déplacement.
- **Constat** : retrait absent (« pas de suppression », JSDoc ligne 107) ; le glisser part seulement de la poignée (`cdkDragHandle` sur le bouton `grip-vertical`, ligne ~188).
- **Taille** : fonctionnalité (petite). **Angles** : architecture (contrat du composant), écran (corbeille, geste). Sécurité : sans objet.

## 1. Solution
### 1.1 Retrait
- **Entrée** `removable = input(false, booleanAttribute)` : une corbeille (`trash-2`, bouton à icône seule comme les autres commandes de ligne) en fin de ligne, après l'interrupteur.
- **Sortie** `remove = output<LcListEditorRemove>()`, `{ id }`. L'application garde la vérité : elle retire l'élément de `items` (ou ne fait rien, si elle refuse). Le kit ne demande pas de confirmation (l'application peut en ajouter une).
- **Refus par ligne** : `LcListEditorItem.removeRefusedReason?: string`. Présent : la corbeille est inerte (`aria-disabled="true"`, garde le focus, comme les autres commandes bloquées) et la raison s'affiche sous le libellé, reliée par `aria-describedby`. Une ligne `locked` n'a pas de corbeille (elle est protégée) ; une ligne `busy` ou la liste `busy` / `disabled` : corbeille inerte.
- **Après le retrait** : au clic, le composant retient la ligne, la suivante et la précédente (`Pending` de genre `remove`). Quand `items` ne contient plus l'élément : focus sur la corbeille de la ligne suivante qui en a une (une ligne `locked` n'en a pas), sinon de la précédente qui en a une, sinon sur le champ d'ajout ; annonce « « libellé » retiré ». Si l'application republie `items` sans retirer l'élément, rien ne bouge et l'attente est effacée (comme pour `toggle`). Une saisie au clavier (`grab`) de la ligne retirée est annulée.
- **Ligne en cours de renommage** (décision de la session, recommandée par `architect`) : sa corbeille reste active ; le retrait vide le renommage en cours (`editing`, `editError`).
- Libellés nouveaux (`LC_LABELS`, français et anglais) : `listEditorRemove(label)` (« Retirer « … » »), `listEditorRemoved(label)` (« « … » retiré »).
- Sortie de ligne animée par le mécanisme actuel de la liste (`lcFlip`) ; rien sous mouvement réduit.
- JSDoc de tête : « pas de suppression » remplacé.

### 1.2 Déplacement par la tuile entière
- Le glisser part de **toute la tuile, sauf les commandes elles-mêmes** (v3) : libellé, détail, raison, erreur, marges de la tuile, **et l'espace vide entre les commandes et à côté d'elles**. Un appui sur une commande (bouton, interrupteur, champ de renommage) garde son effet et ne déplace rien. La poignée `grip-vertical` reste : repère visuel et commande clavier (Espace pour saisir), et on peut aussi glisser par elle.
- **Souris et stylet** : départ immédiat (seuil de mouvement actuel du CDK).
- **Doigt** : départ après un appui court, entrée `touchDragDelay` (millisecondes, défaut 300) ; un glisser commencé avant la fin du délai fait défiler la page et ne déplace rien. Pendant l'appui, aucun texte n'est sélectionné et le menu contextuel du système ne s'ouvre pas.
- Curseur `grab` sur la zone qui glisse à pointeur fin, `grabbing` pendant le glisser ; une ligne au glisser inerte (`pinned`, `busy`, liste `disabled` ou `busy`, **ligne en cours de renommage**, ajoutée à `dragDisabled`) garde le curseur par défaut.
- Clavier, annonces, `move` émis à la pose seulement, lignes `pinned` : inchangés.
- **Mécanisme** (vérifié par `architect` dans le CDK 22.2.6, `drag-drop.mjs`) : le CDK n'a pas de filtre des descendants interactifs, mais admet plusieurs poignées. `cdkDragHandle` est posé sur `.lc-list-editor__main` en plus de la poignée ; `__main` occupe toute la place libre de la tuile (`flex: 1`, `align-self: stretch`, marges verticales de la ligne reportées dans `__main`) ; les commandes restent dans `__actions`, hors poignée. Écarté : `stopPropagation` sur les commandes (fragile, casse les écouteurs de clic extérieur). `[cdkDragStartDelay]="{ touch: touchDragDelay(), mouse: 0 }"` sur la ligne.
- **Mécanisme, v3** (constat de la session, 2026-12-03, à 390 px : la rangée des commandes prend plus de la moitié de la tuile, et un appui dans son espace vide, à droite de la corbeille, entre deux boutons ou dans la marge de la tuile, ne déplaçait rien) : la poignée de surface n'est plus `__main` mais **une couche `cdkDragHandle` qui couvre toute la tuile** (`div.lc-list-editor__grab`, `aria-hidden`, en position absolue sous le contenu) ; `__main` et `__actions` laissent passer le pointeur (`pointer-events: none`) et seules les commandes le reprennent (`pointer-events: auto` sur les boutons, l'interrupteur, le champ de renommage et ses boutons). Les règles de défilement au doigt, d'appui long et de curseur ci-dessous s'appliquent à cette couche. La couche n'existe pas sur une ligne au glisser inerte.
- **Défilement au doigt** : le CDK pose `touch-action: none` en style en ligne sur chaque poignée, ce qui empêcherait toujours de défiler depuis la tuile. Le CSS du composant pose `touch-action: pan-y !important` sur `__main` (une règle `!important` de feuille l'emporte sur un style en ligne non important) ; la poignée seule garde `none`. Une fois le glisser lancé (après l'appui immobile), le CDK annule `touchmove`. Si le doigt bouge de plus de 5 px avant le délai, le CDK abandonne et la page défile.
- **Appui long** : `user-select: none` est posé par le CDK sur les poignées ; `-webkit-touch-callout: none` sur `__main`, et le menu contextuel est annulé seulement pour un geste tactile.
- **`touchDragDelay`** : entrée à plat (ADR 0010, une seule entrée de cette fonction), défaut par la constante nommée et documentée `LC_LIST_EDITOR_TOUCH_DRAG_DELAY = 300` (seuil de geste au sens de l'ADR 0011 §6, pas un jeton de mouvement), inscrite dans la liste blanche du contrôle des valeurs en dur ; une valeur non finie ou négative revient à la constante.

### 1.3 Hors périmètre
- Glisser entre deux listes, gabarit d'emplacement, éléments désactivés au glisser autres que ceux d'aujourd'hui (options de Kendo non demandées).
- Confirmation du retrait, annulation (« Annuler » après retrait).
- **Limite connue** : le défilement au doigt sous iOS (WebKit) n'est pas prouvé ici ; seul Chromium l'est.

## 2. Critères d'acceptation
- [ ] **CA-1** : sans `removable`, aucune corbeille ; les tests existants passent sans changement (aucun affaibli).
- [ ] **CA-2** : avec `removable`, chaque ligne non `locked` a une corbeille nommée « Retirer « libellé » » ; un clic émet `remove` `{ id }` une fois ; les lignes `locked` n'en ont pas.
- [ ] **CA-3** : `removeRefusedReason` posé : la corbeille a `aria-disabled="true"`, garde le focus, n'émet rien au clic ni à Entrée ; la raison est affichée et reliée par `aria-describedby`.
- [ ] **CA-4** : après `remove`, l'application republie `items` sans l'élément : le focus est sur la corbeille de la ligne suivante ; pour la dernière ligne, de la précédente ; pour la seule ligne, le champ d'ajout ; une ligne `pinned` retirée suit la même règle ; l'annonce contient « retiré ». L'application republie `items` avec l'élément : le focus ne bouge pas.
- [ ] **CA-4c** : la ligne suivante est `locked` (sans corbeille) : le focus va à la corbeille de la ligne d'après ; s'il n'y en a aucune après, à celle de la précédente.
- [ ] **CA-4b** : retirer la ligne en cours de renommage : `remove` émis, le champ de renommage disparaît quand `items` est republié sans elle.
- [ ] **CA-5** : liste `disabled` ou `busy`, ou ligne `busy` : corbeille inerte.
- [ ] **CA-6** (navigateur, souris) : appuyer au milieu du libellé d'une ligne (`__main`), glisser de deux lignes vers le bas, lâcher : `move` émis une fois avec le bon index ; l'ordre affiché suit.
- [ ] **CA-6b** (navigateur, souris, à 390 px) : appuyer dans l'espace vide à droite de la dernière commande, puis entre deux commandes, puis dans la marge de la tuile (4 px du bord) : chaque fois le glisser part (`cdk-drag-preview` présent) ; le libellé d'une ligne reste lisible par `textContent` et un clic sur chaque commande garde son effet.
- [ ] **CA-7** (navigateur, souris) : appuyer sur l'interrupteur, le bouton de renommage, la corbeille ou le champ de renommage ouvert, puis bouger de plus que le seuil : aucun glisser (`cdk-drag-preview` absent), aucun `move`.
- [ ] **CA-8** (navigateur, toucher par CDP `Input.dispatchTouchEvent`, page qui défile, `touchDragDelay` réduit pour le test) : glisser vers le haut dès le contact sur `__main` : `scrollY` augmente, aucun `cdk-drag-preview` ; appui tenu plus que le délai puis glisser : aperçu présent, `move` émis à la pose.
- [ ] **CA-9** : `touchDragDelay` réglé à 500 donne `dragStartDelay.touch` = 500 sur le `cdkDrag` ; sans réglage, 300 ; `-1` ou `NaN` : 300.
- [ ] **CA-10** : clavier inchangé : Espace sur la poignée, flèche bas, Espace : `move` émis ; Alt + flèche depuis la corbeille déplace la ligne.
- [ ] **CA-11** (navigateur, pointeur fin) : curseur `grab` sur `__main` d'une ligne mobile ; curseur par défaut sur une ligne `pinned` et sur une ligne en renommage ; aucun glisser depuis une ligne en renommage.
- [ ] **CA-12** (navigateur) : axe sans violation sur la story, clair et sombre.
- [ ] **CA-13** : `npm run catalogue:check` passe ; libellés français et anglais présents ; story `name: 'Removable'` dans `Forms/List editor`.
- [x] **CA-14** (navigateur, 2026-12-04) : sur une ligne `pinned`, la place vide de la poignée a la largeur d'un bouton à 390 px et disparaît dès 768 px ; le dernier bouton reste aligné sur celui des autres lignes à 1 280 px (± 1 px).

## 3. Tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-13.
- [ ] **T1** (`senior-developer`) : retrait (entrée, sortie, refus, focus, annonce, libellés).
- [ ] **T2** (`senior-developer`) : glisser par la tuile, délai au toucher, curseurs, story, catalogue.

## 4. Relectures et écarts
- **v1, 2026-12-03, `architect`** : « tient avec corrections » ; portées en v2 : mécanisme par deux poignées (`__main` et grip) au lieu d'un filtre, `touch-action: pan-y !important` (sinon CA-8 échoue : le CDK pose `none` en ligne), appui long sans menu, constante nommée pour le délai et liste blanche, ligne en renommage exclue du glisser, focus après retrait par un `Pending` qui retient suivante et précédente, CA-8 par CDP, CA-9 unitaire. Question proposée à l'utilisateur (corbeille d'une ligne en renommage) : tranchée par la session dans le sens recommandé (elle retire et vide le renommage), point mineur et réversible.
- **Tests, 2026-12-03, `qa-engineer`** : la corbeille d'une suivante `locked` n'existe pas → règle précisée (CA-4c) ; le test existant qui compte les libellés `listEditor*` (`list-editor.component.spec.ts` ligne 785, 23) passe à 25 avec les deux libellés nouveaux, mise à jour faite par `qa-engineer` (pas un affaiblissement : le compte suit le contrat).
- **Code, 2026-12-03, `code-reviewer`** : APPROUVÉ (commit 9dfab82), deux corrections recommandées portées : marges de ligne rendues à l'identique pour une liste sans `removable` (mesuré avant et après à 1280 et 390 px, ± 0 px), menu contextuel et appui long gardés sur une ligne en renommage ou au glisser inerte. Décision du développeur acceptée : une ligne `pinned` non `locked` a une corbeille. Un test existant de qa précisé par le développeur (`list-editor.acceptance.spec.ts` ligne 38, sélecteur de la poignée), repris tel quel par `qa-engineer`.
- **Banc navigateur** : trois contrôles KO venaient du banc (aperçu du CDK encore présent après le dépôt ; arrivée dans la bande de défilement automatique), corrigés par `qa-engineer` sans changer les assertions. Vérifié par la session : 105 tests unitaires, suite `list-editor-tile` verte. Non vérifié : WebKit, iPhone réel (défilement au doigt), lecteur d'écran.
- **v3, 2026-12-03, session** : essai à 390 px après le code : aucun glisser depuis l'espace vide de la rangée des commandes ni depuis la marge de la tuile, alors que la demande dit « déplacer toute la tuile n'importe où ». Mécanisme changé pour une couche de saisie sous le contenu (section 1.2), CA-6b ajouté.
- **Code v3, 2026-12-03** : couche `div.lc-list-editor__grab` en place. Vérifié par la session : 107 tests unitaires, suite navigateur `list-editor-tile` verte (CA-6b compris), tests statiques, `catalogue:check` ; à 390 px, le libellé, l'espace à droite de la dernière commande et la marge de la tuile tombent tous sur la même couche (`touch-action: pan-y`), la ligne épinglée n'en a pas. Écart : le glisser **au doigt** n'est prouvé que depuis le libellé (CA-8) ; depuis l'espace vide, il est déduit (même couche), non rejoué. Le libellé ne reçoit plus le pointeur (ni sélection de texte à la souris, ni survol). Non vérifié : WebKit, iPhone réel, lecteur d'écran.

# ADR-0016 : Textes longs et alignement

- **Statut** : Acceptée
- **Date** : 2026-12-12
- **Spec** : `docs/specs/2026-12-textes-longs-et-alignement.md`

## Contexte
Dans les tuiles, cartes, listes, tableaux, pastilles, onglets et en-têtes, un texte trop long passe à la ligne et décale la rangée. L'utilisateur veut des rangées alignées : texte coupé avec « … », qui défile au survol ou tout seul (spec, fiche de cadrage). Il veut aussi que les composants s'en chargent, pas l'application. `lcTruncate` existait, sans aucun composant qui l'utilise, et ne défilait jamais au toucher. Un `lc-data-table` accepte jusqu'à 2000 lignes, plafond de l'ADR-0004.

## Options considérées
1. **Laisser l'application poser `lcTruncate`.** Rien à changer dans le kit ; mais chaque écran doit y penser. Rejetée.
2. **Passer à la ligne partout et aligner par une grille.** Rejetée par l'utilisateur : le texte à la ligne désorganise les tuiles.
3. **Une directive `lcTruncate` par cellule de tableau.** Un seul mécanisme partout ; mais à 2000 lignes, le tableau est 2,3 à 2,8 fois plus lent, et 1,3 à 1,5 fois même avec une directive vide (décision 10).
4. **La classe CSS seule dans les tableaux.** La moins chère, mais le texte ne défile pas et ne se lit plus en entier.
5. **Virtualiser `lc-data-table`.** Hors de ce lot : la virtualisation viendra avec `lc-data-grid` si une liste dépasse 2000 lignes (ADR-0004, décision 11).
6. **Un groupe par tableau** (`lcTruncateGroup`) et `lcTruncate` ailleurs. Retenue.

## Décision
- **Étiquettes coupées par défaut**, dans les composants : titres de carte, pastilles, onglets, en-têtes, cellules, libellés. Une ligne, « … ». La coupe se pose sur un `span` qui ne contient que le texte.
- **Paragraphes à la ligne** : descriptions, alertes, messages, textes d'étape, menus déroulants, boutons, étiquettes de champ. Une valeur longue voulue passe à la ligne par `wrap` (`lc-description-list`, colonne de `lc-data-table`).
- **Modèles de l'application** (`lcCell`, `lcCardTitle`, `lcDescriptionValue`) : à sa charge. Le composant donne un conteneur flex avec `min-width: 0` ; l'application pose `lcTruncate` sur son texte (la classe `lc-truncate` dans `lc-data-table`), la pastille garde `flex: none`.
- **Zone de déclenchement** : l'ancêtre le plus proche qui porte `data-lc-truncate-zone`, sinon le texte. Les composants la posent sur la carte cliquable, le bouton de repli, l'entrée de menu, le bouton de carte de `lc-table`.
- **Déclencheur `auto`** (par défaut) : survol ou focus sur ordinateur ; sur tactile, un seul passage à l'apparition, rejoué seulement après une sortie de l'écran. Mouvement réduit : rien ne bouge, `title` posé si le texte déborde, sans toucher au `title` de l'application. Sur tactile avec mouvement réduit, le texte passe à la ligne (décision 7).
- **Deux mécanismes** :
  - `lcTruncate` : une directive par texte, pour les listes courtes (cartes, menu, fil d'activité, liste de descriptions).
  - `lcTruncateGroup`, `@internal` : un seul mécanisme par tableau, sans entrée. Les textes portent la classe `lc-truncate`, sans directive. Sur ordinateur, un écouteur délégué par groupe. Sur tactile, un `IntersectionObserver` et un `MutationObserver` par groupe ; ils observent l'élément répété marqué `data-lc-truncate-item` (2000 cibles au lieu de 12 000) ; le passage attend l'arrêt du défilement pendant `--lc-sys-duration-fast`. Il ignore les textes `data-lc-truncate-own`. Seul consommateur aujourd'hui : `lc-data-table`.
- **Seuils de vitesse** : même la classe seule rend le banc 1,26 à 1,55 fois plus lent ; le seuil est relevé à 1,6 à 2000 lignes (décision 11). Le défilement en cartes tactiles se juge sur la médiane de 3 lancements (décision 12) : médiane livrée 1,41, 1,72 sans attente de l'arrêt du défilement.

## Contrat public
- Classe `lc-truncate` : texte coupé par le style ; dans un `lcTruncateGroup`, il défile aussi.
- Attribut `data-lc-truncate-zone` : une application peut le poser sur ses propres zones.
- Attributs fixes, posés par le kit : `data-lc-truncate-own` (par `lcTruncate`, interne) et `data-lc-truncate-item` (par le composant hôte, sur ses éléments répétés).
- Jeton `truncate.trigger` : `auto` par défaut.

## Conséquences
- Positives : rangées et tuiles alignées sans réglage de l'application ; texte entier lisible (défilement, `title`, lecteur d'écran) ; les grands tableaux restent sous le seuil.
- Négatives / dette : changement de comportement par défaut de plusieurs composants ; les consommateurs posent `wrap` là où un texte long est voulu (T7) ; deux mécanismes à maintenir, qui partagent leurs fonctions dans `motion/runtime/text-scroll.ts` ; environ 8 ms de plus par écran défilé, à 2000 lignes, sur tactile seulement.
- À surveiller : plusieurs textes qui défilent ensemble sur téléphone (un jeton `truncate.stagger` pourra être ajouté) ; `lc-table` et `lc-tree-table` ne passent au groupe qu'après une mesure qui le justifie.
- Non vérifié : WebKit et Safari réel, lecteur d'écran réel (VoiceOver), thème verre. Le tactile n'est prouvé que sous Chromium de Playwright avec `hasTouch`, pas sur un vrai téléphone.

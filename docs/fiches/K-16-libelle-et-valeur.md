# K-16 · Libellé et valeur        Classe : D    Statut : en vigueur

**Rôle** : montrer une fiche « nom : valeur ».

**Composant du kit** : `lc-description-list` (`items` requis, `loading`, `stale`, `emptyMessage`, `layout` `stacked` | `inline` ; modèle `lcDescriptionValue` : `data/src/description-list/description-list.component.ts`). Terme et valeur sont coupés sur une ligne (ADR 0016) ; `wrapTerm` et `wrap` d'un élément les laissent passer à la ligne ; la mention reste sur la première ligne, l'action aussi en ligne (empilé, elle est sous la valeur).

**Une seule façon** : `lc-description-list` partout (jamais `<dl>` ou `ul` faits main) ; **en ligne** sur grand écran, **empilé** sur téléphone (D735 q22) ; pas de trait après la dernière ligne (n° 6) ; libellé et valeur à 600 px au plus l'un de l'autre (ESP-10).

**Changer une valeur** : toute la ligne se touche (`action.wholeRow`), chevron à droite, `itemAction` émet le rang ; pas de bouton « Modifier » répété à chaque ligne. `busy` sur l'action pendant la réponse. Rien d'interactif dans le modèle de valeur d'une telle ligne ; avec un modèle, écrire `ariaLabel`. Une valeur vide (« — ») reste touchable.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Page, grand écran | `layout="inline"` |
| Page, téléphone | `layout="stacked"` |
| Ligne de tableau | sans objet |
| Carte de liste, téléphone | empilé |
| Dialogue, feuille | empilé si étroit (à confirmer) |
| Formulaire | lecture seule d'un objet : même fiche ; saisie : K-03 (à confirmer) |
| Récapitulatif de fin de parcours | liste de libellés et valeurs ; bouton « Modifier » par bloc et libellé du bouton d'envoi : **non décidé (à confirmer)**, aucune source (voir C-05) |

**États** : chargement (squelette) · périmé · vide (`emptyMessage`, « — » par valeur) · ligne à toucher : survol, appui, focus, en attente.

**Interdit** : trait après la dernière ligne ; valeur sans libellé.

**Source** : choix n° 6 de l'utilisateur (2026-12-20) ; D735 q22 ; ESP-10, FRM-04. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : libellé sans deux-points.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-10** : Sur une ligne large, un libellé et sa valeur restent à environ 600 px l'un de l'autre au plus : limiter la largeur de la liste de définitions ou serrer la valeur contre son libellé.
- **FRM-04** : Un séparateur de ligne est en retrait, aligné sur le texte et non sur l'icône, quand la ligne porte une icône ou un avatar.
- **n° 6** : Filet sous la dernière ligne d'une liste de définitions : Pas de trait après la dernière ligne

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

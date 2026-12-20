# K-19 · Étapes d'un parcours (`lc-stepper`)        Classe : D    Statut : composant en code ; règles d'usage écrites ailleurs, forme à confirmer

**Rôle** : dire où l'on en est dans un parcours en plusieurs étapes, ce qui est fait, ce qui reste, et permettre de revenir sur une étape faite.

**Composant du kit** : `LcStepperComponent`, sélecteur `lc-stepper` (`packages/angular/navigation/src/stepper/stepper.component.ts:65`). Entrées : `steps` (requis : `id`, `label`, `state` `done` | `current` | `upcoming`, `optional`, `invalid`, `disabled`, `unavailable`, `icon`, `answer`, `detail`), `ariaLabel` (requis), `compact` (`auto` par défaut), `linear` (vrai par défaut), `orientation` (`horizontal` | `vertical`), `variant` (`default` | `rail`) ; sorties `stepSelect` et `directionChange`. Gabarit `ng-template[lcStepAction]` pour les actions de chaque étape de la variante `rail`.

**Une seule façon** (comportement du code, sauf mention)
- **L'application tient l'étape** : le composant ne connaît ni le routeur ni la validation et ne change jamais lui-même l'étape ; l'application met `steps` à jour (`stepper.component.ts:58-59`).
- Liste ordonnée native (`nav` > `ol`), étape en cours `aria-current="step"` ; une étape faite est un bouton (`stepSelect`) tant que `linear` est vrai ; une étape en erreur ajoute « (à corriger) » à son nom, une étape facultative la mention « Facultative » (`packages/angular/src/lib/core/labels.ts:723-727`).
- **Progression d'une seule façon** (SAI-31, porteuse : C-05) : le kit en offre deux formes, `default` (pastilles reliées par une piste) et `rail` (« fil » avec réponse et détail par étape) ; laquelle sert à quel parcours : **(à confirmer)**, aucun choix de l'utilisateur ne le dit.
- **Téléphone** : avec `compact="auto"`, sous le seuil téléphone (K-18) les libellés sont masqués et « Étape n sur N : nom » s'affiche sous la piste ; en `rail`, la liste se replie en « Étape n sur N », une barre de segments et « Voir vos réponses » (comportement du code).
- **Découper en étapes** (SAI-30, SAI-32), **valider dans l'étape** (SAI-33), **garder l'état au retour** (SAI-34, le composant ne garde rien : c'est l'application) : porteuse C-05 ; cette fiche n'en recopie ni le seuil ni le texte.
- **Boutons « Retour » et « Continuer »** : K-01.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Parcours de saisie, grand écran | `lc-stepper` en tête du parcours ; « Retour » et « Continuer » en pied (K-01) (à confirmer) |
| Parcours de saisie, téléphone | forme compacte ; bouton principal en bas (K-12) ; place de la barre du bas pendant un parcours : K-18 |
| Tête de page, ligne de tableau, carte de liste | sans objet |
| Dialogue, feuille | pas de parcours en étapes dans un dialogue (à confirmer) |
| Formulaire | c'est le cas d'usage : C-05 |

**États** : étape faite (coche), en cours (numéro, `aria-current`), à venir, facultative, en erreur (icône `error`), désactivée (jamais cliquable), indisponible (`unavailable` : mention visible, par exemple « Bientôt »). Chargement, vide, erreur de page : K-13. Mouvement : la piste se trace jusqu'à l'étape en cours et `directionChange` dit le sens (comportement du code) ; durées et mouvement réduit : non relevés (à confirmer).

**Interdit** : deux formes de progression dans un même parcours (SAI-31) ; une étape à venir cliquable en mode `linear` ; désactiver « Continuer » pour signaler une faute (SAI-33).

**Source** : code `navigation/src/stepper/stepper.component.ts` ; SAI-30 à SAI-34 (porteuse C-05) ; n° 72, 81 (porteuse C-05). Aucun choix de l'utilisateur du 2026-12-20 ne porte sur la forme du fil d'étapes.

**Image cible** : à produire.

**Textes** : nom d'étape court, un nom par étape groupée par contexte (SAI-32) ; mentions du code : « Facultative », « (à corriger) », « Voir vos réponses ».

## Règles portées

Aucune règle de l'inventaire n'est portée ici : l'usage (SAI-30 à SAI-34) est porté par C-05. Cette fiche décrit le composant et renvoie.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

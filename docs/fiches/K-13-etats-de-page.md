# K-13 · États de page : vide, chargement, erreur, introuvable        Classe : D    Statut : en vigueur

**Rôle** : dire ce qui se passe quand il n'y a rien à montrer.

**Composants du kit** : `lc-empty-state` (`icon`, `title`, `description`, `[lcEmptyActions]`) ; `lc-error-state` (`title`, `description`, `retryLabel`, sortie `retry`, `lcErrorDetails`) ; `lc-skeleton` (`shape`, `lines`, `width`, `height`) ; `lc-spinner` ; `lc-progress-bar` (`value`, `label`).

| État | Représentation |
|---|---|
| Vide | `lc-empty-state` : icône de l'objet, à quoi sert l'écran, **une** action ; pas de second bouton d'ajout dans la page |
| Chargement | squelette à la forme du contenu, **après 300 ms** (n° 44, 45) ; avancement connu : `lc-progress-bar`, jamais de faux pourcentage |
| Erreur | `lc-error-state` avec « Réessayer » |
| Introuvable | `lc-empty-state` « … introuvable. » avec un bouton de retour à la liste (D735 q22) ; pas de composant à créer |

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Page, grand écran et téléphone | l'état prend la zone de contenu, sous la tête de page (à confirmer) |
| Tableau, liste | `emptyMessage` du tableau ; lignes en chargement : squelette de lignes (à confirmer) |
| Carte | dans la carte, à sa taille (à confirmer) |
| Dialogue, feuille | dans le contenu du dialogue (à confirmer) |
| Formulaire | chargement des valeurs : squelette des champs (à confirmer) |

**États du composant** : taille de l'icône du vide : K-15 (D735 q25) ; l'erreur garde ses détails techniques repliés.

**Interdit** : écran blanc ; roue seule pour un contenu dont on connaît la forme ; état vide sans action ; « Réessayer » isolé hors de `lc-error-state`.

**Source** : choix n° 44, 45 de l'utilisateur (2026-12-20) ; D735 q22, q25 ; MSG-10 ; ATT-04. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : « Aucun élément pour le moment. » ; « … introuvable. » ; « Réessayer ».

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **MSG-09** : Typer l'erreur (saisie, réseau, serveur, droits) : chaque type a sa forme et son texte ; pas un dialogue « 500 » pour une faute de frappe.
- **ATT-04** : Une barre de progression part vite et ralentit à la fin, seulement si elle suit l'avancement réel ; sans valeur connue, elle est indéterminée. Elle n'affiche jamais un faux pourcentage.
- **n° 44** (règles d'origine : ATT-02) : Écran de chargement : le squelette : Un reflet traverse le squelette
- **n° 45** (règles d'origine : ATT-01 ; ATT-03 pour le squelette ; la roue (attente courte, moins de 3 s) et la barre de progression (pourcentage connu ou plus de 3 s) (proposé, à confirmer)) : Squelette affiché sans délai : Rien avant 300 ms, puis le squelette

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

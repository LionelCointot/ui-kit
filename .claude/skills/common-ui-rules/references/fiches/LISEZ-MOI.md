# Fiches C : usage des composants, valable pour tout projet

Une fiche = un rôle, le composant à prendre pour ce rôle, une seule façon, et son comportement selon le contexte (tête de page grand écran ou téléphone, ligne de tableau, carte de liste, dialogue, formulaire). Une règle vit dans une seule fiche ; les autres y renvoient.

| Fiche | Règle en une phrase |
|---|---|
| [C-01 mise en page](C-01-mise-en-page.md) | Une valeur par usage, prise dans l'échelle du kit (valeurs : fiches K) ; un seul seuil du téléphone ; police du thème. |
| [C-02 actions selon l'endroit](C-02-actions-selon-l-endroit.md) | Un seul bouton plein par zone, en bas sur téléphone ; icône et mot en tête de page, icône seule dans une ligne de tableau, ⋮ seul sur une carte. |
| [C-03 vocabulaire et confirmation](C-03-vocabulaire-et-confirmation.md) | Retirer ôte, supprimer détruit ; ce qu'on peut défaire se fait tout de suite avec « Annuler », le reste demande des verbes en miroir. |
| [C-04 quel message pour quoi](C-04-quel-message-pour-quoi.md) | Toast pour « c'est fait » (coche grise), bandeau pour un état, dialogue pour un choix, erreur près du champ. |
| [C-05 formulaires](C-05-formulaires.md) | Une colonne, obligatoire = astérisque, erreur sous le champ, au refus le focus va au premier champ en erreur. |
| [C-06 couleur d'état](C-06-couleur-d-etat.md) | Pas de vert ; point coloré et mot dans une liste, pastille seulement pour l'échu et le retard. |
| [C-07 listes](C-07-listes.md) | Recherche au-dessus, toutes les colonnes triables par défaut, chargement à la demande au-delà du seuil de la fiche. |
| [C-08 navigation](C-08-navigation.md) | Retour en chevron seul ; l'onglet s'écrit dans l'adresse ; téléphone : barre du bas et « Plus » (nombre d'entrées choisi par l'application). |
| [Règles hors fiche](regles-hors-fiche.md) | Règles du skill qui n'ont pas de fiche d'élément (principes, graphiques, écrans types), avec la raison. |

Chaque fiche C a une section « Règles portées » (identifiants et choix n°) ; `python3 couverture.py` vérifie que les 104 règles du skill, 26 règles rangées sous un choix n° et les 28 choix rangés « commun » sont tous quelque part (attendu : 0 manquant).

Une fiche C se rattache à un composant ou à un contexte d'usage générique, ou énonce une règle globale pour tout écran. Aucune règle ne se rattache à une vue nommée d'un projet.

**Sources** : les choix n° et les décisions D-numérotées sont tracés dans le projet Syndeo (décisions de l'utilisateur) : `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md` (chemin depuis la racine du projet Syndeo) ; les fiches l'appellent `choix-2026-12-20.md`.

**Légende** : « (à confirmer) » et « (proposé, à confirmer) » = proposition, pas une décision de l'utilisateur ; à soumettre sur rendus A et B avant de coder (D734). « à trancher » = deux règles ou choix se contredisent, question à poser à l'utilisateur.

**Couleurs** (SYS-04) : Une couleur nommée dans une règle (rouge, orange, gris, bleu…) désigne le rôle de couleur du thème, c'est-à-dire le jeton (`error`, `warning`, `neutral`, `primary`…), jamais une valeur écrite en dur.

## Les trois dossiers de fiches
- **Fiches C** (ici, `.claude/skills/common-ui-rules/references/fiches/`) : quel composant prendre pour quel rôle, et comment il se comporte selon le contexte (tête de page grand écran ou téléphone, ligne de tableau, carte de liste, dialogue, formulaire). Contextes génériques, valables pour tout projet.
- **Fiches K** (`docs/fiches/` du dépôt `ui-kit`, noms `K-xx-….md`) : l'aspect d'un composant du kit, ses entrées, ses états. Les fiches C y renvoient, sans le recopier.
- **Fiches S** (noms `S-xx-….md`, dans `docs/maquettes/fiches/` ou un dossier équivalent du projet) : les assemblages propres au projet.

**Ordre de lecture** : fiche du projet, puis fiche C, puis fiche K. En cas d'écart, la fiche du projet prime (ses choix sont datés), puis `DESIGN.md` du kit tant qu'une décision n'est pas codée.

**Règle D734** : un choix de l'utilisateur ne change que par un nouveau choix de sa part, sur des rendus A et B. Chaque fiche finit par cette phrase. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo ; un choix n° est un choix de l'utilisateur sur rendus A et B, daté du 2026-12-20.

Règles d'écran plus fines (une ligne chacune, identifiants ESP, CTL, SAI…) : `../regles-detaillees.md`. Les règles du skill : `../../SKILL.md`.

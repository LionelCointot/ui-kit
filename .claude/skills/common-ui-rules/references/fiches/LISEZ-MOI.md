# Fiches C : règles d'écran communes à tous les projets

Une fiche = un élément ou un rôle, une seule façon, et ce qu'elle devient selon l'endroit (tête de page grand écran ou téléphone, ligne de tableau, carte de liste, dialogue, formulaire). Une règle vit dans une seule fiche ; les autres y renvoient.

| Fiche | Règle en une phrase |
|---|---|
| [C-01 mise en page](C-01-mise-en-page.md) | Une valeur par usage : marges de 48 px, seuil du téléphone à 768 px, 32 / 16 entre sections, 24 px dans une carte. |
| [C-02 actions selon l'endroit](C-02-actions-selon-l-endroit.md) | Un seul bouton plein par zone, en bas sur téléphone ; icône et mot en tête de page, icône seule dans une ligne de tableau, ⋮ seul sur une carte. |
| [C-03 vocabulaire et confirmation](C-03-vocabulaire-et-confirmation.md) | Retirer ôte, supprimer détruit ; ce qu'on peut défaire se fait tout de suite avec « Annuler » 5 s, le reste demande des verbes en miroir. |
| [C-04 quel message pour quoi](C-04-quel-message-pour-quoi.md) | Toast pour « c'est fait » (coche grise), bandeau pour un état, dialogue pour un choix, erreur près du champ. |
| [C-05 formulaires](C-05-formulaires.md) | Une colonne, obligatoire = astérisque, erreur sous le champ, au refus le focus va au premier champ en erreur. |
| [C-06 couleur d'état](C-06-couleur-d-etat.md) | Pas de vert ; point coloré et mot dans une liste, pastille seulement pour l'échu et le retard. |
| [C-07 listes](C-07-listes.md) | Recherche au-dessus, toutes les colonnes triables par défaut, chargement à la demande au-delà de 50 lignes. |
| [C-08 navigation](C-08-navigation.md) | Retour en chevron seul ; l'onglet s'écrit dans l'adresse ; téléphone : 3 rubriques et « Plus ». |

| [Règles hors fiche](regles-hors-fiche.md) | Règles du skill qui n'ont pas de fiche d'élément (principes, graphiques, écrans types), avec la raison. |

Chaque fiche C a une section « Règles portées » (identifiants et choix n°) ; `python3 couverture.py` vérifie que les 104 règles du skill et les 28 choix rangés « commun » sont tous quelque part (attendu : 0 manquant).

## Les trois dossiers de fiches
- **Fiches C** (ici, `.claude/skills/common-ui-rules/references/fiches/`) : règles d'écran sans composant unique.
- **Fiches K** (`docs/fiches/` du dépôt `ui-kit`, noms `K-xx-….md`) : l'aspect d'un composant du kit, ses entrées, ses états. Les fiches C y renvoient, sans le recopier.
- **Fiches S** (`docs/maquettes/fiches/` du dépôt Syndeo, noms `S-xx-….md`) : les assemblages propres au projet. Un autre projet met les siennes dans `docs/maquettes/fiches/` ou un dossier équivalent.

**Ordre de lecture** : fiche du projet, puis fiche C, puis fiche K. En cas d'écart, la fiche du projet prime (ses choix sont datés), puis `DESIGN.md` du kit tant qu'une décision n'est pas codée.

**Règle D734** : un choix de l'utilisateur ne change que par un nouveau choix de sa part, sur des rendus A et B. Chaque fiche finit par cette phrase. Les D-numéros sont des décisions de l'utilisateur du projet Syndeo, dont le dépôt garde la source (`docs/stb/stb-2-7-decisions-de-l-utilisateur.md`) ; les choix n° viennent de `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md` du même dépôt.

Règles d'écran plus fines (une ligne chacune, identifiants ESP, CTL, SAI…) : `../regles-detaillees.md`. Les règles du skill : `../../SKILL.md`.

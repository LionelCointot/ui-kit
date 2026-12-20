# C-05 · Formulaires : où ils s'ouvrent, obligatoire, aide, erreurs

**Rôle** : demander le strict nécessaire, dans l'ordre où la personne y pense, et lui dire ce qui ne va pas là où ça ne va pas.

**Aspect** : champ `K-03`, libellé et valeur `K-16`, dialogue et feuille `K-04`, bouton `K-01`.

## Où s'ouvre un formulaire (D735, question 24)
| Besoin | Surface |
|---|---|
| Modifier en gardant la page en vue | Une feuille (MOB-16) |
| Un arrêt complet | Une fenêtre (dialogue) |
| Un parcours en plusieurs étapes | Une page |
| Informations à côté du formulaire | Le volet de page (`lcPageAside`) |
Une fenêtre est petite par défaut. Une feuille ouverte depuis une feuille remplace le contenu, avec une flèche de retour (n° 65). Au-delà d'une dizaine de champs : étapes groupées par contexte (SAI-30, SAI-32), progression montrée d'une seule façon (SAI-31), état gardé au retour (SAI-34).

## Le champ
- Une colonne, libellé au-dessus (ECR-34). Libellé à 8 px du champ, 24 px entre deux champs (n° 16).
- **Obligatoire** : l'astérisque du kit ; **facultatif** : rien (D735, question 24).
- **Aide** : la ligne d'aide du kit (`hint`) en gris de texte secondaire `on-surface-subtle` (`#6b6a66`, 4,7:1) ; sur verre sombre `neutral-200` (6,5:1) (D736 question 11, D737 B et C). Avec le raccourci quand il existe (« Entrée pour envoyer », ordinateur seulement, n° 76).
- Bon `type`, `inputmode`, `autocomplete` (SAI-03). Jamais de collage bloqué.
- **Désactivé** : fond gris, curseur interdit, sans opacité (n° 31).
- **À l'arrivée** sur une étape, le curseur est dans le premier champ (n° 72).

## Vérifier et refuser
- Vérifié à la sortie du champ, puis à chaque frappe (n° 33). Erreur **sous le champ**, icône et mots, place réservée pour que le bouton ne saute pas (n° 34).
- « Continuer » reste **actif** : au clic il refuse, le focus va au **premier champ en erreur**, **sans résumé en haut** (n° 81, D735 question 24).
- Saisie refusée : on la garde et on dit comment corriger (MSG-10).

## Selon l'endroit
| Endroit | Règle |
|---|---|
| Page, grand écran | Colonne de 40 rem au plus ; pied : « Annuler » contour à gauche, bouton plein à droite. |
| Page, téléphone | Une colonne ; le bouton plein est en bas, pleine largeur (`C-02`). |
| Dialogue ou feuille | Petit par défaut ; moyen au-delà de 6 champs (proposé, R-101). Le focus part sur le premier champ. |
| Étape d'un parcours | « Retour » en contour avec `chevron-left` à gauche, « Continuer » plein à droite. |

## Quand le formulaire demande une copropriété (Syndeo, D737 A, règle du périmètre D736)
Périmètre sur **une** structure : le champ est **absent**, elle est déjà connue. Périmètre sur **tout le portefeuille** : le champ est présent et propose toutes les structures du portefeuille.

## Source
Choix n° 16, 31, 33, 34, 65, 72, 76, 81 (2026-12-20) ; D735 (question 24), D736 (questions 11, 15), D737 A, B, C (décisions de l'utilisateur, projet Syndeo ; D737 en cours d'écriture) ; D584 ; ECR-34, SAI-03, SAI-30 à SAI-34, MOB-16.

## Code à aligner
Inventaire des actions (non revérifié) : 6 façons d'écrire obligatoire ou facultatif ; 28 alertes de formulaire en résumé ; `[errors]` du kit toujours affichées (n° 33 non codé) ; 4 façons d'ouvrir un formulaire de création ; 4 tailles de dialogue ; 10 fichiers sur 51 posent le focus à l'ouverture ; grilles de saisie à 3 façons de poser un libellé. Le kit garde le résumé d'erreurs SAI-18 dans son `DESIGN.md` (« à trancher »), alors que D735 le tranche : voir fiche `K-03`.

## Questions ouvertes
Aucune pour cette fiche. « Moyen au-delà de 6 champs » est une recommandation du relevé (R-101), pas un choix daté.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

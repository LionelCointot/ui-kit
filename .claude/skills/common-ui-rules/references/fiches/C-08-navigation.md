# C-08 · Navigation : retour, onglets, profondeur

**Rôle** : savoir où l'on est, revenir d'un geste, et que l'adresse de la page redise l'état.

**Aspect** : onglets et contrôle segmenté `K-09`, tête de page `K-12`, coque d'application `K-18`, lien `K-14`.

## Les règles
- **Retour** : un chevron seul à gauche du titre, sans mot dessous (D586, D736 question 17 : « on garde la même chose »). Le n° 29 ne vaut pas pour le retour.
- **Pas de fil d'Ariane** (écrit, non contesté) ; un lien d'un seul niveau n'en est pas un.
- **L'adresse reflète l'état** : l'onglet choisi, la page, les filtres s'écrivent toujours dans l'adresse (D735, question 19 ; NAV-33). Au retour arrière, on revient sur la ligne quittée (NAV-06).
- **Deux niveaux d'onglets au plus** (D735, question 19).
- **Un contrôle segmenté ne sert que d'onglets** ; un filtre de liste prend les filtres du tableau (`C-07`) (D735, question 19).
- **Sortie d'impasse** : un bouton « Retour à … » en contour (proposé, voir questions).
- **Une page d'une cible absente** : « Écran à venir » (`C-04`).
- **Palette** : `Ctrl K` ouvre la recherche et la palette ; tout ce qu'elle atteint reste atteignable par le menu (n° 96, NAV-04). Échap efface puis ferme (n° 36).

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Grand écran, 1 024 px et plus | Menu latéral fixe ; sous-rubriques en panneau flottant, jamais d'arbre (n° 92). Onglets de page : `lc-tabs`, le trait glisse (n° 38). |
| De 768 à 1 023 px | Barre d'icônes toujours visible, pas de tiroir (n° 63). |
| Téléphone | Barre d'onglets en bas : **3 rubriques et « Plus »**, qui ouvre le menu complet en tiroir ; libellés de 12 px au moins (n° 93, 95). Le tiroir reprend les groupes, un niveau par groupe (D735, question 18). Onglets de page : contrôle segmenté jusqu'à cinq, feuille du bas au-delà (n° 64). |
| Parcours de saisie | La barre du bas n'est cachée que pendant un parcours de saisie (D735, question 18). |
| Compteur d'une entrée | Texte discret ; un point quand le menu est replié (n° 47, 82). Détail : `C-06`. |
| Entrée active | Pastille `primary-container`, coins de 8 px, pas de trait d'accent, 44 px de haut (n° 92). |
| Libellé trop long | Une ligne coupée par « … », texte entier en info-bulle (D735, question 18). |

## Source
Choix n° 36, 38, 47, 63, 64, 82, 92, 93, 95, 96 (2026-12-20) ; D586 ; D735 (questions 18, 19) et D736 (question 17) (décisions de l'utilisateur, projet Syndeo) ; NAV-01, NAV-04, NAV-06, NAV-33. Le libellé et la forme du menu propre à un projet : sa fiche `S-xx`.

## Code à aligner
Inventaire de la navigation (non revérifié) : 4 façons de faire un retour (chevron seul dans 59 fichiers, 3 têtes maison, 2 barres du kit) ; 3 câblages de l'onglet choisi (adresse en paramètre, en segment, mémoire) et un écran à 3 niveaux ; `lc-tabs` sur téléphone dans 12 écrans ; libellés de la barre du bas à 11 px dans le kit ; le kit dit encore « tiroir » entre 768 et 1 023 px.

## Questions ouvertes
- Sortie d'impasse (« Retour à l'accueil », « Autres copropriétés ») et libellé du retour : une recommandation du relevé (R-22), pas de choix daté ; à trancher.
- Forme de la marque (séparateur) : fiche du projet.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 10** Survol d'une tuile de navigation : elle monte de 4 px (D590), la teinte de 8 % est abandonnée.
- **n° 64** Onglets sur téléphone : contrôle segmenté jusqu'à cinq, feuille du bas au-delà.
- **FRM-18** Une carte cliquable l'est partout et ne porte qu'une action ; au survol, toute la carte réagit : la carte à lien monte de 4 px, y compris la tuile de rubrique (D590, remplace « teinte de 8 % »).
- **NAV-01** Sur téléphone, la navigation principale est une barre d'onglets en bas : 3 à 5 destinations, toujours visible, à portée du pouce.
- **NAV-04** La palette de commandes complète la navigation, elle ne la remplace pas : tout ce qu'on atteint par la palette reste atteignable par le menu, car un nouvel utilisateur ignore qu'elle existe.
- **NAV-06** Au retour arrière ou au retour depuis une fiche, revenir sur la ligne quittée avec la position de défilement de chaque page de l'historique, pas en haut de la page.
- **NAV-43** Garder d'une visite à l'autre les réglages d'affichage choisis par la personne (largeur d'un panneau, menu replié ou non), par utilisateur.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

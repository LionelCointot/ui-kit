# C-08 · Navigation : retour, onglets, profondeur

**Rôle** : savoir où l'on est, revenir d'un geste, et que l'adresse de la page redise l'état.

**Aspect** : onglets et contrôle segmenté `K-09`, tête de page `K-12`, coque d'application `K-18`, lien `K-14`.

## Les règles
- **Retour d'une page** : un chevron seul à gauche du titre, sans mot dessous (D586 ; D736 question 17, l'utilisateur : « on garde la même chose »). Le n° 29 ne vaut pas pour lui. Le bouton « Retour » d'une **étape de parcours** est un autre contexte (`C-05`, `K-01-bouton.md`).
- **Pas de fil d'Ariane** (écrit, non contesté) ; un lien d'un seul niveau n'en est pas un.
- **L'adresse reflète l'état** : l'onglet choisi, la page, les filtres s'écrivent toujours dans l'adresse (D735, question 19 ; NAV-33). Au retour arrière, on revient sur la ligne quittée (NAV-06).
- **Deux niveaux d'onglets au plus** (D735, question 19).
- **Un contrôle segmenté ne sert que d'onglets** ; un filtre de liste prend les filtres du tableau (`C-07`) (D735, question 19).
- **Sortie d'impasse** : un bouton « Retour à … » en contour (proposé, pas un choix daté ; à trancher).
- **Une page d'une cible absente** : « Écran à venir » (`C-04`).
- **Palette** : `Ctrl K` ouvre la recherche et la palette ; tout ce qu'elle atteint reste atteignable par le menu (n° 96, NAV-04). Échap efface puis ferme (n° 36).

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Grand écran, 1 024 px et plus | Menu latéral fixe ; sous-entrées en panneau flottant, jamais d'arbre (n° 92). Onglets de page : `lc-tabs`, le trait glisse (n° 38). |
| De 768 à 1 023 px | Barre d'icônes toujours visible, pas de tiroir (n° 63). |
| Téléphone | Barre d'onglets en bas : **3 entrées principales et « Plus »**, qui ouvre le menu complet en tiroir ; taille des libellés : `K-18-coque-d-application.md` (n° 93, 95). Le tiroir reprend les groupes, un niveau par groupe (D735, question 18). Onglets de page : contrôle segmenté jusqu'à cinq, feuille du bas au-delà (n° 64). |
| Parcours de saisie | La barre du bas n'est cachée que pendant un parcours de saisie (D735, question 18). |
| Compteur d'une entrée | Texte discret ; un point quand le menu est replié (n° 47, 82). Détail : `C-06`. |
| Entrée active | Aspect de l'entrée active et hauteur (n° 92) : `K-18-coque-d-application.md`. |
| Libellé trop long | Une ligne coupée par « … », texte entier en info-bulle (D735, question 18). |

## Source
Choix n° 36, 38, 47, 63, 64, 82, 92, 93, 95, 96 de l'utilisateur, 2026-12-20 ; D586 ; D735 (questions 18, 19) et D736 (question 17) (décisions de l'utilisateur, consignées dans le projet Syndeo) ; NAV-01, NAV-04, NAV-06, NAV-33. Le libellé et la forme du menu propre à un projet : sa fiche `S-xx`.

## Questions ouvertes
- Sortie d'impasse (« Retour à l'accueil », « Autres éléments ») : recommandation sans choix daté ; à trancher.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 10** Survol d'une tuile de navigation : elle monte de 4 px (D590), la teinte de 8 % est abandonnée.
- **n° 64** Onglets sur téléphone : contrôle segmenté jusqu'à cinq, feuille du bas au-delà.
- **FRM-18** Une carte cliquable l'est partout et ne porte qu'une action ; au survol, toute la carte réagit : la carte à lien monte de 4 px, y compris une tuile de navigation (D590, remplace « teinte de 8 % »).
- **NAV-01** Sur téléphone, la navigation principale est une barre d'onglets en bas : 3 à 5 destinations, toujours visible, à portée du pouce.
- **NAV-04** La palette de commandes complète la navigation, elle ne la remplace pas : tout ce qu'on atteint par la palette reste atteignable par le menu, car un nouvel utilisateur ignore qu'elle existe.
- **NAV-06** Au retour arrière ou au retour depuis une fiche, revenir sur la ligne quittée avec la position de défilement de chaque page de l'historique, pas en haut de la page.
- **NAV-43** Garder d'une visite à l'autre les réglages d'affichage choisis par la personne (largeur d'un panneau, menu replié ou non), par utilisateur.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

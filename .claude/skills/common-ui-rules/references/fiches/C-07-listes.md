# C-07 · Listes et tableaux : tri, recherche, filtres, chargement

**Rôle** : retrouver une ligne vite, sans lire toute la liste.

**Aspect** : tableau et liste `K-06`, carte de contenu `K-07`, état de page `K-13`, lien `K-14`.

## Les règles
- **Recherche** : au-dessus de la liste, loupe à gauche dans le champ (NAV-09), texte indicatif qui dit ce qu'on cherche (n° 37) (D735, question 23).
- **Tri** : **toutes les colonnes présentes se trient par défaut** ; le projet règle, page par page, celles qui restent triables (D735, question 23, correction de l'utilisateur). Une flèche seulement sur la colonne triée (n° 53).
- **Chargement à la demande au-delà de 50 lignes** (D735, question 23). Pages numérotées pour sauter, « Afficher plus » pour garder la main ; défilement infini seulement pour un vrai fil de messages (NAV-31). Le numéro de page s'écrit dans l'adresse (NAV-33).
- **Filtres** : un bouton « Filtres », des pastilles, « x sur y » (D727) ; plus d'entonnoir au bureau.
- **Hauteur de ligne** : une seule, 48 px ; une ligne à deux lignes de texte reste plus haute (D736, question 4, D727).
- **Montants** : symbole dans l'en-tête (« Montant (€) »), chiffres seuls dans les cellules, alignés à droite, chiffres tabulaires (n° 54, D735 question 20).
- **Titre d'une ligne** : le lien, en texte normal demi-gras, souligné au survol ; pas de bouton « Ouvrir » à côté ; un seul lien par ligne (D736, question 9).
- **Zéro résultat** n'est pas une impasse : effacer les filtres, une autre piste (NAV-21). Liste vide : `C-04`.
- Une liste a une fin et un nombre total (PSY-10). Dates récentes en relatif, anciennes en absolu (DON-14, à trancher pour Syndeo).

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Tableau, grand écran | `lc-data-table` pour tout tableau qui grandit ; actions de ligne : icône seule ou ⋮ (`C-02`) ; état : point et mot (`C-06`). |
| Liste, téléphone | Le tableau devient une liste de cartes : titre à gauche, état à droite ; la hauteur de ligne ne s'applique pas (D736, question 4, D727). Le tri devient un contrôle (MOB-14). Pastilles de filtre sur une seule rangée qui défile, bord estompé (n° 28). |
| Dans une carte | Pas de cadre intérieur, seulement les traits de lignes (n° 7) ; pas de filet sous la dernière ligne (n° 5, 6). |
| Dialogue | Pas de tableau : une liste courte. |

## Source
Choix n° 5, 6, 7, 28, 37, 53, 54 (2026-12-20) ; D727 (2026-12-18), D735 (questions 20, 23) et D736 (questions 4, 9) (décisions de l'utilisateur, projet Syndeo) ; NAV-09, NAV-21, NAV-31, NAV-33, MOB-14, PSY-10.

## Code à aligner
Inventaire des contenus (non revérifié) : 1 colonne triable (le reste est à ouvrir, D735) ; 0 chargement à la demande ; 34 tableaux avec `chips="never"` ; `lc-data-table` 64, `lc-table` 19 et des `ul` faits main ; 4 présentations sur téléphone ; 6 façons d'écrire le titre d'une ligne ; 2 densités de fait (le kit : `lc-table`, 2 densités). La limite du kit est de 2 000 lignes.

## Questions ouvertes
- La liste des colonnes triables de chaque page se décide page par page par le projet (D735) : à écrire dans sa fiche.
- DON-14 (dates relatives) : à trancher pour Syndeo.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 7** Un tableau dans une carte n'a pas de cadre à lui, seulement des traits.
- **n° 37** Le texte indicatif d'une recherche dit ce qu'elle couvre.
- **n° 54** Colonne de montants : symbole dans l'en-tête, chiffres seuls dans les cellules.
- **DON-14** Récent : temps relatif (« il y a 2 h », dernière activité « il y a 3 mois »). Ancien : date absolue.
- **NAV-08** Le défilement infini rend le pied de page inaccessible : proposer un bouton « Afficher plus », ou placer ailleurs ce que contient le pied de page. Le choix de la forme d'une liste longue est dans NAV-31.
- **NAV-09** Dans un champ de recherche, la loupe est à gauche, à l'intérieur du champ : la recherche se reconnaît à sa forme avant d'être lue.
- **NAV-20** Dans une recherche globale, classer les suggestions par usage (le plus utilisé d'abord) plutôt que par ordre alphabétique, avec un badge de catégorie sur chacune ; en montrer peu : trois résultats valent mieux que dix.
- **NAV-21** Zéro résultat n'est pas une impasse : proposer une sortie (effacer les filtres, une orthographe voisine, des recherches fréquentes ou une autre catégorie).
- **NAV-31** Choisir la forme de la liste longue : pages numérotées pour sauter, « Afficher plus » pour garder la main ; défilement infini seulement pour un vrai fil (messages), jamais dans un outil de travail.
- **NAV-33** Le numéro de page s'écrit dans l'adresse : le lien se partage et survit au rafraîchissement.
- **MOB-14** Sur téléphone, le tri devient un contrôle. Un appui sur une ligne la déplie sur place ou ouvre une feuille ; jamais une nouvelle page pour un simple coup d'œil.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

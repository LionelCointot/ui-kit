# C-07 · Listes et tableaux : tri, recherche, filtres, chargement

**Rôle** : retrouver une ligne vite, sans lire toute la liste.

**Aspect** : tableau et liste `K-06`, carte de contenu `K-07`, état de page `K-13`, lien `K-14`.

## Les règles
- **Recherche** : au-dessus de la liste, loupe à gauche dans le champ (NAV-09), texte indicatif qui dit ce qu'on cherche (n° 37) (D735, question 23).
- **Tri** : **toutes les colonnes présentes se trient par défaut** ; le projet règle, page par page, celles qui restent triables (D735, question 23, correction de l'utilisateur). Une flèche seulement sur la colonne triée (n° 53).
- **Chargement à la demande au-delà d'un seuil de lignes** (D735, question 23 ; seuil : `K-06-tableau-et-liste.md`). Pages numérotées pour sauter, « Afficher plus » pour garder la main ; défilement infini seulement pour un vrai fil de messages (NAV-31). Le numéro de page s'écrit dans l'adresse (NAV-33).
- **Filtres** : un bouton « Filtres », des pastilles, « x sur y » (D727) ; plus d'entonnoir au bureau.
- **Hauteur de ligne** : une seule (D736, question 4, D727) : `K-06-tableau-et-liste.md`.
- **Montants** : symbole dans l'en-tête, chiffres seuls dans les cellules (n° 54) ; alignement et chiffres tabulaires : `K-06-tableau-et-liste.md` (D735 question 20).
- **Titre d'une ligne** : le lien (`K-14-lien.md`) ; pas de bouton « Ouvrir » à côté ; un seul lien par ligne (D736, question 9).
- **Zéro résultat** n'est pas une impasse : effacer les filtres, une autre piste (NAV-21). Liste vide : `C-04`.
- Une liste a une fin et un nombre total (PSY-10). Dates récentes en relatif, anciennes en absolu, la date complète restant dans l'info-bulle (DON-14, D738 q12 ; seuil proposé : 30 jours, valeur non décidée).

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Tableau, grand écran | `lc-data-table` pour tout tableau qui grandit ; actions de ligne : icône seule ou ⋮ (`C-02`) ; état : point et mot (`C-06`). |
| Liste, téléphone | Le tableau devient une liste de cartes : titre à gauche, état à droite ; la hauteur de ligne ne s'applique pas (D736, question 4, D727). Le tri devient un contrôle (MOB-14). Pastilles de filtre sur une seule rangée qui défile, bord estompé (n° 28). |
| Dans une carte | Pas de cadre intérieur, seulement les traits de lignes (n° 7) ; pas de filet sous la dernière ligne (n° 5, 6). |
| Dialogue | Pas de tableau : une liste courte. |

## Source
Choix n° 5, 6, 7, 28, 37, 53, 54 de l'utilisateur, 2026-12-20 ; D727 (2026-12-18), D735 (questions 20, 23) et D736 (questions 4, 9) (décisions de l'utilisateur, consignées dans le projet Syndeo) ; NAV-09, NAV-21, NAV-31, NAV-33, MOB-14, PSY-10.

## Questions ouvertes
- La liste des colonnes qui restent triables se décide page par page, dans chaque projet (D735).
- Seuil de DON-14 entre relatif et absolu : 30 jours proposés, à fixer par projet.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 7** Un tableau dans une carte n'a pas de cadre à lui, seulement ses traits de lignes : une seule surface, la carte.
- **n° 37** Le texte indicatif d'une recherche dit ce qu'elle couvre, pas « Rechercher » (exemple d'application, Syndeo : « Factures, personnes, fichiers » ; neutre : « Éléments, personnes, fichiers »). (règles d'origine : **NAV-10**)
- **n° 54** Colonne de montants : symbole dans l'en-tête (« Montant (€) »), chiffres seuls dans les cellules. (règles d'origine : **DON-15**) (remplacée par le choix n° 54 : le symbole va dans l'en-tête).
- **DON-14** Récent : temps relatif (« il y a 2 h », dernière activité « il y a 3 mois »). Ancien : date absolue (D738 q12).
- **NAV-08** Le défilement infini rend le pied de page inaccessible : proposer un bouton « Afficher plus », ou placer ailleurs ce que contient le pied de page. Le choix de la forme d'une liste longue est dans NAV-31.
- **NAV-09** Dans un champ de recherche, la loupe est à gauche, à l'intérieur du champ : la recherche se reconnaît à sa forme avant d'être lue.
- **NAV-20** Dans une recherche globale, classer les suggestions par usage (le plus utilisé d'abord) plutôt que par ordre alphabétique, avec un badge de catégorie sur chacune ; en montrer peu : trois résultats valent mieux que dix.
- **NAV-21** Zéro résultat n'est pas une impasse : proposer une sortie (effacer les filtres, une orthographe voisine, des recherches fréquentes ou une autre catégorie).
- **NAV-31** Choisir la forme de la liste longue : pages numérotées pour sauter, « Afficher plus » pour garder la main ; défilement infini seulement pour un vrai fil (messages), jamais dans un outil de travail.
- **NAV-33** Le numéro de page s'écrit dans l'adresse : le lien se partage et survit au rafraîchissement.
- **MOB-14** Sur téléphone, le tri devient un contrôle. Un appui sur une ligne la déplie sur place ou ouvre une feuille ; jamais une nouvelle page pour un simple coup d'œil.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

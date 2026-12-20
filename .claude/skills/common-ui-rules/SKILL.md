---
name: common-ui-rules
description: Règles d'interface communes à tous les projets, choisies par l'utilisateur le 2026-12-20 sur des rendus comparés au code (sources : vidéos de design d'interface, règles d'Apple, textes du ui-kit). Composition d'un écran, couleur à l'écran, états et pastilles, compteurs, actions et confirmations, suppression et annulation, téléphone, recherche, graphiques, champs d'aide, focus à l'arrivée d'une étape ; en annexe, 104 règles d'écran détaillées (formulaires, navigation, messages, attente, données, téléphone, écrans types). À utiliser dès qu'on conçoit, maquette, code ou relit un écran, avec le DESIGN.md du projet et celui du ui-kit, et pour la règle « vérifier dans le code » avant d'affirmer ce que fait un composant ou un écran.
---

# Règles d'interface communes

Ces règles valent pour tous les projets qui ont un écran. Elles ont été choisies une à une par l'utilisateur le 2026-12-20, en regardant deux rendus côte à côte : ce que fait le code du ui-kit ou d'un projet, et ce que demande une règle (vidéos de design d'interface relevées le 2026-12-19, règles d'Apple, textes du kit). Trace complète, avec la preuve de chaque rendu : trace consignée dans le projet Syndeo (décision de l'utilisateur), `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md`. « n° » = numéro du choix dans cette trace ; les codes entre parenthèses (FRM-05, ACT-01…) sont les règles des vidéos.

## Ordre de priorité

1. `DESIGN.md` du projet (ses choix propres priment, ils sont datés).
2. `../ui-kit/DESIGN.md` : composants, thèmes, espacements. Sa section « Décisions du 2026-12-20, à appliquer au code » dit ce que les composants vont faire ; **tant qu'une décision n'y est pas codée, le code du kit fait foi**.
3. Ce skill : comment composer un écran avec ces composants.
4. `apple-hig-rules`, puis `ui-ux-pro-max` : références, jamais au-dessus d'un choix écrit.

**Impeccable ne lit que `PRODUCT.md` et `DESIGN.md` du projet** (et `.impeccable/design.json`), jamais ce skill ni le `DESIGN.md` du kit. Le `DESIGN.md` de chaque projet reprend donc ces règles et les décisions du kit qui le concernent, au format d'Impeccable (frontmatter de jetons, puis Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts), avec leur numéro ; les sources restent ce skill et le kit, qui font foi en cas d'écart. Contrôle : `.claude/skills/impeccable/scripts/impeccable doctor --json` ne relève rien. Exemple : le `DESIGN.md` d'un projet qui suit ce format.

Deux règles qui se contredisent : ne pas trancher seul. Montrer les deux rendus côte à côte (A et B, avec les vrais jetons), l'utilisateur choisit, le choix s'écrit dans le `DESIGN.md` du projet.

## Vérifier dans le code

Leçon du 2026-12-20 : une première comparaison faite d'après les textes (`DESIGN.md`, skills) était fausse sur des dizaines de points ; quatre textes du kit contredisaient son propre code.
- Ce que fait un composant ou un écran (couleur, taille, espace, durée, focus, état) se lit dans le code, avec `fichier:ligne`, ou se mesure sur l'écran rendu (capture, styles calculés). Un `DESIGN.md` décrit l'intention, pas forcément le code.
- Un constat cite sa preuve. Sans preuve, il s'écrit « non vérifié ».
- Un écart entre un texte et le code est un constat à part : dire lequel des deux a raison est une question pour l'utilisateur.

## Les règles (index)

Chaque règle vit dans une seule fiche (`references/fiches/`, ou `references/fiches/regles-hors-fiche.md`) ; cet index ne donne que le numéro du choix, quelques mots et la fiche. Aucune valeur ici : les valeurs sont dans les fiches K du kit (`../ui-kit/docs/fiches/`).

### Surfaces et couleur à l'écran
Une couleur nommée dans une règle (rouge, orange, gris, bleu…) désigne le rôle de couleur du thème, c'est-à-dire le jeton (`error`, `warning`, `neutral`, `primary`…), jamais une valeur écrite en dur (SYS-04, `C-01-mise-en-page.md`).
- n° 3 grouper un bloc de saisie par le fond, pas par un cadre : `C-01-mise-en-page.md`.
- n° 7 un tableau dans une carte n'a pas de cadre à lui : `C-07-listes.md`.
- n° 10 survol d'une tuile de navigation = règle de la carte à lien (D590 : décision de l'utilisateur, consignée dans le projet Syndeo) : `C-08-navigation.md`.
- n° 23 couleur forte réservée à l'action : `C-06-couleur-d-etat.md`.

### États, pastilles et compteurs (`C-06-couleur-d-etat.md`)
- n° 48 pas de vert (D581, D736) ; n° 88 pastille seulement pour l'échu et le retard ; n° 49 pastille petite ; n° 47 compteur d'une entrée de menu (lecture combinée avec le n° 82 : retenue, D738 q30).

### Actions (`C-02-actions-selon-l-endroit.md`)
- n° 29 un mot sous l'icône d'une action de page, selon l'endroit (D737 E) ; n° 30 action courante visible, rares derrière « Plus » ; n° 71 retirer une ligne par le menu ⋮ (une ligne à action unique « Retirer » : icône poubelle au survol et au focus, D738 q19) ; n° 74 un bouton grisé dit pourquoi ; n° 81 « Continuer » reste actif ; n° 75 options secondaires d'un titre au survol ; n° 79 « Copier le lien » est le bouton principal.
- n° 67 action principale du téléphone en bas, pleine largeur.

### Retirer et supprimer (`C-03-vocabulaire-et-confirmation.md`)
- n° 68 réversible : tout de suite, avec « Annuler » dans un toast ; n° 70 verbes en miroir (D735 question 14) ; n° 80 focus sur ce qui garde ; n° 69 appui maintenu à la place de la confirmation.
- Rouge du bouton de confirmation (D738 q16), garde à gauche et verbe de l'action à droite (q17), « Supprimer » dernier du menu « Plus » d'une page de détail (q18), pas de zone de danger (q20), brouillon gardé à la sortie d'un formulaire (q15) : voir C-02 et C-03.

### Téléphone
- n° 67 : voir Actions ; n° 64 onglets d'une page en contrôle segmenté, feuille du bas au-delà : `C-08-navigation.md`.

### Recherche et saisie
- n° 37 texte indicatif d'une recherche : `C-07-listes.md` ; n° 46 recherche qui charge : `C-04-quel-message-pour-quoi.md` ; n° 72 curseur dans le premier champ à l'arrivée sur une étape, et n° 76 ligne d'aide du champ (tranchée par D736 question 11, D737 B et C) : `C-05-formulaires.md`.

### Tableaux et graphiques
- n° 54 colonne de montants : `C-07-listes.md`.
- n° 56 nom de la courbe au bout de la courbe, n° 57 une série en couleur d'accent (`primary`) et les autres en gris (`neutral`), n° 58 au-delà de cinq séries un tableau triable : `references/fiches/regles-hors-fiche.md`.

### Produit
- n° 77 travail sans connexion (sujet d'architecture, à dire à l'utilisateur plutôt qu'à appliquer seul) : `references/fiches/regles-hors-fiche.md`.

## Règles détaillées

`references/regles-detaillees.md` : 104 règles d'écran de plus, tirées des mêmes vidéos, qui ne contredisent aucun choix (rangées le 2026-12-20), par thème : espacement, texte, couleur, boutons, formulaires, actions, navigation, messages, attente, données, téléphone, accessibilité, honnêteté, écrans types (connexion, accueil, réglages, opérations d'argent, messages ; exemple d'origine : paiements). **À lire avant de concevoir ou de relire un écran** : la section de chaque thème que l'écran touche (un formulaire : SAI, CTL, ACT ; une liste : DON, NAV, MOB ; un écran d'attente : ATT, MSG), et la même section dans « Règles d'interface détaillées » de `../ui-kit/DESIGN.md` pour les composants. Un constat cite l'identifiant (« SAI-14 »). Celles marquées « À trancher » ne s'appliquent pas avant le choix de l'utilisateur.

## Fiches d'éléments

Une fiche décrit un élément (bouton, état, tableau, tête de page…) : une seule représentation par rôle et, pour chaque endroit (tête de page grand écran, tête de page téléphone, ligne de tableau, carte de liste, dialogue, formulaire), ce qu'elle devient.
- **Où** : fiches `C-xx` de ce skill, `references/fiches/` (quel composant prendre pour quel rôle et comment il se comporte selon le contexte : mise en page, actions, vocabulaire, messages, formulaires, couleur d'état, listes, navigation ; contextes génériques, valables pour tout projet) ; fiches `K-xx` du ui-kit, `docs/fiches/` du dépôt `../ui-kit` (aspect d'un composant) ; fiches `S-xx` d'un projet, `docs/maquettes/fiches/` ou équivalent (assemblages propres au projet). Chaque dossier a un `LISEZ-MOI.md`.
- **Ordre de lecture avant de concevoir ou de relire un écran** : la fiche du projet, puis la fiche C, puis la fiche K. Une règle vit dans une seule fiche ; les autres y renvoient.
- **Règle D734** (2026-12-20 ; décision de l'utilisateur, consignée dans le projet Syndeo) : un choix de l'utilisateur ne change que par un nouveau choix de sa part, sur des rendus A et B. Le designer ne tranche que ce que l'utilisateur n'a pas tranché. Une source qui contredit un choix daté est « en retard » et se corrige ; on ne remplace jamais le choix.

## Ce qui n'est pas ici
- Règles détaillées des composants (205, mêmes vidéos) : `../ui-kit/DESIGN.md`, section « Règles d'interface détaillées ».
- Comportements des composants et réglages des thèmes (ombres, gris, tailles de texte, espacements, durées, focus) : `../ui-kit/DESIGN.md`, section « Décisions du 2026-12-20 ».
- Choix propres à un projet (identité, coque, menu, breakpoints, tuiles) : son `DESIGN.md`.

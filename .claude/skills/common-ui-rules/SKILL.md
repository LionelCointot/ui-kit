---
name: common-ui-rules
description: Règles d'interface communes à tous les projets, choisies par l'utilisateur le 2026-12-20 sur des rendus comparés au code (sources : vidéos de design d'interface, règles d'Apple, textes du ui-kit). Composition d'un écran, couleur à l'écran, états et pastilles, compteurs, actions et confirmations, suppression et annulation, téléphone, recherche, graphiques, champs d'aide, focus à l'arrivée d'une étape ; en annexe, 100 règles d'écran détaillées (formulaires, navigation, messages, attente, données, téléphone, écrans types). À utiliser dès qu'on conçoit, maquette, code ou relit un écran, avec le DESIGN.md du projet et celui du ui-kit, et pour la règle « vérifier dans le code » avant d'affirmer ce que fait un composant ou un écran.
---

# Règles d'interface communes

Ces règles valent pour tous les projets qui ont un écran. Elles ont été choisies une à une par l'utilisateur le 2026-12-20, en regardant deux rendus côte à côte : ce que fait le code du ui-kit ou de Syndeo, et ce que demande une règle (vidéos de design d'interface relevées le 2026-12-19, règles d'Apple, textes du kit). Trace complète, avec la preuve de chaque rendu : dépôt syndeo, `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/choix-2026-12-20.md`. « n° » = numéro du choix dans cette trace ; les codes entre parenthèses (FRM-05, ACT-01…) sont les règles des vidéos.

## Ordre de priorité

1. `DESIGN.md` du projet (ses choix propres priment, ils sont datés).
2. `../ui-kit/DESIGN.md` : composants, thèmes, espacements. Sa section « Décisions du 2026-12-20, à appliquer au code » dit ce que les composants vont faire ; **tant qu'une décision n'y est pas codée, le code du kit fait foi**.
3. Ce skill : comment composer un écran avec ces composants.
4. `apple-hig-rules`, puis `ui-ux-pro-max` : références, jamais au-dessus d'un choix écrit.

**Impeccable ne lit que `PRODUCT.md` et `DESIGN.md` du projet** (et `.impeccable/design.json`), jamais ce skill ni le `DESIGN.md` du kit. Le `DESIGN.md` de chaque projet reprend donc ces règles et les décisions du kit qui le concernent, au format d'Impeccable (frontmatter de jetons, puis Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts), avec leur numéro ; les sources restent ce skill et le kit, qui font foi en cas d'écart. Contrôle : `.claude/skills/impeccable/scripts/impeccable doctor --json` ne relève rien. Exemple : le `DESIGN.md` de Syndeo.

Deux règles qui se contredisent : ne pas trancher seul. Montrer les deux rendus côte à côte (A et B, avec les vrais jetons), l'utilisateur choisit, le choix s'écrit dans le `DESIGN.md` du projet.

## Vérifier dans le code

Leçon du 2026-12-20 : une première comparaison faite d'après les textes (`DESIGN.md`, skills) était fausse sur des dizaines de points ; quatre textes du kit contredisaient son propre code.
- Ce que fait un composant ou un écran (couleur, taille, espace, durée, focus, état) se lit dans le code, avec `fichier:ligne`, ou se mesure sur l'écran rendu (capture, styles calculés). Un `DESIGN.md` décrit l'intention, pas forcément le code.
- Un constat cite sa preuve. Sans preuve, il s'écrit « non vérifié ».
- Un écart entre un texte et le code est un constat à part : dire lequel des deux a raison est une question pour l'utilisateur.

## Les règles

### Surfaces et couleur à l'écran
- **n° 3 Grouper par le fond, pas par un cadre.** Un bloc de saisie (un titulaire, un lot) se pose sur un fond d'un cran plus foncé, sans cadre ; le cadre reste libre pour dire « sélectionné » (FRM-05, FRM-01).
- **n° 7 Un tableau dans une carte n'a pas de cadre à lui** : seulement ses traits de lignes ; une seule surface, la carte (FRM-19, FRM-13).
- **n° 10 Survol d'une grande tuile de navigation** (carte de rubrique, sans lien `lc-card`) : la surface se teinte de 8 %, rien ne bouge. La carte à lien du kit, elle, garde son soulèvement (`../ui-kit/DESIGN.md`, n° 11) (MVT-02).
- **n° 23 La couleur forte est réservée à l'action.** En-tête et bandeaux neutres ; la couleur de la marque va sur l'accent (boutons, liens, élément actif), pas sur une grande surface (COU-01).

### États, pastilles et compteurs
- **n° 48 Quatre teintes d'état dans une liste : gris, orange, vert, rouge.** Un état « lu » passe en gris, « résolu » en vert ; le mot et l'icône distinguent les états, pas la couleur seule (MSG-18).
- **n° 88 La pastille (`lc-badge`) est réservée à ce qui doit sauter aux yeux** : l'échu et le retard. Les autres états s'écrivent en texte, avec un petit point coloré dans une liste (composant : `../ui-kit/DESIGN.md`, n° 50).
- **n° 49 Pastille petite** : 20 à 22 px de haut, texte de 12 px (variante `small` du kit), pour que le nom de la ligne reste lu le premier (MSG-22).
- **n° 47 Compteur d'une entrée de menu** : un nombre qui dit « combien » en texte discret ; le rouge seulement pour ce qui demande une décision ; un point pour « ça a changé » ; jamais un nombre et un point sur la même ligne (MSG-14, MSG-17).

### Actions
- **n° 29 Un mot sous chaque bouton d'icône**, partout : une icône qu'on devine devient un coup d'œil (CTL-47).
- **n° 30 Sur une fiche, l'action courante est visible, les rares sont derrière « Plus »** (CTL-48). Pour une ligne de liste, la règle du kit (une action seule, ou seulement le menu ⋮) reste.
- **n° 71 Retirer une ligne d'une liste passe par le menu ⋮ de la ligne**, pas par un bouton sur chaque ligne (ECR-25).
- **n° 74 Un bouton grisé dit pourquoi**, dans une info-bulle (le bouton reste focalisable). Sur téléphone, où l'info-bulle ne s'affiche pas, la raison s'écrit près du bouton (ECR-22).
- **n° 81 « Continuer » reste actif quand un champ obligatoire est vide** ; au clic, il refuse et dit ce qui manque. Le bouton d'envoi d'un message, lui, est éteint tant qu'il n'y a rien à envoyer (`../ui-kit/DESIGN.md`, n° 35).
- **n° 75 Les options secondaires d'un titre n'apparaissent qu'au survol** et au focus clavier ; sur téléphone, sans survol, elles restent visibles (ECR-02).
- **n° 79 Partager : « Copier le lien » est le bouton principal** (ECR-19).

### Retirer et supprimer
Lecture proposée des choix 68, 69 et 70, à confirmer par l'utilisateur.
- **n° 68 Une action réversible se fait tout de suite**, avec « Annuler » pendant 5 s ; ce qu'on retire doit vraiment pouvoir revenir. Une action irréversible ou financière garde une confirmation (ACT-01).
- **n° 70 Les boutons d'une confirmation disent ce qui arrive**, en miroir : « Garder la clé » / « Retirer la clé ». Ce choix va contre Apple RET-10 (« Annuler ») : il a été fait en le sachant (MSG-12).
- Voir n° 69 : l'appui maintenu (composant du kit, `../ui-kit/DESIGN.md`) remplace la confirmation quand on retire souvent la même sorte d'élément.

### Téléphone
- **n° 67 L'action principale d'un écran est en bas, pleine largeur**, au-dessus de la barre du bas (MOB-05).
- **n° 64 Les onglets d'une page deviennent un contrôle segmenté** jusqu'à cinq ; au-delà, une feuille du bas (NAV-37).

### Recherche et saisie
- **n° 37 Le texte indicatif d'une recherche dit ce qu'elle couvre** (par exemple « Factures, personnes, fichiers »), pas « Rechercher » (NAV-10).
- **n° 46 Une recherche qui charge garde les anciens résultats**, montre un fin trait sous le champ et remplace les lignes une à une ; pas de roue qui tourne (NAV-22).
- **n° 72 À l'arrivée sur une étape, le curseur est dans le premier champ** ; l'étape s'annonce autrement (titre de la page, région annoncée) (ECR-01).
- **n° 76 Ligne d'aide d'un champ en gris pâle, avec le raccourci** (« Entrée pour envoyer », sur ordinateur seulement). **À trancher** : le gris du rendu (environ 2,1:1) est sous le contraste de 4,5:1 qu'un projet peut exiger pour tout texte ; tant que ce n'est pas tranché, le contraste écrit dans le `DESIGN.md` du projet s'applique (ECR-03).

### Tableaux et graphiques
- **n° 54 Colonne de montants : le symbole dans l'en-tête** (« Montant (€) »), les cellules n'ont que les chiffres (DON-15).
- **n° 56 Le nom de chaque courbe au bout de la courbe**, sans légende (il faut de la place à droite) (DON-21). Le graphique du kit ne sait pas encore retirer la légende d'une courbe.
- **n° 57 Une série en couleur d'accent, les autres en gris** quand une série compte plus que les autres (DON-20).
- **n° 58 Au-delà de cinq séries, un tableau triable** plutôt qu'un graphique avec « Autres » (DON-22).

### Produit
- **n° 77 Travail sans connexion : les modifications attendent dans une file, avec un compteur visible** (ACT-18, ATT-07). Sujet d'architecture du produit ; il peut contredire une décision écrite du projet (« pas de mode hors ligne ») : le dire à l'utilisateur plutôt que l'appliquer seul.

## Règles détaillées

`references/regles-detaillees.md` : 100 règles d'écran de plus, tirées des mêmes vidéos, qui ne contredisent aucun choix (rangées le 2026-12-20), par thème : espacement, texte, couleur, boutons, formulaires, actions, navigation, messages, attente, données, téléphone, accessibilité, honnêteté, écrans types (connexion, accueil, réglages, factures, messages). **À lire avant de concevoir ou de relire un écran** : la section de chaque thème que l'écran touche (un formulaire : SAI, CTL, ACT ; une liste : DON, NAV, MOB ; un écran d'attente : ATT, MSG), et la même section dans « Règles d'interface détaillées » de `../ui-kit/DESIGN.md` pour les composants. Un constat cite l'identifiant (« SAI-14 »). Celles marquées « À trancher » ne s'appliquent pas avant le choix de l'utilisateur.

## Ce qui n'est pas ici
- Règles détaillées des composants (205, mêmes vidéos) : `../ui-kit/DESIGN.md`, section « Règles d'interface détaillées ».
- Comportements des composants et réglages des thèmes (ombres, gris, tailles de texte, espacements, durées, focus) : `../ui-kit/DESIGN.md`, section « Décisions du 2026-12-20 ».
- Choix propres à un projet (identité, coque, menu, breakpoints, tuiles) : son `DESIGN.md`.

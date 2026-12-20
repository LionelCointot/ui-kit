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

## Les règles

### Surfaces et couleur à l'écran
Une couleur nommée dans une règle (rouge, orange, gris, bleu…) désigne le rôle de couleur du thème, c'est-à-dire le jeton (`error`, `warning`, `neutral`, `primary`…), jamais une valeur écrite en dur. Voir aussi SYS-04 (`references/fiches/C-01-mise-en-page.md`).

- **n° 3 Grouper par le fond, pas par un cadre.** Un bloc de saisie (un groupe de champs liés) se pose sur un fond d'un cran plus foncé, sans cadre ; le cadre reste libre pour dire « sélectionné » (FRM-05, FRM-01).
- **n° 7 Un tableau dans une carte n'a pas de cadre à lui** : seulement ses traits de lignes ; une seule surface, la carte (FRM-19, FRM-13).
- **n° 10 Survol d'une grande tuile de navigation** : la tuile est une carte à lien du kit (`lc-card` avec `lcCardLink`) ; elle suit la règle de survol de toute carte à lien (fiche `K-07-carte-de-contenu.md`, n° 11 ; D590 : décision de l'utilisateur, consignée dans le projet Syndeo). Le n° 10 d'origine (« la surface se teinte de 8 % ») est remplacé par la recommandation acceptée (D590, MVT-02).
- **n° 23 La couleur forte est réservée à l'action.** En-tête et bandeaux neutres ; la couleur de la marque va sur l'accent (boutons, liens, élément actif), pas sur une grande surface (COU-01).

### États, pastilles et compteurs
- **n° 48 Couleur d'état : pas de vert** (D581, confirmé le 2026-12-20 contre le n° 48 d'origine ; décision de l'utilisateur, consignée dans le projet Syndeo). Gris pour ce qui est en ordre (fait, payé, résolu, lu : la réussite est grise elle aussi, D736), orange pour ce qui est à surveiller, rouge pour l'échu, le retard et le refus, `info` pour l'attente d'un tiers. Le mot et l'icône distinguent les états, pas la couleur seule (MSG-18). Fiche : `references/fiches/C-06-couleur-d-etat.md`.
- **n° 88 La pastille (`lc-badge`) est réservée à ce qui doit sauter aux yeux** : l'échu et le retard. Les autres états s'écrivent en texte, avec un petit point coloré dans une liste (composant : `../ui-kit/DESIGN.md`, n° 50).
- **n° 49 Pastille petite** (taille et variante : fiche `K-02-etat.md`), pour que le nom de la ligne reste lu le premier (MSG-22).
- **n° 47 Compteur d'une entrée de menu** : un nombre qui dit « combien » en texte discret ; le rouge seulement pour ce qui demande une décision ; un point pour « ça a changé » ; lecture combinée des n° 47 et 82 : proposée, à confirmer (MSG-14, MSG-17).

### Actions
- **n° 29 Un mot sous le bouton d'icône d'une action de page, selon l'endroit** (D737 E, 2026-12-20 ; décision de l'utilisateur, consignée dans le projet Syndeo) : tête de page, grand écran et téléphone, icône avec le mot dessous, sans cadre ; ligne de tableau, icône seule, info-bulle au survol, nom accessible « action + objet » ; carte de liste sur téléphone, ⋮ seul (une action unique garde son mot dans un petit bouton). Le retour reste un chevron seul ; l'action principale reste un bouton plein. « Partout » est abandonné : l'utilisateur a dit qu'une règle ne s'applique pas de la même façon sur toutes les vues (CTL-47). Fiche : `references/fiches/C-02-actions-selon-l-endroit.md`.
- **n° 30 Sur une fiche, l'action courante est visible, les rares sont derrière « Plus »** (CTL-48). Pour une ligne de liste, la règle du kit (une action seule, ou seulement le menu ⋮) reste.
- **n° 71 Retirer une ligne d'une liste passe par le menu ⋮ de la ligne**, pas par un bouton sur chaque ligne (ECR-25). Choix en vigueur tant que la question « ligne dont la seule action est Retirer » (D737 E : icône seule) n'est pas tranchée.
- **n° 74 Un bouton grisé dit pourquoi**, dans une info-bulle (le bouton reste focalisable). Sur téléphone, où l'info-bulle ne s'affiche pas, la raison s'écrit près du bouton (ECR-22, proposé).
- **n° 81 « Continuer » reste actif quand un champ obligatoire est vide** ; au clic, il refuse et dit ce qui manque. Le bouton d'envoi d'un message, lui, est éteint tant qu'il n'y a rien à envoyer (`../ui-kit/DESIGN.md`, n° 35).
- **n° 75 Les options secondaires d'un titre n'apparaissent qu'au survol** et au focus clavier ; sur téléphone, sans survol, elles restent visibles (ECR-02).
- **n° 79 Partager : « Copier le lien » est le bouton principal** (ECR-19).

### Retirer et supprimer
Lecture des choix 68, 69, 70 et 80, confirmée par l'utilisateur le 2026-12-20 (D735, question 14 ; décision de l'utilisateur, consignée dans le projet Syndeo). Fiche : `references/fiches/C-03-vocabulaire-et-confirmation.md`.
- **n° 68 Une action réversible se fait tout de suite**, avec « Annuler » dans un toast (durée : `K-05-toast-et-bandeau.md`) ; ce qu'on retire doit vraiment pouvoir revenir. Une action irréversible ou financière garde une confirmation (ACT-01).
- **n° 70 Les boutons d'une confirmation disent ce qui arrive**, en miroir : « Garder la clé » / « Retirer la clé », le focus sur le bouton qui garde (n° 80). Ce choix va contre Apple RET-10 (« Annuler ») : il a été fait en le sachant (MSG-12). Les verbes : « Retirer » ôte de la liste, « Supprimer » détruit, « Détruire » ne sert que pour un document (D735).
- Voir n° 69 : l'appui maintenu (composant du kit, `../ui-kit/DESIGN.md`) remplace la confirmation quand on retire souvent la même sorte d'élément.

### Téléphone
- **n° 67 L'action principale d'un écran est en bas, pleine largeur**, au-dessus de la barre du bas quand elle est visible (cachée pendant un parcours de saisie, D735 question 18) (MOB-05) ; pas d'action en haut à droite de la page sur téléphone (D737 E).
- **n° 64 Les onglets d'une page deviennent un contrôle segmenté** jusqu'à cinq ; au-delà, une feuille du bas (NAV-37).

### Recherche et saisie
- **n° 37 Le texte indicatif d'une recherche dit ce qu'elle couvre** (exemple choisi : « Factures, personnes, fichiers » ; neutre : « Éléments, personnes, fichiers »), pas « Rechercher » (NAV-10).
- **n° 46 Une recherche qui charge garde les anciens résultats**, montre un fin trait sous le champ et remplace les lignes une à une ; pas de roue qui tourne (NAV-22).
- **n° 72 À l'arrivée sur une étape, le curseur est dans le premier champ** ; l'étape s'annonce autrement (titre de la page, région annoncée) (ECR-01).
- **n° 76 Ligne d'aide d'un champ en gris pâle, avec le raccourci** (« Entrée pour envoyer », sur ordinateur seulement). **Tranché** (D736, question 11 ; D737 B et C ; décision de l'utilisateur, consignée dans le projet Syndeo) : pas le gris pâle du rendu (environ 2,1:1), qui est sous les 4,5:1 exigés pour tout texte ; la ligne d'aide prend le gris de texte secondaire unique (valeurs et contraste : fiche `K-03-champ.md`) (ECR-03).

### Tableaux et graphiques
- **n° 54 Colonne de montants : le symbole dans l'en-tête** (« Montant (€) »), les cellules n'ont que les chiffres (DON-15).
- **n° 56 Le nom de chaque courbe au bout de la courbe**, sans légende (il faut de la place à droite) (DON-21). Le graphique du kit ne sait pas encore retirer la légende d'une courbe.
- **n° 57 Une série en couleur d'accent, les autres en gris** quand une série compte plus que les autres (DON-20).
- **n° 58 Au-delà de cinq séries, un tableau triable** plutôt qu'un graphique avec « Autres » (DON-22).

### Produit
- **n° 77 Travail sans connexion : les modifications attendent dans une file, avec un compteur visible** (ACT-18, ATT-07). Sujet d'architecture du produit ; il peut contredire une décision écrite du projet (« pas de mode hors ligne ») : le dire à l'utilisateur plutôt que l'appliquer seul.

## Règles détaillées

`references/regles-detaillees.md` : 104 règles d'écran de plus, tirées des mêmes vidéos, qui ne contredisent aucun choix (rangées le 2026-12-20), par thème : espacement, texte, couleur, boutons, formulaires, actions, navigation, messages, attente, données, téléphone, accessibilité, honnêteté, écrans types (connexion, accueil, réglages, paiements, messages). **À lire avant de concevoir ou de relire un écran** : la section de chaque thème que l'écran touche (un formulaire : SAI, CTL, ACT ; une liste : DON, NAV, MOB ; un écran d'attente : ATT, MSG), et la même section dans « Règles d'interface détaillées » de `../ui-kit/DESIGN.md` pour les composants. Un constat cite l'identifiant (« SAI-14 »). Celles marquées « À trancher » ne s'appliquent pas avant le choix de l'utilisateur.

## Fiches d'éléments

Une fiche décrit un élément (bouton, état, tableau, tête de page…) : une seule représentation par rôle et, pour chaque endroit (tête de page grand écran, tête de page téléphone, ligne de tableau, carte de liste, dialogue, formulaire), ce qu'elle devient.
- **Où** : fiches `C-xx` de ce skill, `references/fiches/` (quel composant prendre pour quel rôle et comment il se comporte selon le contexte : mise en page, actions, vocabulaire, messages, formulaires, couleur d'état, listes, navigation ; contextes génériques, valables pour tout projet) ; fiches `K-xx` du ui-kit, `docs/fiches/` du dépôt `../ui-kit` (aspect d'un composant) ; fiches `S-xx` d'un projet, `docs/maquettes/fiches/` ou équivalent (assemblages propres au projet). Chaque dossier a un `LISEZ-MOI.md`.
- **Ordre de lecture avant de concevoir ou de relire un écran** : la fiche du projet, puis la fiche C, puis la fiche K. Une règle vit dans une seule fiche ; les autres y renvoient.
- **Règle D734** (2026-12-20 ; décision de l'utilisateur, consignée dans le projet Syndeo) : un choix de l'utilisateur ne change que par un nouveau choix de sa part, sur des rendus A et B. Le designer ne tranche que ce que l'utilisateur n'a pas tranché. Une source qui contredit un choix daté est « en retard » et se corrige ; on ne remplace jamais le choix.

## Ce qui n'est pas ici
- Règles détaillées des composants (205, mêmes vidéos) : `../ui-kit/DESIGN.md`, section « Règles d'interface détaillées ».
- Comportements des composants et réglages des thèmes (ombres, gris, tailles de texte, espacements, durées, focus) : `../ui-kit/DESIGN.md`, section « Décisions du 2026-12-20 ».
- Choix propres à un projet (identité, coque, menu, breakpoints, tuiles) : son `DESIGN.md`.

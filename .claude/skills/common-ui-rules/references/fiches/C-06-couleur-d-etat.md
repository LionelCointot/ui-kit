# C-06 · Couleur d'état : une règle, partout

**Rôle** : un même état porte la même couleur, le même mot et la même icône sur tous les écrans, dans toutes les mises en page et variantes (D581). Pas de vert : tout ce qui est en ordre reste gris (`neutral`), la réussite aussi (D736, question 12).

**Aspect** : point, pastille, icône et mot : `K-02-etat.md` ; étiquette et marque : `K-17-etiquette-et-marque.md`. Teintes, tailles et forme y sont écrites, une seule fois. Cette fiche dit quand une pastille, quand une couleur, et où l'écrire.

## Quelle couleur pour quel état (D581, confirmée le 2026-12-20 contre le n° 48)
Quatre rôles : neutre pour tout ce qui est en ordre (jamais de vert), avertissement pour ce qui est à surveiller, erreur pour l'échu, le retard, le refus et le bloquant, `info` pour l'attente d'un tiers. Teintes et correspondance exacte : `K-02-etat.md`.

Toujours un mot, et une icône ou un point : jamais la couleur seule.

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Ligne de liste ou de tableau, grand écran | Petit point coloré et mot, sans fond (n° 50). En attendant le point dans le kit : icône et mot. |
| Carte de liste, téléphone | Même forme ; le titre à gauche, l'état à droite (D727). |
| Tête de fiche | L'état est sous le titre (D735, question 22). |
| Échu et retard | **Seul cas de pastille** (n° 88, 49 ; D736 question 5) ; taille et forme : `K-02-etat.md`. |
| Délai | « Avant le … » ou « échu depuis … », texte avec icône ; rouge (`error`) seulement si échu. |
| « Expire bientôt » | Texte avec icône, sans pastille (D735, question 6). |
| Toast, bandeau | Icône (coche grise, `neutral`, pour la réussite) ; voir `C-04`. |
| Carte de chiffre | Neutre ; son libellé porte l'état. Une carte de chiffre pleine (D582 ; exemple d'application : la carte de solde ; décision de l'utilisateur, consignée dans le projet Syndeo ; elle l'emporte sur le n° 23) ; généralisation « au plus une par page, l'application choisit laquelle » : proposé, à confirmer ; D738 q31 dit seulement que D582 ne vaut que pour les cartes de chiffres de la comptabilité et que le tableau de bord garde sa carte pleine (`K-11-carte-de-chiffre.md`). |

## Autres règles
- **Même état, même mot, même icône** : un tableau unique des libellés d'état métier, dans la fiche de chaque projet.
- **Une icône ne sert qu'à un état (MSG-20)** ; un verbe sur une pastille ressemble à un bouton, on nomme l'état (MSG-21).
- **Étiquette de catégorie** (non-état) et marques « exemple », « proposé », « simulé » : `K-17-etiquette-et-marque.md` (D735, question 21).
- **Verdict d'un total** : icône et mot, gris (`neutral`) ou rouge (`error`), sans fond (D735, question 21).
- Un fait se dit une fois par écran : pas de pastille quand le libellé de la colonne dit déjà l'état.
- **Compteur du menu** : texte discret pour « combien » ; rouge (`error`) seulement pour ce qui demande une décision ; un point pour « ça a changé » (n° 47, 82). Lecture retenue (D738 q30 ; `choix-2026-12-20.md`).

## Source
D581, D582 (2026-12-14) ; choix n° 47, 49, 50, 82, 88 de l'utilisateur, 2026-12-20 ; D735 (questions 6, 21, 22), D736 (questions 5, 12) (décisions de l'utilisateur, consignées dans le projet Syndeo). Le n° 48 d'origine (quatre teintes dont le vert) est remplacé : D581 l'emporte.

## Questions ouvertes
Aucune ici. Le vert de présence en ligne (anneau d'avatar, n° 61) n'est pas un état métier : voir `K-17-etiquette-et-marque.md`.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 23** La couleur forte est réservée à l'action : en-tête et bandeaux neutres, la couleur de la marque (`primary`) sur l'accent (boutons, liens, élément actif), pas sur une grande surface ; exception : la carte de chiffre pleine (D582 ; exemple d'application : la carte de solde ; décision de l'utilisateur, consignée dans le projet Syndeo) ; sa généralisation « au plus une par page, que l'application choisit » est proposée, à confirmer (D738 q31 dit seulement que D582 ne vaut que pour les cartes de chiffres de la comptabilité ; `K-11-carte-de-chiffre.md`). (règles d'origine : **COU-01**) ; ses parts chiffrées (60/30/10, seuil de la règle d'origine) ne s'appliquent pas, le choix l'emporte ; le test du flou (trois zones, pas des confettis) reste valable. (règles d'origine : **COU-03**, partie accent) : l'accent n'est que sur la ligne choisie et le bouton principal, le reste en gris, ce qui s'accorde avec ce choix. La partie « l'état par une icône plutôt qu'une pastille » est remplacée par le n° 88 (point coloré et mot).
- **n° 47** Compteur du menu : texte discret, rouge (`error`) seulement pour une décision, un point pour « ça a changé » (lecture combinée avec le n° 82 : retenue, D738 q30). (règles d'origine : **MSG-14**, **MSG-17**) ; « vert = en ligne » de MSG-14 est retiré : pas de vert (D581 et la recommandation acceptée des Suites du 2026-12-20 ; le n° 48 d'origine gardait le vert) ; un compteur et un point sont deux objets, jamais les deux ; ne pastiller que ce qui demande une décision.
- **n° 48** Couleur d'état : pas de vert (D581 et la recommandation acceptée l'emportent) ; teintes : `K-02-etat.md`. (règles d'origine : **MSG-18**) (le n° 48 d'origine, quatre couleurs dont un vert, est remplacé par D581 et la recommandation acceptée des Suites du 2026-12-20).
- **n° 49** Pastille petite, pour que le nom de la ligne reste lu le premier. Seul porteur de la règle d'usage ; la valeur est celle du composant : `K-02-etat.md` (qui ne fait que citer le n° 49). (règles d'origine : **MSG-22**)
- **n° 88** Pastille seulement pour l'échu et le retard ; l'état s'écrit en texte, point coloré et mot.
- **COU-02** Une seule couleur d'accent, seulement là où il faut regarder (boutons, liens, chiffres clés), sur trois éléments au plus par écran ; le reste neutre.
- **MSG-15** Le point « ça a changé » s'efface dès qu'on ouvre la vue : une pastille qui reste apprend à toutes les ignorer. Vaut pour le point « ça a changé » ; le nombre de ce qui reste à traiter ne s'efface pas (n° 47, 82).
- **MSG-20** Une icône par état (coche, horloge, croix) : un homme sur 12 ne distingue pas le rouge du vert ; le mot et l'icône portent l'état, jamais la couleur seule. (Le point d'état du n° 50 reste admis : le mot porte l'état.)
- **MSG-21** Nommer l'état, pas l'action : l'état s'écrit au participe ou en nom (« En échec »), jamais au verbe d'action ; un verbe sur une pastille ressemble à un bouton (exemple d'origine : « Payé », « En échec », jamais « Payer »).
- **ECR-41** Chaque opération sur un montant dit à qui, combien, et porte un signe : moins pour une sortie, plus pour une entrée. Une entrée qui annule une sortie ne ressemble jamais à une sortie (exemple d'origine : un remboursement, un paiement).

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

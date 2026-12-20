# C-02 · Actions selon l'endroit

**Rôle** : dire ce qu'on peut faire ici, sans que la même action prenne dix formes. Une règle ne s'applique pas de la même façon sur toutes les vues : dans un tableau, il n'y a pas la place d'écrire le nom d'une action ; sur une tête de page, il y en a. Cette fiche donne une représentation par endroit (D737 E, question 8).

**Aspect** : bouton `K-01`, menu ⋮ `K-10`, icône `K-15`, tête de page `K-12`, dialogue `K-04`.

## Action principale (une par zone)
| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | Bouton plein (`solid`, `primary`), en haut à droite, sur la ligne du titre (D586). |
| Tête de page, téléphone | Bouton plein **en bas de l'écran**, au-dessus de la barre du bas quand elle est visible ; la barre est cachée pendant un parcours de saisie (D735, question 18) (n° 67) ; **rien en haut à droite** (D737 E). Forme et place réservée : `K-01-bouton.md` et `K-12-tete-de-page.md`. |
| Dialogue, formulaire | Pied : le bouton plein à droite, « Annuler » en contour à sa gauche (proposé, à confirmer ; forme : `K-12-tete-de-page.md`) ; « Annuler » ne vaut que pour un dialogue de saisie, pas pour une confirmation (`C-03`). |
| Liste vide | Bouton plein (D736, question 8). |
| Sous une liste de saisie | Bouton contour neutre (`neutral`), pas plein (D736, question 8). |

Jamais deux boutons pleins dans la même zone ; un seul bleu (couleur d'accent, `primary`) à l'écran, celui de l'action principale (D736, questions 7 et 8). Aspect et tailles : `K-01-bouton.md`.

## Actions de page : Modifier, Supprimer, ⋮ « Plus » (n° 29 selon l'endroit, D737 E)
| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | Icône avec le mot dessous, sans cadre. |
| Tête de page, téléphone | Idem : icône avec le mot dessous, sans cadre. |
| Ligne de tableau | Icône seule, info-bulle au survol ; nom accessible « action + objet » (« Modifier l'élément 12 »). Plusieurs actions : seulement le ⋮ (`K-10-menu-d-actions.md`). Une ligne dont la seule action est « Retirer » : le n° 71 (⋮ puis « Retirer ») reste le choix en vigueur tant que la question n'est pas tranchée ; D737 E, plus récent, dit « icône seule » : **à trancher** (question posée à l'utilisateur, pas de réouverture silencieuse). |
| Carte de liste, téléphone | ⋮ seul. Une action unique garde son mot, dans un petit bouton. |
| Fiche | L'action courante visible, les rares derrière « Plus », le ⋮ du kit (n° 30). |

Le **retour** reste un chevron seul, sans mot (D586, D736 question 17) : voir `C-08`. L'info-bulle ne porte jamais seule une information indispensable (pas de survol au doigt).

## Autres règles
- **Bouton grisé** : reste focalisable, la raison dans une info-bulle ; sur téléphone, la raison s'écrit près du bouton (n° 74 ; MOB-02 ; ECR-22, proposé).
- **Envoi d'un formulaire** : « Continuer » reste actif, refuse au clic et dit ce qui manque (n° 81). Seul l'envoi d'un message est éteint tant qu'il n'y a rien à envoyer (n° 35).
- **Retirer une ligne** : par le ⋮ de la ligne (n° 71) quand la ligne a plusieurs actions ; une ligne dont la seule action est « Retirer » : le n° 71 reste en vigueur tant que la question n'est pas tranchée (D737 E dit « icône seule » : **à trancher**). Verbes et confirmation : `C-03`.
- **Déclencheur d'une action destructive** : contour ou à plat neutre ; le rouge (`error`) est celui de l'entrée « Supprimer » du menu ⋮ (n° 97) ; le rouge (`error`) du bouton de la fenêtre de confirmation n'est pas décidé (proposé, à confirmer) : aucun choix ni aucune décision ne le dit ; seul le code du kit le met quand l'appel est « destructif » (`K-04-dialogue-et-feuille.md`).
- **Place de « Supprimer » sur une page de détail** : D737 E le range parmi les actions de page de la tête de page (icône avec le mot dessous) ; le n° 97 et le n° 30 le mettent dernier du menu « Plus », en rouge (`error`) : les sources ne disent pas lequel l'emporte, **à trancher** (`C-03`, `K-10-menu-d-actions.md`).
- **Options secondaires d'un titre** : visibles au survol et au focus clavier ; toujours visibles sur téléphone (n° 75 ; MOB-02, ECR-02).
- **Partager** : « Copier le lien » est le bouton principal (n° 79).
- **Un lien est un lien** (`<a>`), une action est un bouton. Fiche `K-14`.

## Source
Choix n° 29, 30, 35, 67, 71, 74, 75, 79, 81, 97 de l'utilisateur, 2026-12-20 ; D586 ; D736 (questions 7, 8, 17) ; D737 E et réponses A à E du 2026-12-20 (décisions de l'utilisateur, consignées dans le projet Syndeo ). Parole de l'utilisateur, 2026-12-20 : « tu as des règles qui ne s'appliquent pas uniformément sur toutes les vues. Par exemple, sur un tableau, on ne va pas mettre les noms des actions car il n'y a pas assez de place. »

## Questions ouvertes
Une ligne dont la seule action est « Retirer » : n° 71 (⋮) ou D737 E (icône seule), à trancher. Place de « Supprimer » sur une page de détail : tête de page ou menu « Plus », à trancher (voir « Autres règles »). Le petit bouton d'une action unique sur carte : voir `K-01-bouton.md`.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 29** Un mot sous l'icône d'une action de page, selon l'endroit (D737 E) : « partout » est remplacé. (règles d'origine : **CTL-47**)
- **n° 30** Sur une fiche, l'action courante est visible, les rares derrière « Plus » (⋮). (règles d'origine : **CTL-48**)
- **n° 67** Action principale sur téléphone : bouton plein en bas, pleine largeur. (règles d'origine : **MOB-05**)
- **n° 71** Retirer une ligne passe par le ⋮ de la ligne (choix en vigueur ; pour une ligne dont la seule action est « Retirer », D737 E dit « icône seule » : à trancher). (règles d'origine : **ECR-25**) ; la confirmation dit ce que deviennent les éléments liés (C-03).
- **n° 74** Un bouton grisé dit pourquoi, dans une info-bulle (près du bouton sur téléphone : MOB-02 ; ECR-22, proposé).
- **n° 75** Options secondaires d'un titre : au survol et au focus, visibles sur téléphone (MOB-02, ECR-02).
- **n° 79** Partager : « Copier le lien » est le bouton principal. (règles d'origine : **ECR-19**)
- **n° 81** « Continuer » reste actif et refuse au clic en disant ce qui manque.
- **CTL-01** Un seul bouton plein (couleur d'accent) par écran ou par zone ; les autres actions en contour, à plat ou en lien texte, pour que l'œil sache où se poser.
- **CTL-46** Dans une barre d'outils, garder les 3 à 5 outils servis chaque jour (seuil de la règle d'origine), comptés sur l'usage réel ; le reste derrière « Plus ».
- **CTL-49** Grouper les outils d'une barre par tâche : deux groupes courts se lisent plus vite qu'une longue rangée.
- **CTL-50** Offrir des raccourcis clavier aux experts (recherche, actions fréquentes), qui sautent le menu.
- **MOB-02** Le survol révèle des extras, jamais l'action principale : ce qui n'existe qu'au survol n'existe pas au doigt. Mettre l'action dans la carte, un glissement ou une feuille.
- **DON-10** Les actions secondaires d'une ligne ou d'une carte sont dans un seul menu « ⋮ » (visible au survol ou au focus à la souris, toujours visible au doigt) : pas un crayon par ligne, pas un mur d'icônes.
- **ECR-44** Une action d'urgence (bloquer la carte, signaler une fuite) se trouve sur l'écran de l'objet concerné, à un appui, pas enfouie dans les réglages.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

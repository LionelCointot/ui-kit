# C-02 · Actions selon l'endroit

**Rôle** : dire ce qu'on peut faire ici, sans que la même action prenne dix formes. Une règle ne s'applique pas de la même façon sur toutes les vues : dans un tableau, il n'y a pas la place d'écrire le nom d'une action ; sur une tête de page, il y en a. Cette fiche donne une représentation par endroit (D737 E, question 8).

**Aspect** : bouton `K-01`, menu ⋮ `K-10`, icône `K-15`, tête de page `K-12`, dialogue `K-04`.

## Action principale (une par zone)
| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | Bouton plein (`solid`, `primary`), en haut à droite, sur la ligne du titre (D586). |
| Tête de page, téléphone | Bouton plein, pleine largeur, **en bas**, au-dessus de la barre du bas (n° 67). **Rien en haut à droite** : pas de « + » seul (D737 E). La page réserve la place en bas. |
| Dialogue, formulaire | Pied : le bouton plein à droite, « Annuler » en contour à sa gauche. |
| Liste vide | Bouton plein (D736, question 8). |
| Sous une liste de saisie | Bouton contour gris, pas plein (D736, question 8). |

Jamais deux boutons pleins dans la même zone ; un seul bleu à l'écran, celui de l'action principale ; plus de grand bouton ni de bouton orange (D736, questions 7 et 8).

## Actions de page : Modifier, Supprimer, ⋮ « Plus » (n° 29 selon l'endroit, D737 E)
| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | Icône avec le mot dessous, sans cadre. |
| Tête de page, téléphone | Idem : icône avec le mot dessous, sans cadre. |
| Ligne de tableau | Icône seule, info-bulle au survol ; nom accessible « action + objet » (« Modifier la facture 12 »). Plusieurs actions : seulement le ⋮ (n° 71). |
| Carte de liste, téléphone | ⋮ seul. Une action unique garde son mot, dans un petit bouton. |
| Fiche | L'action courante visible, les rares derrière « Plus », le ⋮ du kit (n° 30). |

Le **retour** reste un chevron seul, sans mot (D586, D736 question 17) : voir `C-08`. L'info-bulle ne porte jamais seule une information indispensable (pas de survol au doigt).

## Autres règles
- **Bouton grisé** : reste focalisable, la raison dans une info-bulle ; sur téléphone, la raison s'écrit près du bouton (n° 74).
- **Envoi d'un formulaire** : « Continuer » reste actif, refuse au clic et dit ce qui manque (n° 81). Seul l'envoi d'un message est éteint tant qu'il n'y a rien à envoyer (n° 35).
- **Retirer une ligne** : par le ⋮ de la ligne (n° 71). Verbes et confirmation : `C-03`.
- **Déclencheur d'une action destructive** : contour ou à plat neutre ; le rouge n'apparaît que dans le dialogue de confirmation et dans l'entrée « Supprimer » du menu (n° 97).
- **Options secondaires d'un titre** : visibles au survol et au focus clavier ; toujours visibles sur téléphone (n° 75).
- **Partager** : « Copier le lien » est le bouton principal (n° 79).
- **Un lien est un lien** (`<a>`), une action est un bouton. Fiche `K-14`.

## Source
Choix n° 29, 30, 35, 67, 71, 74, 75, 79, 81, 97 (2026-12-20) ; D586 ; D736 (questions 7, 8, 17) ; D737 E et réponses A à E du 2026-12-20 (décisions de l'utilisateur, projet Syndeo ; D737 en cours d'écriture dans le dépôt Syndeo). Parole de l'utilisateur, 2026-12-20 : « tu as des règles qui ne s'appliquent pas uniformément sur toutes les vues. Par exemple, sur un tableau, on ne va pas mettre les noms des actions car il n'y a pas assez de place. »

## Code à aligner
D'après l'inventaire des actions (non revérifié) : 5 écrans avec « + » seul en haut sur téléphone (`app/tickets/ticket-list-page.component.html:3`, `app/fournisseurs/suppliers-list.component.ts:53`, `app/import/import-lots-page.component.ts:46`, `app/shell/group-page.component.html:7,9`, `app/comptabilite/compte/account-route.component.ts:38`) ; une action cachée sur téléphone (`app/comptabilite/budgets/budgets-list.component.ts:50`) ; 4 tableaux avec action et ⋮ ensemble ; 77 boutons grisés dont 46 non focalisables. Le kit n'a pas de pied d'écran pour téléphone ni d'action de page « icône et mot ».

## Questions ouvertes
Aucune sur le fond. Taille du « petit bouton » d'une action unique sur carte : non écrite, à fixer dans la fiche `K-01`.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 29** Un mot sous l'icône d'une action de page, selon l'endroit (D737 E) : « partout » est remplacé.
- **n° 30** Sur une fiche, l'action courante est visible, les rares derrière « Plus » (⋮).
- **n° 67** Action principale sur téléphone : bouton plein en bas, pleine largeur.
- **n° 71** Retirer une ligne passe par le ⋮ de la ligne.
- **n° 74** Un bouton grisé dit pourquoi, dans une info-bulle (près du bouton sur téléphone).
- **n° 75** Options secondaires d'un titre : au survol et au focus, visibles sur téléphone.
- **n° 79** Partager : « Copier le lien » est le bouton principal.
- **n° 81** « Continuer » reste actif et refuse au clic en disant ce qui manque.
- **CTL-01** Un seul bouton plein (couleur d'accent) par écran ou par zone ; les autres actions en contour, à plat ou en lien texte, pour que l'œil sache où se poser.
- **CTL-46** Dans une barre d'outils, garder les 3 à 5 outils servis chaque jour, comptés sur l'usage réel ; le reste derrière « Plus ».
- **CTL-49** Grouper les outils d'une barre par tâche : deux groupes courts se lisent plus vite qu'une longue rangée.
- **CTL-50** Offrir des raccourcis clavier aux experts (recherche, actions fréquentes), qui sautent le menu.
- **MOB-02** Le survol révèle des extras, jamais l'action principale : ce qui n'existe qu'au survol n'existe pas au doigt. Mettre l'action dans la carte, un glissement ou une feuille.
- **DON-10** Les actions secondaires d'une ligne ou d'une carte sont dans un seul menu « ⋮ » (visible au survol ou au focus à la souris, toujours visible au doigt) : pas un crayon par ligne, pas un mur d'icônes.
- **ECR-44** Une action d'urgence (bloquer la carte, signaler une fuite) se trouve sur l'écran de l'objet concerné, à un appui, pas enfouie dans les réglages.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

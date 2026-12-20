# C-03 · Vocabulaire et confirmation : retirer, supprimer, détruire

**Rôle** : la personne sait ce qui va arriver avant de cliquer, et peut revenir en arrière quand c'est possible.

**Aspect** : dialogue `K-04`, toast `K-05`, bouton `K-01`, menu ⋮ `K-10`.

## Les trois verbes (D735, question 14)
- **Retirer** : ôte de la liste ; l'objet existe encore ailleurs.
- **Supprimer** : détruit l'objet.
- **Détruire** : seulement pour un document ; à vérifier dans chaque projet.
- Un verbe d'action ne sert pas à nommer un état (MSG-21) ; les verbes sont à l'infinitif, un seul par action.

## Comment on confirme
| Cas | Règle |
|---|---|
| Action qu'on peut défaire | Faite **tout de suite**, un toast « Annuler » (n° 68 ; durée : `K-05-toast-et-bandeau.md`). Ce qu'on retire doit vraiment pouvoir revenir. |
| Action irréversible ou financière | Une fenêtre aux **verbes en miroir** (exemple d'application, Syndeo, texte du choix n° 70 : « Garder la clé » / « Retirer la clé »). Le focus part sur le bouton qui **garde** (n° 70, 80). |
| Même sorte d'élément retiré souvent | L'appui maintenu remplace la confirmation (n° 69 ; durée et composant : `K-01-bouton.md`). |
| Suppression d'un objet entier | Pas de zone de danger en bas de page : « Supprimer » est dans le menu « Plus » et une fenêtre de confirmation suit (ACT-08 écartée, D738 q20). |

« Supprimer » s'écrit en rouge (`error`) dans le menu ⋮ (n° 97) ; le bouton d'une fenêtre de confirmation d'une action destructive est en rouge (`error`) (D738 q16, voir `C-02`) ; dans la confirmation, le bouton qui garde est à gauche et le verbe de l'action à droite, là où va d'habitude « Enregistrer » (D738 q17, `K-04-dialogue-et-feuille.md`). « Annuler » : mot d'un dialogue de saisie, pas d'une confirmation (`K-04-dialogue-et-feuille.md`) ; sa place à gauche du bouton plein est proposée, à confirmer (`C-02`). Le choix des verbes en miroir va contre Apple RET-10 (« Annuler ») : il a été fait en le sachant.

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Ligne de tableau | Retirer : voir `C-02` (⋮ du n° 71 quand il y a plusieurs actions ; pour une action unique, icône poubelle seule au survol de la ligne et au focus clavier, D738 q19) ; réversible : immédiat et toast ; sinon fenêtre. |
| Carte de liste, téléphone | Même chose, par l'action de la carte (`C-02`) ; le toast reste visible au-dessus de la barre du bas. |
| Tête de page (fiche) | « Supprimer » ouvre la fenêtre, jamais d'effet sur un simple clic. Sa place : dernier du menu « Plus », en rouge (`error`) (n° 97 et n° 30 ; D738 q18, qui revient sur D737 E pour cette place) (`C-02`, `K-10-menu-d-actions.md`). |
| Dialogue | Deux boutons : le bouton qui garde reçoit le focus ; le bouton qui garde est à gauche, le verbe de l'action à droite ; ACT-06 (le destructeur jamais à la place habituelle) n'est pas retenue (D738 q17). |
| Formulaire | Quitter avec une saisie non enregistrée : on sort sans question et le brouillon est gardé (ACT-20, D738 q15). |

## Source
Choix n° 68, 69, 70, 71, 80, 97 de l'utilisateur, 2026-12-20 ; D738 (questions 15 à 20). **D735, question 14** (2026-12-20) : lecture des choix 68, 69, 70 et 80 confirmée, verbes fixés (décision de l'utilisateur, consignée dans le projet Syndeo). MSG-12, MSG-21, ACT-06.

## Questions ouvertes
- ACT-02 (corbeille avec délai) et « Supprimer détruit » : à rapprocher ; non tranché.
- « Détruire » : emploi à vérifier dans chaque projet.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 68** Action réversible : faite tout de suite, « Annuler » dans un toast, pendant la durée de `K-05-toast-et-bandeau.md`. (règles d'origine : **ACT-01**) .
- **n° 70** Confirmation aux verbes en miroir (exemple d'application, Syndeo : « Garder la clé » / « Retirer la clé »), confirmé par D735.
- **ACT-02** Supprimer est un état, pas un événement : marquer « supprimé », garder dans une corbeille avec un délai pour annuler (14 ou 30 jours selon l'enjeu ; seuil de la règle d'origine), puis effacer pour de bon.
- **ACT-08** Zone de danger en dernière position de la page, encadrée (bordure rouge, jeton `error`) et titrée ; supprimer l'objet y exige de taper son nom, bouton inactif tant qu'il ne correspond pas. (écartée : pas de zone de danger, D738 q20 ; à reprendre le jour où une suppression détruit tout un ensemble)
- **ACT-20** Fermeture avec du travail non enregistré : beforeunload demande confirmation. Remplacée (D738 q15) : on sort sans question et la saisie est gardée en brouillon ; au retour elle est là, avec un mot discret (« Brouillon repris ») et un moyen de repartir de zéro ; dire où le brouillon est gardé et le retirer à l'envoi.
- **ECR-42** Avant l'envoi d'un transfert d'argent, un écran récapitule à qui, combien et quand l'argent arrive : un mauvais nom se voit avant que l'argent parte (exemple d'origine : paiement, virement).

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

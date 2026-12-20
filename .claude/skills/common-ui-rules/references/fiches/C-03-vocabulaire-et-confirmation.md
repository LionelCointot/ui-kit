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
| Suppression d'un objet entier | Zone de danger en bas de page, nom à taper : **à trancher** (ACT-08, voir questions). |

« Supprimer » s'écrit en rouge (`error`) dans le menu ⋮ (n° 97) ; le rouge (`error`) du bouton d'une fenêtre de confirmation n'est pas décidé (proposé, à confirmer, voir `C-02`) : aucun choix ni aucune décision (D735 à D737, réponses du 2026-12-20) ne le dit ; seul le code du kit le met quand l'appel est « destructif » (`K-04-dialogue-et-feuille.md`, comportement du code, pas un choix). « Annuler » : mot d'un dialogue de saisie, pas d'une confirmation (`K-04-dialogue-et-feuille.md`) ; sa place à gauche du bouton plein est proposée, à confirmer (`C-02`). Le choix des verbes en miroir va contre Apple RET-10 (« Annuler ») : il a été fait en le sachant.

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Ligne de tableau | Retirer : voir `C-02` (⋮, n° 71, en vigueur ; pour une action unique D737 E dit « icône seule » : **à trancher**) ; réversible : immédiat et toast ; sinon fenêtre. |
| Carte de liste, téléphone | Même chose, par l'action de la carte (`C-02`) ; le toast reste visible au-dessus de la barre du bas. |
| Tête de page (fiche) | « Supprimer » ouvre la fenêtre, jamais d'effet sur un simple clic. Sa place (icône avec le mot en tête de page, D737 E ; ou dernier du menu « Plus », en rouge (`error`), n° 97 et n° 30) : **à trancher** (`C-02`, `K-10-menu-d-actions.md`). |
| Dialogue | Deux boutons : le bouton qui garde reçoit le focus ; le bouton destructeur n'est pas à la place du bouton de confirmation habituel (ACT-06, du kit). |
| Formulaire | Quitter avec une saisie non enregistrée : prévenir ou garder le brouillon (ACT-20, à trancher). |

## Source
Choix n° 68, 69, 70, 71, 80, 97 de l'utilisateur, 2026-12-20. **D735, question 14** (2026-12-20) : lecture des choix 68, 69, 70 et 80 confirmée, verbes fixés (décision de l'utilisateur, consignée dans le projet Syndeo). MSG-12, MSG-21, ACT-06.

## Questions ouvertes
- ACT-08 (zone de danger, bordure rouge, jeton `error`) : contredit la règle du rouge du kit ; à trancher sur rendus A et B.
- ACT-02 (corbeille avec délai) et « Supprimer détruit » : à rapprocher ; non tranché.
- ACT-20 (garde de sortie : alerte du navigateur ou brouillon gardé) : à trancher.
- « Détruire » : emploi à vérifier dans chaque projet.
- Place de « Supprimer » sur une page de détail : tête de page ou menu « Plus » : **à trancher** (`C-02`, `K-10-menu-d-actions.md`).
- Une ligne dont la seule action est « Retirer » : le n° 71 reste en vigueur, D737 E (plus récent) dit « icône seule » : à trancher (voir `C-02`).

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 68** Action réversible : faite tout de suite, « Annuler » dans un toast, pendant la durée de `K-05-toast-et-bandeau.md`. (règles d'origine : **ACT-01**) .
- **n° 70** Confirmation aux verbes en miroir (exemple d'application, Syndeo : « Garder la clé » / « Retirer la clé »), confirmé par D735.
- **ACT-02** Supprimer est un état, pas un événement : marquer « supprimé », garder dans une corbeille avec un délai pour annuler (14 ou 30 jours selon l'enjeu ; seuil de la règle d'origine), puis effacer pour de bon.
- **ACT-08** Zone de danger en dernière position de la page, encadrée (bordure rouge, jeton `error`) et titrée ; supprimer l'objet y exige de taper son nom, bouton inactif tant qu'il ne correspond pas. (à trancher, voir la règle d'origine)
- **ACT-20** Fermeture avec du travail non enregistré : beforeunload demande confirmation.
- **ECR-42** Avant l'envoi d'un transfert d'argent, un écran récapitule à qui, combien et quand l'argent arrive : un mauvais nom se voit avant que l'argent parte (exemple d'origine : paiement, virement).

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

# C-03 · Vocabulaire et confirmation : retirer, supprimer, détruire

**Rôle** : la personne sait ce qui va arriver avant de cliquer, et peut revenir en arrière quand c'est possible.

**Aspect** : dialogue `K-04`, toast `K-05`, bouton `K-01`, menu ⋮ `K-10`.

## Les trois verbes (D735, question 14)
- **Retirer** : ôte de la liste ; l'objet existe encore ailleurs.
- **Supprimer** : détruit l'objet.
- **Détruire** : seulement pour un document (emploi légal non vérifié, voir questions).
- Un verbe d'action ne sert pas à nommer un état (MSG-21) ; les verbes sont à l'infinitif, un seul par action.

## Comment on confirme
| Cas | Règle |
|---|---|
| Action qu'on peut défaire | Faite **tout de suite**, un toast « Annuler » reste **5 secondes** (n° 68). Ce qu'on retire doit vraiment pouvoir revenir. |
| Action irréversible ou financière | Une fenêtre aux **verbes en miroir** : « Garder la clé » / « Retirer la clé ». Le focus part sur le bouton qui **garde** (n° 70, 80). |
| Même sorte d'élément retiré souvent | L'appui maintenu de 300 ms remplace la confirmation (n° 69 ; composant du kit, à coder). |
| Suppression d'un objet entier | Zone de danger en bas de page, nom à taper : **à trancher** (ACT-08, voir questions). |

Le bouton rouge n'existe que dans la fenêtre de confirmation (n° 97). Le choix des verbes en miroir va contre Apple RET-10 (« Annuler ») : il a été fait en le sachant.

## Selon l'endroit
| Endroit | Représentation |
|---|---|
| Ligne de tableau | ⋮ → « Retirer » (n° 71) ; réversible : immédiat et toast ; sinon fenêtre. |
| Carte de liste, téléphone | Même chose, par le ⋮ de la carte ; le toast reste visible au-dessus de la barre du bas. |
| Tête de page (fiche) | « Supprimer » : icône et mot (`C-02`) ; ouvre la fenêtre, jamais d'effet sur un simple clic. |
| Dialogue | Deux boutons : le bouton qui garde reçoit le focus ; le bouton destructeur n'est pas à la place du bouton de confirmation habituel (ACT-06, du kit). |
| Formulaire | Quitter avec une saisie non enregistrée : prévenir ou garder le brouillon (ACT-20, à trancher pour Syndeo). |

## Source
Choix n° 68, 69, 70, 71, 80, 97 (2026-12-20). **D735, question 14** (2026-12-20) : lecture des choix 68, 69, 70 et 80 confirmée, verbes fixés (décision de l'utilisateur, projet Syndeo). MSG-12, MSG-21, ACT-06.

## Code à aligner
Inventaire des actions (non revérifié) : 45 confirmations avec « Annuler » contre 4 avec verbes en miroir ; 0 toast « Annuler » de 5 s ; 6 façons de retirer une ligne (4 grilles à passer au ⋮) ; refus d'IBAN avec bouton rouge en 3 endroits. Le kit lit encore « Annuler » comme bouton qui garde (`lcConfirm`, focus initial : n° 80).

## Questions ouvertes
- ACT-08 (zone de danger, bordure rouge) : contredit la règle du rouge du kit ; à trancher sur rendus A et B.
- ACT-02 (corbeille avec délai) et « Supprimer détruit » : à rapprocher ; non tranché.
- ACT-20 (confirmation à la fermeture) : à trancher pour Syndeo.
- « Détruire » : le cas légal n'est pas vérifié.

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 68** Action réversible : faite tout de suite, « Annuler » 5 secondes.
- **n° 70** Confirmation aux verbes en miroir (« Garder la clé » / « Retirer la clé »), confirmé par D735.
- **ACT-02** Supprimer est un état, pas un événement : marquer « supprimé », garder dans une corbeille avec un délai pour annuler (14 ou 30 jours selon l'enjeu), puis effacer pour de bon.
- **ACT-08** Zone de danger en dernière position de la page, encadrée (bordure rouge) et titrée ; supprimer l'objet y exige de taper son nom, bouton inactif tant qu'il ne correspond pas. (à trancher, voir la règle d'origine)
- **ACT-20** Fermeture avec du travail non enregistré : beforeunload demande confirmation.
- **ECR-42** Avant l'envoi d'un paiement ou d'un virement, un écran récapitule à qui, combien et quand l'argent arrive : un mauvais nom se voit avant que l'argent parte.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

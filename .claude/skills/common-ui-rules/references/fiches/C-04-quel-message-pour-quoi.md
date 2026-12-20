# C-04 · Quel message pour quoi

**Rôle** : choisir la surface d'un message selon sa gravité, sans en inventer de nouvelles.

**Aspect** : toast et bandeau `K-05`, dialogue `K-04`, états de page `K-13`, étiquette et marque `K-17`.

## La surface selon le message (MSG-01)
| Ce qu'on dit | Surface |
|---|---|
| « C'est fait » | Toast, qui disparaît seul. Icône de coche **grise**, jamais verte (D736, question 12). Il dit précisément ce qui s'est passé (ECR-26) et propose la suite (ECR-27). |
| Information sans urgence | Bandeau bleu `lc-alert` `info` (D735, question 21). |
| Avertissement qui dure | Bandeau `warning` jusqu'à la croix. |
| Échec, refus d'étape | Bandeau d'erreur simple `lc-alert` `error`, sans enveloppe maison (D735, question 22). |
| Erreur qui bloque la saisie | Près du champ, jamais dans un toast (MSG-05) : voir `C-05`. |
| Décision obligatoire | Dialogue (`C-03`). |
| Chose qui attend | Pastille ou point (`C-06`). |
| Cible absente du produit | Page « Écran à venir » : icône marteau, retour à la rubrique, toast au clic (D735, question 16). |

## Durée d'un toast (n° 51, 66)
4 s plus 1 s par 10 mots ; avertissement 7 s ; l'erreur reste jusqu'à la croix. Plusieurs toasts : une pile, le plus récent devant. Un toast qui détruit propose « Annuler » (`C-03`).

## États d'une page ou d'un bloc
- **Vide** : `lc-empty-state` avec **une** action (le bouton qui crée le premier élément) et à quoi sert l'écran (ECR-05).
- **Erreur de chargement** : `lc-error-state` avec « Réessayer » (MSG-10).
- **Introuvable** : « … introuvable. » avec retour à la liste (D735, question 22).
- **Chargement** : squelette à la forme du contenu, affiché après 300 ms (n° 44, 45).
- **Recherche qui charge** : anciens résultats gardés, fin trait sous le champ (n° 46).

## Selon l'endroit
| Endroit | Règle |
|---|---|
| Grand écran | Bandeau sous la tête de page ; place du toast : fiche `K-05`. |
| Téléphone | Le toast ne cache ni la barre du bas ni l'action principale (place exacte : fiche `K-05`) ; la raison d'un bouton grisé s'écrit près du bouton, pas en info-bulle. |
| Dialogue | L'erreur du dialogue s'affiche dans le dialogue. |
| Formulaire | Erreur sous le champ ; refus à l'envoi : focus sur le premier champ (`C-05`). |

## Source
MSG-01, MSG-05, MSG-10, MSG-11, ECR-05, ECR-26, ECR-27 (`../regles-detaillees.md`) ; choix n° 44, 45, 46, 51, 66 (2026-12-20) ; D735 (questions 16, 21, 22), D736 (question 12) (décisions de l'utilisateur, projet Syndeo). Le texte de chaque message se range dans le tableau « Mots de l'écran » du projet.

## Code à aligner
Inventaire des retours (non revérifié) : 75 toasts de réussite verts ; 5 façons de dire « c'est fait » ; 7 façons d'informer sans urgence ; 10 façons de dire « pas dans la maquette » ; durée de 5 s pour tous les toasts ; 8 rubriques sans `lc-error-state`.

## Questions ouvertes
Aucune. (La position exacte du toast sur grand écran n'est pas écrite : fiche `K-05`.)

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et `choix-2026-12-20.md` (dépôt Syndeo).
- **n° 46** Recherche qui charge : anciens résultats gardés, fin trait sous le champ, lignes remplacées une à une.
- **MSG-01** La gravité choisit la surface : toast pour une info passagère (disparaît seul, avec « Annuler » si l'action détruit) ; bandeau pour un état du service (reste jusqu'à la croix) 
- **MSG-05** Une erreur qui bloque ne va jamais dans un toast : elle reste près du champ en cause.
- **MSG-10** Chaque erreur a une sortie et la dit : réessayer, rafraîchir, contacter, ou « Cette adresse a déjà un compte. Se connecter ? » plutôt que « Saisie invalide ». Une impasse est la pire expérience.
- **MSG-11** Écrire comme une personne : dire ce qui se passe et ce qui va suivre (« Connexion perdue, reconnexion dans 5 s »). Jamais « Opération échouée », « Entrée invalide » ni « Une erreur est survenue ».
- **ECR-05** Un état vide a une action principale : le bouton qui crée le premier élément (« Ajouter un/une <objet> »), jamais une liste blanche ni « Rafraîchir ». Il explique aussi à quoi sert l'écran.
- **ECR-06** Dessiner quatre états vides distincts : premier usage, aucun résultat, erreur, tout filtré.
- **ECR-26** Un message de réussite dit précisément ce qui s'est passé (« Facture envoyée à Northwind, échéance le 12 octobre »), jamais un « Succès » vague.
- **ECR-27** Après une réussite, propose toujours l'action suivante (voir l'élément créé, en créer un autre) : une coche sans bouton est une impasse.
- **ECR-43** Après l'envoi d'un paiement, l'opération passe de « en cours » à « effectuée » : on ne se demande jamais si l'argent est parti.
- **ATT-05** Interface optimiste (succès affiché tout de suite) seulement pour une action réversible, sans enjeu et qui n'échoue presque jamais (cocher, réordonner, renommer).
- **ATT-08** Après la réponse du serveur, l'écran se redessine avec ce qu'il renvoie (identifiant créé, montant calculé), pas avec ce qu'il avait supposé.
- **ACT-17** L'indicateur d'enregistrement est une machine à états (saisie, enregistrement, enregistré, hors ligne, erreur) et ne ment jamais : on le croit plus que la fonction.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

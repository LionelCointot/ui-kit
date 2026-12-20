# C-04 · Quel message pour quoi

**Rôle** : choisir la surface d'un message selon sa gravité, sans en inventer de nouvelles.

**Aspect** : toast et bandeau `K-05`, dialogue `K-04`, états de page `K-13`, étiquette et marque `K-17`.

## La surface selon le message (MSG-01)
| Ce qu'on dit | Surface |
|---|---|
| « C'est fait » | Toast, qui disparaît seul. Icône de coche **grise** (`on-surface-subtle`), jamais verte (D736, question 12). Il dit précisément ce qui s'est passé (ECR-26) et propose la suite (ECR-27). |
| Information sans urgence | Bandeau bleu `lc-alert` `info` (D735, question 21). |
| Avertissement qui dure | Bandeau `warning` jusqu'à la croix (R-109, proposé, à confirmer). |
| Échec, refus d'étape | Bandeau d'erreur simple `lc-alert` `error`, sans enveloppe maison (D735, question 22). |
| Erreur qui bloque la saisie | Près du champ, jamais dans un toast (MSG-05) : voir `C-05`. |
| Décision obligatoire | Dialogue (`C-03`). |
| Chose qui attend | Pastille ou point (`C-06`). |
| Après l'enregistrement d'un formulaire | Confirmation et page où l'on atterrit : non décidé (à confirmer) ; voir ECR-28 (`C-04`, règles portées). |

## Durée d'un toast (n° 51, 66)
Durées, pile et position (n° 51, 66) : `K-05-toast-et-bandeau.md`. Un toast qui détruit propose « Annuler » (`C-03`).

## États d'une page ou d'un bloc
- **Vide** : `lc-empty-state` avec **une** action (le bouton qui crée le premier élément) et à quoi sert l'écran (ECR-05).
- **Erreur de chargement** : `lc-error-state` avec « Réessayer » (MSG-10).
- **Introuvable** : « … introuvable. » avec retour à la liste (D735, question 22).
- **Chargement** : squelette à la forme du contenu, affiché après un court délai (n° 44, 45 ; valeur : `K-13-etats-de-page.md`).
- **Recherche qui charge** : anciens résultats gardés, fin trait sous le champ (n° 46 ; NAV-22).

## Selon l'endroit
| Endroit | Règle |
|---|---|
| Grand écran | Bandeau sous la tête de page ; place du toast : fiche `K-05`. |
| Téléphone | Le toast ne cache ni la barre du bas ni l'action principale (place exacte : fiche `K-05`) ; la raison d'un bouton grisé s'écrit près du bouton, pas en info-bulle (ECR-22, proposé). |
| Dialogue | L'erreur du dialogue s'affiche dans le dialogue. |
| Formulaire | Erreur sous le champ ; refus à l'envoi : focus sur le premier champ (`C-05`). |

## Source
MSG-01, MSG-05, MSG-10, MSG-11, ECR-05, ECR-26, ECR-27 (`../regles-detaillees.md`) ; choix n° 44, 45, 46, 51, 66 de l'utilisateur, 2026-12-20 ; D735 (questions 16, 21, 22), D736 (question 12) (décisions de l'utilisateur, consignées dans le projet Syndeo). Le texte de chaque message se range dans le tableau « Mots de l'écran » du projet.

## Questions ouvertes
Aucune. (La position exacte du toast sur grand écran n'est pas écrite : fiche `K-05`.)

## Règles portées
Chaque règle vit ici et nulle part ailleurs ; texte complet : `../regles-detaillees.md` et la trace des choix de l'utilisateur du 2026-12-20 (projet Syndeo, `choix-2026-12-20.md`).
- **n° 46** Recherche qui charge : anciens résultats gardés, fin trait sous le champ, lignes remplacées une à une, pas de roue qui tourne (NAV-22).
- **MSG-01** La gravité choisit la surface : toast pour une info passagère (disparaît seul, avec « Annuler » si l'action détruit) ; bandeau pour un état du service (reste jusqu'à la croix) 
- **MSG-05** Une erreur qui bloque ne va jamais dans un toast : elle reste près du champ en cause.
- **MSG-10** Chaque erreur a une sortie et la dit : réessayer, rafraîchir, contacter, ou « Cette adresse a déjà un compte. Se connecter ? » plutôt que « Saisie invalide ». Une impasse est la pire expérience.
- **MSG-11** Écrire comme une personne : dire ce qui se passe et ce qui va suivre (exemple de texte : « Connexion perdue, reconnexion dans 5 s »). Jamais « Opération échouée », « Entrée invalide » ni « Une erreur est survenue ».
- **ECR-05** Un état vide a une action principale : le bouton qui crée le premier élément (« Ajouter un/une <objet> »), jamais une liste blanche ni « Rafraîchir ». Il explique aussi à quoi sert l'écran.
- **ECR-06** Dessiner quatre états vides distincts : premier usage, aucun résultat, erreur, tout filtré.
- **ECR-26** Un message de réussite dit précisément ce qui s'est passé (« Document envoyé à Martin, échéance le 12 octobre »), jamais un « Succès » vague.
- **ECR-27** Après une réussite, propose toujours l'action suivante (voir l'élément créé, en créer un autre) : une coche sans bouton est une impasse.
- **ECR-43** Après l'envoi d'une opération, elle passe de « en cours » à « effectuée » : on ne se demande jamais si elle est partie (exemple d'origine : un paiement, l'argent).
- **ATT-05** Interface optimiste (succès affiché tout de suite) seulement pour une action réversible, sans enjeu et qui n'échoue presque jamais (cocher, réordonner, renommer).
- **ECR-28** (partie « page qui reste », proposé, à confirmer) La forme suit l'enjeu : un réglage enregistré a un toast ; la confirmation d'une action qui engage (règlement d'un montant, envoi) est une page qui reste, avec un reçu et un courriel, pas seulement un toast. Durée du toast : `K-05-toast-et-bandeau.md`.
- **ATT-07** En cas d'échec, l'interface optimiste revient en arrière (compteur, interrupteur) et garde le brouillon, avec un message qui dit ce qui a échoué, jamais en silence ; jamais de faux succès pour un règlement ou un acte irréversible (suite de ATT-05). Le travail sans connexion est le n° 77 (hors fiche).
- **ATT-08** Après la réponse du serveur, l'écran se redessine avec ce qu'il renvoie (identifiant créé, montant calculé), pas avec ce qu'il avait supposé.
- **ACT-17** L'indicateur d'enregistrement est une machine à états (saisie, enregistrement, enregistré, hors ligne, erreur) et ne ment jamais : on le croit plus que la fonction.

Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).

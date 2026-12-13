---
name: apple-hig-rules
description: Règles des Human Interface Guidelines (HIG) d'Apple pour iPhone et Mac, transposables au web, téléphone ou ordinateur. 392 règles citées mot pour mot, avec source, force, contradictions et ce qu'Apple ne dit pas. À utiliser dès qu'on conçoit, maquette, code ou relit un écran, même si personne ne nomme Apple, et sur la taille des cibles et boutons, contraste et mode sombre, navigation et recherche (onglets, barre latérale), alertes, dialogues, modales, feuilles et menus (Annuler), formulaires, saisie et clavier, accessibilité, chargement, écrans vides, erreurs, verre, transparence et animations, commandes (sélecteurs, interrupteurs, cases à cocher), listes, tableaux, tri et graphiques, glisser-déposer et fichiers, comptes (connexion, suppression), autorisations, vie privée, réglages et notifications. Aussi pour « que dit Apple », « est-ce conforme aux HIG », « comme sur iPhone ». Ne jamais répondre de mémoire sur ce que dit Apple.
---

# Règles d'interface d'Apple (HIG)

Ce skill donne les règles des Human Interface Guidelines d'Apple utiles à une interface web ou applicative, sur téléphone et sur ordinateur, lues sur les pages d'Apple le 2026-12-10, et le 2026-12-13 pour les 16 pages ajoutées ensuite (fiches CMD, DON, PRI et CPT). Chaque règle a un identifiant stable, sa citation anglaise exacte et sa source : on cite la règle, on ne la raconte pas de mémoire.

**Aucune de ces règles n'est une obligation pour une application web.** Ce sont les lignes directrices d'Apple pour ses applications natives. Elles valent comme référence de qualité, pas comme loi ni comme norme. Apple emploie rarement « must » ; les pages Managing accounts et Managing notifications l'emploient (CPT-07, CPT-08, CPT-25, CPT-27), et même là c'est une règle d'Apple, pas une loi.

## Quand s'en servir

- Concevoir ou maquetter un écran, sur téléphone ou ordinateur : chercher les règles du thème avant de dessiner.
- Coder un écran : vérifier tailles de cibles, contraste, place des actions, comportement des dialogues et des champs.
- Relire un écran ou une maquette : `references/liste-de-relecture.md`, règles fermes d'abord.
- Répondre à une question précise : taille d'un bouton, place d'Annuler, nombre d'onglets, où mettre la recherche, quand valider un champ, verre ou pas verre, durée d'une animation.

## Où chercher

| Thème | Fiche | Préfixe | Règles |
|---|---|---|---|
| Onglets, barre du haut, barre latérale, colonnes | `references/navigation.md` | NAV | 30 |
| Place et comportement de la recherche | `references/recherche.md` | REC | 18 |
| Mise en page, zone sûre, tailles de cibles, boutons | `references/mise-en-page-et-cibles.md` | MEP | 22 |
| Tailles de texte, graisses, texte agrandi | `references/typographie.md` | TYP | 13 |
| Contraste, couleur porteuse de sens, mode sombre | `references/couleur-et-mode-sombre.md` | COU | 21 |
| Verre (Liquid Glass), transparence, matériaux | `references/materiaux-verre.md` | MAT | 17 |
| Animations, réduction du mouvement | `references/mouvement.md` | MOU | 10 |
| Alertes, boutons de dialogue, feuilles, modales, fenêtres contextuelles, menus, infobulles, notifications | `references/retours-alertes-modales.md` | RET | 64 |
| Champs, validation, claviers, raccourcis | `references/saisie-et-clavier.md` | SAI | 27 |
| Noms accessibles, lecteur d'écran, clavier seul, focus, gestes | `references/accessibilite.md` | ACC | 27 |
| Écrans vides, chargement, progression, erreurs, rédaction | `references/vides-chargement-erreurs.md` | ETA | 31 |
| Sélecteurs et sélecteurs de date, interrupteurs, cases à cocher et boutons radio, contrôles segmentés, dévoilement, champs combinés, champs à jetons | `references/commandes.md` | CMD | 35 |
| Listes et tableaux, tri, graphiques, glisser-déposer, fichiers et enregistrement | `references/listes-graphiques-fichiers.md` | DON | 42 |
| Principes : pas de parcours imposé, erreurs réparables, transparence, collecte minimale, constance | `references/principes.md` | PRI | 7 |
| Comptes (création, connexion, suppression), demandes d'autorisation, usage des données, réglages, préférences de notification | `references/comptes-reglages-vie-privee.md` | CPT | 28 |

Chaque fiche commence par un index (identifiant, règle, force, portée) : le lire d'abord, puis seulement les règles utiles.

Fichiers transverses :
- `references/telephone-ordinateur.md` : ce qui change entre téléphone et ordinateur, avec les règles liées.
- `references/contradictions.md` : pages d'Apple qui se contredisent, citées des deux côtés, sans arbitrage, points numérotés ; y figurent aussi les écarts de force (même fond, verbes de forces différentes).
- `references/hors-champ.md` : ce qu'Apple ne dit pas (toasts, durées d'animation, résultats de recherche vides, marges chiffrées…).
- `references/non-verifie.md` : points qui ne viennent pas d'une page Apple lue (transpositions web, numéros WCAG, Safari).
- `references/liste-de-relecture.md` : un contrôle par règle, rangé par force.
- `references/mise-a-jour.md` : comment relire les pages d'Apple, dates de mise à jour connues, fréquence proposée.

## Les champs d'une règle

- **Identifiant** : préfixe du thème et numéro (`NAV-01`). Il ne change jamais.
- **Règle** : une phrase française, le titre de la règle.
- **Citation** : le texte d'Apple en anglais, mot pour mot ; « […] » marque un passage coupé. Une précision en français entre parenthèses vient de la recherche, pas d'Apple.
- **Source** : la page d'Apple (adresse publique) ; « hors HIG » pour la documentation développeur, une session WWDC ou l'aide App Store Connect.
- **Lu le** et **dernière mise à jour de la page** (journal de la page, quand il est connu).
- **Force** et **portée** : voir ci-dessous.
- **Web (avis, pas Apple)** : `oui` (la règle tient telle quelle), `en partie` (l'idée tient, la mise en œuvre est à inventer), `natif` (dépend d'une fonction du système). C'est un avis de la recherche, jamais une parole d'Apple.
- **Statut** : `lu` (page lue à la date dite), suivi de ce qui a été contrôlé : citation comparée par script à la page d'Apple à une date dite (`citation comparée par script à la page d'Apple le <date>`), ou retrouvée telle quelle dans des notes comparées par script à la page d'Apple, ou non retrouvée et donc à revérifier mot pour mot ; `à vérifier` quand un point de la règle reste douteux. Une règle `à vérifier` se cite avec ce statut.
- **Contradiction** : présente quand une autre page dit autre chose, ou dit la même chose avec une autre force (« écart de force ») ; elle renvoie au numéro du point (`references/contradictions.md`, point N).

## La force : une seule grille, d'après le verbe d'Apple

| Force | Verbes d'Apple | Ce que ça veut dire |
|---|---|---|
| **Ferme** | Always, Never, Don't, Must, Make sure, Ensure, Be sure, Only use et tout « only » restrictif (« Ask people to create an account only if », « Include only one button »), Refrain, ou une phrase qui dit « essential » ou « needs » | Apple ne laisse pas de choix. S'en écarter est un écart net aux lignes directrices. |
| **Consigne** | Impératif simple (Use, Place, Provide, Keep, Show…), « should » ou « it's important » | Ce qu'Apple attend d'ordinaire. S'en écarter demande une raison. |
| **Conseil** | Consider, Prefer, Avoid, Aim, Strive, Ideally, When possible, Where possible, As much as possible (sauf quand ils nuancent un verbe ferme, comme MOU-05 : la case dit alors « ferme nuancé »), In general, « it works well » | Une préférence. Jamais un défaut bloquant. |

« must » et « only » restrictif comptent comme fermes depuis la lecture du 2026-12-13 ; un « must » ou un « only » qui décrit (« People must suspend what they're doing ») n'est pas une règle. Quand une phrase mêle deux forces, la case le précise (« Ferme (4,5:1), conseil (7:1) ») : seule la partie nommée a cette force. Les phrases qui décrivent le comportement du système ne sont pas des règles.

La portée vaut surtout `Téléphone` (pages iOS), `Ordinateur` (pages macOS), `Les deux`, ou `iPad` quand la page ne parle que de lui ; certaines cases sont plus fines (`iPad et Mac`, `Téléphone et iPad`, `Les deux, chiffres différents`, `Ordinateur (ajout du 28 octobre 2026)`…) : lire la case telle qu'elle est.

## Règles d'usage

1. **Citer l'identifiant, la force et la page d'Apple, à chaque règle.** Exemple : « RET-13 (Ferme, les deux, page [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)) : Annuler n'est jamais le bouton par défaut. » La page se recopie depuis le champ **Source** de la fiche, jamais de mémoire ; un identifiant seul ne suffit pas, car le lecteur n'a pas le skill. Ajouter la citation anglaise quand la règle est discutée. Ne jamais citer une règle d'Apple sans son identifiant.
2. **Ne jamais présenter un conseil comme une obligation**, ni une consigne comme une règle ferme. Et rien ici n'est une obligation légale ou normative pour une application web : dire « Apple recommande », « Apple demande », pas « il est obligatoire ».
3. **Ne jamais inventer une « règle Apple ».** Si la question n'est pas couverte, lire `references/hors-champ.md` : dire qu'Apple ne dit rien, puis s'appuyer sur une autre source nommée comme telle (le `DESIGN.md` du projet, le skill `frontend-guidelines`, un texte WCAG lu à sa source). Aucun chiffre de mémoire (durée, marge, nombre d'onglets).
4. **La colonne Web est un avis**, pas Apple. Une balise, une propriété CSS ou un attribut proposés pour transposer une règle se disent « transposition proposée ». Les points de `references/non-verifie.md` ne se présentent jamais comme des faits.
5. **Les choix du projet priment.** Avant d'appliquer une règle qui contredit ce que fait le projet, lire la section « Choix sur les règles d'Apple » du `DESIGN.md` du projet. Un choix écrit là l'emporte : l'appliquer et le citer. S'il n'y a pas de section, ou si elle ne dit rien du point : signaler la contradiction entre la règle et le projet, et demander à l'utilisateur. Ne pas trancher en silence, dans un sens ou dans l'autre.
6. **Contradictions d'Apple** : citer les deux côtés (`references/contradictions.md`) et appliquer le choix écrit dans le `DESIGN.md` du projet ; sans choix écrit, demander.
7. **Téléphone et ordinateur** : vérifier la portée de chaque règle avant de l'appliquer. Une règle `Téléphone` ne se plaque pas sur l'ordinateur, ni l'inverse (`references/telephone-ordinateur.md`).
8. **Un écart à une règle ferme** se signale dans une relecture avec l'identifiant, la citation et la correction proposée. Un écart à un conseil se signale comme suggestion, jamais comme bloquant.

## Les règles fermes les plus utiles

- La couleur ne porte jamais seule une information : COU-06 (et COU-07).
- Contraste du texte d'au moins 4,5:1 selon la page Dark Mode : COU-01 ; la page Accessibility admet 3:1 pour le grand texte et le gras : COU-02 ; voir `references/contradictions.md`.
- Le mouvement n'est jamais le seul moyen de dire quelque chose : MOU-02.
- Une modale a toujours une sortie évidente : RET-27 ; demander avant de fermer si du travail serait perdu : RET-28.
- Un mot de passe n'est jamais prérempli : SAI-07.
- Un bouton personnalisé a toujours un état appuyé : MEP-17.
- Pas de verre (Liquid Glass) dans le contenu : MAT-01 ; pas de verre sur du verre : MAT-04.
- Mêmes fonctions quelle que soit la place disponible : MEP-04.
- Annuler n'est jamais le bouton par défaut : RET-13 ; jamais de rôle principal sur un bouton destructeur : RET-15 (voir `references/contradictions.md`).
- Confirmer ou non une suppression : RET-03 et RET-04 se lisent ensemble, voir `references/contradictions.md`, point 11.
- Un graphique résume en clair son message : DON-19 ; rien d'essentiel caché derrière une interaction : DON-21 (partie ferme).
- Un compte seulement si la fonction principale l'exige : CPT-01 ; qui permet de créer un compte permet de le supprimer, pas seulement de le désactiver : CPT-07.
- Ne demander que les données utiles : PRI-04, CPT-11 ; une autorisation seulement quand l'application en a clairement besoin : CPT-12 (partie ferme).
- Pas de notification publicitaire sans accord explicite : CPT-25 ; préférences de notification modifiables dans l'application : CPT-27 (voir `references/contradictions.md`, point 14).

## Téléphone et ordinateur, en bref

Mêmes fonctions, densité différente. Téléphone : commandes de 44 points par défaut (28 au minimum), texte de 17 points, commandes au milieu ou en bas. Ordinateur : commandes de 28 points par défaut (20 au minimum), texte de 13 points, raccourcis clavier, rien d'important en bas de la fenêtre. Mais la page Buttons demande 44 x 44 points pour la zone de frappe de tout bouton, pointeur compris : c'est une contradiction (MEP-14, MEP-15). Détail : `references/telephone-ordinateur.md`.

## Relire un écran

1. Situer l'écran : téléphone, ordinateur ou les deux ; thèmes touchés.
2. Lire la section « Choix sur les règles d'Apple » du `DESIGN.md` du projet, si elle existe.
3. Parcourir `references/liste-de-relecture.md` dans l'ordre : fermes, puis consignes, puis conseils, en ne gardant que les thèmes touchés et la bonne portée.
4. Rendre une liste d'écarts : identifiant, force, portée, ce qui est vu, correction proposée. Séparer à la fin : contradictions d'Apple rencontrées, points hors champ, choix du projet à demander.

## Mettre à jour

Les pages d'Apple changent (refonte du verre en 2025, Mac tactile en octobre 2026). Avant de figer un choix sur une règle, ou si la date de lecture est ancienne, suivre `references/mise-a-jour.md`. Un identifiant ne change jamais et ne se réutilise pas.

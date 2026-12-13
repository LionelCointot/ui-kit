# Retours, alertes, modales et menus (RET)

64 règles, identifiants RET-01 à RET-64. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| RET-01 | Peu d'alertes | Consigne | Les deux |
| RET-02 | Pas d'alerte pour simplement informer | Conseil | Les deux |
| RET-03 | Pas de confirmation pour une action courante et annulable | Conseil | Les deux |
| RET-04 | Prévenir seulement d'une perte inattendue et définitive | Consigne, ferme (« don't warn ») | Les deux |
| RET-05 | Pas d'alerte au démarrage | Conseil | Les deux |
| RET-06 | Titre qui dit ce qui se passe, pas « Erreur », deux lignes au plus | Conseil | Les deux |
| RET-07 | Ton direct et neutre | Consigne | Les deux |
| RET-08 | Texte explicatif seulement s'il apporte quelque chose | Ferme (« only »), conseil (« Avoid ») | Les deux |
| RET-09 | Boutons d'un ou deux mots, des verbes | Conseil | Les deux |
| RET-10 | Toujours « Annuler » pour annuler ; « OK » seulement pour informer | Ferme (« Cancel »), conseil (« OK ») | Les deux |
| RET-11 | Bouton par défaut à droite d'une rangée ou en haut d'une pile | Ferme (bouton par défaut) | Les deux |
| RET-12 | Un bouton Annuler dès qu'une action détruit | Consigne | Les deux |
| RET-13 | Annuler n'est jamais le bouton par défaut | Ferme | Les deux |
| RET-14 | Style destructeur pour ce que la personne n'a pas choisi | Consigne | Les deux |
| RET-15 | Jamais de rôle principal sur un bouton destructeur | Ferme | Les deux |
| RET-16 | Fermer une alerte au clavier (Échap, Commande-point) | Consigne | Les deux |
| RET-17 | Téléphone : feuille d'actions, pas alerte, pour un choix voulu | Consigne | Téléphone |
| RET-18 | Téléphone : pas d'alerte qui défile | Conseil | Téléphone |
| RET-19 | Feuille d'actions : Annuler en bas, choix destructeurs en haut | Consigne | Les deux |
| RET-20 | Ordinateur : symbole d'avertissement rare | Consigne, ferme | Ordinateur |
| RET-21 | Ordinateur : points de suspension si le bouton ouvre une autre vue | Consigne | Ordinateur |
| RET-22 | Bouton qui montre qu'il travaille | Consigne | Téléphone (section iOS) |
| RET-23 | Annuler plusieurs fois, en voyant le résultat | Consigne | Les deux |
| RET-24 | Modale seulement si elle apporte un vrai bénéfice | Ferme (« only ») | Les deux |
| RET-25 | Tâche modale simple et courte | Conseil | Les deux |
| RET-26 | Pas d'application dans l'application | Conseil | Les deux |
| RET-27 | Toujours une sortie évidente | Ferme | Les deux, place différente |
| RET-28 | Demander avant de fermer si du travail serait perdu | Ferme | Les deux |
| RET-29 | Le titre de la modale nomme la tâche | Consigne | Les deux |
| RET-30 | Jamais deux alertes à la fois | Ferme | Les deux |
| RET-31 | Une seule feuille à la fois | Ferme (« only ») | Les deux |
| RET-32 | « Terminé » toujours avec « Annuler » (ou « Retour ») | Ferme, conseil | Les deux |
| RET-33 | Téléphone : Annuler en haut à gauche, Terminé en haut à droite | Consigne | Téléphone |
| RET-34 | Téléphone : fermer par glissement, avec confirmation si besoin | Consigne | Téléphone |
| RET-35 | Parcours long : autre chose qu'une feuille | Conseil | Les deux |
| RET-36 | Ordinateur : la feuille ne bloque pas les autres fenêtres | Consigne | Ordinateur |
| RET-37 | Fenêtre contextuelle pour peu de contenu, flèche vers son origine | Consigne, ferme | Les deux |
| RET-38 | Fermeture automatique : toujours enregistrer | Ferme | Les deux |
| RET-39 | Jamais de fenêtres contextuelles en cascade | Ferme | Les deux |
| RET-40 | Pas d'avertissement dans une fenêtre contextuelle | Conseil | Les deux |
| RET-41 | Téléphone : pas de fenêtre contextuelle en largeur étroite | Conseil | Téléphone |
| RET-42 | Menus : un verbe, et « … » si la suite demande une saisie | Consigne | Les deux |
| RET-43 | Sous-menus : un seul niveau, environ cinq entrées | Conseil | Les deux |
| RET-44 | Icônes de menu : toutes ou aucune dans un groupe | Consigne | Les deux |
| RET-45 | Tout ce qui est au clic droit existe aussi à l'écran | Ferme | Les deux |
| RET-46 | Menu contextuel : trois groupes au plus | Conseil | Les deux |
| RET-47 | Raccourcis affichés dans les menus principaux, pas au clic droit | Consigne | Les deux |
| RET-48 | Téléphone : choix destructeurs en fin de menu, signalés | Consigne | Téléphone |
| RET-49 | Infobulle : seulement la commande visée | Ferme (« only ») | Ordinateur |
| RET-50 | Infobulle : dire l'action, en commençant par un verbe | Consigne | Ordinateur |
| RET-51 | Infobulle : ne pas répéter le nom du bouton | Conseil | Ordinateur |
| RET-52 | Infobulle : 60 à 75 caractères au plus | Consigne (« Be brief »), conseil (« As much as possible », 60 à 75 caractères) | Ordinateur |
| RET-53 | Infobulle pour lire un texte coupé | Conseil | Ordinateur |
| RET-54 | Conseils d'usage : une ou deux phrases | Consigne | Les deux |
| RET-55 | Ne pas écrire « cliquer » sur téléphone ni « toucher » sur ordinateur | Ferme | Les deux |
| RET-56 | Tous les retours sont accessibles | Ferme | Les deux |
| RET-57 | L'état s'affiche près de ce qu'il décrit | Conseil | Les deux |
| RET-58 | Confirmer la réussite seulement pour ce qui compte | Conseil | Les deux |
| RET-59 | Dire pourquoi une commande est impossible | Consigne | Les deux |
| RET-60 | Pas de fermeture automatique sur minuterie | Consigne, conseil | Les deux |
| RET-61 | Nouveauté au premier plan : discrète | Consigne | Les deux |
| RET-62 | Une erreur passe par une alerte, pas par une notification | Consigne | Les deux |
| RET-63 | Une pastille ne porte jamais seule l'essentiel | Ferme | Les deux |
| RET-64 | Pas de données personnelles dans une notification | Conseil | Les deux |

## Contexte

Apple règle l'interruption sur la gravité : « The most effective feedback tends to match the significance of the information to the way it's delivered » ([Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)). Un état s'affiche en ligne, sans bloquer. Une alerte ne sert qu'à une information critique, de préférence avec une action à prendre ; elle compte au plus trois boutons (« alerts display a title, optional informative text, and up to three buttons », [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)). On ne confirme pas une suppression courante qu'on peut annuler ; on confirme une suppression rare et définitive. Les infobulles ne sont décrites que pour Mac.

## Règles

### Alertes et boutons

#### RET-01 Peu d'alertes

- Citation : « Use alerts sparingly. Alerts give people important information, but they interrupt the current task to do so. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-02 Pas d'alerte pour simplement informer

- Citation : « Avoid using an alert merely to provide information. People don't appreciate an interruption from an alert that's informative, but not actionable. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-03 Pas de confirmation pour une action courante et annulable

- Citation : « Avoid displaying alerts for common, undoable actions, even when they're destructive. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 11

#### RET-04 Prévenir seulement d'une perte inattendue et définitive

- Citation : « Warn people when they initiate a task that can cause data loss that's unexpected and irreversible. In contrast, don't warn people when data loss is the expected result of their action. »
- Source : [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne, ferme (« don't warn »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 11

#### RET-05 Pas d'alerte au démarrage

- Citation : « Avoid showing an alert when your app starts. » ; problème réseau : « you could show cached or placeholder data and a nonintrusive label that describes the problem. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-06 Titre qui dit ce qui se passe, pas « Erreur », deux lignes au plus

- Citation : « Avoid writing a title that doesn't convey useful information […] like “Error” or “Error 329347 occurred” […] but also avoid overly long titles that wrap to more than two lines. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-07 Ton direct et neutre

- Citation : « In all alert copy, be direct, and use a neutral, approachable tone. […] avoid being oblique or accusatory, or masking the severity of the issue. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-08 Texte explicatif seulement s'il apporte quelque chose

- Citation : « Include informative text only if it adds value. » ; « Avoid explaining alert buttons. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Ferme (« only »), conseil (« Avoid »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-09 Boutons d'un ou deux mots, des verbes

- Citation : « Aim for a one- or two-word title that describes the result of selecting the button. Prefer verbs and verb phrases that relate directly to the alert text »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-10 Toujours « Annuler » pour annuler ; « OK » seulement pour informer

- Citation : « Always use “Cancel” to title a button that cancels the alert's action. » ; « Avoid using OK as the default button title unless the alert is purely informational. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Ferme (« Cancel »), conseil (« OK »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-11 Bouton par défaut à droite d'une rangée ou en haut d'une pile

- Citation : « Always place the default button on the trailing side of a row or at the top of a stack. Cancel buttons are typically on the leading side of a row or at the bottom of a stack. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Ferme (bouton par défaut)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-12 Un bouton Annuler dès qu'une action détruit

- Citation : « If there's a destructive action, include a Cancel button to give people a clear, safe way to avoid the action. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-13 Annuler n'est jamais le bouton par défaut

- Citation : « you don't want to make a Cancel button the default button. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-14 Style destructeur pour ce que la personne n'a pas choisi

- Citation : « Use the destructive style to identify a button that performs a destructive action people didn't deliberately choose. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 2

#### RET-15 Jamais de rôle principal sur un bouton destructeur

- Citation : « Don't assign the primary role to a button that performs a destructive action, even if that action is the most likely choice. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 2

#### RET-16 Fermer une alerte au clavier (Échap, Commande-point)

- Citation : « Provide alternative ways to cancel an alert when it makes sense. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-17 Téléphone : feuille d'actions, pas alerte, pour un choix voulu

- Citation : « Use an action sheet […] to offer choices related to an intentional action. » (le passage coupé dit « not an alert »)
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-18 Téléphone : pas d'alerte qui défile

- Citation : « When possible, avoid displaying an alert that scrolls. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-19 Feuille d'actions : Annuler en bas, choix destructeurs en haut

- Citation : « Place the Cancel button at the bottom of the action sheet » ; « Use the destructive style for buttons that perform destructive actions, and place these buttons at the top of the action sheet »
- Source : [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-20 Ordinateur : symbole d'avertissement rare

- Citation : « Use a caution symbol sparingly. » ; « Don't use the symbol for tasks whose only purpose is to overwrite or remove data, such as a save or empty trash. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Consigne, ferme
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-21 Ordinateur : points de suspension si le bouton ouvre une autre vue

- Citation : « Append a trailing ellipsis to the title when a push button opens another window, view, or app. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-22 Bouton qui montre qu'il travaille

- Citation : « Configure a button to display an activity indicator when you need to provide feedback about an action that doesn't instantly complete. » (exemple : « Checkout » devient « Checking out… »)
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Téléphone (section iOS)
- Web (avis, pas Apple) : oui
- Statut : à vérifier, portée incertaine : une note la range dans la section iOS de la page Buttons, une autre l'applique aux deux plateformes

#### RET-23 Annuler plusieurs fois, en voyant le résultat

- Citation : « Let people undo multiple times. » ; « Show the results of an undo or redo. »
- Source : [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### Feuilles, modales, fenêtres contextuelles et menus

#### RET-24 Modale seulement si elle apporte un vrai bénéfice

- Citation : « Present content modally only when there's a clear benefit. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme (« only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-25 Tâche modale simple et courte

- Citation : « Aim to keep modal tasks simple, short, and streamlined. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-26 Pas d'application dans l'application

- Citation : « Take care to avoid creating a modal experience that feels like an app within your app. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-27 Toujours une sortie évidente

- Citation : « Always give people an obvious way to dismiss a modal view. » (téléphone : « a button in the top toolbar or swipe down » ; ordinateur : « a button in the main content view »)
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme
- Portée : Les deux, place différente
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 12

#### RET-28 Demander avant de fermer si du travail serait perdu

- Citation : « Regardless of whether people use a dismiss gesture or a button, if closing the view could result in the loss of user-generated content, be sure to explain the situation and give people ways to resolve it. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-29 Le titre de la modale nomme la tâche

- Citation : « Make it easy to identify a modal view's task. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-30 Jamais deux alertes à la fois

- Citation : « you never want to display more than one alert at the same time. »
- Source : [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-31 Une seule feuille à la fois

- Citation : « Display only one sheet at a time from the main interface. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Ferme (« only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-32 « Terminé » toujours avec « Annuler » (ou « Retour »)

- Citation : « If you provide a Done button, always pair it with a Cancel button » ; « Avoid showing all three buttons […] together. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Ferme, conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-33 Téléphone : Annuler en haut à gauche, Terminé en haut à droite

- Citation : « for sheets with a single view, the Cancel button belongs on the leading edge of the top toolbar. When present, the Done button belongs on the trailing edge. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-34 Téléphone : fermer par glissement, avec confirmation si besoin

- Citation : « Support swiping to dismiss a sheet. […] If people have unsaved changes in the sheet when they begin swiping to dismiss it, use an action sheet to let them confirm their action. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-35 Parcours long : autre chose qu'une feuille

- Citation : « For complex or prolonged user flows, consider alternatives to sheets. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-36 Ordinateur : la feuille ne bloque pas les autres fenêtres

- Citation : « Let people interact with other app windows without first dismissing a sheet. »
- Source : [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 mars 2026
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-37 Fenêtre contextuelle pour peu de contenu, flèche vers son origine

- Citation : « Use a popover to expose a small amount of information or functionality. » ; « Make sure a popover's arrow points as directly as possible to the element that revealed it. »
- Source : [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne, ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-38 Fermeture automatique : toujours enregistrer

- Citation : « Always save work when automatically closing a nonmodal popover. […] Discard people's work only when they click or tap an explicit Cancel button. »
- Source : [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-39 Jamais de fenêtres contextuelles en cascade

- Citation : « Never show a cascade or hierarchy of popovers, in which one emerges from another. »
- Source : [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-40 Pas d'avertissement dans une fenêtre contextuelle

- Citation : « Avoid using a popover to show a warning. People can miss a popover or accidentally close it. »
- Source : [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-41 Téléphone : pas de fenêtre contextuelle en largeur étroite

- Citation : « Avoid displaying popovers in compact views. […] Reserve popovers for wide views; for compact views, use all available screen space by presenting information in a full-screen modal view like a sheet instead. »
- Source : [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-42 Menus : un verbe, et « … » si la suite demande une saisie

- Citation : « label a menu item that initiates an action using a verb or verb phrase » ; « Append an ellipsis to a menu item's label when the action requires more information before it can complete. »
- Source : [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-43 Sous-menus : un seul niveau, environ cinq entrées

- Citation : « it's generally best to restrict them to a single level. Also, if a submenu contains more than about five items, consider creating a new menu. »
- Source : [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-44 Icônes de menu : toutes ou aucune dans un groupe

- Citation : « provide icons for all menu items in a group, or none of them. »
- Source : [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-45 Tout ce qui est au clic droit existe aussi à l'écran

- Citation : « Always make context menu items available in the main interface, too. »
- Source : [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-46 Menu contextuel : trois groupes au plus

- Citation : « In general, you don't want more than about three groups in a context menu. »
- Source : [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-47 Raccourcis affichés dans les menus principaux, pas au clic droit

- Citation : « Show keyboard shortcuts in your app's main menus, not in context menus. »
- Source : [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-48 Téléphone : choix destructeurs en fin de menu, signalés

- Citation : « In iOS, iPadOS, and visionOS, warn people about context menu items that can destroy data. »
- Source : [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### Infobulles, aide, états et notifications

#### RET-49 Infobulle : seulement la commande visée

- Citation : « Describe only the control that people indicate interest in. »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme (« only »)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-50 Infobulle : dire l'action, en commençant par un verbe

- Citation : « Explain the action or task the control initiates. It often works well to begin the description with a verb »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-51 Infobulle : ne pas répéter le nom du bouton

- Citation : « In general, avoid repeating a control's name in its tooltip. »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-52 Infobulle : 60 à 75 caractères au plus

- Citation : « Be brief. As much as possible, limit tooltip content to a maximum of 60 to 75 characters »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne (« Be brief »), conseil (« As much as possible », 60 à 75 caractères)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-53 Infobulle pour lire un texte coupé

- Citation : « Consider using an expansion tooltip to show the full version of clipped or truncated text. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-54 Conseils d'usage : une ou deux phrases

- Citation : « Keep your tips to one or two sentences »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-55 Ne pas écrire « cliquer » sur téléphone ni « toucher » sur ordinateur

- Citation : « don't write copy that tells people to click a button on an iPhone or tap a menu item on a Mac. »
- Source : [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 décembre 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-56 Tous les retours sont accessibles

- Citation : « Make sure all feedback is accessible. »
- Source : [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-57 L'état s'affiche près de ce qu'il décrit

- Citation : « Consider integrating status feedback into your interface. »
- Source : [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-58 Confirmer la réussite seulement pour ce qui compte

- Citation : « When it makes sense, confirm that a significant action or task has completed. »
- Source : [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-59 Dire pourquoi une commande est impossible

- Citation : « Show people when a command can't be carried out and help them understand why. »
- Source : [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 4

#### RET-60 Pas de fermeture automatique sur minuterie

- Citation : « Minimize use of time-boxed interface elements. […] Prefer dismissing views with an explicit action. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne, conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-61 Nouveauté au premier plan : discrète

- Citation : « present the information in a way that's discoverable but not distracting or invasive, such as incrementing a badge or subtly inserting new data into the current view. »
- Source : [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-62 Une erreur passe par une alerte, pas par une notification

- Citation : « Use an alert […] to display an error message. » (le passage coupé dit « not a notification »)
- Source : [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-63 Une pastille ne porte jamais seule l'essentiel

- Citation : « Make sure badging isn't the only method you use to communicate essential information. »
- Source : [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

#### RET-64 Pas de données personnelles dans une notification

- Citation : « Avoid including sensitive, personal, or confidential information in a notification. »
- Source : [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : natif
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

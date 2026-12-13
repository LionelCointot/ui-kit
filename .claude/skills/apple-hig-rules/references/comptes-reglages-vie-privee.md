# Comptes, réglages, vie privée et notifications (CPT)

28 règles, identifiants CPT-01 à CPT-28. Toutes les pages ont été lues le 2026-12-13.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| CPT-01 | Un compte seulement si la fonction principale l'exige | Ferme (« only ») | Les deux |
| CPT-02 | Dire pourquoi un compte est demandé et ce qu'il apporte, sur l'écran de connexion | Consigne | Les deux |
| CPT-03 | Retarder la connexion le plus possible | Consigne | Les deux |
| CPT-04 | Nommer la méthode de connexion, et seulement une méthode disponible ici | Ferme | Les deux |
| CPT-05 | Pas seulement un mot de passe : clés d'accès, sinon double authentification | Conseil (clés d'accès), consigne (double authentification) | Les deux |
| CPT-06 | Pas de système d'authentification maison | Conseil | Les deux |
| CPT-07 | Qui permet de créer un compte permet de le supprimer, pas seulement de le désactiver | Ferme (« must ») | Les deux |
| CPT-08 | Suppression facile à lancer ; sinon un lien direct, jamais enfoui | Consigne, ferme (lien direct, pas enfoui) | Les deux |
| CPT-09 | Suppression programmée : proposer aussi la suppression immédiate | Conseil (programmer), consigne (immédiate) | Les deux |
| CPT-10 | Dire quand la suppression sera finie, et prévenir quand elle l'est | Consigne, ferme (« essential ») | Les deux |
| CPT-11 | Demander l'accès aux seules données utiles, par des demandes précises | Ferme (« only »), consigne (précises) | Les deux |
| CPT-12 | Demander une autorisation au moment du besoin | Ferme (« only »), conseil (« Ideally », à l'usage) | Les deux |
| CPT-13 | Pas de demande d'autorisation au lancement, sauf si l'application ne peut pas s'en passer | Conseil | Les deux |
| CPT-14 | Le texte de la demande dit à quoi sert l'accès, en une phrase brève et active | Consigne, conseil (« Aim for », « avoid ») | Les deux |
| CPT-15 | Écran avant la demande : un seul bouton, du type « Continuer » ou « Suivant », plutôt que « Autoriser » | Ferme (« only »), consigne (libellé) | Les deux |
| CPT-16 | Écran avant la demande : aucune autre action (sauf consentement légal), aucune sortie | Ferme (« Don't ») | Les deux |
| CPT-17 | Peu de réglages | Consigne | Les deux |
| CPT-18 | Ouvrir les réglages comme on s'y attend (raccourci Commande-virgule) | Consigne | Les deux (clavier physique) |
| CPT-19 | Respecter les réglages du système, sans les recopier | Consigne, conseil (« avoid ») | Les deux |
| CPT-20 | Zone de réglages : les réglages généraux, rarement changés | Consigne | Les deux |
| CPT-21 | Les options d'une tâche dans l'écran qu'elles touchent | Conseil | Les deux |
| CPT-22 | Ordinateur : barre des sections fixe, section active toujours signalée, titre qui suit | Consigne | Ordinateur |
| CPT-23 | Ordinateur : rouvrir la dernière section vue | Consigne | Ordinateur |
| CPT-24 | Notification : une urgence honnête | Ferme (« essential ») | Les deux |
| CPT-25 | Pas de notification publicitaire sans accord explicite | Ferme (« Don't », « must ») | Les deux |
| CPT-26 | Demande d'accord : dire quels contenus, choix clair oui ou non | Consigne | Les deux |
| CPT-27 | Les préférences de notification se changent dans l'application | Ferme (« Make sure », « must ») | Les deux |
| CPT-28 | Suppression du compte : même parcours dans l'application et sur le site | Consigne, conseil (« avoid », version plus longue) | Les deux |

## Contexte

Quatre pages : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts), [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy), [Settings](https://developer.apple.com/design/human-interface-guidelines/settings) et [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications). Apple y emploie plusieurs fois « must » (CPT-07, CPT-08, CPT-25, CPT-27) : ces règles sont fermes. Elles restent des lignes directrices d'Apple, pas une obligation légale pour une application web ; Apple renvoie lui-même aux exigences légales de chaque région sans les détailler, et ce skill n'en dit rien.

Ce qui a été laissé dehors, car natif : Sign in with Apple comme produit, Face ID et le mot « passcode », trousseau (keychain), App Tracking Transparency et les écrans de suivi publicitaire, bouton de localisation, niveaux d'interruption et modes Concentration (Focus) des notifications, comptes de fournisseurs TV, tvOS, watchOS, visionOS, signature et bac à sable macOS, et la plupart des règles de la fenêtre de réglages du Mac.

Liens avec les autres fiches : la transparence sur les données et la collecte minimale sont posées par PRI-03 et PRI-04 (`principes.md`) ; la phrase de Privacy « Be transparent about how your app collects and uses people's data » dit la même chose que PRI-03 et n'a donc pas de règle à part ; les valeurs par défaut raisonnables par ETA-31 et SAI-10 ; ne pas demander ce qu'on peut connaître par SAI-08 (la page Settings le redit : « Avoid using settings to ask for setup information you can get in other ways ») ; le réglage clair ou sombre propre à l'application par COU-14 ; le lien direct vers un réglage par ETA-28 ; les notifications elles-mêmes (discrétion, pastilles, données personnelles) par RET-61 à RET-64.

## Règles

### Comptes et connexion

#### CPT-01 Un compte seulement si la fonction principale l'exige

- Citation : « Ask people to create an account only if your core functionality requires it; otherwise, let people enjoy your app or game without one. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-02 Dire pourquoi un compte est demandé et ce qu'il apporte, sur l'écran de connexion

- Citation : « Explain the benefits of creating an account and how to sign up. If your app or game requires an account, write a brief, friendly description of the reasons for the requirement and its benefits. Display this message in your sign-in view. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-03 Retarder la connexion le plus possible

- Citation : « Delay sign-in for as long as possible. People often abandon apps when they're forced to sign in before they can do anything useful. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-04 Nommer la méthode de connexion, et seulement une méthode disponible ici

- Citation : « Always identify the authentication method you offer. » ; « Refer only to authentication methods that are available in the current context. » (l'exemple d'Apple : « Sign In with Face ID » plutôt que « Sign In »)
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« Always », « only »)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (l'exemple est Face ID ; la transposition proposée nomme la clé d'accès ou le fournisseur sur le bouton)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-05 Pas seulement un mot de passe : clés d'accès, sinon double authentification

- Citation : « Avoid relying solely on passwords for authentication. Where possible, use passkeys to replace passwords. If you need to continue using passwords for authentication, augment security by requiring two-factor authentication […] »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) ; la page [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts) dit la même chose (« prefer using a passkey », puis la même phrase sur la double authentification)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil (« Avoid », « Where possible », clés d'accès), consigne (double authentification)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (transposition proposée : clés d'accès par WebAuthn)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-06 Pas de système d'authentification maison

- Citation : « Avoid inventing custom authentication schemes. If your app requires authentication, prefer system-provided features […] »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie (Apple cite les clés d'accès, Sign in with Apple et le remplissage automatique des mots de passe ; transposition proposée : laisser le navigateur et le gestionnaire de mots de passe remplir les champs)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Suppression du compte

#### CPT-07 Qui permet de créer un compte permet de le supprimer, pas seulement de le désactiver

- Citation : « If you help people create an account within your app or game, you must also help them delete it, not just deactivate it. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« must »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-08 Suppression facile à lancer ; sinon un lien direct, jamais enfoui

- Citation : « Provide a clear way to initiate account deletion within your app or game. If people can't perform account deletion within your app, you must provide a direct link to the webpage on which people can do so. Make the link easy to discover — for example, don't bury it in your Privacy Policy or Terms of Service pages. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne (moyen clair), ferme (« must », lien direct ; « don't bury »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-09 Suppression programmée : proposer aussi la suppression immédiate

- Citation : « Consider letting people schedule account deletion to occur in the future. […] If you offer a way to schedule account deletion, offer an option for immediate deletion as well. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil (« Consider », programmer), consigne (suppression immédiate)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-10 Dire quand la suppression sera finie, et prévenir quand elle l'est

- Citation : « Tell people when account deletion will complete, and notify them when it's finished. Because it can sometimes take a while to fully delete an account, it's essential to keep people informed about the status of the deletion process so they know what to expect. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne, ferme (« essential », tenir informé)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Demandes d'autorisation et données

#### CPT-11 Demander l'accès aux seules données utiles, par des demandes précises

- Citation : « Request access only to data that you actually need. […] Give people precise control over their data by making your permission requests as specific as possible. »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme (« only »), consigne (demandes précises)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-12 Demander une autorisation au moment du besoin

- Citation : « Request permission only when your app clearly needs access to the data or resource. […] Ideally, wait to request permission until people actually use an app feature that requires access. »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme (« only », besoin clair), conseil (« Ideally », attendre l'usage)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-13 Pas de demande d'autorisation au lancement, sauf si l'application ne peut pas s'en passer

- Citation : « Avoid requesting permission at launch unless the data or resource is required for your app to function. »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-14 Le texte de la demande dit à quoi sert l'accès, en une phrase brève et active

- Citation : « Write copy that clearly describes how your app uses the ability, data, or resource you're requesting. […] Aim for a brief, complete sentence that's straightforward, specific, and easy to understand. Use sentence case, avoid passive voice, and include a period at the end. »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne (décrire l'usage), conseil (« Aim for », « avoid »)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (chez Apple, ce texte s'affiche dans l'alerte du système ; la transposition proposée le met dans la page, près du bouton qui déclenche la demande du navigateur)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-15 Écran avant la demande : un seul bouton, du type « Continuer » ou « Suivant », plutôt que « Autoriser »

- Citation : « Include only one button and make it clear that it opens the system alert. […] Use a term like “Continue” or “Next” to title the single button in your custom screen or window, clarifying that its action is to open the system alert. » (Apple range un bouton intitulé « Allow » parmi les manipulations)
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme (« only », un seul bouton), consigne (libellé)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (l'alerte du système devient la demande du navigateur)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-16 Écran avant la demande : aucune autre action (sauf consentement légal), aucune sortie

- Citation : « Don't include additional actions in your custom screen or window, unless needed to obtain a legal consent. For example, don't provide a way for people to leave the screen or window without viewing the system alert — like offering an option to close or cancel. »
- Source : [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme (« Don't »)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (l'alerte du système devient la demande du navigateur)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 12

### Réglages

#### CPT-17 Peu de réglages

- Citation : « Minimize the number of settings you offer. Although people appreciate having control over an app or game, too many settings can make the experience feel less approachable, while also making it hard to find a particular setting. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-18 Ouvrir les réglages comme on s'y attend (raccourci Commande-virgule)

- Citation : « Make settings available in ways people expect. For example, when a physical keyboard is connected, people often use the standard Command-Comma (,) keyboard shortcut to open an app's settings […] »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne
- Portée : Les deux (clavier physique)
- Web (avis, pas Apple) : en partie (le raccourci peut appartenir au navigateur, voir `non-verifie.md`)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-19 Respecter les réglages du système, sans les recopier

- Citation : « Respect people's systemwide settings and avoid including redundant versions of them in your custom settings area. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne (respecter), conseil (« avoid », pas de doublon)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (Apple cite l'accessibilité, le défilement et les méthodes d'authentification ; transposition proposée : suivre les préférences du système lues par le navigateur, comme le thème clair ou sombre et la réduction des animations)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, points 13 et 14

#### CPT-20 Zone de réglages : les réglages généraux, rarement changés

- Citation : « Put general, infrequently changed settings in your custom settings area. People must suspend what they're doing to open an app's or game's settings area, so you want to include options that people don't need to change all the time. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-21 Les options d'une tâche dans l'écran qu'elles touchent

- Citation : « When possible, prefer letting people modify task-specific options without going to your settings area. For example, if people can adjust things like showing or hiding parts of the current view, reordering a collection of items, or filtering a list, make these options available in the screens they affect, where they're discoverable and convenient. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-22 Ordinateur : barre des sections fixe, section active toujours signalée, titre qui suit

- Citation : « In your settings window, use a noncustomizable toolbar that remains visible and always indicates the active toolbar button. […] Update the window's title to reflect the currently visible pane. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne (le verbe est « use » ; « always » décrit la barre à employer)
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie (chez Apple, une fenêtre de réglages à volets ; transposition proposée : une page de réglages en sections, avec navigation fixe, section active marquée et titre de page à jour)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-23 Ordinateur : rouvrir la dernière section vue

- Citation : « Restore the most recently viewed pane. People often adjust related settings more than once, so it can be convenient when a settings window opens to the last pane people used. »
- Source : [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Préférences de notification

#### CPT-24 Notification : une urgence honnête

- Citation : « Build trust by accurately representing the urgency of each notification. People have several ways to adjust how they receive your notifications — including turning off all notifications — so it's essential to be as realistic as possible when assigning an interruption level. »
- Source : [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« essential »)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (les niveaux d'interruption sont propres au système ; l'idée d'une urgence qui ne ment pas tient)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-25 Pas de notification publicitaire sans accord explicite

- Citation : « Don't use notifications to send marketing or promotional content unless people explicitly agree to receive such information. » ; « Before you send these notifications to people, you must receive their explicit permission to do so. »
- Source : [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« Don't », « must »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-26 Demande d'accord : dire quels contenus, choix clair oui ou non

- Citation : « Create an alert, modal view, or other interface that describes the types of information you want to send and gives people a clear way to opt in or out. »
- Source : [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CPT-27 Les préférences de notification se changent dans l'application

- Citation : « Make sure people can manage their notification settings within your app. In addition to requesting permission to send informational or marketing notifications, you must also provide an in-app settings screen that lets people change their choice. »
- Source : [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme (« Make sure », « must »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 14

### Suppression du compte (suite)

#### CPT-28 Suppression du compte : même parcours dans l'application et sur le site

- Citation : « Provide a consistent account-deletion experience whether people perform it within your app or game or on the website. For example, avoid making one version of the deletion flow longer or more complicated than the other. »
- Source : [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne, conseil (« avoid », version plus longue)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

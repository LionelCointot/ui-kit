# Contradictions dans les pages d'Apple

Pages lues le 2026-12-10 (points 1 à 11) et le 2026-12-13 (points 12 à 18). Ces écarts sont posés tels quels, cités des deux côtés. **Ce fichier ne tranche pas.** Le choix revient au projet : il se lit dans le `DESIGN.md` du projet, section « Choix sur les règles d'Apple ». S'il n'y en a pas, présenter les deux côtés avec leur force et demander ; ne jamais choisir en silence.

Quand une contradiction est « rapprochée à la lecture », c'est la recherche d'origine qui met deux pages face à face, pas Apple. Un « écart de force » n'est pas un désaccord sur le fond : deux pages disent la même chose avec des verbes de forces différentes ; citer les deux règles, chacune avec sa force.

## 1. Taille minimale des cibles sur ordinateur

- Règles : MEP-14 (Conseil), MEP-15 (Ferme, posée « as a general rule »).
- Une page : tableau : macOS « 28x28 pt » par défaut et « 20x20 pt » au minimum ; iOS « 44x44 pt » par défaut et « 28x28 pt » au minimum. [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- L'autre page : « As a general rule, a button needs a hit region of at least 44x44 pt […] whether they use a fingertip, a pointer, their eyes, or a remote. » [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)

## 2. Bouton par défaut destructeur

- Règles : RET-15 (Ferme), RET-14 (Consigne), SAI-21 (Consigne).
- Une page : « Don't assign the primary role to a button that performs a destructive action, even if that action is the most likely choice. » [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- L'autre page : pour une action choisie exprès (vider la corbeille) : « the convenience of pressing Return to confirm the deliberately chosen Empty Trash action outweighs the benefit of reaffirming that the button is destructive. » [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)

## 3. Moment de la validation d'un champ

- Règles : SAI-13 (Consigne pour l'e-mail, Ferme pour l'identifiant et le mot de passe), SAI-14 (Consigne).
- Une page : « when entering an email address, it's best to validate when people switch to another field; when creating a user name or password, validation needs to happen before people switch to another field. » [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- L'autre page : « When you verify values as soon as people enter them […] you give them the opportunity to correct errors right away. » [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)

## 4. Bouton « Continuer » inactif

- Règles : SAI-15 (Ferme), RET-59 (Consigne).
- Une page : « if you include a Next or Continue button after a set of text fields, make the button available only after people enter the data you require. » [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- L'autre page : « Show people when a command can't be carried out and help them understand why. » [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- Tension relevée à la lecture, pas une contradiction mot à mot.

## 5. Seuil de contraste

- Règles : COU-01 (Ferme pour 4,5:1, Conseil pour 7:1), COU-02 (Conseil).
- Une page : « At a minimum, make sure the contrast ratio between colors is no lower than 4.5:1. » (verbe ferme, sans exception de taille). [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- L'autre page : « Strive to meet color contrast minimum standards » avec 3:1 admis à partir de 18 points ou en gras (verbe de conseil). [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Rapprochement fait à la lecture.

## 6. Élément indisponible : griser ou cacher

- Règles : NAV-06 (Ferme). Les deux autres phrases ne sont pas dans les fiches de règles.
- D'un côté : Menus : « Show people when a menu item is unavailable. An unavailable menu item often appears dimmed » ([Menus](https://developer.apple.com/design/human-interface-guidelines/menus)) ; Tab bars : « Don't disable or hide tab bar buttons » ([Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)).
- De l'autre : Menus contextuels : « Hide unavailable menu items, don't dim them. » [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- Rapprochement fait à la lecture ; les composants diffèrent.

## 7. Clavier sur iPhone

- Règles : ACC-14 (Conseil), ACC-15 à ACC-17.
- Une page : système de focus : « Not supported in iOS or watchOS. » [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- L'autre page : « Available in iOS, iPadOS, macOS, and visionOS, Full Keyboard Access lets people navigate and activate windows, menus, controls, and system features using only the keyboard. » [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)

## 8. Le mot « nous »

- Règle : ETA-20 (Conseil).
- Une page : « Avoid using we altogether » [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
- L'autre page : « consider reserving words like we and our to represent your software or company » [Inclusion](https://developer.apple.com/design/human-interface-guidelines/inclusion)

## 9. Exemple de Mail

- Aucune règle touchée directement (exemples illustrés).
- Une page : alerte décrite avec « three choices » (supprimer, garder le brouillon, revenir). [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- L'autre page : feuille d'actions décrite avec « two choices » (supprimer, enregistrer). [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets)

## 10. Tailles d'écran des appareils

- Aucune règle touchée.
- Le journal de la page Layout mentionne encore « Added specifications for iPhone 17 » (9 septembre 2025), mais la version du 9 septembre 2026 de la même page n'a plus de section « Specifications ». [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)

## 11. Confirmer une suppression définitive

- Règles : RET-04 (Consigne, ferme pour « don't warn »), RET-03 (Conseil).
- Une page : « Warn people when they initiate a task that can cause data loss that's unexpected and irreversible. In contrast, don't warn people when data loss is the expected result of their action. » [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback). Lue à la lettre, une suppression demandée exprès a une perte « attendue » : pas d'avertissement.
- L'autre page : « Avoid displaying alerts for common, undoable actions, even when they're destructive. » [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts). Elle n'écarte la confirmation que pour une action courante et annulable, ce qui laisse la confirmation possible pour une suppression rare et sans retour. Le rapport de recherche en tire : « On ne confirme pas une suppression courante qu'on peut annuler ; on confirme une suppression rare et définitive. »
- Tension rapprochée à la lecture, pas une contradiction mot à mot. Ne pas conclure sur une seule des deux phrases : citer les deux et appliquer le choix du projet, ou demander.

## 12. Écran avant une demande d'autorisation : pas de sortie

- Règles : CPT-16 (Ferme), RET-27 (Ferme), PRI-01 (Consigne).
- Une page : « Don't include additional actions in your custom screen or window, unless needed to obtain a legal consent. For example, don't provide a way for people to leave the screen or window without viewing the system alert […] like offering an option to close or cancel. » [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- L'autre page : « Always give people an obvious way to dismiss a modal view. » [Modality](https://developer.apple.com/design/human-interface-guidelines/modality) ; et « When a guided flow is necessary, make it easy to skip or escape so people can get to the main experience quickly. » [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- Rapprochée à la lecture : Privacy ne dit pas si l'écran préalable est une modale ; l'alerte du système qui suit, elle, offre le refus.

## 13. Réglage d'apparence propre à l'application

- Règles : CPT-19 (Consigne, conseil), COU-14 (Conseil).
- Une page : la page Settings donne le style d'interface comme exemple de réglage général : « you can provide a custom settings area within your app or game to offer general settings that affect your overall experience, like interface style or game-saving behavior. » [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- L'autre page : « Avoid offering an app-specific appearance setting. » [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) ; la même page Settings dit aussi : « Respect people's systemwide settings and avoid including redundant versions of them in your custom settings area. »
- Rapprochée à la lecture : la phrase de Settings décrit une possibilité (« you can »), et « interface style » n'est pas défini (apparence claire ou sombre, ou autre chose).

## 14. Préférences de notification : dans l'application ou dans les réglages du système

- Règles : CPT-27 (Ferme), CPT-19 (Consigne, conseil).
- Une page : « Make sure people can manage their notification settings within your app. In addition to requesting permission to send informational or marketing notifications, you must also provide an in-app settings screen that lets people change their choice. » [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- L'autre page : « Respect people's systemwide settings and avoid including redundant versions of them in your custom settings area. » ; les réglages du système couvrent déjà l'intégration « with system features like notifications, Siri, or Search ». [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- Rapprochée à la lecture : Managing notifications parle du choix de recevoir des notifications d'information ou publicitaires ; Settings parle des réglages globaux du système.

## 15. Hiérarchie de réglages : cases à cocher ou interrupteurs

- Règles : CMD-13 (Consigne) ; l'autre côté n'est pas une règle (une possibilité décrite, propre aux formulaires groupés de macOS).
- Une phrase : « Use a checkbox instead of a switch if you need to present a hierarchy of settings. » [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- L'autre phrase, même page : « If you need to present a hierarchy of settings within a grouped form, you can use a regular switch for the primary setting and mini switches for the subordinate settings. » [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Tension relevée à la lecture, dans la même page (sections « Checkboxes » et « Switches » de macOS).

## 16. Couleur seule : force différente selon la page (écart de force)

- Règles : CMD-09 (Conseil sur ce point), DON-25 (Conseil), COU-06 (Ferme).
- Une page : « Avoid relying solely on different colors to communicate state, because not everyone can perceive the differences. » [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) ; et pour les graphiques : « Avoid relying solely on color to differentiate between different pieces of data or communicate essential information in a chart. » [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- L'autre page : « When you use color to convey information, be sure to provide the same information in alternative ways so people with color blindness or other visual disabilities can understand it. » [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Même fond, verbes de forces différentes (« Avoid » contre « be sure ») ; la page Charts ajoute « it's crucial to include alternative ways », mais « crucial » n'est pas dans la grille de `SKILL.md`. Écart de force relevé à la lecture, pas un désaccord : COU-06 (ferme) s'applique de toute façon à un interrupteur comme à un graphique.

## 17. Graphiques accessibles : force différente selon la page (écart de force)

- Règles : DON-20 (Ferme), ACC-04 (Consigne).
- Une page : « Make every chart in your app accessible. Charts […] need to be fully accessible to everyone, regardless of how they perceive content. » [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- L'autre page : « Make charts and other infographics fully accessible. Provide a concise description of each infographic that explains what it conveys. » [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Même fond ; la page Charts ajoute « need », d'où la force ferme. Écart de force relevé à la lecture, pas un désaccord.

## 18. Autre voie que le geste ou le glisser-déposer : force différente selon la page (écart de force)

- Règles : DON-30 (Consigne), ACC-18 (Ferme).
- Une page : « Offer alternative ways to accomplish drag-and-drop actions. Sometimes, drag-and-drop operations are inconvenient or impossible for people to perform, so it's important to provide other ways to do the same things. » [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- L'autre page : « Offer alternatives to gestures. Make sure your UI's core functionality is accessible through more than one type of physical interaction. » [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Même fond ; ACC-18 est ferme par « Make sure », DON-30 est une consigne (« Offer », « it's important »). Écart de force relevé à la lecture, pas un désaccord : pour une fonction essentielle, ACC-18 s'applique.

## Comment s'en servir

1. Citer les deux côtés, avec l'identifiant et la force de chaque règle touchée.
2. Chercher le choix du projet dans `DESIGN.md`, section « Choix sur les règles d'Apple », et l'appliquer en le citant.
3. Sans choix écrit : signaler la contradiction et demander. Ne pas présenter un côté comme « la règle d'Apple ».
4. Écart de force (points 16 à 18) : il n'y a pas de côté à choisir, les deux pages disent la même chose ; citer les deux règles, chacune avec sa force, sans rien demander.

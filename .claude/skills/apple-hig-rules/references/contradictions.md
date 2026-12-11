# Contradictions dans les pages d'Apple

Pages lues le 2026-12-10. Ces écarts sont posés tels quels, cités des deux côtés. **Ce fichier ne tranche pas.** Le choix revient au projet : il se lit dans le `DESIGN.md` du projet, section « Choix sur les règles d'Apple ». S'il n'y en a pas, présenter les deux côtés avec leur force et demander ; ne jamais choisir en silence.

Quand une contradiction est « rapprochée à la lecture », c'est la recherche d'origine qui met deux pages face à face, pas Apple.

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

## Comment s'en servir

1. Citer les deux côtés, avec l'identifiant et la force de chaque règle touchée.
2. Chercher le choix du projet dans `DESIGN.md`, section « Choix sur les règles d'Apple », et l'appliquer en le citant.
3. Sans choix écrit : signaler la contradiction et demander. Ne pas présenter un côté comme « la règle d'Apple ».

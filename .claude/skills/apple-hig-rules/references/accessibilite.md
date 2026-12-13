# Accessibilité (ACC)

27 règles, identifiants ACC-01 à ACC-27. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| ACC-01 | Un nom pour chaque élément clé, tenu à jour | Consigne, ferme (à jour) | Les deux |
| ACC-02 | Des noms précis plutôt que génériques | Consigne | Les deux |
| ACC-03 | Images décoratives ignorées par le lecteur d'écran | Consigne | Les deux |
| ACC-04 | Graphiques décrits et utilisables sans les voir | Consigne | Les deux |
| ACC-05 | Titre unique par écran, intertitres justes | Consigne | Les deux |
| ACC-06 | Déclarer les liens qui ne sont que visuels | Consigne | Les deux |
| ACC-07 | Annoncer ce qui change à l'écran | Consigne | Les deux |
| ACC-08 | Ni type ni état dans le nom | Ferme | Les deux |
| ACC-09 | Pas de « Cliquez ici » ; un nom clair même répété | Conseil | Les deux |
| ACC-10 | Bandeaux temporaires annoncés sans déranger | Consigne | Les deux |
| ACC-11 | La position de lecture ne saute pas au rafraîchissement | Consigne | Les deux |
| ACC-12 | Dialogue : le lecteur d'écran y entre, le fond devient inaccessible | Consigne | Les deux |
| ACC-13 | Tout faire au seul clavier | Consigne | Les deux |
| ACC-14 | Accès complet au clavier quand c'est possible | Conseil | Les deux |
| ACC-15 | Garder l'effet de focus du système | Consigne | iPad et Mac |
| ACC-16 | Ne jamais déplacer le focus sans action de la personne | Conseil | iPad et Mac |
| ACC-17 | Anneau sur les champs, ligne surlignée dans les listes | Conseil | iPad et Mac |
| ACC-18 | Une autre voie que le geste | Ferme | Les deux |
| ACC-19 | Gestes simples pour les actions fréquentes | Consigne | Les deux |
| ACC-20 | Le raccourci par geste complète le bouton, sans le remplacer | Consigne | Surtout téléphone |
| ACC-21 | Ne pas détourner les gestes connus | Conseil | Les deux |
| ACC-22 | Même expérience au doigt, au pointeur et au clavier | Consigne | Les deux |
| ACC-23 | Ordinateur tactile : une commande visible au survol a une autre voie | Consigne | Ordinateur (ajout du 28 octobre 2026) |
| ACC-24 | Ordinateur tactile : le toucher n'est jamais la seule voie | Ferme | Ordinateur |
| ACC-25 | Survol : effets sobres | Conseil | iPad (utile par analogie au pointeur) |
| ACC-26 | Commande vocale : des noms justes | Consigne | Les deux |
| ACC-27 | Actions simples et familières | Consigne | Les deux |

## Contexte

Le minimum pour chaque commande, quand on assemble les règles d'Apple : un nom court et compréhensible hors contexte, un type et un état déclarés à part, une place dans l'ordre de lecture, et une action possible au clavier, au lecteur d'écran et à la voix. Aucune fonction n'est réservée à un geste, au survol ou au clic droit. Les règles de contraste, de couleur et de taille du texte sont dans les sections précédentes. Plusieurs lignes viennent de l'aide App Store Connect : ce sont des critères pour obtenir un label volontaire, pas des règles HIG.

## Règles

### ACC-01 Un nom pour chaque élément clé, tenu à jour

- Citation : « Provide alternative labels for all key interface elements. […] Add labels to any custom elements your app defines. Be sure to keep your descriptions up-to-date as your app's interface and content change. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne, ferme (à jour)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-02 Des noms précis plutôt que génériques

- Citation : « you should provide more descriptive labels that convey your app's functionality. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-03 Images décoratives ignorées par le lecteur d'écran

- Citation : « Exclude purely decorative images from VoiceOver. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-04 Graphiques décrits et utilisables sans les voir

- Citation : « Make charts and other infographics fully accessible. Provide a concise description of each infographic that explains what it conveys. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 17

### ACC-05 Titre unique par écran, intertitres justes

- Citation : « Offer unique titles that succinctly describe each page's content and purpose. Likewise, use accurate section headings »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-06 Déclarer les liens qui ne sont que visuels

- Citation : « Specify how elements are grouped, ordered, or linked. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-07 Annoncer ce qui change à l'écran

- Citation : « Inform VoiceOver when visible content or layout changes occur. »
- Source : [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 7 mars 2025 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-08 Ni type ni état dans le nom

- Citation : « Ensure that labels don't include control types like "checkbox" or states like "checked." »
- Source : [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) (critère du label volontaire)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-09 Pas de « Cliquez ici » ; un nom clair même répété

- Citation : « avoid ambiguous labels that are unclear when the user encounters the item in a non-linear order, such as "Click here" or "Learn more." »
- Source : [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) (critère du label volontaire)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-10 Bandeaux temporaires annoncés sans déranger

- Citation : « Temporary status banners and important in-app alerts should be conveyed to VoiceOver users in a timely but non-disruptive manner »
- Source : [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) (critère du label volontaire)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-11 La position de lecture ne saute pas au rafraîchissement

- Citation : « When content reloads or refreshes in the background, a VoiceOver user's reading position shouldn't reset unexpectedly. »
- Source : [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) (critère du label volontaire)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-12 Dialogue : le lecteur d'écran y entre, le fond devient inaccessible

- Citation : « When the screen changes or a modal dialog appears, the VoiceOver cursor should move logically into the new content area. VoiceOver users shouldn't be able to move into invisible, offscreen, or background content. »
- Source : [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) (critère du label volontaire)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-13 Tout faire au seul clavier

- Citation : « Let people use the keyboard alone to navigate and interact with your app. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-14 Accès complet au clavier quand c'est possible

- Citation : « Support Full Keyboard Access when possible. »
- Source : [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 7

### ACC-15 Garder l'effet de focus du système

- Citation : « Rely on system-provided focus effects. »
- Source : [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : iPad et Mac
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 7

### ACC-16 Ne jamais déplacer le focus sans action de la personne

- Citation : « Avoid changing focus without people's interaction. People rely on the focus system to help them know where they are in your app. »
- Source : [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Conseil
- Portée : iPad et Mac
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 7

### ACC-17 Anneau sur les champs, ligne surlignée dans les listes

- Citation : « In general, use a focus ring for a text or search field, but use a highlight in a list or collection. »
- Source : [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Conseil
- Portée : iPad et Mac
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 7

### ACC-18 Une autre voie que le geste

- Citation : « Offer alternatives to gestures. Make sure your UI's core functionality is accessible through more than one type of physical interaction. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 18

### ACC-19 Gestes simples pour les actions fréquentes

- Citation : « For interactions people do frequently in your app or game, use the simplest gesture possible »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-20 Le raccourci par geste complète le bouton, sans le remplacer

- Citation : « Use shortcut gestures to supplement standard gestures, not replace them. »
- Source : [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Consigne
- Portée : Surtout téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-21 Ne pas détourner les gestes connus

- Citation : « Avoid using a familiar gesture like tap or swipe to perform an action that's unique to your app »
- Source : [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-22 Même expérience au doigt, au pointeur et au clavier

- Citation : « Provide a consistent experience in your app, whether people are using gestures, eyes, a pointing device, or a keyboard. »
- Source : [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-23 Ordinateur tactile : une commande visible au survol a une autre voie

- Citation : « Make essential hidden controls available in a context menu. »
- Source : [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Consigne
- Portée : Ordinateur (ajout du 28 octobre 2026)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-24 Ordinateur tactile : le toucher n'est jamais la seule voie

- Citation : « Don't use touch as the only way to access controls or features. Make sure all of your app's functions are available through input from a keyboard and pointing device. »
- Source : [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Ferme
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-25 Survol : effets sobres

- Citation : « Avoid creating gratuitous pointer and content effects. »
- Source : [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Conseil
- Portée : iPad (utile par analogie au pointeur)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-26 Commande vocale : des noms justes

- Citation : « Let people use Voice Control […] To ensure a smooth experience, label interface elements appropriately. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### ACC-27 Actions simples et familières

- Citation : « Keep actions simple and intuitive. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

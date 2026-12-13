# Mise en page et cibles (MEP)

22 règles, identifiants MEP-01 à MEP-22. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| MEP-01 | Respecter la zone sûre (encoche, barres du système) | Ferme | Les deux (surtout téléphone) |
| MEP-02 | Une mise en page qui s'adapte avec constance | Consigne | Les deux |
| MEP-03 | Décider selon la place, pas selon l'appareil | Consigne | Téléphone et iPad |
| MEP-04 | Mêmes fonctions quelle que soit la place | Ferme | Les deux |
| MEP-05 | Barre d'onglets en petit, barre latérale en grand | Conseil | Les deux |
| MEP-06 | Prévoir le texte agrandi dans la mise en page | Consigne | Téléphone |
| MEP-07 | Tester aux tailles extrêmes | Consigne | Les deux |
| MEP-08 | Le plus important en haut, au début | Consigne | Les deux |
| MEP-09 | Montrer le détail seulement à la demande | Consigne | Les deux |
| MEP-10 | Téléphone : commandes au milieu ou en bas | Consigne | Téléphone |
| MEP-11 | Téléphone : peu de commandes visibles | Consigne | Téléphone |
| MEP-12 | Ordinateur : rien d'important en bas de la fenêtre | Conseil | Ordinateur |
| MEP-13 | Ordinateur : plus de contenu, moins de niveaux, moins de modales | Consigne | Ordinateur |
| MEP-14 | Taille des commandes : 44 points par défaut et 28 au minimum sur téléphone ; 28 par défaut et 20 au minimum sur ordinateur | Conseil | Les deux, chiffres différents |
| MEP-15 | Zone de frappe d'un bouton : 44 x 44 points, pointeur compris | Ferme (« needs »), posée « as a general rule » | Les deux |
| MEP-16 | Espacement : environ 12 points autour d'un élément bordé, 24 autour d'un élément sans bordure | Conseil | Les deux |
| MEP-17 | Un état appuyé pour tout bouton personnalisé | Ferme | Les deux |
| MEP-18 | Distinguer le choix préféré par le style, pas par la taille | Consigne | Les deux |
| MEP-19 | Un ou deux boutons mis en avant par vue | Consigne | Les deux |
| MEP-20 | Ordinateur : marge cliquable autour d'un bouton image | Consigne | Ordinateur |
| MEP-21 | Pas de trou entre les boutons d'une barre | Consigne | iPad (utile par analogie au pointeur) |
| MEP-22 | Ordinateur tactile : agrandir la zone de toucher, pas le dessin | Consigne | Ordinateur (ajout du 28 octobre 2026) |

## Contexte

Apple demande de décider la mise en page selon la place disponible, jamais selon le type d'appareil, et de garder les mêmes fonctions quand la place change : seule la quantité visible varie. Sur téléphone, les commandes vont au milieu ou en bas ; sur ordinateur, rien d'important en bas de la fenêtre. Pour la taille des cibles, deux pages d'Apple donnent des chiffres différents (voir `contradictions.md`). Apple ne donne plus aucun chiffre de marge ni de largeur de lecture.

## Règles

### MEP-01 Respecter la zone sûre (encoche, barres du système)

- Citation : « Respecting the safe area is essential to make sure system UI and hardware features like the Dynamic Island don't obstruct content and controls. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Ferme
- Portée : Les deux (surtout téléphone)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-02 Une mise en page qui s'adapte avec constance

- Citation : « Design a layout that adapts gracefully and consistently. People expect your experience to remain familiar when they rotate their device, resize a window, add another display, or switch to a different device. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-03 Décider selon la place, pas selon l'appareil

- Citation : « Determine layout based on size classes, not device type or orientation. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Téléphone et iPad
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-04 Mêmes fonctions quelle que soit la place

- Citation : « Don't change your app's functionality based on the space it occupies. However, you can change the amount of functionality that's visible onscreen as the amount of space changes. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-05 Barre d'onglets en petit, barre latérale en grand

- Citation : « Consider taking advantage of larger spaces to switch from a tab bar to a sidebar or expose functionality that might otherwise be grouped into an overflow menu. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-06 Prévoir le texte agrandi dans la mise en page

- Citation : « Be prepared for text-size changes. […] Support Dynamic Type by adjusting your layout to accommodate text at larger sizes. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-07 Tester aux tailles extrêmes

- Citation : « Preview your app on multiple devices, using different size classes, localizations, and text sizes. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-08 Le plus important en haut, au début

- Citation : « Order content by relative importance. […] place the most important items near the top and leading side of the window or display. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-09 Montrer le détail seulement à la demande

- Citation : « Use progressive disclosure to make layouts cleaner and easier to interact with. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-10 Téléphone : commandes au milieu ou en bas

- Citation : « Support interactions that accommodate the way people usually hold their device. For example, it tends to be easier and more comfortable for people to reach a control when it's located in the middle or bottom area of the display »
- Source : [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : non relevée
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-11 Téléphone : peu de commandes visibles

- Citation : « Help people concentrate on primary tasks and content by limiting the number of onscreen controls while making secondary details and actions discoverable with minimal interaction. »
- Source : [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : non relevée
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MEP-12 Ordinateur : rien d'important en bas de la fenêtre

- Citation : « Avoid placing controls or critical information at the bottom of a window. People often move windows so that the bottom edge is below the bottom of the screen. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-13 Ordinateur : plus de contenu, moins de niveaux, moins de modales

- Citation : « Leverage large displays to present more content in fewer nested levels and with less need for modality, while maintaining a comfortable information density »
- Source : [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MEP-14 Taille des commandes : 44 points par défaut et 28 au minimum sur téléphone ; 28 par défaut et 20 au minimum sur ordinateur

- Citation : « Strive to meet the recommended minimum control size for each platform to ensure controls and menus are comfortable for all when tapping and clicking. » (tableau : iOS 44x44 pt par défaut, 28x28 pt minimum ; macOS 28x28 pt par défaut, 20x20 pt minimum)
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux, chiffres différents
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 1

### MEP-15 Zone de frappe d'un bouton : 44 x 44 points, pointeur compris

- Citation : « As a general rule, a button needs a hit region of at least 44x44 pt […] to ensure that people can select it easily, whether they use a fingertip, a pointer, their eyes, or a remote. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme (« needs »), posée « as a general rule »
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 1

### MEP-16 Espacement : environ 12 points autour d'un élément bordé, 24 autour d'un élément sans bordure

- Citation : « In general, it works well to add about 12 points of padding around elements that include a bezel. For elements without a bezel, about 24 points of padding works well around the element's visible edges. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MEP-17 Un état appuyé pour tout bouton personnalisé

- Citation : « Always include a press state for a custom button. Without a press state, a button can feel unresponsive »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-18 Distinguer le choix préféré par le style, pas par la taille

- Citation : « Use style […] to visually distinguish the preferred choice among multiple options. » (le passage coupé dit « not size »)
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-19 Un ou deux boutons mis en avant par vue

- Citation : « Keep the number of prominent buttons to one or two per view. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-20 Ordinateur : marge cliquable autour d'un bouton image

- Citation : « Include about 10 pixels of padding between the edges of the image and the button edges. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-21 Pas de trou entre les boutons d'une barre

- Citation : « Create contiguous hit regions for custom bar buttons. »
- Source : [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026
- Force : Consigne
- Portée : iPad (utile par analogie au pointeur)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MEP-22 Ordinateur tactile : agrandir la zone de toucher, pas le dessin

- Citation : « Use larger tap targets and controls that expand on touch to make touch interaction easier, while keeping control size and density the same to stay optimized for keyboard and pointing device input. » ; « Make tap targets bigger, not the controls themselves. »
- Source : [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos), [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 28 octobre 2026 (designing-for-macos) ; 28 octobre 2026 (gestures)
- Force : Consigne
- Portée : Ordinateur (ajout du 28 octobre 2026)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

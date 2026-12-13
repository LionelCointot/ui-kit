# Commandes (CMD)

35 règles, identifiants CMD-01 à CMD-35. Toutes les pages ont été lues le 2026-12-13.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| CMD-01 | Sélecteur pour une liste moyenne ou longue ; menu pour une liste courte ; liste ou tableau pour une très grande | Conseil | Les deux |
| CMD-02 | Valeurs prévisibles, dans un ordre logique | Consigne | Les deux |
| CMD-03 | Sélecteur affiché sur place, près du champ, sans changer de vue | Conseil | Les deux |
| CMD-04 | Minutes : un pas plus large, qui divise 60 | Conseil | Les deux |
| CMD-05 | Téléphone : sélecteur de date compact quand la place manque | Consigne | Téléphone (section iOS, iPadOS) |
| CMD-06 | Ordinateur : sélecteur de date textuel ou calendrier selon l'usage | Consigne | Ordinateur |
| CMD-07 | Interrupteur pour deux états opposés ; un autre composant pour une autre action | Consigne | Les deux |
| CMD-08 | Dire clairement ce que l'interrupteur règle | Consigne | Les deux |
| CMD-09 | Les deux états se distinguent nettement, pas par la seule couleur | Ferme (états nets), conseil (« Avoid », couleur seule) | Les deux |
| CMD-10 | Téléphone : interrupteur seulement dans une ligne de liste ; ailleurs, bouton à bascule | Ferme (« only »), consigne (hors liste) | Téléphone (section iOS, iPadOS) |
| CMD-11 | Ordinateur : interrupteurs, cases et boutons radio dans le contenu, pas dans les barres | Consigne, conseil (« avoid », barres) | Ordinateur |
| CMD-12 | Ordinateur : interrupteur pour un réglage à mettre en avant ; ne pas remplacer une case par un interrupteur | Conseil (« Prefer » ; « In general », ne pas remplacer) | Ordinateur |
| CMD-13 | Ordinateur : hiérarchie de réglages en cases à cocher, case parente à l'état mixte | Consigne | Ordinateur |
| CMD-14 | Ordinateur : boutons radio pour un choix exclusif, cases pour un choix multiple | Conseil (« Prefer »), consigne (cases) | Ordinateur |
| CMD-15 | Ordinateur : au-delà d'environ cinq options, un menu plutôt que des boutons radio | Conseil | Ordinateur |
| CMD-16 | Contrôle segmenté pour des choix proches qui touchent un objet, un état ou une vue | Consigne | Les deux |
| CMD-17 | Un contrôle segmenté sert soit à choisir, soit à agir, jamais les deux | Consigne (« Keep »), ferme (« Don't ») | Les deux |
| CMD-18 | Peu de segments : environ cinq à sept en large, environ cinq sur téléphone | Consigne (limiter), conseil (chiffres) | Les deux, chiffres différents |
| CMD-19 | Segments en texte ou en images, pas un mélange | Conseil | Les deux |
| CMD-20 | Segments nommés par des noms ; un libellé texte rend l'introduction inutile | Consigne | Les deux |
| CMD-21 | Téléphone : contrôle segmenté pour des sous-vues proches, barre d'onglets pour des rubriques distinctes | Conseil, consigne (barre d'onglets) | Téléphone (section iOS, iPadOS) |
| CMD-22 | Ordinateur : onglets, pas un contrôle segmenté, pour changer de vue dans la zone principale | Consigne, conseil (barre d'outils ou inspecteur) | Ordinateur |
| CMD-23 | Ordinateur : expliquer un contrôle segmenté à icônes, une infobulle par segment | Conseil, consigne (infobulle) | Ordinateur |
| CMD-24 | Dévoilement : cacher le détail jusqu'à ce qu'il serve, l'usuel reste visible | Consigne | Les deux |
| CMD-25 | Triangle de dévoilement : un libellé qui dit ce qui s'affiche ou se cache | Consigne, ferme (« Make sure ») | Les deux |
| CMD-26 | Bouton de dévoilement près du contenu qu'il montre | Consigne | Les deux |
| CMD-27 | Un seul bouton de dévoilement par vue | Consigne (« no more than one », sans « only ») | Les deux |
| CMD-28 | Champ combiné : valeur par défaut parlante, prise dans la liste | Consigne | Ordinateur |
| CMD-29 | Champ combiné : un libellé qui annonce le type de valeurs | Consigne | Ordinateur |
| CMD-30 | Champ combiné : des choix pertinents, et la saisie libre | Consigne | Ordinateur |
| CMD-31 | Champ combiné : aucun élément de liste plus large que le champ | Ferme | Ordinateur |
| CMD-32 | Champ à jetons : un menu contextuel sur chaque jeton | Consigne | Ordinateur |
| CMD-33 | Champ à jetons : d'autres façons de créer un jeton que la virgule | Conseil | Ordinateur |
| CMD-34 | Champ à jetons : délai réglé avant les suggestions | Conseil | Ordinateur |
| CMD-35 | Ordinateur : une case à cocher pour un réglage unique, activé ou non | Conseil | Ordinateur |

## Contexte

Ces pages décrivent les petites commandes de choix : sélecteurs (listes à faire défiler, sélecteurs de date), interrupteurs, cases à cocher et boutons radio, contrôles segmentés, triangles et boutons de dévoilement, champs combinés (saisie libre plus liste) et champs à jetons. Apple choisit la commande d'après la longueur de la liste : peu de choix, un menu ; une liste moyenne ou longue, un sélecteur ; une très grande liste, une liste ou un tableau (CMD-01). Les valeurs et leur ordre suivent la langue de l'appareil (Pickers).

Sur téléphone, Apple ne décrit que l'interrupteur (dans les lignes de liste) et le bouton à bascule ; cases à cocher, boutons radio, champs combinés et champs à jetons ne sont décrits que pour Mac : les pages Combo boxes et Token fields disent qu'ils ne sont pas pris en charge sur iOS et iPadOS. Un triangle de dévoilement pointe vers l'intérieur quand son contenu est caché et vers le bas quand il est visible ; un bouton de dévoilement pointe vers le bas puis vers le haut (description du système, pas une règle).

Liens avec d'autres fiches : choix plutôt que saisie (SAI-09), champ combiné pour associer saisie et liste (SAI-20), affichage progressif du détail (MEP-09), couleur jamais seule (COU-06), onglets pour naviguer (NAV-01), jetons de recherche (REC-16), tout ce qui est au clic droit existe aussi à l'écran (RET-45), pas de type ni d'état dans le nom accessible d'une case (ACC-08).

Restent dehors, car propres aux appareils ou aux interfaces de programmation d'Apple : la Digital Crown et le style en roues de watchOS, le focus des contrôles segmentés sur tvOS, l'infobulle affichée au regard sur visionOS, l'activation d'un segment par glisser et clic appuyé sur les trackpads Mac (spring loading), le mini-interrupteur des formulaires groupés de macOS, la couleur verte par défaut de l'interrupteur iOS et les noms de classes SwiftUI, UIKit et AppKit.

## Règles

### Sélecteurs (Pickers)

#### CMD-01 Sélecteur pour une liste moyenne ou longue ; menu pour une liste courte ; liste ou tableau pour une très grande

- Citation : « Consider using a picker to offer medium-to-long lists of items. If you need to display a fairly short list of choices, consider using a pull-down button instead of a picker. […] if you need to present a very large set of items, consider using a list or table. »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie (la roue native n'existe pas sur le web ; l'idée de choisir la commande selon la longueur de la liste tient)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-02 Valeurs prévisibles, dans un ordre logique

- Citation : « Use predictable and logically ordered values. Before people interact with a picker, many of its values can be hidden. It's best when people can predict what the hidden values are, such as with an alphabetized list of countries, so they can move through the items quickly. »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-03 Sélecteur affiché sur place, près du champ, sans changer de vue

- Citation : « Avoid switching views to show a picker. A picker works well when displayed in context, below or in proximity to the field people are editing. »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-04 Minutes : un pas plus large, qui divise 60

- Citation : « Consider providing less granularity when specifying minutes in a date picker. By default, a minute list includes 60 values (0 to 59). You can optionally increase the minute interval as long as it divides evenly into 60. »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-05 Téléphone : sélecteur de date compact quand la place manque

- Citation : « Use a compact date picker when space is constrained. The compact style displays a button that shows the current value in your app's accent color. When people tap the button, the date picker opens a modal view […] »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne
- Portée : Téléphone (section iOS, iPadOS)
- Web (avis, pas Apple) : en partie (un bouton qui montre la date choisie et ouvre le calendrier ; le sélecteur natif du navigateur fait autrement)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-06 Ordinateur : sélecteur de date textuel ou calendrier selon l'usage

- Citation : « Choose a date picker style that suits your app. […] The textual style is useful when you're working with limited space and you expect people to make specific date and time selections. The graphical style is useful when you want to give people the option of browsing through days in a calendar or selecting a range of dates […] »
- Source : [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Interrupteurs, cases à cocher et boutons radio (Toggles)

#### CMD-07 Interrupteur pour deux états opposés ; un autre composant pour une autre action

- Citation : « Use a toggle to help people choose between two opposing values that affect the state of content or a view. A toggle always lets people manage the state of something, so if you need to support other types of actions — such as choosing from a list of items — use a different component, like a pop-up button. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-08 Dire clairement ce que l'interrupteur règle

- Citation : « Clearly identify the setting, view, or content the toggle affects. In general, the surrounding context provides enough information for people to understand what they're turning on or off. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-09 Les deux états se distinguent nettement, pas par la seule couleur

- Citation : « Make sure the visual differences in a toggle's state are obvious. For example, you might add or remove a color fill, show or hide the background shape, or change the inner details you display […] Avoid relying solely on different colors to communicate state, because not everyone can perceive the differences. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Ferme (états nets), conseil (« Avoid », couleur seule)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 16

#### CMD-10 Téléphone : interrupteur seulement dans une ligne de liste ; ailleurs, bouton à bascule

- Citation : « Use the switch toggle style only in a list row. » ; « Outside of a list, use a button that behaves like a toggle, not a switch. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Ferme (« only »), consigne (hors liste)
- Portée : Téléphone (section iOS, iPadOS)
- Web (avis, pas Apple) : en partie (le bouton à bascule change d'apparence, souvent de fond, selon son état)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-11 Ordinateur : interrupteurs, cases et boutons radio dans le contenu, pas dans les barres

- Citation : « Use switches, checkboxes, and radio buttons in the window body, not the window frame. In particular, avoid using these components in a toolbar or status bar. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Consigne, conseil (« avoid », barres)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-12 Ordinateur : interrupteur pour un réglage à mettre en avant ; ne pas remplacer une case par un interrupteur

- Citation : « Prefer a switch for settings that you want to emphasize. A switch has more visual weight than a checkbox, so it looks better when it controls more functionality than a checkbox typically does. » ; « In general, don't replace a checkbox with a switch. If you're already using a checkbox in your interface, it's probably best to keep using it. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Conseil (« Prefer » ; « In general », ne pas remplacer)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-13 Ordinateur : hiérarchie de réglages en cases à cocher, case parente à l'état mixte

- Citation : « Use a checkbox instead of a switch if you need to present a hierarchy of settings. » ; « If you use a checkbox to globally turn on and off multiple subordinate checkboxes, show a mixed state when the subordinate checkboxes have different states. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : la même page admet une hiérarchie faite d'interrupteurs dans un formulaire groupé, voir `contradictions.md`, point 15

#### CMD-14 Ordinateur : boutons radio pour un choix exclusif, cases pour un choix multiple

- Citation : « Prefer a set of radio buttons to present mutually exclusive options. If you need to let people choose multiple options in a set, use checkboxes instead. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Conseil (« Prefer »), consigne (cases)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-15 Ordinateur : au-delà d'environ cinq options, un menu plutôt que des boutons radio

- Citation : « Avoid listing too many radio buttons in a set. A long list of radio buttons takes up a lot of space in the interface and can be overwhelming. If you need to present more than about five options, consider using a component like a pop-up button instead. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Contrôles segmentés (Segmented controls)

#### CMD-16 Contrôle segmenté pour des choix proches qui touchent un objet, un état ou une vue

- Citation : « Use a segmented control to provide closely related choices that affect an object, state, or view. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-17 Un contrôle segmenté sert soit à choisir, soit à agir, jamais les deux

- Citation : « Keep control types consistent within a single segmented control. Don't assign actions to segments in a control that otherwise represents selection state, and don't show a selection state for segments in a control that otherwise performs actions. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne (« Keep »), ferme (« Don't »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-18 Peu de segments : environ cinq à sept en large, environ cinq sur téléphone

- Citation : « Limit the number of segments in a control. Too many segments can be hard to parse and time-consuming to navigate. Aim for no more than about five to seven segments in a wide interface and no more than about five segments on iPhone. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne (limiter), conseil (chiffres)
- Portée : Les deux, chiffres différents
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-19 Segments en texte ou en images, pas un mélange

- Citation : « Prefer using either text or images — not a mix of both — in a single segmented control. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-20 Segments nommés par des noms ; un libellé texte rend l'introduction inutile

- Citation : « Use nouns or noun phrases for segment labels. […] A segmented control that displays text labels doesn't need introductory text. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-21 Téléphone : contrôle segmenté pour des sous-vues proches, barre d'onglets pour des rubriques distinctes

- Citation : « Consider a segmented control to switch between closely related subviews. […] For switching between completely separate sections of an app, use a tab bar instead. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil, consigne (barre d'onglets)
- Portée : Téléphone (section iOS, iPadOS)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-22 Ordinateur : onglets, pas un contrôle segmenté, pour changer de vue dans la zone principale

- Citation : « Use a tab view in the main window area — instead of a segmented control — for view switching. […] Consider using a segmented control to help people switch views in a toolbar or inspector pane. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne, conseil (barre d'outils ou inspecteur)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-23 Ordinateur : expliquer un contrôle segmenté à icônes, une infobulle par segment

- Citation : « Consider using introductory text to clarify the purpose of a segmented control. When the control uses symbols or interface icons, you could also add a label below each segment to clarify its meaning. If your app includes tooltips, provide one for each segment in a segmented control. »
- Source : [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil, consigne (infobulle)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Dévoilement (Disclosure controls)

#### CMD-24 Dévoilement : cacher le détail jusqu'à ce qu'il serve, l'usuel reste visible

- Citation : « Use a disclosure control to hide details until they're relevant. Place controls that people are most likely to use at the top of the disclosure hierarchy so they're always visible, with more advanced functionality hidden by default. »
- Source : [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-25 Triangle de dévoilement : un libellé qui dit ce qui s'affiche ou se cache

- Citation : « Provide a descriptive label when using a disclosure triangle. Make sure your labels indicate what is disclosed or hidden […] »
- Source : [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne, ferme (« Make sure »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-26 Bouton de dévoilement près du contenu qu'il montre

- Citation : « Place a disclosure button near the content that it shows and hides. Establish a clear relationship between the control and the expanded choices that appear when a person clicks or taps a button. »
- Source : [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-27 Un seul bouton de dévoilement par vue

- Citation : « Use no more than one disclosure button in a single view. Multiple disclosure buttons add complexity and can be confusing. »
- Source : [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne (« no more than one », sans « only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui (ne vise que le bouton de dévoilement, pas les triangles d'une liste)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Champs combinés (Combo boxes)

#### CMD-28 Champ combiné : valeur par défaut parlante, prise dans la liste

- Citation : « Populate the field with a meaningful default value from the list. Although the field can be empty by default, it's best when the default value refers to the hidden choices. »
- Source : [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-29 Champ combiné : un libellé qui annonce le type de valeurs

- Citation : « Use an introductory label to let people know what types of items to expect. »
- Source : [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-30 Champ combiné : des choix pertinents, et la saisie libre

- Citation : « Provide relevant choices. People appreciate the ability to enter a custom value, as well as the convenience of choosing from a list of the most likely choices. »
- Source : [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-31 Champ combiné : aucun élément de liste plus large que le champ

- Citation : « Make sure list items aren't wider than the text field. If an item is too wide, the text field might truncate it, which is hard for people to read. »
- Source : [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Ferme
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Champs à jetons (Token fields)

#### CMD-32 Champ à jetons : un menu contextuel sur chaque jeton

- Citation : « Add value with a context menu. People often benefit from a context menu with additional options or information about a token. »
- Source : [Token fields](https://developer.apple.com/design/human-interface-guidelines/token-fields)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie (ce que propose le menu doit aussi exister à l'écran : RET-45)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-33 Champ à jetons : d'autres façons de créer un jeton que la virgule

- Citation : « Consider providing additional ways to convert text into tokens. By default, text people enter turns into a token whenever they type a comma. You can specify additional shortcuts, such as pressing Return, that also invoke this action. »
- Source : [Token fields](https://developer.apple.com/design/human-interface-guidelines/token-fields)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie (la virgule par défaut vient du système d'Apple ; l'idée d'accepter aussi Entrée tient)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### CMD-34 Champ à jetons : délai réglé avant les suggestions

- Citation : « Consider customizing the delay the system uses before showing suggested tokens. By default, suggestions appear immediately. However, suggestions that appear too quickly may distract people while they're typing. »
- Source : [Token fields](https://developer.apple.com/design/human-interface-guidelines/token-fields)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie (aucun délai fourni par le navigateur ; Apple ne chiffre pas le délai)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Interrupteurs, cases à cocher et boutons radio (suite)

#### CMD-35 Ordinateur : une case à cocher pour un réglage unique, activé ou non

- Citation : « To present a single setting that can be on or off, prefer a checkbox. Although a single radio button can also turn something on or off, the presence or absence of the checkmark in a checkbox can make the current state easier to understand at a glance. »
- Source : [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 29 mars 2024
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

# Navigation (NAV)

30 règles, identifiants NAV-01 à NAV-30. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| NAV-01 | Les onglets servent à naviguer, jamais à agir | Consigne | Les deux |
| NAV-02 | La barre d'onglets reste visible, sauf sous une modale | Ferme | Les deux |
| NAV-03 | Peu d'onglets, sans chiffre fixé pour l'iPhone | Consigne | Les deux |
| NAV-04 | Cinq onglets ou moins par défaut (seul chiffre restant) | Conseil | iPad |
| NAV-05 | Éviter l'onglet « Plus » | Conseil | Téléphone |
| NAV-06 | Ne jamais cacher ni griser un onglet ; expliquer pourquoi il est vide | Ferme | Les deux |
| NAV-07 | Un libellé d'un mot sous chaque onglet | Consigne | Les deux |
| NAV-08 | Pastille rouge seulement pour l'information critique | Consigne | Les deux |
| NAV-09 | Titre utile à chaque écran, jamais le nom de l'application | Ferme | Les deux |
| NAV-10 | Titre court, moins de 15 caractères | Consigne (titre court), conseil (seuil de 15) | Les deux |
| NAV-11 | Grand titre qui se réduit au défilement | Consigne | Téléphone |
| NAV-12 | Retour et Fermer avec les symboles standard, sans le mot | Ferme (pas de mot), conseil (symboles) | Les deux |
| NAV-13 | Une seule action principale, du côté droit | Ferme (« Only ») | Les deux |
| NAV-14 | Trois groupes d'actions au plus dans la barre | Consigne (peu de groupes), conseil (trois) | Les deux |
| NAV-15 | Grouper par fonction ; isoler navigation et actions critiques | Consigne | Les deux |
| NAV-16 | Mêmes groupes, même place, sur tous les écrans | Consigne | Les deux |
| NAV-17 | Ne pas coller un bouton texte et un bouton icône | Consigne | Les deux |
| NAV-18 | Barre latérale : deux niveaux au plus, puis colonnes | Conseil | Les deux |
| NAV-19 | Barre latérale visible par défaut | Conseil | Les deux |
| NAV-20 | Rien d'essentiel en bas de la barre latérale | Conseil | Ordinateur |
| NAV-21 | Sélection toujours surlignée dans chaque colonne | Consigne | Les deux |
| NAV-22 | Pas de colonnes côte à côte sur un téléphone en portrait | Conseil | Téléphone |
| NAV-23 | Prévoir les largeurs intermédiaires | Consigne | iPad (vaut pour toute fenêtre redimensionnable) |
| NAV-24 | Ordinateur : plusieurs façons de rouvrir un volet masqué | Consigne | Ordinateur |
| NAV-25 | Ordinateur : chaque bouton de la barre d'outils existe aussi ailleurs | Consigne | Ordinateur |
| NAV-26 | Ordinateur : ne pas créer soi-même le menu de débordement | Ferme | Ordinateur |
| NAV-27 | Téléphone : un menu « Plus » pour le reste | Ferme (« only », barre principale), consigne (menu « Plus ») | Téléphone |
| NAV-28 | Navigation visuellement séparée du contenu | Ferme | Les deux |
| NAV-29 | Un nom lisible par le lecteur d'écran pour chaque icône | Consigne | Les deux |
| NAV-30 | Pas d'action propre à un écran dans l'accessoire de la barre d'onglets | Conseil | Téléphone |

## Contexte

La règle la plus nette sépare deux rôles. La barre d'onglets mène aux grandes rubriques et reste toujours visible. La barre du haut porte le titre, le retour et les actions, avec une seule action principale. Apple ne fixe plus de nombre maximal d'onglets sur iPhone : le seul chiffre restant, « cinq ou moins », vaut pour une barre d'iPad personnalisable. La barre latérale s'arrête à deux niveaux ; au-delà, on passe à une vue en colonnes (liste et détail). Depuis la refonte de 2025, la navigation forme une couche séparée qui flotte au-dessus du contenu ([Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)). La page « Navigation bars » n'existe plus : son contenu a été fondu dans la page Toolbars le 9 juin 2025, d'après le journal de cette page ([Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)).

## Règles

### NAV-01 Les onglets servent à naviguer, jamais à agir

- Citation : « Use a tab bar to support navigation, not to provide actions. […] If you need to provide controls that act on elements in the current view, use a toolbar instead. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-02 La barre d'onglets reste visible, sauf sous une modale

- Citation : « Make sure the tab bar is visible when people navigate to different sections of your app. […] The exception is when a modal view covers the tab bar, because a modal is temporary and self-contained. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### NAV-03 Peu d'onglets, sans chiffre fixé pour l'iPhone

- Citation : « Use the appropriate number of tabs required to help people navigate your app. […] keep in mind that it's generally easier to navigate among fewer tabs. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-04 Cinq onglets ou moins par défaut (seul chiffre restant)

- Citation : « If you let people select their own tabs, aim for a default list of five or fewer to preserve continuity between compact and regular view sizes. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : iPad
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-05 Éviter l'onglet « Plus »

- Citation : « Avoid overflow tabs. […] The More tab makes it harder for people to reach and notice content on tabs that are hidden, so limit scenarios in your app where this can happen. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### NAV-06 Ne jamais cacher ni griser un onglet ; expliquer pourquoi il est vide

- Citation : « Don't disable or hide tab bar buttons, even when their content is unavailable. […] If a section is empty, explain why its content is unavailable. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 6

### NAV-07 Un libellé d'un mot sous chaque onglet

- Citation : « Include tab labels to help with navigation. […] Use single words whenever possible. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-08 Pastille rouge seulement pour l'information critique

- Citation : « Reserve badges for critical information so you don't dilute their impact and meaning. »
- Source : [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-09 Titre utile à chaque écran, jamais le nom de l'application

- Citation : « Provide a useful title for each window. A title helps people confirm their location as they navigate your app » ; « Don't title windows with your app name. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-10 Titre court, moins de 15 caractères

- Citation : « Write a concise title. Aim for a word or short phrase […], and keep the title under 15 characters long so you leave enough room for other controls. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne (titre court), conseil (seuil de 15)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-11 Grand titre qui se réduit au défilement

- Citation : « Use a large title to help people stay oriented as they navigate and scroll. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-12 Retour et Fermer avec les symboles standard, sans le mot

- Citation : « Use the standard Back and Close buttons. […] Prefer the standard symbols for each, and don't use a text label that says Back or Close. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme (pas de mot), conseil (symboles)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### NAV-13 Une seule action principale, du côté droit

- Citation : « Only specify one primary action, and put it on the trailing side of the toolbar. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme (« Only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-14 Trois groupes d'actions au plus dans la barre

- Citation : « Minimize the number of groups. […] In general, aim for a maximum of three. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne (peu de groupes), conseil (trois)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-15 Grouper par fonction ; isoler navigation et actions critiques

- Citation : « Group navigation controls and critical actions like Done, Close, or Save in dedicated, familiar, and visually distinct sections. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-16 Mêmes groupes, même place, sur tous les écrans

- Citation : « Keep consistent groupings and placement across platforms. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-17 Ne pas coller un bouton texte et un bouton icône

- Citation : « Keep actions with text labels separate. Placing an action with a text label next to an action with a symbol can create the illusion of a single action »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-18 Barre latérale : deux niveaux au plus, puis colonnes

- Citation : « In general, show no more than two levels of hierarchy in a sidebar. When a data hierarchy is deeper than two levels, consider using a split view interface that includes a content list between the sidebar items and detail view. »
- Source : [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-19 Barre latérale visible par défaut

- Citation : « Avoid hiding the sidebar by default to ensure that it remains discoverable. »
- Source : [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-20 Rien d'essentiel en bas de la barre latérale

- Citation : « Avoid putting critical information or actions at the bottom of a sidebar. People often relocate a window in a way that hides its bottom edge. »
- Source : [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 8 juin 2026
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-21 Sélection toujours surlignée dans chaque colonne

- Citation : « To support navigation, persistently highlight the current selection in each pane that leads to the detail view. »
- Source : [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-22 Pas de colonnes côte à côte sur un téléphone en portrait

- Citation : « In a compact environment, such as iPhone in portrait orientation, it's difficult to display multiple panes without wrapping or truncating the content » (règle : « Prefer using a split view in a regular […] environment »)
- Source : [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### NAV-23 Prévoir les largeurs intermédiaires

- Citation : « Account for narrow, compact, and intermediate window widths. »
- Source : [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : iPad (vaut pour toute fenêtre redimensionnable)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-24 Ordinateur : plusieurs façons de rouvrir un volet masqué

- Citation : « Provide multiple ways to reveal hidden panes. For example, you might provide a toolbar button or a menu command »
- Source : [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-25 Ordinateur : chaque bouton de la barre d'outils existe aussi ailleurs

- Citation : « Make every toolbar item available as a command in the menu bar. Because people can customize the toolbar or hide it, it can't be the only place that presents a command. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-26 Ordinateur : ne pas créer soi-même le menu de débordement

- Citation : « The system automatically adds an overflow menu in macOS or iPadOS when items no longer fit. Don't add an overflow menu manually »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Ordinateur
- Web (avis, pas Apple) : natif
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-27 Téléphone : un menu « Plus » pour le reste

- Citation : « Prioritize only the most important items for inclusion in the main toolbar area. […] Create a More menu to include additional items. »
- Source : [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme (« only », barre principale), consigne (menu « Plus »)
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-28 Navigation visuellement séparée du contenu

- Citation : « Ensure that you clearly separate your content from navigation elements, like tab bars and sidebars, to establish a distinct functional layer above the content layer. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-29 Un nom lisible par le lecteur d'écran pour chaque icône

- Citation : « Provide an accessibility label for every icon. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### NAV-30 Pas d'action propre à un écran dans l'accessoire de la barre d'onglets

- Citation : « Avoid placing screen-specific actions here […] a checkout button, for example, belongs with the content it supports. »
- Source : [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

## À noter

Deux phrases d'Apple résument la logique d'ensemble sans être des règles : la barre latérale et la barre d'onglets forment « a single navigational element that fluidly scales as the canvas of the app grows » ([WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/)), et Apple conseille « Consider adapting your tab bar into a sidebar automatically » ([Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)).

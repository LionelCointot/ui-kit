# Matériaux et verre (Liquid Glass) (MAT)

17 règles, identifiants MAT-01 à MAT-17. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| MAT-01 | Pas de verre dans le contenu | Ferme | Les deux |
| MAT-02 | Peu d'effets de verre, sur les éléments essentiels | Consigne | Les deux |
| MAT-03 | Peu d'effets à l'écran en même temps | Consigne | Les deux |
| MAT-04 | Pas de verre sur du verre | Ferme (« always ») | Les deux |
| MAT-05 | Ne pas superposer ni entasser les éléments de verre | Conseil | Les deux |
| MAT-06 | Pas de fond plein sous les barres : un effet de bord au défilement | Consigne | Les deux |
| MAT-07 | Moins de fonds personnalisés dans les barres | Consigne | Les deux |
| MAT-08 | Un seul effet de bord par vue | Consigne | Les deux |
| MAT-09 | Verre très transparent seulement sur une image ou une vidéo | Ferme | Les deux |
| MAT-10 | Verre opaque dès qu'il y a du texte | Consigne | Les deux |
| MAT-11 | Ne jamais mélanger les deux variantes | Ferme (« never ») | Les deux |
| MAT-12 | Voile sombre de 35 % sous un verre clair posé sur du clair | Conseil | Les deux |
| MAT-13 | Pas de contenu sous le verre à l'ouverture | Conseil | Les deux |
| MAT-14 | Lisibilité quand le contenu défile sous les barres | Consigne | Les deux |
| MAT-15 | Choisir un matériau pour son sens, pas pour sa teinte | Consigne | Les deux |
| MAT-16 | Teinter seulement les éléments principaux | Consigne | Les deux |
| MAT-17 | Tester les éléments faits main avec les réglages d'accessibilité | Ferme | Les deux |

## Contexte

Liquid Glass, introduit en juin 2025, est réservé à une **couche de commandes et de navigation** qui flotte au-dessus du contenu ([Materials](https://developer.apple.com/design/human-interface-guidelines/materials)). C'est la règle la plus nette de tout ce chapitre : pas de verre dans le contenu, pas de verre sur du verre. Sous le réglage « Reduce Transparency », c'est le système qui rend le verre plus dépoli : « Reduced Transparency, makes Liquid Glass frostier and obscures more of the content behind it » ([WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/)). Apple ne donne aucune recette de remplacement pour un verre fait à la main ; elle demande seulement de tester. Seul chiffre publié : un voile sombre à 35 % sous un verre clair posé sur une image claire.

## Règles

### MAT-01 Pas de verre dans le contenu

- Citation : « Don't use Liquid Glass in the content layer. […] Instead, use Standard materials for elements in the content layer, such as app backgrounds. » (exception : curseurs et interrupteurs pendant qu'on les manipule)
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MAT-02 Peu d'effets de verre, sur les éléments essentiels

- Citation : « Use Liquid Glass effects sparingly. […] Limit these effects to the most important functional elements in your app. »
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### MAT-03 Peu d'effets à l'écran en même temps

- Citation : « Limit the use of Liquid Glass effects onscreen at the same time. »
- Source : [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-04 Pas de verre sur du verre

- Citation : « always avoid glass on glass Stacking Liquid Glass elements on top of each other can quickly make the interface feel cluttered and confusing. »
- Source : [WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Ferme (« always »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-05 Ne pas superposer ni entasser les éléments de verre

- Citation : « avoid overcrowding or layering Liquid Glass elements on top of each other. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-06 Pas de fond plein sous les barres : un effet de bord au défilement

- Citation : « Instead of applying a solid or semi-opaque background color beneath controls, use a scroll edge effect to visually elevate controls above content. »
- Source : [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2026
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-07 Moins de fonds personnalisés dans les barres

- Citation : « Reduce your use of custom backgrounds in controls and navigation elements. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-08 Un seul effet de bord par vue

- Citation : « Apply one scroll edge effect per view. »
- Source : [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-09 Verre très transparent seulement sur une image ou une vidéo

- Citation : « Only use clear Liquid Glass for components that appear over visually rich backgrounds. »
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-10 Verre opaque dès qu'il y a du texte

- Citation : « Use the regular variant when background content might create legibility issues, or when components have a significant amount of text, such as alerts, sidebars, or popovers. »
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-11 Ne jamais mélanger les deux variantes

- Citation : « There are two to choose from: Regular and Clear. They should never be mixed »
- Source : [WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Ferme (« never »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-12 Voile sombre de 35 % sous un verre clair posé sur du clair

- Citation : « If the underlying content is bright, consider adding a dark dimming layer of 35% opacity. »
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-13 Pas de contenu sous le verre à l'ouverture

- Citation : « In steady states, such as when an app first launches, avoid intersections between content and Liquid Glass. »
- Source : [WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-14 Lisibilité quand le contenu défile sous les barres

- Citation : « Optimize for legibility when content scrolls beneath controls. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-15 Choisir un matériau pour son sens, pas pour sa teinte

- Citation : « Choose materials and effects based on semantic meaning and recommended usage. Avoid selecting a material or effect based on the apparent color it imparts to your interface »
- Source : [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-16 Teinter seulement les éléments principaux

- Citation : « Use tinting selectively to highlight primary elements and actions. Avoid tinting all elements, which can be confusing. »
- Source : [WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/) (vidéo Apple)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MAT-17 Tester les éléments faits main avec les réglages d'accessibilité

- Citation : « Ensure you test your app's custom elements, colors, and animations with different configurations of these settings. »
- Source : [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (doc. Apple, hors HIG)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : sans objet (source Apple hors HIG)
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

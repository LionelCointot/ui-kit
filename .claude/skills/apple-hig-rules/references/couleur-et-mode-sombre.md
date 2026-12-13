# Couleur, contraste et mode sombre (COU)

21 règles, identifiants COU-01 à COU-21. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| COU-01 | Contraste : jamais sous 4,5:1, 7:1 visé pour le petit texte | Ferme (4,5:1), conseil (7:1) | Les deux |
| COU-02 | Contraste selon la taille : 4,5:1 jusqu'à 17 points, 3:1 à partir de 18 points ou en gras | Conseil | Les deux |
| COU-03 | Contraste insuffisant par défaut : offrir un jeu plus contrasté | Ferme | Les deux |
| COU-04 | Vérifier le contraste en clair et en sombre | Ferme | Les deux |
| COU-05 | Quatre versions de chaque couleur propre | Ferme | Les deux |
| COU-06 | Jamais la couleur seule | Ferme | Les deux |
| COU-07 | Formes ou icônes en plus de la couleur | Consigne | Les deux |
| COU-08 | Couleurs des graphiques réglables | Conseil | Les deux |
| COU-09 | Une couleur, un seul sens | Conseil | Les deux |
| COU-10 | Couleurs nommées par rôle, jamais par valeur | Conseil | Les deux |
| COU-11 | Couleur rare sur les commandes ; fond coloré pour la seule action principale | Consigne (rare), ferme (pas plusieurs fonds colorés) | Les deux |
| COU-12 | Contenu coloré : barres en une seule couleur | Conseil | Les deux |
| COU-13 | Lisible au repos, même si du contenu coloré passe dessous | Ferme | Les deux |
| COU-14 | Pas de réglage clair ou sombre propre à l'application | Conseil | Les deux |
| COU-15 | Réussi dans les deux apparences, y compris en bascule automatique | Ferme | Les deux |
| COU-16 | Seulement des couleurs qui s'adaptent | Consigne, conseil | Les deux |
| COU-17 | Tester le mode sombre avec contraste accru et transparence réduite | Ferme | Les deux |
| COU-18 | Couleurs de texte du système pour les libellés | Consigne | Les deux |
| COU-19 | Fonds du système : plus clairs au premier plan en sombre | Conseil | Téléphone |
| COU-20 | Assombrir un peu les images à fond blanc | Consigne, conseil | Les deux |
| COU-21 | Penser aux autres cultures | Conseil | Les deux |

## Contexte

Deux règles dominent. La couleur ne porte jamais seule une information ou un état ; il faut aussi un mot ou une forme. La page Dark Mode fixe un plancher de **4,5:1** et vise **7:1** pour le petit texte sur des couleurs propres à l'application ; la page Accessibility, elle, admet **3:1** pour le texte de 18 points et plus ou en gras (voir `contradictions.md`). Chaque couleur propre existe en quatre versions : claire, sombre, et une version plus contrastée de chacune. En mode sombre, l'application suit le réglage du système ; une surface au premier plan (feuille, fenêtre contextuelle) devient plus claire que le fond, ce qu'Apple appelle fond « elevated » ([Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)). Sur Mac, la couleur d'accent choisie par la personne remplace celle de l'application, sauf en réglage « multicolor » ([Color](https://developer.apple.com/design/human-interface-guidelines/color)).

## Règles

### COU-01 Contraste : jamais sous 4,5:1, 7:1 visé pour le petit texte

- Citation : « At a minimum, make sure the contrast ratio between colors is no lower than 4.5:1. For custom foreground and background colors, strive for a contrast ratio of 7:1, especially in small text. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Ferme (4,5:1), conseil (7:1)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 5

### COU-02 Contraste selon la taille : 4,5:1 jusqu'à 17 points, 3:1 à partir de 18 points ou en gras

- Citation : « Strive to meet color contrast minimum standards. […] Accessibility Inspector uses the following values from WCAG Level AA as guidance » (tableau : jusqu'à 17 pt 4.5:1 ; 18 pt 3:1 ; gras, toutes tailles, 3:1)
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 5

### COU-03 Contraste insuffisant par défaut : offrir un jeu plus contrasté

- Citation : « If your app doesn't provide this minimum contrast by default, ensure it at least provides a higher contrast color scheme when the system setting Increase Contrast is turned on. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-04 Vérifier le contraste en clair et en sombre

- Citation : « If your app supports Dark Mode, make sure to check the minimum contrast in both light and dark appearances. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-05 Quatre versions de chaque couleur propre

- Citation : « If you define a custom color, make sure to supply light and dark variants, and an increased contrast option for each variant that provides a significantly higher amount of visual differentiation. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-06 Jamais la couleur seule

- Citation : « When you use color to convey information, be sure to provide the same information in alternative ways so people with color blindness or other visual disabilities can understand it. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 16

### COU-07 Formes ou icônes en plus de la couleur

- Citation : « Convey information with more than color alone. […] Offer visual indicators, like distinct shapes or icons, in addition to color to help people perceive differences in function and changes in state. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### COU-08 Couleurs des graphiques réglables

- Citation : « Consider allowing people to customize color schemes such as chart colors »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-09 Une couleur, un seul sens

- Citation : « Avoid using the same color to mean different things. Use color consistently throughout your interface, especially when you use it to help communicate information like status or interactivity. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-10 Couleurs nommées par rôle, jamais par valeur

- Citation : « Avoid hard-coding system color values in your app. » ; « Avoid redefining the semantic meanings of dynamic system colors. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-11 Couleur rare sur les commandes ; fond coloré pour la seule action principale

- Citation : « Apply color sparingly to the Liquid Glass material, and to symbols or text on the material. […] To emphasize primary actions, apply color to the background rather than to symbols or text. […] Refrain from adding color to the background of multiple controls. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne (rare), ferme (pas plusieurs fonds colorés)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### COU-12 Contenu coloré : barres en une seule couleur

- Citation : « If your app features colorful backgrounds or visually rich content, prefer a monochromatic appearance for toolbars and tab bars, or choose an accent color with sufficient visual differentiation. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-13 Lisible au repos, même si du contenu coloré passe dessous

- Citation : « make sure its default or resting state […] maintains clear legibility. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### COU-14 Pas de réglage clair ou sombre propre à l'application

- Citation : « Avoid offering an app-specific appearance setting. An app-specific appearance mode option creates more work for people because they have to adjust more than one setting to get the appearance they want. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 13

### COU-15 Réussi dans les deux apparences, y compris en bascule automatique

- Citation : « Ensure that your app looks good in both appearance modes. In addition to using one mode or the other, people can choose the Auto appearance setting, which switches between the light and dark appearances as conditions change throughout the day, potentially while your app is running. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-16 Seulement des couleurs qui s'adaptent

- Citation : « Embrace colors that adapt to the current appearance. […] Avoid using hard-coded color values or colors that don't adapt. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Consigne, conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-17 Tester le mode sombre avec contraste accru et transparence réduite

- Citation : « Test your content to make sure that it remains comfortably legible in both appearance modes » (avec la mise en garde : « you may find places where dark text is less legible when it's on a dark background »)
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-18 Couleurs de texte du système pour les libellés

- Citation : « Use the system-provided label colors for labels. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-19 Fonds du système : plus clairs au premier plan en sombre

- Citation : « Prefer the system background colors. Dark Mode is dynamic, which means that the background color automatically changes from base to elevated when an interface is in the foreground, such as a popover or modal sheet. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-20 Assombrir un peu les images à fond blanc

- Citation : « Soften the color of white backgrounds. If you display a content image that includes a white background, consider slightly darkening the image to prevent the background from glowing in the surrounding Dark Mode context. »
- Source : [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 6 août 2024
- Force : Consigne, conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### COU-21 Penser aux autres cultures

- Citation : « Consider how the colors you use might be perceived in other countries and cultures. »
- Source : [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

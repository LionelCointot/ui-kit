# Listes, tableaux, graphiques et fichiers (DON)

42 règles, identifiants DON-01 à DON-42. Toutes les pages ont été lues le 2026-12-13.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les citations sont recopiées mot pour mot ; aucune précision en français n'y est ajoutée.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| DON-01 | Sélection d'une ligne : un retour visible, durable quand la liste sert à naviguer | Consigne | Les deux |
| DON-02 | Texte de ligne court ; un long texte va dans une vue de détail | Consigne (texte court), conseil (vue de détail) | Les deux |
| DON-03 | Texte coupé : garder ce qui distingue, au besoin points de suspension au milieu | Conseil | Les deux |
| DON-04 | En-têtes de colonnes : des noms courts, sans ponctuation finale | Consigne, ferme (« don't » : ponctuation finale) | Les deux |
| DON-05 | Laisser réordonner une liste quand c'est utile | Consigne | Les deux |
| DON-06 | Ordinateur : quand cela apporte de la valeur, trier en cliquant l'en-tête, second clic en sens inverse | Consigne | Ordinateur |
| DON-07 | Ordinateur : colonnes redimensionnables | Consigne | Ordinateur |
| DON-08 | Ordinateur : lignes de couleur alternée dans un tableau large | Conseil | Ordinateur |
| DON-09 | Ordinateur : données hiérarchiques en arborescence dépliable | Consigne | Ordinateur |
| DON-10 | Téléphone : chevron pour entrer dans une ligne ; bouton d'information seulement pour informer | Ferme (« only », bouton d'information), consigne (chevron) | Téléphone et iPad |
| DON-11 | Pas de graphique quand il suffit de donner les données | Conseil | Les deux |
| DON-12 | Graphique simple, détail à la demande | Consigne | Les deux |
| DON-13 | Types de graphiques courants ; apprendre à lire un type nouveau | Conseil (types courants), consigne (type nouveau) | Les deux |
| DON-14 | Titre, sous-titre et annotations, qui ne remplacent pas les noms accessibles | Consigne | Les deux |
| DON-15 | Graphiques semblables cohérents ; même jeu de données, même type et mêmes couleurs | Conseil (cohérence), consigne (même jeu de données) | Les deux |
| DON-16 | Choisir la marque selon le message : barres pour comparer, lignes pour l'évolution | Consigne, conseil (« work well » : barres pour comparer) | Les deux |
| DON-17 | Bornes des axes selon le sens ; zéro en bas pour des barres | Consigne, conseil (« can work well » : zéro pour des barres) | Les deux |
| DON-18 | Largeur étroite : zone de tracé la plus large, étiquettes de l'axe vertical courtes | Consigne (largeur), ferme (« ensure » : étiquettes courtes) | Les deux (largeur étroite) |
| DON-19 | Résumer en clair le message principal | Ferme (« essential ») | Les deux |
| DON-20 | Tout graphique accessible à tous | Ferme (« need ») | Les deux |
| DON-21 | Rien d'essentiel caché derrière une interaction | Consigne (interagir), ferme (« don't require ») | Les deux |
| DON-22 | Marques trop petites : toute la zone de tracé comme cible | Consigne, conseil (le moyen) | Les deux |
| DON-23 | Graphique interactif parcourable au clavier, dans un ordre logique | Consigne | Les deux |
| DON-24 | Signaler un changement autrement que par l'animation | Consigne, ferme (« you need to ») | Les deux |
| DON-25 | Pas la couleur seule pour distinguer les données ; par exemple formes ou motifs en plus | Conseil (« Avoid ») | Les deux |
| DON-26 | Sans graphique sonore : décrire le type, les axes et les bornes | Ferme (« need ») | Les deux |
| DON-27 | Décider, selon le but, d'un nom accessible par marque ou par groupe de marques | Ferme (« you need to decide »), « often needs » décrit | Les deux |
| DON-28 | Noms accessibles : selon le but, valeur avec son contexte, formats sans ambiguïté, le sens et pas l'apparence | Consigne, conseil (« Avoid » : mots subjectifs) | Les deux |
| DON-29 | Étiquettes visibles des axes masquées aux aides techniques | Consigne | Les deux |
| DON-30 | Une autre voie que le glisser-déposer | Consigne | Les deux |
| DON-31 | Déplacer ou copier : le choix qui risque le moins de perdre des données | Consigne, conseil (« prefer ») | Les deux |
| DON-32 | Pouvoir annuler un dépôt ; sinon demander confirmation | Conseil | Les deux |
| DON-33 | Image de glissement dès environ trois points de mouvement, jusqu'au dépôt | Consigne, conseil (translucide) | Les deux |
| DON-34 | Montrer si la destination accepte, seulement pendant le survol | Consigne, ferme (« only » : seulement pendant le survol) | Les deux |
| DON-35 | Dépôt refusé ou raté : un retour visuel | Consigne | Les deux |
| DON-36 | Transfert long après un dépôt : progression et emplacement réservé | Consigne | Les deux |
| DON-37 | Après un dépôt, le contenu reste sélectionné à l'arrivée | Consigne | Les deux |
| DON-38 | Ordinateur : sélectionner et glisser d'un seul geste | Conseil (« As much as possible ») | Ordinateur |
| DON-39 | Enregistrer tout seul, sans action de la personne | Consigne, conseil (« In general, avoid ») | Les deux |
| DON-40 | Ordinateur : signaler les modifications non enregistrées quand l'enregistrement automatique est coupé ; retirer la marque dès l'enregistrement | Ferme (« make sure », « be sure ») | Ordinateur |
| DON-41 | Extensions de fichier masquées par défaut, affichables, même choix partout | Consigne, ferme (« Be sure » : même choix partout) | Les deux |
| DON-42 | Un bouton Ajouter (+) pour créer, raccourcis ou pas | Consigne | Les deux |

## Contexte

Une liste ou un tableau sert d'abord à lire du texte : lignes courtes, en-têtes de colonnes qui nomment, retour visible à la sélection (DON-01, à lire avec NAV-21). Sur ordinateur, Apple ajoute le tri par en-tête, les colonnes redimensionnables et les lignes alternées ; sur téléphone, le chevron mène plus loin et le bouton d'information ne sert qu'à informer. Un texte coupé se lit aussi par une infobulle sur ordinateur (RET-53).

Un graphique se justifie quand il dit quelque chose des données ; sinon une liste ou un tableau suffit (DON-11). Il est résumé en clair (DON-19), accessible à tous (DON-20, avec ACC-04) et jamais lisible par la seule couleur (DON-25, avec COU-06, COU-07 et COU-08 ; « crucial », dans la citation de DON-25, n'est pas un mot de la grille de `SKILL.md`, la règle reste donc un conseil, alors que la règle générale COU-06 est ferme). Un changement ne passe pas que par l'animation (DON-24, avec MOU-02 et ACC-07).

Le glisser-déposer a une autre voie (DON-30, avec ACC-18 et SAI-11) et montre à chaque instant ce qui va se passer. Annuler un dépôt rejoint RET-23 ; la confirmation d'un dépôt définitif rejoint RET-03 et RET-04. La progression d'un transfert rejoint ETA-05 et ETA-06.

Les fichiers s'enregistrent seuls (DON-39) ; quand ce n'est pas le cas, on voit ce qui n'est pas enregistré (DON-40) et l'on demande avant de fermer (RET-28 ; RET-38 pour une fermeture automatique).

Laissé dehors parce que natif : watchOS (limiter le nombre de lignes, pages verticales), tvOS (ligne agrandie au focus), visionOS (déposer dans l'espace vide lance l'application), index alphabétique latéral d'iOS, styles de liste et de ligne des API (ListStyle, UIListContentConfiguration), graphiques sonores de VoiceOver (Audio Graphs, fournis par Swift Charts), glisser vers le Finder et coupures, glisser depuis une fenêtre inactive, pastille du nombre d'éléments glissés et formes du pointeur du Mac, touche Option pour copier, glissements simultanés de l'iPad, lanceur de documents d'iOS 18, extensions File Provider et Finder Sync, Quick Look, dialogue d'enregistrement, panneau d'ouverture et navigateur de fichiers du Mac.

## Règles

### Listes et tableaux

#### DON-01 Sélection d'une ligne : un retour visible, durable quand la liste sert à naviguer

- Citation : « Provide appropriate feedback when people select a list item. The feedback can vary depending on whether selecting the item reveals a new view or toggles the item's state. In general, a table that helps people navigate through a hierarchy persistently highlights the selected row to clarify the path people are taking. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-02 Texte de ligne court ; un long texte va dans une vue de détail

- Citation : « Keep item text succinct so row content is comfortable to read. […] If each item consists of a large amount of text, consider alternatives that help you avoid displaying over-large table rows. For example, you could list item titles only, letting people choose an item to reveal its content in a detail view. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne (texte court), conseil (vue de détail)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-03 Texte coupé : garder ce qui distingue, au besoin points de suspension au milieu

- Citation : « Consider ways to preserve readability of text that might otherwise get clipped or truncated. […] Sometimes, an ellipsis in the middle of text can make an item easier to distinguish because it preserves both the beginning and the end of the content. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-04 En-têtes de colonnes : des noms courts, sans ponctuation finale

- Citation : « Use descriptive column headings in a multicolumn table. Use nouns or short noun phrases with title-style capitalization, and don't add ending punctuation. If you don't include a column heading in a single-column table view, use a label or a header to help people understand the context. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne, ferme (« don't » : ponctuation finale)
- Portée : Les deux
- Web (avis, pas Apple) : en partie (la casse de titre est un usage de l'anglais)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-05 Laisser réordonner une liste quand c'est utile

- Citation : « Let people edit a table when it makes sense. People appreciate being able to reorder a list, even if they can't add or remove items. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-06 Ordinateur : quand cela apporte de la valeur, trier en cliquant l'en-tête, second clic en sens inverse

- Citation : « When it provides value, let people click a column heading to sort a table view based on that column. If people click the heading of a column that's already sorted, re-sort the data in the opposite direction. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-07 Ordinateur : colonnes redimensionnables

- Citation : « Let people resize columns. Data displayed in a table view often varies in width. People appreciate resizing columns to help them concentrate on different areas or reveal clipped data. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-08 Ordinateur : lignes de couleur alternée dans un tableau large

- Citation : « Consider using alternating row colors in a multicolumn table. Alternating colors can help people track row values across columns, especially in a wide table. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-09 Ordinateur : données hiérarchiques en arborescence dépliable

- Citation : « Use an outline view instead of a table view to present hierarchical data. An outline view looks like a table view, but includes disclosure triangles for exposing nested levels of data. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-10 Téléphone : chevron pour entrer dans une ligne ; bouton d'information seulement pour informer

- Citation : « Use an info button only to reveal more information about a row's content. An info button — called a detail disclosure button when it appears in a list row — doesn't support navigation through a hierarchical table or list. If you need to let people drill into a list or table row's subviews, use a disclosure indicator accessory control. »
- Source : [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme (« only », bouton d'information), consigne (chevron)
- Portée : Téléphone et iPad
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Graphiques : quand et comment (page Charting data)

#### DON-11 Pas de graphique quand il suffit de donner les données

- Citation : « Not every collection of data needs to be displayed in a chart. If you simply need to provide data — and you don't need to convey information about it or help people analyze it — consider offering the data in other ways, such as in a list or table that people can scroll, search, and sort. »
- Source : [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-12 Graphique simple, détail à la demande

- Citation : « Keep a chart simple, letting people choose when they want additional details. Resist the temptation to pack as much data as possible into a chart. »
- Source : [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-13 Types de graphiques courants ; apprendre à lire un type nouveau

- Citation : « In general, prefer using common chart types. […] If you need to create a chart that presents data in a novel way, help people learn how to interpret the chart. »
- Source : [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Conseil (types courants), consigne (type nouveau)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-14 Titre, sous-titre et annotations, qui ne remplacent pas les noms accessibles

- Citation : « Aid comprehension by adding descriptive text to the chart. Descriptive text titles, subtitles, and annotations help emphasize the most important information in a chart and can highlight actionable takeaways. […] Although a descriptive headline or summary can make a chart more accessible, it doesn't take the place of accessibility labels. »
- Source : [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-15 Graphiques semblables cohérents ; même jeu de données, même type et mêmes couleurs

- Citation : « Prefer consistency across multiple charts, deviating only when you need to highlight differences. […] Maintain continuity among multiple charts that use the same data. When you use multiple charts to help people explore one dataset from different perspectives, it's important to use one chart type and consistent colors, annotations, layouts, and descriptive text to signal that the dataset remains the same. »
- Source : [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Conseil (cohérence), consigne (même jeu de données)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Graphiques : construction et accessibilité (page Charts)

#### DON-16 Choisir la marque selon le message : barres pour comparer, lignes pour l'évolution

- Citation : « Choose a mark type based on the information you want to communicate about the data. […] Bar marks work well in charts that help people compare values in different categories or view the relative proportions of various parts in a whole. […] Line marks can also show how values change over time. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne, conseil (« work well » : barres pour comparer)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-17 Bornes des axes selon le sens ; zéro en bas pour des barres

- Citation : « Use a fixed or dynamic axis range depending on the meaning of your chart. […] Define the value of the lower bound based on mark type and chart usage. For example, bar charts can work well when you use zero for the lower bound of the Y axis, because doing so lets people visually compare the relative heights of individual bars to get a reasonable estimate of their values. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne, conseil (« can work well » : zéro pour des barres)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-18 Largeur étroite : zone de tracé la plus large, étiquettes de l'axe vertical courtes

- Citation : « In a compact environment, maximize the width of the plot area to give people enough space to comfortably examine a chart. To help important data fit well in a given width, ensure that labels on a vertical axis are as short as possible without losing clarity. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne (largeur), ferme (« ensure » : étiquettes courtes)
- Portée : Les deux (largeur étroite)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-19 Résumer en clair le message principal

- Citation : « Summarize the main message of your chart to help make it approachable and useful for everyone. Although a primary reason to use a chart is to display the data that supports the main message, it's essential to summarize key information so that people can grasp it quickly. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Ferme (« essential »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-20 Tout graphique accessible à tous

- Citation : « Make every chart in your app accessible. Charts — like all infographics — need to be fully accessible to everyone, regardless of how they perceive content. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Ferme (« need »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 17

#### DON-21 Rien d'essentiel caché derrière une interaction

- Citation : « Let people interact with the data when it makes sense, but don't require interaction to reveal critical information. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne (interagir), ferme (« don't require »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-22 Marques trop petites : toute la zone de tracé comme cible

- Citation : « Make it easy for everyone to interact with a chart. Sometimes, chart marks are too small to target with a finger or a pointer, making your chart hard to use for people with reduced motor control and uncomfortable for everyone. When this is the case, consider expanding the hit target to include the entire plot area, letting people scrub across the area to reveal various values. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne, conseil (le moyen)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-23 Graphique interactif parcourable au clavier, dans un ordre logique

- Citation : « Make an interactive chart easy to navigate when using keyboard commands (including full keyboard access) or Switch Control. […] specify a logical and predictable path through your chart's information. […] let people move focus among subsets of values instead of navigating through all individual data points. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-24 Signaler un changement autrement que par l'animation

- Citation : « Help people notice important changes in a chart. […] Animating such changes can help people notice them, but you need to highlight the changes in other ways, too, to ensure that VoiceOver users and people who turn off animations know about them. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne, ferme (« you need to »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-25 Pas la couleur seule pour distinguer les données ; par exemple formes ou motifs en plus

- Citation : « Avoid relying solely on color to differentiate between different pieces of data or communicate essential information in a chart. Using meaningful color in a chart works well to highlight differences and elevate key details, but it's crucial to include alternative ways to convey this information so that people can use your chart regardless of whether they can discern colors. One way to supplement color is to use different shapes or patterns to depict different parts of data. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Conseil (« Avoid »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 16

#### DON-26 Sans graphique sonore : décrire le type, les axes et les bornes

- Citation : « If you don't use Audio Graphs, you need to provide an overview of the chart's structure and purpose. For example, you need to identify the chart's type — such as bar or line — explain what each axis represents, and describe details like the upper and lower axis bounds. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Ferme (« need »)
- Portée : Les deux
- Web (avis, pas Apple) : oui (une page web n'a pas les graphiques sonores du système : la vue d'ensemble est à écrire)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-27 Décider, selon le but, d'un nom accessible par marque ou par groupe de marques

- Citation : « Unlike an image — which requires one descriptive accessibility label — a chart often needs to offer an accessibility label for each important or interactive element. Depending on the purpose of your chart and the scope and density of its marks, you need to decide whether it's essential to describe each mark or whether it improves the accessibility experience to describe groups of marks. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Ferme (« you need to decide »), « often needs » décrit
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-28 Noms accessibles : selon le but, valeur avec son contexte, formats sans ambiguïté, le sens et pas l'apparence

- Citation : « Write accessibility labels that support the purpose of your chart. […] Prioritize clarity and comprehensiveness. In general, it's rarely enough to merely report a data value unless you also include context that helps people understand it, like the date or location that's associated with it. […] Avoid using subjective terms. […] Maximize clarity in data descriptions by avoiding potentially ambiguous formats and abbreviations. […] Describe what the chart's details represent, not what they look like. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne, conseil (« Avoid » : mots subjectifs)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-29 Étiquettes visibles des axes masquées aux aides techniques

- Citation : « Hide visible text labels for axes and ticks from assistive technologies. Axis and tick labels help people visually assess trends in a chart and estimate mark values. »
- Source : [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 23 septembre 2022 (création de la page)
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie (seulement si les valeurs sont dites par ailleurs, DON-26 à DON-28)
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Glisser-déposer

#### DON-30 Une autre voie que le glisser-déposer

- Citation : « Offer alternative ways to accomplish drag-and-drop actions. Sometimes, drag-and-drop operations are inconvenient or impossible for people to perform, so it's important to provide other ways to do the same things. For example, you can include menu commands that people can use to copy an item and move it to another location. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13
- Contradiction : écart de force avec une autre page (même fond, verbes de forces différentes), voir `contradictions.md`, point 18

#### DON-31 Déplacer ou copier : le choix qui risque le moins de perdre des données

- Citation : « Determine when dragging and dropping content within your app results in a move or a copy. In general, a move makes sense when the source and destination containers are the same […] and a copy makes sense when they're different […] Before you change these defaults, consider the behavior that most people expect and prefer the one that is least likely to result in frustration or data loss. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne, conseil (« prefer »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-32 Pouvoir annuler un dépôt ; sinon demander confirmation

- Citation : « Prefer letting people undo a drag-and-drop operation. […] You might also be able to help people avoid mistakes by asking for confirmation before completing a drag-and-drop operation that can't be undone. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-33 Image de glissement dès environ trois points de mouvement, jusqu'au dépôt

- Citation : « Display a drag image as soon as people drag a selection about three points. It works well to create a translucent representation of the content people are dragging. […] Display the drag image until people drop the content. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne, conseil (translucide)
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-34 Montrer si la destination accepte, seulement pendant le survol

- Citation : « Show people whether a destination can accept dragged content. […] Display highlighting or other visual cues only while the content is positioned above the destination, removing the visual feedback when people drag the content away. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne, ferme (« only » : seulement pendant le survol)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-35 Dépôt refusé ou raté : un retour visuel

- Citation : « When people drop an item on an invalid destination, or when dropping fails, provide visual feedback. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-36 Transfert long après un dépôt : progression et emplacement réservé

- Citation : « Provide feedback when dropped content needs time to transfer. For example, you might display a progress indicator to help people estimate how long the transfer will take. In collections, lists, and tables, you might also display a placeholder at the drop location so people know where to find the content after it finishes transferring. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-37 Après un dépôt, le contenu reste sélectionné à l'arrivée

- Citation : « After a drop, maintain the content's selection state in the destination, updating it in the source as needed. People expect the content they drop to remain selected so they can immediately act on it. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-38 Ordinateur : sélectionner et glisser d'un seul geste

- Citation : « As much as possible, let people select and drag content with a single motion. Unless people are selecting multiple items, they appreciate it when they don't have to pause between making a selection and starting the drag operation. »
- Source : [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 24 octobre 2023
- Force : Conseil (« As much as possible »)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

### Fichiers et enregistrement

#### DON-39 Enregistrer tout seul, sans action de la personne

- Citation : « Help people be confident that their work is always preserved unless they cancel or delete it. In general, avoid making people take an explicit action to save their work. Instead, automatically perform periodic saves while they're editing and when they close a file or switch to another app. »
- Source : [File management](https://developer.apple.com/design/human-interface-guidelines/file-management)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne, conseil (« In general, avoid »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-40 Ordinateur : signaler les modifications non enregistrées quand l'enregistrement automatique est coupé ; retirer la marque dès l'enregistrement

- Citation : « When autosaving is off, make sure people know when a document has unsaved changes. To show that there are unsaved changes, display a dot on the document window's close button and next to the document's name in your app's Window menu. When autosaving is on, showing a dot in these locations is confusing, because it implies that people need to take action to avoid losing their work. Regardless of autosave status, you can append “Edited” to the document's title in the title bar, but be sure to remove this suffix as soon as autosave occurs or when people explicitly save their work. »
- Source : [File management](https://developer.apple.com/design/human-interface-guidelines/file-management)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Ferme (« make sure », « be sure »)
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-41 Extensions de fichier masquées par défaut, affichables, même choix partout

- Citation : « Hide file extensions by default, but let people view them if they choose. Be sure to reflect the current choice in all the save or open interfaces you display. »
- Source : [File management](https://developer.apple.com/design/human-interface-guidelines/file-management)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne, ferme (« Be sure » : même choix partout)
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

#### DON-42 Un bouton Ajouter (+) pour créer, raccourcis ou pas

- Citation : « Use app menus and keyboard shortcuts to give people convenient ways to create and open documents. […] Regardless of the availability of keyboard shortcuts, include an Add (+) button to help people create a new document. »
- Source : [File management](https://developer.apple.com/design/human-interface-guidelines/file-management)
- Lu le : 2026-12-13 ; dernière mise à jour de la page : 10 juin 2024
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation comparée par script à la page d'Apple le 2026-12-13

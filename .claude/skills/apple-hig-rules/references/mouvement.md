# Mouvement (MOU)

10 règles, identifiants MOU-01 à MOU-10. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| MOU-01 | Pas de mouvement gratuit | Ferme | Les deux |
| MOU-02 | Le mouvement n'est jamais le seul moyen de dire quelque chose | Ferme | Les deux |
| MOU-03 | Animations de retour brèves et précises | Conseil | Les deux |
| MOU-04 | Pas d'animation sur les gestes fréquents | Conseil | Les deux |
| MOU-05 | Ne pas faire attendre la fin d'une animation | Consigne, ferme nuancé par « As much as possible » | Les deux |
| MOU-06 | Mouvement cohérent avec le geste | Conseil | Les deux |
| MOU-07 | Réglage « Reduce Motion » : réduire zooms, agrandissements et mouvements en périphérie | Ferme | Les deux |
| MOU-08 | Sous « Reduce Motion » : fondus au lieu de glissements, pas de flou animé | Conseil (« best practices ») | Les deux |
| MOU-09 | Prudence avec ce qui bouge vite ou clignote | Consigne | Les deux |
| MOU-10 | Pas de lecture automatique sans commandes | Conseil | Les deux |

## Contexte

Apple ne donne **aucune durée** d'animation pour les applications, et la page Motion dit « No additional considerations for iOS, iPadOS, macOS, or tvOS » ([Motion](https://developer.apple.com/design/human-interface-guidelines/motion)) : les règles sont les mêmes sur téléphone et sur ordinateur. Seule nuance décrite : le verre réagit plus fort au doigt qu'au pavé tactile. Sous « Reduce Motion », Apple donne une recette précise : remplacer les glissements par des fondus, supprimer les rebonds, ne pas animer le flou ni la profondeur.

## Règles

### MOU-01 Pas de mouvement gratuit

- Citation : « Add motion purposefully, supporting the experience without overshadowing it. Don't add motion for the sake of adding motion. »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-02 Le mouvement n'est jamais le seul moyen de dire quelque chose

- Citation : « Make motion optional. Not everyone can or wants to experience the motion in your app or game, so it's essential to avoid using it as the only way to communicate important information. »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-03 Animations de retour brèves et précises

- Citation : « Aim for brevity and precision in feedback animations. »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-04 Pas d'animation sur les gestes fréquents

- Citation : « In apps, generally avoid adding motion to UI interactions that occur frequently. »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-05 Ne pas faire attendre la fin d'une animation

- Citation : « Let people cancel motion. As much as possible, don't make people wait for an animation to complete before they can do anything »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Consigne, ferme nuancé par « As much as possible »
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-06 Mouvement cohérent avec le geste

- Citation : « Strive for realistic feedback motion that follows people's gestures and expectations. »
- Source : [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 septembre 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-07 Réglage « Reduce Motion » : réduire zooms, agrandissements et mouvements en périphérie

- Citation : « When this setting is active, ensure your app or game responds by reducing automatic and repetitive animations, including zooming, scaling, and peripheral motion. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-08 Sous « Reduce Motion » : fondus au lieu de glissements, pas de flou animé

- Citation : « Replacing transitions in x-, y-, and z-axes with fades to avoid motion » ; « Avoiding animating into and out of blurs » ; « Tightening animation springs to reduce bounce effects »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil (« best practices »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-09 Prudence avec ce qui bouge vite ou clignote

- Citation : « Be cautious with fast-moving and blinking animations. When you use these effects in excess, it can be distracting, cause dizziness, and in some cases even result in epileptic episodes. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

### MOU-10 Pas de lecture automatique sans commandes

- Citation : « Avoid autoplaying audio and video content without also providing controls to start and stop it. »
- Source : [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation retrouvée telle quelle dans les notes de recherche comparées par script à la page d'Apple

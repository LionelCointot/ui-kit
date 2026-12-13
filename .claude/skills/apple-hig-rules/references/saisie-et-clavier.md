# Saisie et clavier (SAI)

27 règles, identifiants SAI-01 à SAI-27. Toutes les pages ont été lues le 2026-12-10.
Champs, grille de force et règles d'usage : `../SKILL.md`. Les précisions en français entre parenthèses, dans une citation, viennent de la recherche d'origine, pas d'Apple.

## Index

| ID | Règle | Force | Portée |
|---|---|---|---|
| SAI-01 | Libellé clair pour chaque champ ; texte indicatif pour le format | Consigne | Les deux |
| SAI-02 | Libellé séparé, car le texte indicatif s'efface | Conseil | Les deux |
| SAI-03 | Taille du champ selon le texte attendu | Conseil | Les deux |
| SAI-04 | Champs empilés, de même largeur | Conseil | Les deux |
| SAI-05 | Ordre logique au passage d'un champ à l'autre | Ferme | Les deux |
| SAI-06 | Champ masqué pour un mot de passe | Ferme | Les deux |
| SAI-07 | Jamais de mot de passe prérempli | Ferme | Les deux |
| SAI-08 | Ne pas demander ce qu'on peut connaître | Ferme | Les deux |
| SAI-09 | Un choix plutôt qu'une saisie | Conseil | Les deux |
| SAI-10 | Valeurs par défaut raisonnables | Conseil | Les deux |
| SAI-11 | Accepter le collage et le glisser-déposer | Conseil | Les deux |
| SAI-12 | Formats de nombres selon la langue | Consigne, ferme | Les deux |
| SAI-13 | Valider au bon moment (e-mail en quittant le champ ; identifiant et mot de passe avant) | Consigne (e-mail), ferme (identifiant et mot de passe) | Les deux |
| SAI-14 | Valider dès la saisie | Consigne | Les deux |
| SAI-15 | Dire clairement ce qui est obligatoire | Ferme | Les deux |
| SAI-16 | Téléphone : clavier adapté au contenu | Consigne | Téléphone |
| SAI-17 | Téléphone : touche Entrée qui dit ce qu'elle fait | Conseil | Téléphone |
| SAI-18 | Téléphone : le clavier ne cache pas l'essentiel | Consigne | Téléphone |
| SAI-19 | Téléphone : bouton d'effacement en fin de champ | Consigne | Téléphone |
| SAI-20 | Ordinateur : champ et liste combinés | Conseil | Ordinateur |
| SAI-21 | Le bouton le plus probable répond à Entrée | Consigne | Les deux (clavier) |
| SAI-22 | Pas de bouton par défaut pour forcer la lecture | Conseil | Les deux |
| SAI-23 | Respecter les raccourcis standard | Consigne, ferme nuancé par « In general » | Les deux |
| SAI-24 | Raccourcis propres : seulement pour le plus fréquent | Ferme (« only ») | Les deux |
| SAI-25 | Commande d'abord, jamais Contrôle ; ordre d'affichage fixe | Conseil, ferme (ordre) | Ordinateur |
| SAI-26 | Clavier français : prudence avec Option | Conseil | Les deux |
| SAI-27 | Ordinateur : annuler et rétablir au menu Édition, raccourcis standard | Consigne | Ordinateur |

## Contexte

Un champ a un libellé à part, car le texte indicatif disparaît dès la frappe. Sur téléphone, le clavier s'adapte au contenu (e-mail, numéro, montant) et la touche Entrée dit ce qu'elle fait. Sur ordinateur, Entrée active le bouton principal et Échap annule. Les raccourcis standard ne se détournent pas : par exemple Commande-Z (annuler), Commande-F (rechercher), Commande-S (enregistrer), Commande-W (fermer), Échap (« Cancel the current action or process ») ([Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)).

## Règles

### SAI-01 Libellé clair pour chaque champ ; texte indicatif pour le format

- Citation : « label all fields clearly, and use hint or placeholder text so people know how to format the information. »
- Source : [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-02 Libellé séparé, car le texte indicatif s'efface

- Citation : « Because placeholder text disappears when people start typing, it can also be useful to include a separate label describing the field to remind people of its purpose. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-03 Taille du champ selon le texte attendu

- Citation : « To the extent possible, match the size of a text field to the quantity of anticipated text. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-04 Champs empilés, de même largeur

- Citation : « Stack multiple text fields vertically when possible, and use consistent widths »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-05 Ordre logique au passage d'un champ à l'autre

- Citation : « Ensure that tabbing between multiple fields flows as people expect. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-06 Champ masqué pour un mot de passe

- Citation : « Always use a secure text field when your app asks for sensitive data, such as a password. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-07 Jamais de mot de passe prérempli

- Citation : « Never prepopulate a password field. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-08 Ne pas demander ce qu'on peut connaître

- Citation : « Get information from the system whenever possible. Don't ask people to enter information that you can gather automatically »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-09 Un choix plutôt qu'une saisie

- Citation : « When possible, offer choices instead of requiring text entry. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-10 Valeurs par défaut raisonnables

- Citation : « You can also prefill fields with reasonable default values, which can minimize decision making and speed data entry. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-11 Accepter le collage et le glisser-déposer

- Citation : « As much as possible, let people provide data by dragging and dropping it or by pasting it. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-12 Formats de nombres selon la langue

- Citation : « Use a number formatter to help with numeric data. […] Don't assume the actual presentation of data, however, as formatting can vary significantly based on people's locale. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne, ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-13 Valider au bon moment (e-mail en quittant le champ ; identifiant et mot de passe avant)

- Citation : « Validate fields when it makes sense. […] when entering an email address, it's best to validate when people switch to another field; when creating a user name or password, validation needs to happen before people switch to another field. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne (e-mail), ferme (identifiant et mot de passe)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 3

### SAI-14 Valider dès la saisie

- Citation : « Dynamically validate field values. […] When you verify values as soon as people enter them […] you give them the opportunity to correct errors right away. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Consigne
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 3

### SAI-15 Dire clairement ce qui est obligatoire

- Citation : « When data entry is necessary, make sure people understand that they must provide the required data before they can proceed. »
- Source : [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 21 juin 2023
- Force : Ferme
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 4

### SAI-16 Téléphone : clavier adapté au contenu

- Citation : « Choose a keyboard that matches the type of content people are editing. »
- Source : [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-17 Téléphone : touche Entrée qui dit ce qu'elle fait

- Citation : « Consider customizing the Return key type if it helps clarify the text-entry experience. »
- Source : [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-18 Téléphone : le clavier ne cache pas l'essentiel

- Citation : « Use the keyboard layout guide to make the keyboard feel like an integrated part of your interface. Using the layout guide also helps you keep important parts of your interface visible while the virtual keyboard is onscreen. »
- Source : [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-19 Téléphone : bouton d'effacement en fin de champ

- Citation : « Display a Clear button in the trailing end of a text field to help people erase their input. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Consigne
- Portée : Téléphone
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-20 Ordinateur : champ et liste combinés

- Citation : « Consider using a combo box if you need to pair text input with a list of choices. »
- Source : [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 5 juin 2023
- Force : Conseil
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-21 Le bouton le plus probable répond à Entrée

- Citation : « Assign the primary role to the button people are most likely to choose. When a primary button responds to the Return key, it makes it easy for people to quickly confirm their choice. »
- Source : [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 16 décembre 2025
- Force : Consigne
- Portée : Les deux (clavier)
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture
- Contradiction : une autre page d'Apple dit autre chose, voir `contradictions.md`, point 2

### SAI-22 Pas de bouton par défaut pour forcer la lecture

- Citation : « If you want to encourage people to read an alert and not just automatically press Return to dismiss it, avoid making any button the default button. »
- Source : [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 2 février 2024
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-23 Respecter les raccourcis standard

- Citation : « Respect standard keyboard shortcuts. » ; « In general, don't repurpose standard keyboard shortcuts for custom actions. »
- Source : [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Consigne, ferme nuancé par « In general »
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-24 Raccourcis propres : seulement pour le plus fréquent

- Citation : « Define custom keyboard shortcuts for only the most frequently used app-specific commands. »
- Source : [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Ferme (« only »)
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-25 Commande d'abord, jamais Contrôle ; ordre d'affichage fixe

- Citation : « Prefer the Command key as the main modifier key » ; « Avoid using the Control key as a modifier. » ; « always list them in this order: Control, Option, Shift, Command. »
- Source : [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil, ferme (ordre)
- Portée : Ordinateur
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-26 Clavier français : prudence avec Option

- Citation : « on a French keyboard, Option-5 generates the “{“ character. It's usually safe to use the Command key as a modifier, but avoid using an additional modifier with characters that aren't available on all keyboards. »
- Source : [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : 9 juin 2025
- Force : Conseil
- Portée : Les deux
- Web (avis, pas Apple) : oui
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

### SAI-27 Ordinateur : annuler et rétablir au menu Édition, raccourcis standard

- Citation : « Place undo and redo commands in the Edit menu and support the standard keyboard shortcuts. »
- Source : [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)
- Lu le : 2026-12-10 ; dernière mise à jour de la page : pas de journal affiché sur la page
- Force : Consigne
- Portée : Ordinateur
- Web (avis, pas Apple) : en partie
- Statut : lu ; citation non retrouvée telle quelle dans les notes comparées par script (notes recopiées à la main, ou citation coupée autrement) : à revérifier mot pour mot à la prochaine relecture

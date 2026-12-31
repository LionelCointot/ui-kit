# K-22 · Calendrier d'événements (`lc-event-calendar`)        Classe : D    Statut : en vigueur pour le mois, la semaine et le jour 

**Rôle** : montrer des événements datés dans un mois, et dire quel jour ou quel événement on a touché. Ce n'est pas le calendrier de saisie d'une date (`lc-date-input`).

**Composant du kit** : `lc-event-calendar` et `ng-template[lcCalendarEvent]` (`packages/angular/calendar/src/event-calendar/`), point d'entrée `calendar`.

**Une seule façon**
- Cases en tuiles arrondies, séparées par un petit écart : fond discret, samedi et dimanche sur un autre fond discret (jetons `line` et `surface-sunken`), jours voisins sans fond avec un filet.
- Points, icônes et traits : points à 3:1 de contraste au moins sur les trois fonds de case.
- Aujourd'hui : rond plein derrière le numéro ; jour choisi : rond pâle. Aucun contour de case, sauf l'anneau de focus.
- Un événement sur plusieurs jours : une barre par semaine, qui passe par-dessus les écarts, coupée net du côté où elle continue.
- Ce qui ne tient pas : « + n », sur la ligne du numéro.
- Calendrier étroit (40 rem ou moins) : points et traits, la case entière est la cible.
- Changement de mois : l'ancien sort en entier d'un côté, le nouveau entre de l'autre ; le titre glisse dans le même sens. Mouvement réduit : un fondu de 200 ms (n° 43).
- Changement de vue, d'où qu'il vienne (jour touché, geste, bouton, adresse) : un vrai zoom, aller et retour. La case devient la colonne, le numéro monte en tête, l'événement rejoint son heure ; le reste s'écarte du jour visé et s'efface. Le texte n'est jamais étiré.
- Déplacer à la souris : l'événement se soulève (échelle 1,03, ombre), suit la main ; un tracé en tirets montre sa place ; il s'y pose, ou revient en glissant si le dépôt est refusé. Retiré : il s'efface sur place (échelle 0,94) ; remis : il revient.

**Semaine et jour** (`view`)
- Colonnes en tuiles comme les cases du mois ; un seul élément défile, en-têtes, bande du haut et marge des heures y restent collés.
- La grille s'ouvre à `dayStart` (8 h) et montre au moins jusqu'à `dayEnd` (19 h) ; ce qui n'a pas d'heure, ou dure 24 heures et plus, va dans la bande, qui ne prend aucune place vide.
- Deux blocs ne se recouvrent jamais ; chacun garde 24 px de large.
- Heure actuelle : pastille pleine dans la marge, trait fin sous les blocs, épais aujourd'hui.
- Au-dessus du titre, un bouton à plat remonte au niveau au-dessus ; le choix direct d'une vue reste à l'application.

**Ce que l'application doit fournir**
- La liste du jour choisi (volet ou feuille), seul accès aux événements en points et derrière « + n ».
- La catégorie en mots, dans cette liste ou une légende, et dans `description` : la couleur et la forme ne disent rien seules.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | titre du mois, précédent, « Aujourd'hui », suivant, puis les actions (`[lcCalendarActions]`) ; `[header]="false"` quand la page porte déjà son titre |
| Tête de page, téléphone | la même, sur deux lignes |
| Ligne de tableau | sans objet |
| Carte de liste, téléphone | sans objet |
| Dialogue, feuille | la feuille montre la liste du jour ; un calendrier dans un dialogue : (proposé, à confirmer) |
| Formulaire | jamais : une date se saisit avec `lc-date-input`, le début et la fin d'un événement avec `lc-date-time-input` |

**États** : chargement, un squelette remplace les seuls événements ; vide, la grille reste, sans message ; `stale`, les événements restent.

**Interdit** : un gabarit d'événement qui contient un élément interactif ; une information portée par la seule couleur.

**Source** : spec `docs/specs/2026-12-calendrier-d-evenements.md`, maquette validée par l'utilisateur le 2026-12-27.

**Image cible** : la maquette validée (hors de ce dépôt).

**Textes** : le nom d'un événement commence par ce qui y est écrit (commande vocale). Barre : heure et titre, puis description, dates et heure de fin. Bloc : titre, heures s'il les écrit, description, date.


## Règles portées

Aucune règle du `DESIGN.md` ni choix numéroté n'est portée par cette fiche seule.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

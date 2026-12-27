# Spec : calendrier d'événements (`lc-event-calendar`)

- **Statut** : Validée pour la livraison 1 (API acceptée par le pilote et maquette validée par l'utilisateur, 2026-12-27)
- **Date** : 2026-12-27
- **ADR liés** : 0009 (navigateurs), 0010 (réglages groupés), 0011 (mouvement), 0012 (état des données), 0013 (un composant, plusieurs modes), 0016 (textes longs)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** :
  - « Il faudra du coup rajouter dans ui lit les componsant manquant pour agenda »
  - « Mais pour l'agenda, je pense cette façon de présenter est un peu nulle. Généralement, c'est plutôt un calendrier. »
  - « Mais pourquoi tu veux fabriquer dans ui kit, noramelent c'est comme kendo tu peux passer un template »
  - « Tu as mon autorisation pour UIKit. »
- **Précisions du pilote (2026-12-27)** : composants génériques, gabarit libre pour un événement, données en entrée, événements en sortie ; vue mois (plusieurs jours, « + 2 »), grille d'heures semaine et jour (ligne de l'heure, bande toute la journée, chevauchements), zoom entre niveaux à la molette et au pincement, glissement de côté, mois qui se suivent au téléphone en points, barres et titres, bande des sept jours, création par double appui, appui long ou en tirant, déplacement d'un événement ; même niveau que les autres composants ; aucune bibliothèque nouvelle ; dates « AAAA-MM-JJ » ; plusieurs centaines d'éléments ; le mois d'abord ; « le plus simple possible ».
- **Besoin en trois phrases** : montrer des événements datés dans un mois, une semaine ou un jour. L'application fournit les événements et leur dessin ; le composant place, fait naviguer et dit ce que l'on a touché. Il reste utilisable au clavier, au lecteur d'écran, au doigt et à 200 %.
- **Taille** : fonctionnalité, en cinq livraisons.
- **Maquette de référence** : celle de l'application consommatrice, validée par l'utilisateur, lue le 2026-12-27 (dépôt privé : seul le comportement est repris, décrit ici sans mot du métier). Elle prime sur les relectures.
- **Demandes expresses de l'utilisateur sur la maquette** : le zoom se fait « avec le scroll de la souris », sans touche ; aucun contour sur la case du jour choisi ni d'aujourd'hui.
- **Angles ouverts** :
  - [x] Architecture : nouveau point d'entrée, calculs de dates partagés, contrat public.
  - [x] Écran : nouveau composant ; la direction est la maquette validée.
  - [ ] Sécurité et données : fermé. Rien n'est stocké, envoyé ni interprété en HTML ; les textes passent par l'interpolation d'Angular.

## 1. Contexte et problème
Le kit n'a qu'un calendrier de saisie (`lc-calendar-panel`, interne à `lc-date-input`) : il choisit une date, il ne montre pas d'événements. Une application dessine aujourd'hui tout le reste à la main.

## 2. Objectifs
- O1 : lire ses événements au mois, à la semaine, au jour.
- O2 : dessin d'un événement libre, par gabarit.
- O3 : créer et déplacer au geste, l'application gardant la décision et l'enregistrement.
- O4 : téléphone, clavier, lecteur d'écran, mouvement réduit, clair, sombre, Relief, 200 %.
- O5 : rester fluide avec plusieurs centaines d'événements.

## 3. Hors périmètre
- Dans l'application : formulaire, détail, suppression, message « Annuler », filtres, légende, droits, volet du jour, choix de la vue (un `lc-segmented-control` lié à `view`).
- Non demandés : étirer un événement pour changer sa durée, récurrence, fuseaux horaires, année, une ligne par personne, impression, premier jour de la semaine autre que lundi.

## 4. Utilisateurs et cas d'usage
| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Personne qui consulte | parcourt les mois, choisit un jour | voit ce qui tombe ce jour |
| Personne qui planifie | crée ou déplace au geste | l'application reçoit les dates proposées |
| Développeur | passe données et gabarit | aucun calcul de date ni de placement à écrire |

## 5. Solution proposée
### 5.1 Architecture
- **Un composant public**, `lc-event-calendar`, et non un par vue (ADR 0013) : zoom, glissement et période traversent les vues. Les vues sont internes, non exportées.
- **Nouveau point d'entrée `calendar`** (`@lionelcointot/ui-angular/calendar`), qui n'importe que le principal : une application sans calendrier ne le charge pas. Pas d'ADR : cette spec porte la décision.
- **Déplacé au point d'entrée principal**, sans alias, depuis `forms/src/date-input/date-math.ts` : `addDays`, `addMonths`, `isValidIsoDate`, publiées `lcAddDays`, `lcAddMonths`, `lcIsValidIsoDate`. Elles calculent en UTC, pour qu'un jour sauté par un fuseau ne double rien. `monthGrid` reste dans `forms` : elle ne donne pas les jours voisins.
- **Placement en fonctions pures**, sans Angular ni DOM : `month-layout.ts` (L1), `hours-layout.ts` (L2). Les événements hors période sont écartés avant le placement.
- **Noms à part du calendrier de saisie**, qui occupe déjà `lc-calendar` : classes `lc-event-calendar__*`, jetons `--lc-event-calendar-*` ; ceux du mouvement reprennent les valeurs de `calendar.*`.
- **Libellés** par `LC_LABELS`, français et anglais : précédent, suivant, « + n », nombre d'événements, « toute la journée ».
- **Un seul jour** : la période affichée contient toujours `date`, qui est à la fois le jour choisi et celui du clavier. Précédent et suivant mènent au même jour du mois voisin (31 janvier donne 28 février) ; les flèches choisissent le jour où elles arrivent ; choisir un jour voisin affiche son mois. Tout cela émet `dateChange`. La liste du jour de l'application parle donc toujours du mois lu. En L3, un défilement qui s'arrête sur un autre mois choisit son 1er jour, ou aujourd'hui si c'est le mois en cours.

### 5.2 Modèle de données
```ts
/** Heure murale, sans fuseau : « AAAA-MM-JJ » (journée entière) ou « AAAA-MM-JJTHH:mm ». Toute autre forme est refusée. */
type LcCalendarMoment = string;

interface LcCalendarEvent<T = unknown> {
  readonly id: string;
  /** Texte par défaut et début du nom lu par le lecteur d'écran. */
  readonly title: string;
  /** Sans heure : journée entière. */
  readonly start: LcCalendarMoment;
  /** Même forme que `start`. Journée entière : dernier jour compris. Avec heure : fin non comprise ; égale au début : un instant. Absent : un jour, ou un instant. */
  readonly end?: LcCalendarMoment;
  /** Lu après le titre : tout ce que le gabarit ou la couleur montre en plus (catégorie, état, personne). */
  readonly description?: string;
  /** Couleur de rôle ; `primary` par défaut. */
  readonly themeColor?: LcThemeColor;
  /** `soft` (défaut) : teinte pâle, point creux ; `solid` : teinte pleine, point plein. */
  readonly appearance?: 'soft' | 'solid';
  /** `circle` (défaut) : bouts ronds et point rond ; `square` : coins droits et point carré. La forme avant la couleur. */
  readonly marker?: 'circle' | 'square';
  /** Icône du kit devant le titre, et à la place du point : un état à ne pas manquer (retard, alerte). */
  readonly icon?: string;
  /** Objet de l'application, rendu tel quel. */
  readonly data?: T;
}

/** Premier et dernier jour, compris. */
interface LcCalendarRange { readonly from: string; readonly to: string }
```
Pas de champ « journée entière » : l'absence d'heure le dit, aucune contradiction n'est possible.

### 5.3 API
```html
<lc-event-calendar ariaLabel="Calendrier" [events]="events()" [(date)]="day"
  (rangeChange)="load($event)" (daySelect)="showDay($event)" (eventSelect)="open($event)">
  <button lcButton lcCalendarActions>Ajouter</button>
  <ng-template lcCalendarEvent let-event>{{ event.title }}</ng-template>
</lc-event-calendar>
```
Une entrée ou une sortie n'existe dans le code qu'à sa livraison.

**Livraison 1**

| Entrée | Type, défaut |
|---|---|
| `events` | `readonly LcCalendarEvent<T>[] \| null \| undefined` |
| `date` (`model`) | `string`, aujourd'hui |
| `ariaLabel` | `string`, obligatoire |
| `loading`, `stale` | `boolean`, `false` (ADR 0012) |
| `maxPerDay` | `number`, 3 : plafond de rangées par case ; il y en a moins si la hauteur manque |
| `currentId` | `string \| null` : l'événement ouvert dans le volet de l'application, cerné et dit au lecteur d'écran |
| `header` | `boolean`, `true` ; `false` ne garde que la grille, quand le titre et les boutons sont ceux de la page (l'application écrit `date`, avec `lcAddMonths`) |

| Sortie | Contenu |
|---|---|
| `dateChange` | le jour a changé dans le composant : choisi, ou atteint par la navigation |
| `daySelect` | `{ date, events, origin }` à **chaque** activation (clic, Entrée, Espace) d'un jour ou de son « + n », même déjà choisi ; pas aux flèches. L'application y montre ou y ouvre le jour |
| `eventSelect` | `{ event, origin }` ; `origin` : l'élément à l'écran, pour y ancrer un panneau |
| `rangeChange` | `LcCalendarRange` à charger, qui couvre au moins les jours visibles ; émis à l'affichage, même sans données, puis à chaque changement |

**Livraisons suivantes** (sans toucher à la livraison 1)

| | Nom | Forme |
|---|---|---|
| L2 | `view` (`model`) | `'month' \| 'week' \| 'day'`, `'month'` |
| L3 | `density` (`model`) | `'dots' \| 'bars' \| 'titles'` : mois qui se suivent sur un calendrier étroit |
| L4 | `zoomable` | `boolean`, `false` : mois, semaine, jour ; au téléphone, points, barres, titres, jour |
| L5 | `creatable`, `movable` | `boolean`, `false` |
| L5 | `createRequest` | `{ start, end?, origin }` : jour ou plage tirée ; rien n'est créé par le composant |
| L5 | `eventMove` | `{ event, start, end? }` : durée gardée ; l'événement revient à sa place si l'application ne change pas `events` |

- **Gabarit** `ng-template[lcCalendarEvent]`, facultatif : `$implicit` (l'événement), `place` (`'bar' | 'block'` ; seul `'bar'` est donné en L1), `continuesBefore`, `continuesAfter`. Le composant garde le bouton, son nom, son focus et sa place ; le gabarit ne contient rien d'interactif.
- **Emplacement** `[lcCalendarActions]` : fin de l'en-tête (boutons, choix de la vue).
- **En-tête intégré** : titre à gauche ; précédent, « Aujourd'hui », suivant, puis l'emplacement, à droite. À la semaine et au jour (L2), un retour vers le niveau au-dessus.
- **Hauteur** : les cases se partagent la hauteur donnée à l'hôte, sans descendre sous un jeton de hauteur minimale, qui sert aussi quand l'hôte n'a pas de hauteur (deux rangées). Le contenu d'une case ne change jamais sa hauteur ; le nombre de rangées s'en déduit, et suit un redimensionnement. Les mois ne se suivent (L3) que si l'hôte a une hauteur. La grille d'heures (L2) a une hauteur par défaut, réglable par jeton.
- **Repères pour les tests** (pas un contrat de style) : case `[role=gridcell][data-date]`, qui contient `button.lc-event-calendar__day` ; événement `button.lc-event-calendar__event[data-event-id]` avec `data-continues-before` et `data-continues-after` ; `button.lc-event-calendar__more`.

**Ce que l'application doit fournir** (écrit dans la documentation du composant) :
- la liste du jour choisi (volet ou feuille), seul accès aux événements en points et derrière « + n » ;
- la catégorie en mots dans cette liste ou une légende, et dans `description` ;
- avec `creatable`, un bouton « Ajouter » ; avec `movable`, un changement de date dans le détail ; avec `view`, `density` ou `zoomable`, un contrôle visible. Aucun geste sans équivalent (WCAG 2.5.1 et 2.5.7).

### 5.4 Interface
Direction : la maquette validée.
- **Mois** : semaines du lundi au dimanche ; jours voisins atténués, avec leurs événements, et activables.
- **Cases** : des tuiles arrondies, séparées par un petit écart, sur un fond discret ; samedi et dimanche sur un autre fond discret (jetons `line` et `surface-sunken`, ceux de la maquette) ; jours voisins sans fond, avec un filet. Numéro et nom du jour alignés au début de la case. Une barre passe par-dessus les écarts.
- **« + n »** : en haut à droite de la case, sur la ligne du numéro.
- **Repères du jour** : aujourd'hui, rond plein derrière le numéro ; jour choisi, rond pâle ; aujourd'hui choisi garde le rond plein. Jamais de contour de case, sauf l'anneau de focus.
- **Barres** : une par semaine traversée, coupée net du côté où elle continue. Une seule rangée par semaine. Ordre : plusieurs jours d'abord (début, puis le plus long), puis sans heure, puis par heure, titre, ordre d'entrée. Une barre sans rangée libre est cachée sur toute la semaine et compte dans le « + n » de chacun de ses jours.
- **Textes longs** : coupés (`lcTruncateGroup`, ADR 0016) ; le titre entier est dans le nom accessible et dans le détail de l'application.
- **Formes** : bouts et teinte d'une barre suivent `marker` et `appearance`, l'icône s'ajoute devant le titre ; points à 3:1 de contraste.
- **Calendrier étroit** : décidé par la largeur du composant (40 rem ou moins), pour que le texte agrandi compte aussi. Chaque événement d'un jour est un point (trois, puis « + »), chaque événement de plusieurs jours un trait continu sous les jours qu'il couvre ; la case entière est la cible, 44 px de haut au moins ; les boutons d'événement et « + n » y sont retirés du focus et du lecteur d'écran ; un focus qui s'y trouvait revient au jour.
- **Cibles sur calendrier large** : barres et « + n » de 24 px au moins. Écart écrit aux 44 px du `DESIGN.md` : à 44 px, une case de trois événements dépasserait 130 px.
- **Mouvement** : au changement de mois, l'ancien mois sort en entier d'un côté pendant que le nouveau entre de l'autre, selon le sens, sans bloquer le geste suivant ; choisir un jour du même mois n'anime rien ; rien en mouvement réduit.
- **Chargement** : l'en-tête et la grille restent, un squelette remplace les seuls événements (`lcDataState`) ; le focus n'est jamais perdu. Sans événement, la grille reste, sans message : écart voulu à la règle 1 de l'ADR 0012, le calendrier vide se lit et sert à créer.

**Clavier et lecteur d'écran**
- `role="grid"` ; chaque case contient un vrai bouton de jour, qui couvre la case sous les événements. Un seul jour, `date`, est dans l'ordre de tabulation. Flèches, Début, Fin, Page préc., Page suiv. (Maj : une année), comme `lc-date-input`, choisissent le jour où elles mènent ; le focus suit, même dans un autre mois. Entrée ou Espace active. Sur un jour, Alt, Ctrl et Cmd restent au navigateur.
- **Un événement sur plusieurs jours est un bouton dans chaque case qu'il couvre** : le premier de la semaine porte la barre visible, les suivants sont masqués à l'œil, de même nom, restent focalisables, et leur focus se dessine sur la barre. L'ordre de lecture et de tabulation est donc celui du document.
- Tab passe du jour choisi à ses événements, puis à « + n », puis sort. Les événements des autres jours sont hors tabulation.
- Nom d'un jour : date complète, nombre total d'événements (aucun nombre pendant le chargement) ; `aria-selected` sur la case, `aria-current="date"` sur le bouton d'aujourd'hui. Nom d'un événement : ce qui est écrit sur la barre sans gabarit (heure de début s'il y en a une, titre), puis description, puis dates et heure de fin ; un nom qui ne commence pas par le texte visible gêne la commande vocale (WCAG 2.5.3). Nom de « + n » : nombre et date.
- Titre de la période annoncé à chaque changement.

**Règles déjà connues pour la suite** (lues dans la maquette, à détailler avant chaque livraison)
- L2 : bande « toute la journée » fixe en haut ; chevauchements côte à côte ; ligne de l'heure ; retour vers le niveau au-dessus.
- L3 : bande des sept jours au-dessus du jour ; mois placés par calcul, seuls ceux proches de l'écran sont dessinés ; aucun glissement démarré au bord de l'écran, réservé au retour d'iOS.
- L4 : la molette seule change de niveau quand le pointeur est sur le calendrier, Ctrl + molette et pincement aussi. Un niveau par geste, inertie comprise ; une page qui peut encore défiler défile d'abord ; rien si le geste a commencé hors du calendrier. Une touche et un bouton font la même chose. Le zoom de la page est retenu sur la grille seulement, d'où `zoomable` éteint par défaut. Pincement au pavé tactile de Safari : à vérifier.
- L5 : souris, double clic ou tirer ; doigt, double appui, ou appui long puis tirer. Le jour retenu est celui du premier appui. Rien n'est émis avant le relâchement ; Échap ou un geste interrompu annule. Clavier : Alt + flèches ouvre un aperçu annoncé, puis les flèches seules ; Entrée valide, Échap annule ; l'événement d'origine garde le focus.

## 6. Cas limites
- Ignorés avec avertissement en développement, les autres s'affichent : `end` avant `start`, date impossible, « T24:00 », secondes, « Z » ou décalage, formes mêlées, `id` en double (le second).
- Fin à 00:00 : le jour suivant n'est pas occupé.
- `date` invalide : mois d'aujourd'hui, avertissement, aucun `dateChange`.
- Années 1000 à 9999 : précédent et suivant désactivés au bout (le focus passe alors au jour choisi), cases hors plage vides et inactives.
- `maxPerDay` non entier ou inférieur à 1 : 3, avec avertissement.
- L'événement qui a le focus disparaît : le focus revient au jour d'où on l'avait atteint.
- Page ouverte à minuit : « aujourd'hui » est relu au retour sur la page et à chaque changement de période.

## 7. Performance
- **Garantie de structure** : seule la période affichée est rendue. Au mois, boutons d'événement et « + n » ne dépassent pas cases × (`maxPerDay` + 1), quel que soit le nombre d'événements.
- **Plancher mesuré** (2026-12-27, Chromium sans tête, HTML simple sans Angular, trois lancements) : remplacer 42 cases et 168 boutons prend 3,6 à 4,7 ms, avec 1 000 boutons 13,5 à 15,2 ms. La borne ci-dessus tient donc largement dans une image. Aucun seuil de durée n'est ajouté.

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue |
|---|---|---|---|
| Un composant public, vues internes | zoom, glissement et période en un seul endroit | plus gros, découpé en interne | oui |
| Un composant public par vue | chacun petit | l'application recoud tout | non |
| Dans `data` | pas de nouveau point d'entrée | alourdit les tableaux | non |
| Étendre `lc-calendar-panel` | une seule grille | mêle saisie et affichage | non |
| Bibliothèque d'agenda | toute faite | dépendance refusée | non |

## 9. Plan de test
- Vitest : placement, dates, et tous les critères non marqués N.
- Navigateur, marqués N : `tools/qa/event-calendar-browser.mjs`, sur des stories dédiées.
- Architecture : `tools/qa/entrypoint-imports.test.mjs` découvre le nouveau point d'entrée ; s'y ajoute « `month-layout.ts` n'importe pas Angular ».

## 10. Critères d'acceptation (livraison 1)
- [ ] CA-1 : semaines entières du mois affiché, lundi en premier : 4 (février 2027), 5 (décembre 2026), 6 (août 2027). Les jours voisins portent leurs événements et sont activables.
- [ ] CA-2 (en partie N) : du vendredi 11 au mardi 15 décembre 2026, une barre du vendredi au dimanche, qui continue après, une du lundi au mardi, qui continue avant ; chacune couvre exactement ses cases. De même d'un mois sur l'autre.
- [ ] CA-3 : dans une semaine, un événement garde une seule rangée ; deux événements qui partagent un jour n'ont jamais la même ; l'ordre est celui de la section 5.4.
- [ ] CA-4 (hauteur : N) : à autant d'événements que de rangées, pas de « + n » ; il y a au plus `maxPerDay` rangées, moins si la hauteur manque, et le compte suit un redimensionnement ; au-delà, n est le nombre exact d'événements non montrés ce jour-là. L'activer émet `daySelect` une fois, avec tous les événements du jour dans l'ordre affiché, et `date` prend ce jour.
- [ ] CA-5 : le gabarit reçoit l'événement, `place` et les deux marques de continuité justes sur chaque barre. Sans gabarit : heure de début puis titre, ou titre seul pour une journée entière.
- [ ] CA-6 : au clic, à Entrée et à Espace, activer un événement émet `eventSelect` une fois, sans `daySelect` ni `dateChange`. Activer un jour émet `daySelect` une fois, et `dateChange` seulement si le jour change. Choisir un jour voisin affiche son mois, le focus suit.
- [ ] CA-7 : précédent et suivant mènent `date` au même jour du mois voisin (31 janvier donne 28 février 2027), changent le titre, émettent `dateChange` et `rangeChange` une fois chacun, et pas `daySelect`. « Aujourd'hui » mène à aujourd'hui.
- [ ] CA-8 : `rangeChange` est émis une fois à l'affichage, même avec `events` indéfini, puis une fois par changement des jours à charger ; jamais pour de nouveaux `events` ou `loading`. Une `date` écrite par l'application émet `rangeChange` si le mois change, jamais `dateChange`.
- [ ] CA-9 (ordre de Tab : N) : touches de la section 5.4 ; chaque flèche émet `dateChange` une fois, sans `daySelect`, et le focus suit même quand le mois change ; Tab et Maj + Tab suivent l'ordre jour, ses événements, « + n », sortie, barre commencée plus tôt comprise.
- [ ] CA-10 (axe : N, en clair, sombre et Relief) : noms de la section 5.4, « aujourd'hui » marqué, titre dans une zone annoncée, aucune violation axe.
- [ ] CA-11 : `undefined` ou `loading` : squelette des événements, grille et focus gardés ; `null` ou `[]` : grille navigable ; `stale` : événements gardés, `aria-busy`.
- [ ] CA-12 (N) : dans un conteneur étroit d'une page large, dans une page à 200 %, et avec le texte seul à 200 % : points, aucun défilement horizontal, chaque jour activable et son nom donne le total.
- [ ] CA-13 : avec 500 puis 5 000 événements dans l'année, puis 500 le même jour, la borne de la section 7 tient.
- [ ] CA-14 (N) : en mouvement réduit, changer de mois ne lance aucune animation ; sans la réduction, il y en a une.
- [ ] CA-15 : chaque cas de la section 6.
- [ ] CA-16 (N) : mêmes données sous UTC, Pacific/Kiritimati, America/Los_Angeles et America/Santiago (mois du changement d'heure) : mêmes jours, mêmes barres, mêmes noms.
- [ ] CA-17 : le contenu `[lcCalendarActions]` est dans l'en-tête, atteignable au clavier ; `[header]="false"` ne garde que la grille, et écrire `date` y change de mois.
- [ ] CA-18 : `currentId` marque l'événement ouvert dans toutes ses barres, à l'œil et pour le lecteur d'écran.
- [ ] CA-19 : `themeColor`, `appearance`, `marker` et `icon` se lisent sur la barre et sur le point ; les défauts sont `primary`, `soft`, `circle`, sans icône.

Les critères des livraisons 2 à 5 s'écrivent avant chacune d'elles, maquette lue.

## 11. Livraisons
Chacune sert seule, sans casser la précédente.
- [ ] **L1, le mois** : plusieurs jours, « + n », gabarit, choix d'un jour, navigation, points sur calendrier étroit.
- [ ] **L2, semaine et jour** : heures, bande toute la journée, ligne de l'heure, chevauchements.
- [ ] **L3, téléphone** : mois qui se suivent (points, barres, titres), bande des sept jours, glissement de côté.
- [ ] **L4, zoom** : molette et pincement.
- [ ] **L5, créer et déplacer**.

Tâches de L1, une à la fois :
- [ ] T1 : dates partagées, `forms` corrigé (CA-16 pour partie)
- [ ] T2 : `month-layout.ts` (CA-3, 13, 15)
- [ ] T3 : point d'entrée, composant, clavier, noms, libellés (CA-1, 2, 4 à 11, 15, 17 à 19)
- [ ] T4 : étroit, jetons, mouvement, thèmes, stories, fiche, `CLAUDE.md`, `README.md`, `CATALOGUE.md` (CA-2, 10, 12, 14, 16)

## 12. Risques et questions ouvertes
- Safari, iPhone réel et lecteurs d'écran ne sont pas essayables ici : à porter dans `2026-12-reste-a-faire-du-kit.md`.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-27 | `cadreur` | spec | écarts, corrigés | `daySelect`, accès aux événements en étroit, critères précisés ; en-tête réglable, réglages d'heures et `locked` retirés |
| 2026-12-27 | `architect` | conception | à revoir, corrigé | conflit de nom `LcColorSlot`, `colorSlot`, `ariaLabel`, `now` et méthodes retirés, fonctions déplacées réduites, hauteur |
| 2026-12-27 | `ui-ux-designer` | conception | non conforme, corrigé | un bouton par case couverte, grille gardée au chargement, équivalents des gestes, cibles, textes longs |
| 2026-12-27 | `qa-engineer` | plan de test | critères réécrits | repères du DOM, cas limites, plancher mesuré ; `now` écarté : les tests règlent l'horloge |
| 2026-12-27 | `cadreur`, `architect`, `ui-ux-designer` | second tour | aligné, solide, conforme pour L1 | précisions ajoutées : jour voisin, jour actif, semaine, hauteur, points hors lecteur d'écran, double appui. Aucun désaccord restant |
| 2026-12-27 | pilote, maquette validée | avant code | API acceptée | un seul jour au lieu de « regarder n'est pas choisir », rangées selon la hauteur, `header`, `currentId` ; `colorSlot` remplacé par `themeColor`, `appearance` et `icon`, qui disent ce que la maquette montre : aucun type à déplacer depuis `charts` ou `data` ; zoom avant création |

**Écarts constatés à l'implémentation (livraison 1)**
- Calendrier étroit : seuil à 40 rem de large ; au plus trois traits (les trois premières rangées) et trois points par case, puis « + ».
- Mouvement : le changement de mois prend la durée `move` et la courbe `stack` du kit, sans jeton propre ; la phrase de la section 5.1 sur les valeurs de `calendar.*` ne vaut plus pour lui.
- Libellés « Mois précédent », « Mois suivant » et « Aujourd'hui » : ceux du calendrier de saisie, sans clé nouvelle.

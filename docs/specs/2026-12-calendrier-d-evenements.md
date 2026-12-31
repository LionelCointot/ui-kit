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
| L3 | `continuous`, `density` (`model`), `shownMonthChange` | section 5.6 |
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
- **Calendrier étroit** : décidé par la largeur du composant (40 rem ou moins), pour que le texte agrandi compte aussi. Chaque événement d'un jour est un point (trois, puis « + » ; deux, puis « + », à 18 rem ou moins), chaque événement de plusieurs jours un trait continu sous les jours qu'il couvre ; la case entière est la cible, 44 px de haut au moins ; les boutons d'événement et « + n » y sont retirés du focus et du lecteur d'écran ; un focus qui s'y trouvait revient au jour.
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
- L2 : section 5.5.
- L3 : section 5.6.
- L4 : la molette seule change de niveau quand le pointeur est sur le calendrier, Ctrl + molette et pincement aussi. Un niveau par geste, inertie comprise ; une page qui peut encore défiler défile d'abord ; rien si le geste a commencé hors du calendrier. Une touche et un bouton font la même chose. Le zoom de la page est retenu sur la grille seulement, d'où `zoomable` éteint par défaut. Pincement au pavé tactile de Safari : à vérifier.
- L5 : souris, double clic ou tirer ; doigt, double appui, ou appui long puis tirer. Le jour retenu est celui du premier appui. Rien n'est émis avant le relâchement ; Échap ou un geste interrompu annule. Clavier : Alt + flèches ouvre un aperçu annoncé, puis les flèches seules ; Entrée valide, Échap annule ; l'événement d'origine garde le focus.

### 5.5 Livraison 2 : la semaine et le jour
**API ajoutée**

| Entrée | Type, défaut |
|---|---|
| `view` (`model`) | `'month' \| 'week' \| 'day'`, `'month'` |
| `dayStart`, `dayEnd` | heures entières, 8 et 19, `0 ≤ dayStart < dayEnd ≤ 24` : la part de la journée montrée à l'ouverture |

`viewChange` dit un changement fait dans le composant, jamais celui écrit par l'application. Le gabarit reçoit `place: 'block'` dans la grille d'heures. Rien d'autre ne change dans le contrat de L1.

**Ce qu'on voit**
- **Semaine** : sept colonnes, lundi en premier, chacune sous un en-tête (« lun. 14 ») ; samedi et dimanche plus étroits quand ils n'ont pas d'événement à heure. Rond plein pour aujourd'hui, rond pâle pour le jour choisi, comme au mois. **Jour** : une colonne, sans en-tête de jour : le titre le dit.
- **Grille d'heures** : les 24 heures existent, la grille s'ouvre à `dayStart` et défile. La fin montrée est la plus tardive de `dayEnd` et de la fin du dernier événement de la période, celle-ci comptée jusqu'à 21 h.
- **Bande du haut** : ce qui n'a pas d'heure, ou dure 24 heures et plus, en barres comme au mois ; `maxPerDay` rangées au plus, puis « + n » par jour. Vide, elle ne prend aucune place.
- **Blocs** : à la hauteur de leur durée, comptée 45 minutes au moins et sans dépasser minuit : près de minuit, le bloc dessiné commence à 23:15 au plus, et compte ainsi dans les chevauchements ; l'heure écrite et dite reste la vraie. Un événement de moins de 24 heures qui passe minuit donne un bloc par jour, marqué comme continuant.
- **Chevauchements** : jugés sur cette même durée. Un groupe réunit les blocs qui se chevauchent de proche en proche ; tri par début, plus long, titre, ordre d'entrée ; chacun prend la première colonne libre ; largeur = 1 / colonnes du groupe. Un bloc garde 24 px de large au moins : le jour s'élargit et la grille défile de côté.
- **Contenu par défaut d'un bloc** : titre, heures s'il dure plus d'une heure, description. Ce qui ne tient pas est coupé (ADR 0016), le titre en dernier ; un bloc court n'a que son titre, sur une ligne.
- **Heure actuelle** : un trait sur toute la période, qui passe sous les blocs pour laisser leur texte lisible, plus épais aujourd'hui avec un point au-dessus, et l'heure dans la marge à la place du libellé qu'elle couvrirait. Absente si aujourd'hui n'est pas affiché.
- **En-tête intégré** : titre « 14 – 20 décembre 2026 » (`formatRange`, y compris à cheval sur deux mois ou deux années) ou « Lundi 14 décembre 2026 » ; précédent et suivant avancent d'une semaine ou d'un jour et le disent dans leur nom ; au-dessus du titre, un bouton à plat, chevron et nom du niveau au-dessus (« ‹ Décembre 2026 »), y remonte. Le choix direct d'une vue reste à l'application.
- **Texte** des barres et des blocs : 12 px, comme la maquette ; écart écrit aux 14 px du `DESIGN.md`, le détail étant à un appui.

**Hauteurs et défilement**
- Un seul élément défile, dans les deux sens ; en-têtes, bande et marge des heures y sont collés, sans synchronisation par le code.
- Une heure = la plus grande de : un minimum réglable par jeton (en `rem`) ; (hauteur du défileur − ce qui est collé en haut) / heures montrées. On n'observe que le défileur et ce qui est collé en haut, dont la taille ne dépend jamais de la hauteur d'une heure.
- Sans hauteur donnée à l'hôte, une hauteur par défaut réglable par jeton. La zone des heures garde une hauteur minimale en `rem` : à 200 % ou en paysage, c'est l'hôte qui grandit.
- À l'ouverture et à chaque changement de période ou de vue, `dayStart` est en haut et `date` visible de côté. Ensuite, si les événements ou la place changent la hauteur d'une heure, l'heure en haut reste la même.
- Étroit : une colonne garde une largeur minimale lisible, la semaine défile de côté dans le défileur, jamais la page. Les barres et « + n » de la bande restent (les règles étroites du mois ne s'y appliquent pas). La bande des sept jours du téléphone vient en L3.

**Règles**
- `rangeChange` : lundi à dimanche, ou le seul jour.
- Changer de vue garde `date`. À la semaine, activer l'en-tête d'un jour choisit ce jour et passe à la vue jour ; `daySelect` reste émis par « + n », pas par cet en-tête. Ses `events` sont dans l'ordre du mois.
- Changer de période glisse comme au mois, et le titre dans le même sens ; changer de vue, d'où que vienne le changement (geste, bouton, jour touché, `view` écrite), joue le mouvement de zoom de L4 (2026-12-31).
- L'heure est relue à chaque minute pleine et au retour sur la page, seulement à la semaine ou au jour quand aujourd'hui est affiché ; elle met aussi à jour « aujourd'hui » à minuit.

**Clavier et lecteur d'écran**
- Le défileur est une région focalisable, nommée par `ariaLabel` et la période, qui porte `aria-busy` ; flèches et Page y défilent comme partout dans le navigateur. À la vue jour, gauche et droite y changent de jour. Ces touches n'agissent que si le focus est sur lui.
- Ordre de Tab : défileur ; en-tête du jour choisi (semaine) ; ses événements dans la bande et son « + n » ; ses blocs dans l'ordre du temps. Les événements des autres jours sont hors tabulation, comme au mois.
- En-tête d'un jour : un bouton. Gauche et droite : jour voisin, en changeant de semaine au besoin ; Début et Fin : lundi et dimanche ; Page : semaine voisine ; Entrée ou Espace : vue jour. Son nom : texte visible, date complète, nombre d'événements de la journée, bande comprise, et « choisi » ; `aria-current="date"` pour aujourd'hui.
- Chaque colonne est un groupe nommé par sa date. Nom d'un bloc : ce qui y est écrit, dans son ordre (titre, heures si le bloc les montre, description), puis ce qui n'y est pas et la date (WCAG 2.5.3).
- Un événement focalisé a son début visible, hors de ce qui est collé (`scroll-padding` en haut et au début).
- Quand l'élément focalisé disparaît : vers la vue jour, le défileur ; vers la semaine ou un événement retiré, l'en-tête du jour choisi (au jour, le défileur) ; vers le mois, le bouton du jour.
- Libellés d'heures, trait et heure actuelle sont cachés au lecteur d'écran.

**Couleurs forcées** : lignes d'heures, séparation des colonnes, bord des blocs et heure actuelle en couleurs système ; aujourd'hui et jour choisi comme au mois.

**Interne** : le composant public garde entrées, en-tête, `date`, `view`, aujourd'hui, `rangeChange`, gabarit, glissement et garde du focus ; la vue mois et la grille d'heures sont deux composants non exportés, chacun son rendu et ses touches ; l'aspect et le nom d'un événement sont dans un fichier commun ; la bande réutilise le placement du mois ; `hours-layout.ts` place les blocs, sans Angular. Rien n'est préparé pour L3 à L5.

**Repères pour les tests** : défileur `.lc-event-calendar__hours` ; en-tête `button.lc-event-calendar__head[data-date]` ; case de bande `.lc-event-calendar__band[data-date]` ; colonne `.lc-event-calendar__column[data-date]` ; bloc et barre `.lc-event-calendar__event[data-event-id]` ; heure actuelle `.lc-event-calendar__now` ; bouton de niveau `.lc-event-calendar__up`.

### 5.6 Livraison 3 : le téléphone
**API ajoutée**

| | Type, défaut |
|---|---|
| entrée `continuous` | `boolean`, `false` : sur un calendrier étroit (40 rem ou moins), les mois se suivent de haut en bas |
| entrée `density` | `'dots' \| 'bars' \| 'titles'`, `'dots'` : ce que montre une case quand les mois se suivent ; sans effet autrement (L4, le pincement, en fera un `model`) |
| sortie `shownMonthChange` | premier jour du mois lu, à l'ouverture puis pendant le défilement : pour un titre tenu par la page, à ne pas mettre dans une zone annoncée |

Une entrée explicite : un écran déjà livré ne change pas sans le demander. En revanche, **la vue jour étroite change pour tous** : bande des sept jours et glissement.

**Les mois qui se suivent**
- Chaque mois a son nom et ses semaines, sans jours voisins : ils sont dans leur mois. Une barre s'arrête au bord du mois et reprend dans le suivant. Les noms des jours restent en haut.
- Trois densités : points et traits (comme l'étroit de L1) ; barres sans texte ; titres. Barres et titres ont trois rangées, puis « + n » écrit. Un titre est coupé net, sans « … », en 12 px au moins : écart à l'ADR 0016, il ne tient que cinq ou six lettres. `maxPerDay` est sans effet.
- La case entière est la seule cible. Points, barres et titres sont décoratifs : l'application liste le jour choisi, à toutes les densités.
- Hauteur : celle de l'hôte, sinon un jeton. Rangées : un jeton par densité, en `rem` ; en points, les six rangées du plus long mois se partagent la hauteur, sans descendre sous 44 px.
- Places calculées par une fonction pure (mois vers décalage) : cinq ans de part et d'autre du mois ouvert, recentrés au-delà. Seuls les mois à moins d'un écran du visible sont dessinés, et toujours celui de `date`.
- **Mois lu** : celui qui couvre le premier tiers du défileur. Le titre de l'en-tête intégré le suit ; précédent et suivant partent de `date`.
- En points, un mois se cale en haut à l'arrêt, seulement s'il tient dans la hauteur ; aux autres densités, le défilement s'arrête où il veut.
- **À l'arrêt** : plus aucun `scroll` depuis un court délai et aucun doigt posé (`touchstart`, `touchend`) ; `scrollend` n'est pas requis (ADR 0009). Si le défilement vient du doigt, de la molette ou de la barre de défilement, et que la case de `date` n'est plus entièrement visible, `date` devient le 1er du mois lu, ou aujourd'hui si c'est le mois en cours. Un défilement fait par le clavier ou un lecteur d'écran ne choisit rien.
- **Une `date` choisie par le défilement ne fait jamais défiler** et ne déplace pas le focus. Écrite par l'application, ou atteinte par « Aujourd'hui », précédent, suivant et flèches, elle amène le jour à l'écran : en douceur si son mois est déjà dessiné, d'un coup sinon, au clavier et en mouvement réduit.
- `scrollTop` n'est jamais écrit pendant l'élan ; le recentrage attend l'arrêt.
- `rangeChange` : du premier au dernier mois dessiné, avec deux mois de marge de chaque côté. Émis à l'arrêt s'il a changé, et pendant le défilement seulement quand un jour visible sort de la plage donnée. La documentation conseille `stale`, pas `loading`, pour ces chargements.
- Changer de densité, de taille ou de texte garde l'ancre : le mois du jour choisi s'il est à sa place de départ, sinon le jour choisi s'il est visible, sinon l'endroit lu. La hauteur des rangées glisse, sauf en mouvement réduit. Passer 40 rem dans un sens ou dans l'autre garde `date`.

**Le jour, sur un calendrier étroit**
- Au-dessus de la grille d'heures, la bande des sept jours : jour court, numéro, rond plein pour aujourd'hui, rond pâle pour le jour choisi. Cibles de 44 px de haut, sans écart entre elles ; à 320 px elles font environ 41 px de large, écart écrit.
- La grille se glisse d'un jour à l'autre, la bande d'une semaine à l'autre (même jour de la semaine) : la page voisine suit le doigt, avec l'élan du navigateur. Les trois pages partagent la même heure en haut et les mêmes heures montrées.
- `date` ne change qu'à l'arrivée sur la page voisine, une fois. La page atteinte n'est ni recréée ni animée de nouveau.
- Précédent, suivant et « Aujourd'hui » y glissent comme en L2. La semaine sur un calendrier étroit reste celle de L2.

**Pages qu'on glisse** : trois pages côte à côte, suivies par leur date, défilement natif à accrochage, `overscroll-behavior-x: contain` ; arrivé sur une voisine et à l'arrêt, elle redevient celle du milieu. `lc-swipe-panels` n'est pas repris : il est dans `navigation`, ses panneaux sont fixes, il n'a pas de suite sans fin. Un redimensionnement ou une rotation ne tourne pas la page.

**Clavier et lecteur d'écran**
- Chaque mois est une grille nommée par son nom affiché, avec sa rangée d'en-têtes de jours masquée à l'œil ; la rangée visible est cachée au lecteur d'écran. Un seul jour dans l'ordre de tabulation pour toute la suite ; les flèches passent d'un mois à l'autre.
- Une seule zone annoncée, à l'arrêt : le mois lu, ou la date complète en vue jour.
- La bande est un groupe nommé par la semaine : le jour choisi seul dans l'ordre de tabulation, flèches gauche et droite, Début, Fin, Page ; « choisi » dans le nom et `aria-current` pour aujourd'hui, comme les en-têtes de la semaine.
- Les pages voisines sont `inert`. Quand la page change par un geste alors que le focus était dedans, il passe au défileur de la nouvelle page.
- Le glissement a toujours un équivalent : précédent, suivant, bande, clavier.

**Gestes et système** : `touch-action`, posé à un seul endroit, laisse le zoom de la page ; aucun geste propre au bord de l'écran, réservé au retour du système.
**Couleurs forcées** : bord système aux barres et aux titres ; points, traits et ronds comme en L1.
**À trancher en L4** : un défileur défile, il ne zoome pas ; la maquette retire la molette aux heures et la remplace par deux boutons.

**Interne** : `months-view` porte la mesure, le défilement et la suite ; la vue mois apprend à afficher un mois donné, sans jours voisins, à une densité, avec des marques décoratives, sans mesure ni glissement propres ; `pager` porte les pages ; la vue jour étroite pose la bande et la grille d'heures. Aucun n'est exporté.

**Repères pour les tests** : défileur des mois `.lc-event-calendar__months` ; mois `[role=grid][data-month]` ; bande `.lc-event-calendar__strip`, ses boutons `[data-date]` ; page `.lc-event-calendar__page[data-date]`.

### 5.7 Livraison 4 : le zoom
**API ajoutée**

| | Type, défaut |
|---|---|
| entrée `zoomable` | `boolean`, `false` : molette, pavé tactile et pincement changent de niveau ; de côté, de période |
| entrée `views` | `readonly LcCalendarView[]`, les trois : niveaux que le composant atteint lui-même (bouton de niveau, gestes, en-tête d'un jour). `view` écrite par l'application n'est pas limitée |

- Lecture du geste : un cran de souris, un changement ; un geste entier du pavé, inertie comprise, un seul (silence de 150 ms). Décidé à son début : parti hors du calendrier, là où la page ou la grille d'heures peut encore défiler, ou sans rien à faire, il reste au navigateur jusqu'au bout. Ctrl + molette et pincement n'agrandissent jamais la page depuis le calendrier.
- Zoom avant : vers le jour sous le pointeur (ou le plus proche), émis par `dateChange` puis `viewChange` ; pointeur immobile depuis le dernier zoom : `date` gardée. Zoom arrière : `date` gardée.
- Mouvement : la nouvelle vue s'ouvre depuis le jour visé, durée et courbe du kit ; rien en mouvement réduit.
- Clavier (aucune touche dédiée) : le bouton de niveau remonte ; l'en-tête d'un jour de la semaine descend au jour. Au mois, Entrée et Espace sur un jour font la même chose que le clic (`daySelect`) : pas de rôle différent par touche (demande du 2026-12-28). **Règle de clavier : aucune combinaison inventée ni lettre seule (WCAG 2.1.4) ; les touches sont celles de la grille de dates de l'ARIA APG** (w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog). À la semaine, « Page » change de semaine (la page affichée), comme en 5.5.

### 5.8 Livraison 5 : créer et déplacer
**API ajoutée**

| | Type, défaut |
|---|---|
| entrées `creatable`, `movable` | `boolean`, `false` |
| `LcCalendarEvent.movable` | `boolean`, `true` : `false` fixe cet événement quand le calendrier est `movable` |
| sortie `createRequest` | `LcCalendarCreateRequest` `{ start, end?, origin }` |
| sortie `eventMove` | `LcCalendarEventMove` `{ event, start, end? }` |

- Au mois, des jours (`AAAA-MM-JJ`, `end` compris, absent pour un seul jour) ; à la semaine et au jour, des heures par pas de 15 min, 30 min au moins (double clic : une heure depuis la demi-heure).
- Souris et stylet : tirer (au-delà de 4 px) ou double clic. Doigt : double appui, ou appui long de 500 ms sur un vide, émis au relâchement ; glisser fait défiler, jamais déplacer.
- Déplacer garde la durée. Le composant ne change rien : l'événement revient à sa place si l'application ne change pas `events`.
- Échap, `pointercancel`, fenêtre quittée et destruction annulent ; pendant le geste, pas de zoom.
- Sans pointeur (WCAG 2.5.7), aucune touche inventée : l'application fournit un bouton « Ajouter » et son formulaire, et le changement de date dans le détail.

### 5.9 Retours de l'écran réel (2026-12-28)
- Blocs : rayon `--lc-event-calendar-block-radius` (`md`) et marge de côté `--lc-event-calendar-block-padding` (au plus `space-2`). `square` : petit arrondi `--lc-event-calendar-square-radius` (`sm`), bars et blocs ; `circle` garde les bouts ronds.
- En-tête de semaine : « Lun. 28 » ; le numéro passe sous le nom quand la colonne est étroite.
- Heures écrites et dites par le libellé `eventCalendarTime` : « 11 h », « 11 h 30 » en français ; celles de la langue en anglais. Cela remplace « 09:00 » dans les noms (5.4, 5.5).
- `detail?: string` : court texte écrit sous les heures d'un bloc ; quand il est donné, `description` n'est que lue ; absent, le bloc écrit `description` comme avant.
- Largeur minimale d'une colonne (`--lc-event-calendar-column-width`) : 3,5rem au lieu de 6rem ; sept jours tiennent à partir d'environ 480 px.
- `timeZone?: string` (IANA) : « aujourd'hui » et l'heure actuelle ; absent ou inconnu (avertissement), l'appareil. La `date` de départ non écrite par l'application reste celle de l'appareil.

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
- Architecture : `tools/qa/entrypoint-imports.test.mjs` découvre le nouveau point d'entrée ; s'y ajoute « `month-layout.ts` et `hours-layout.ts` n'importent pas Angular », et les vues internes ne sont pas exportées.

## 10. Critères d'acceptation (livraison 1)
- [x] CA-1 : semaines entières du mois affiché, lundi en premier : 4 (février 2027), 5 (décembre 2026), 6 (août 2027). Les jours voisins portent leurs événements et sont activables.
- [x] CA-2 (en partie N) : du vendredi 11 au mardi 15 décembre 2026, une barre du vendredi au dimanche, qui continue après, une du lundi au mardi, qui continue avant ; chacune couvre exactement ses cases. De même d'un mois sur l'autre.
- [x] CA-3 : dans une semaine, un événement garde une seule rangée ; deux événements qui partagent un jour n'ont jamais la même ; l'ordre est celui de la section 5.4.
- [x] CA-4 (hauteur : N) : à autant d'événements que de rangées, pas de « + n » ; il y a au plus `maxPerDay` rangées, moins si la hauteur manque, et le compte suit un redimensionnement ; au-delà, n est le nombre exact d'événements non montrés ce jour-là. L'activer émet `daySelect` une fois, avec tous les événements du jour dans l'ordre affiché, et `date` prend ce jour.
- [x] CA-5 : le gabarit reçoit l'événement, `place` et les deux marques de continuité justes sur chaque barre. Sans gabarit : heure de début puis titre, ou titre seul pour une journée entière.
- [x] CA-6 : au clic, à Entrée et à Espace, activer un événement émet `eventSelect` une fois, sans `daySelect` ni `dateChange`. Activer un jour émet `daySelect` une fois, et `dateChange` seulement si le jour change. Choisir un jour voisin affiche son mois, le focus suit.
- [x] CA-7 : précédent et suivant mènent `date` au même jour du mois voisin (31 janvier donne 28 février 2027), changent le titre, émettent `dateChange` et `rangeChange` une fois chacun, et pas `daySelect`. « Aujourd'hui » mène à aujourd'hui.
- [x] CA-8 : `rangeChange` est émis une fois à l'affichage, même avec `events` indéfini, puis une fois par changement des jours à charger ; jamais pour de nouveaux `events` ou `loading`. Une `date` écrite par l'application émet `rangeChange` si le mois change, jamais `dateChange`.
- [x] CA-9 (ordre de Tab : N) : touches de la section 5.4 ; chaque flèche émet `dateChange` une fois, sans `daySelect`, et le focus suit même quand le mois change ; Tab et Maj + Tab suivent l'ordre jour, ses événements, « + n », sortie, barre commencée plus tôt comprise.
- [x] CA-10 (axe : N, en clair, sombre et Relief) : noms de la section 5.4, « aujourd'hui » marqué, titre dans une zone annoncée, aucune violation axe.
- [x] CA-11 : `undefined` ou `loading` : squelette des événements, grille et focus gardés ; `null` ou `[]` : grille navigable ; `stale` : événements gardés, `aria-busy`.
- [x] CA-12 (N) : dans un conteneur étroit d'une page large, dans une page à 200 %, et avec le texte seul à 200 % : points, aucun défilement horizontal, chaque jour activable et son nom donne le total.
- [x] CA-13 : avec 500 puis 5 000 événements dans l'année, puis 500 le même jour, la borne de la section 7 tient.
- [x] CA-14 (N) : en mouvement réduit, changer de mois ne déplace rien (un fondu de 200 ms, n° 43, 2026-12-31) ; sans la réduction, il y a un glissement.
- [x] CA-15 : chaque cas de la section 6.
- [x] CA-16 (N) : mêmes données sous UTC, Pacific/Kiritimati, America/Los_Angeles et America/Santiago (mois du changement d'heure) : mêmes jours, mêmes barres, mêmes noms.
- [x] CA-17 : le contenu `[lcCalendarActions]` est dans l'en-tête, atteignable au clavier ; `[header]="false"` ne garde que la grille, et écrire `date` y change de mois.
- [x] CA-18 : `currentId` marque l'événement ouvert dans toutes ses barres, à l'œil et pour le lecteur d'écran.
- [x] CA-19 : `themeColor`, `appearance`, `marker` et `icon` se lisent sur la barre et sur le point ; les défauts sont `primary`, `soft`, `circle`, sans icône.

**Titre écrit une seule fois** (demande de l'utilisateur, 2026-12-28 : « il y a un problème de répétabilité de l'information ») : l'en-tête n'écrit que ce que la vue ne montre pas déjà. Mois : le mois et l'année ; mois qui se suivent : l'année, le nom du mois est collé en haut de sa grille ; semaine : le ou les mois ; jour : la date, ou le mois quand la bande des sept jours est là. Le bouton de niveau est une flèche, son nom accessible dit où elle mène ; l'annonce au lecteur d'écran garde la période entière.

**Livraison 2**
- [x] CA-20 : `view` change la vue dans tous les sens, garde `date` ; `rangeChange` donne lundi à dimanche ou le seul jour, une fois par changement ; `viewChange` n'est émis que par un geste dans le composant.
- [x] CA-21 : un événement à heure est dans la colonne de son jour, à la hauteur de ses heures (N) ; de 22:00 à 02:00, deux blocs marqués ; fin à 00:00, un seul ; un instant a un bloc ; sans heure ou de 24 heures et plus, dans la bande.
- [x] CA-22 : deux blocs ne se recouvrent jamais (N), y compris 09:00–09:15 et 09:15–09:30 ; deux qui se suivent sans autre chevauchement gardent toute la largeur ; A avec B, B avec C : deux colonnes ; vingt à la même heure gardent chacun 24 px (N).
- [x] CA-23 : la bande suit `maxPerDay`, son « + n » est exact par jour et émet `daySelect` une fois, avec tous les événements du jour dans l'ordre du mois.
- [x] CA-24 : l'heure actuelle est à sa place, avance sans action, remplace le libellé qu'elle couvre, manque si aujourd'hui n'est pas affiché ; à minuit, aujourd'hui change ; aucun minuteur au mois, hors d'aujourd'hui ou après destruction.
- [x] CA-25 (N) : `dayStart` en haut à l'ouverture et à chaque période, `date` visible de côté ; quand des événements arrivent et reculent la fin montrée, l'heure en haut reste la même ; en-têtes, bande et marge restent visibles pendant le défilement.
- [x] CA-26 (ordre de Tab et défilement : N) : clavier de la section 5.5 ; un événement focalisé a son début visible, hors de ce qui est collé.
- [x] CA-27 : titres (même mois, deux mois, deux années), noms de précédent et suivant, « Aujourd'hui », bouton de niveau à la semaine et au jour ; l'en-tête d'un jour ouvre ce jour sans émettre `daySelect`.
- [x] CA-28 (N) : axe dans les quatre thèmes ; à 360 px et à 200 %, les colonnes gardent leur largeur minimale, seul le défileur défile de côté, la bande garde ses barres, la zone des heures sa hauteur minimale ; en couleurs forcées, blocs, lignes et heure actuelle visibles ; en mouvement réduit, aucune animation.
- [x] CA-29 : gabarit avec `place: 'block'`, `currentId`, apparence, contenu par défaut d'un bloc court et long, squelette, `stale` et `aria-busy`.
- [x] CA-30 : `dayStart` et `dayEnd` non entiers, hors bornes, égaux ou inversés : 8 et 19, avec avertissement ; la fin montrée suit le dernier événement jusqu'à 21 h ; un jour de changement d'heure garde 24 heures ; semaines aux bornes 1000 et 9999.
- [x] CA-31 : avec 5 000 événements dans l'année, seuls ceux de la période sont rendus.
- [x] CA-32 : le focus va où la section 5.5 le dit à chaque changement de vue et quand un événement disparaît ; il n'est jamais volé.
- [x] CA-33 : week-end sans événement à heure plus étroit que la semaine (N), sans descendre sous la largeur minimale d'une colonne.
- [x] CA-34 : tous les critères de L1 restent verts.

**Livraison 3**
- [ ] CA-35 : sans `continuous`, ou sur un calendrier large, la vue mois ne change pas ; passer 40 rem dans les deux sens garde `date`.
- [x] CA-36 (N) : défiler de 24 mois dans chaque sens : chaque jour une fois et une seule, aucun manquant ; une case repère ne bouge pas quand des mois se dessinent ; douze mois au plus dans le document.
- [x] CA-37 (N) : à l'arrêt d'un défilement au doigt ou à la molette, `date` est le 1er du mois lu, ou aujourd'hui, émis une fois et sans nouveau défilement ; rien tant que le doigt est posé, si le jour choisi est visible, ou si le défilement vient du clavier ou d'un script. Même résultat sans `scrollend`.
- [ ] CA-38 : `shownMonthChange` à l'ouverture puis à chaque mois lu, avec ou sans en-tête ; `rangeChange` couvre toujours les jours visibles et compte moins d'émissions que de mois traversés.
- [x] CA-39 (N) : `date` écrite, « Aujourd'hui », boutons et flèches amènent le jour à l'écran, y compris au-delà de cinq ans et aux années 1000 et 9999.
- [x] CA-40 : points, barres sans texte, titres, « + n » exact ; une barre d'un mois sur l'autre est coupée au bord et reprend ; aucune marque n'est focalisable ni lue ; toucher une case émet `daySelect`.
- [x] CA-41 (N) : changer de densité ou de taille garde le jour choisi à l'écran ; six rangées de points tiennent dans la hauteur, 44 px au moins chacune.
- [x] CA-42 (N, toucher émulé) : glisser la grille d'heures passe au jour voisin, la bande à la semaine voisine, une fois par geste, dans le bon sens ; un geste trop court revient ; l'heure en haut est gardée ; la page atteinte n'est pas recréée ; une rotation ne change pas `date`.
- [x] CA-43 : bande des sept jours : repères, noms, clavier ; seulement sur un calendrier étroit, en vue jour.
- [ ] CA-44 (N) : un seul jour atteignable au clavier dans toute la suite ; focus gardé quand le mois se dessine, se recentre ou que la page change ; une seule annonce, à l'arrêt.
- [ ] CA-45 (N) : axe dans les quatre thèmes ; à 320 px, texte à 200 % et fenêtre de 500 px de haut : aucun défilement horizontal de la page, un jour entier toujours atteignable, pas d'accrochage qui empêche de voir le bas d'un mois ; couleurs forcées ; mouvement réduit sans animation.
- [x] CA-46 : avec 5 000 événements dans l'année, le nombre de marques ne dépasse pas cases dessinées × 6.
- [ ] CA-47 : squelette et `stale` quand les mois se suivent ; le défilement et le focus restent en place.
- [ ] CA-48 : tous les critères de L1 et L2 restent verts, sauf ceux de la vue jour étroite, adaptés à la bande.

**Livraison 4**
- [x] CA-49 (N) : avec `zoomable`, un cran de molette change d'un niveau et un seul ; une suite d'événements sans pause de 150 ms (inertie, pincement du pavé) aussi ; sans `zoomable`, rien ne change.
- [x] CA-50 (N) : zoom avant vers le jour sous le pointeur ; de côté, période voisine ; `views` sans `'week'` mène du mois au jour et retour.
- [x] CA-51 (N) : un geste parti hors du calendrier, ou là où la page ou la grille d'heures peut défiler, fait défiler et ne change rien ; Ctrl + molette sur le calendrier est retenu.
- [x] CA-52 (N, toucher émulé) : un pincement à deux doigts change d'un niveau au-delà de 1,25, au relâchement, sans agrandir la page.
- [x] CA-53 : au mois, Entrée et Espace sur un jour émettent `daySelect`, comme un clic ; le bouton de niveau remonte au premier niveau permis et manque quand il n'y en a pas.
- [x] CA-54 (N) : en mouvement réduit, le zoom ne déplace rien (un fondu de 200 ms, n° 43, 2026-12-31) ; sinon, il n'anime que `transform`, `translate` et `opacity`, et rien de l'ancienne vue ne reste.

**Livraison 5**
- [x] CA-55 (N) : avec `creatable`, tirer à la souris sur un vide émet `createRequest` une fois (jours au mois, heures au quart, 30 min au moins à la semaine), sans `daySelect` ; sans `creatable`, rien.
- [x] CA-56 : appui long de 500 ms au doigt : `createRequest` au relâchement ; relâché avant, déplacé ou interrompu : rien.
- [x] CA-57 (N) : avec `movable`, tirer un événement émet `eventMove` avec le nouveau début et la nouvelle fin, sans `eventSelect` ; il revient à sa place sans changement de `events` ; `movable: false` et un doigt ne déplacent rien.
- [x] CA-58 : Échap et `pointercancel` annulent sans rien émettre ; la destruction ne laisse ni écouteur ni minuteur.
- [x] CA-60 (N, 2026-12-31) : à la souris, l'événement tiré se soulève et suit la main, un tracé en tirets montre la place proposée ; lâché, il s'y pose, ou revient en glissant si `events` ne change pas. Mouvement réduit : rien ne suit la main, l'événement se montre à la place proposée.
- [x] CA-61 (N, 2026-12-31) : dans la période affichée, un événement déplacé par l'application (« Annuler ») glisse vers sa place, un événement retiré s'efface sur place, un événement remis y revient, les voisins glissent ; plusieurs arrivées à la fois : un fondu. Il ne reste aucune copie.
- [x] CA-62 (N, 2026-12-31) : au téléphone (360, 375, 390, 393, 412 et 430 px), en animations normales et en mouvement réduit, avec une légende dans l'en-tête et une page qui donne sa hauteur après coup, les numéros de la première semaine se voient dès l'ouverture ; l'ancien titre part sans agrandir l'en-tête. Vrai aussi quand les événements et la légende arrivent après 0, 60 ou 400 ms (trois ouvertures par cas).
- [x] CA-63 (N, 2026-12-31) : aux mêmes largeurs, l'année, « Aujourd'hui » et la légende ne se recouvrent pas ; ce qui ne tient pas passe à la ligne.
- [x] CA-64 (N, 2026-12-31) : le numéro d'aujourd'hui se lit (4,5 au moins) quand il tombe hors du mois affiché, dans les quatre thèmes d'essai.
- [x] CA-65 (N, 2026-12-31) : à 360, 390, 393 et 430 px, à la semaine et au jour, le bouton de retour au niveau du dessus fait 44 px au moins, rien ne le recouvre, et il remonte d'un niveau.

## 11. Livraisons
Chacune sert seule, sans casser la précédente.
- [x] **L1, le mois** : plusieurs jours, « + n », gabarit, choix d'un jour, navigation, points sur calendrier étroit.
- [ ] **L2, semaine et jour** : heures, bande toute la journée, ligne de l'heure, chevauchements.
- [ ] **L3, téléphone** : mois qui se suivent (points, barres, titres), bande des sept jours, glissement de côté.
- [x] **L4, zoom** : molette et pincement.
- [x] **L5, créer et déplacer**.

Tâches de L1, une à la fois :
- [x] T1 : dates partagées, `forms` corrigé (CA-16 pour partie)
- [x] T2 : `month-layout.ts` (CA-3, 13, 15)
- [x] T3 : point d'entrée, composant, clavier, noms, libellés (CA-1, 2, 4 à 11, 15, 17 à 19)
- [x] T4 : étroit, jetons, mouvement, thèmes, stories, fiche, `CLAUDE.md`, `README.md`, `CATALOGUE.md` (CA-2, 10, 12, 14, 16)

Tâches de L2 :
- [ ] T5 : `hours-layout.ts` (CA-21, 22, 30) et vue mois extraite sans changement de comportement (CA-34)
- [ ] T6 : grille d'heures, bande, heure actuelle, clavier, en-tête, libellés, stories (CA-20 à 27, 29 à 32)
- [ ] T7 : étroit, thèmes, couleurs forcées, fiche, catalogue (CA-28, 33)

Tâches de L3 :
- [ ] T8 : `months-view`, densités, défilement (CA-35 à 41, 44, 46, 47)
- [ ] T9 : `pager`, bande des sept jours (CA-42 à 44)
- [ ] T10 : thèmes, étroit, documents (CA-45, 48)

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
| 2026-12-27 | `architect`, `ui-ux-designer` | livraison 2 | à revoir, corrigé | un seul défileur, heure en haut gardée, chevauchements jugés sur 45 minutes, 24 px par bloc, destinations du focus, libellés par vue, repères ; écartés : trait de l'heure au-dessus des blocs (la maquette le passe dessous), retrait des flèches de côté à la vue jour (elles sont dans la maquette) |
| 2026-12-27 | `code-reviewer`, `qa-engineer`, `ui-ux-designer` | livraison 1 | approuvé, GO, conforme | trois tours ; corrigés : rangées mesurées sur l'ancien mois, traits discontinus, points écrasés ou hors de la case, contrastes, focus perdu, couleurs forcées ; preuves : `event-calendar.acceptance.spec.ts` et `tools/qa/event-calendar-browser.mjs` |
| 2026-12-27 | `architect`, `ui-ux-designer` | livraison 3 | à revoir, corrigé | hauteur par défaut au lieu d'un mode qui oscille, pas de défilement quand la date vient du défilement, arrêt sans `scrollend`, clavier et lecteur d'écran qui ne choisissent rien, pages suivies par leur date, `density` en simple entrée |

**Écarts constatés à l'implémentation (livraison 1)**
- Calendrier étroit : seuil à 40 rem de large ; au plus trois traits (les trois premières rangées) et trois points par case, puis « + ».
- Mouvement : le changement de mois prend la durée `move` et la courbe `stack` du kit, sans jeton propre ; la phrase de la section 5.1 sur les valeurs de `calendar.*` ne vaut plus pour lui.
- Libellés « Mois précédent », « Mois suivant » et « Aujourd'hui » : ceux du calendrier de saisie, sans clé nouvelle.

**Écarts constatés à l'implémentation (livraison 5)**
- Après un appui long, on ne tire pas pour étendre la plage (au doigt, glisser fait défiler) : une heure, ou le jour.
- Pas de création dans la bande « toute la journée » à la semaine ; pas de défilement automatique au bord de la grille pendant qu'on tire (la molette y défile).
- Un double clic émet aussi `daySelect` à chaque clic au mois.
- `lcLongPress` n'est pas repris : il ne vaut que pour un bouton du kit.
- Non vérifié : écran tactile réel (le toucher est émulé), Safari.

**Écarts constatés à l'implémentation (livraison 4)**
- Mouvement : la nouvelle vue se découvre depuis le jour visé (en ressortant : fondu) ; l'ancienne n'est pas recopiée ni écartée comme dans la maquette.
- La grille d'heures défile à la molette (dans la maquette, non) : à la semaine et au jour, la molette ne change de niveau qu'en haut ou en bas de la grille, ou hors d'elle ; Ctrl + molette et pincement, partout.
- Non vérifié : pavé tactile et écran tactile réels, Safari (pincement du pavé retenu, pas lu).

**Écarts constatés à l'implémentation (livraison 3)**
- Densités : points, barres et titres sont faits ; la hauteur des rangées change d'un coup, sans glisser (à faire).
- Squelette quand les mois se suivent : à faire (CA-47) ; `aria-busy` seulement.
- Mois qui se suivent : la couleur et la forme d'une barre ou d'un titre suivent l'événement, pas son icône ; le gabarit n'y est pas appelé.
- Le défilement du code coupe l'accrochage jusqu'au geste suivant : sinon Chromium se recale sur le mois d'avant.
- Sur un calendrier étroit en continu, le titre de l'en-tête prend sa ligne : sa longueur changeait la hauteur des mois pendant le défilement.
- `rangeChange` au démarrage : la grille du mois, puis la plage de la suite quand la largeur est mesurée.
- Jour étroit : `rangeChange` couvre la veille et le lendemain, sinon les pages voisines arriveraient vides sous le doigt (CA-8 et CA-20 : « le seul jour » vaut sur un calendrier large).
- Jour étroit : précédent, suivant, « Aujourd'hui » et le clavier font entrer la nouvelle page, sans faire sortir l'ancienne. Un coup de doigt court mais vif tourne la page (élan du navigateur).
- Non vérifié : écran tactile réel (toucher émulé), élan et accrochage sur Safari, lecteurs d'écran ; CA-35, CA-38, CA-44, CA-45 et CA-48 non cochés (CA-48 : CA-22 de L2 reste non coché).

**Écarts constatés à l'implémentation (livraison 2)**
- Nom d'un bloc : il commence par ce que le bloc écrit, dans le même ordre (WCAG 2.5.3, axe `label-content-name-mismatch`). Avec les heures écrites (plus d'une heure) : titre, heures, description, date ; sinon : titre, description, heures, date. La section 5.5 dit « titre, description, heures, date » dans les deux cas, ce qui est faux pour le premier.
- Au doigt, seules les rangées de la bande et les heures passent à 44 px ; les rangées du mois gardent 24 px.
- La grille d'heures désactive les transitions sur son contenu : en mouvement réduit, la règle de base du kit (0,01 ms sur tout élément) rendait l'ancienne hauteur d'une heure à la mesure.
- Non vérifié : écran tactile réel, Safari (sous-grille et éléments collés), lecteurs d'écran.
- CA-22 non coché (2026-12-28) : à 1280 px, les vingt blocs font 24 px sans se recouvrir et le lundi chargé 480 px, mais le contrôle navigateur exige aussi que la grille défile de côté ; or tout tient (défileur de 1248 px sans débordement). L'attente du contrôle est à corriger par `qa-engineer` (défilement exigé à 360 px seulement).

**2026-12-31, zoom refait** (page d'essai acceptée, `docs/mouvement-2026-12-31/`) : l'ouverture en `clip-path` est remplacée par un vrai trajet (`view-zoom.ts`). Écarts avec l'essai : au téléphone, un point du mois ne devient pas le bloc de l'événement, qui apparaît en fondu ; les coins d'un aplat très agrandi sont un peu étirés pendant le premier dixième de seconde.

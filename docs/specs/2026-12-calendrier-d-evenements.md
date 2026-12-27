# Spec : calendrier d'événements (`lc-event-calendar`)

- **Statut** : En revue (cadrage et API ; aucun code avant l'accord du pilote sur l'API)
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
- **Maquette de référence** : celle de l'application consommatrice, validée par l'utilisateur, **pas encore lue ici** au moment d'écrire. Tout ce qui en dépend porte la marque **[maquette]**.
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
- **Déplacé au point d'entrée principal**, consommateurs corrigés dans la même passe, sans alias :
  - de `forms/src/date-input/date-math.ts` : `addDays`, `addMonths`, `isValidIsoDate`, publiées `lcAddDays`, `lcAddMonths`, `lcIsValidIsoDate`. Elles calculent en UTC, pour qu'un jour sauté par un fuseau ne double rien. `monthGrid` reste dans `forms` : elle ne donne pas les jours voisins.
  - de `charts/src/types.ts` : `LcColorSlot` (`1` à `8`), que `charts` reprend du principal. `LcTimelineColorSlot` disparaît au profit de `LcColorSlot | 'neutral'`.
  - de `data` : `LcTimelineMarker` devient `LcMarker` (`'circle' | 'square' | 'diamond'`).
- **Placement en fonctions pures**, sans Angular ni DOM : `month-layout.ts` (L1), `hours-layout.ts` (L2). Les événements hors période sont écartés avant le placement.
- **Noms à part du calendrier de saisie**, qui occupe déjà `lc-calendar` : classes `lc-event-calendar__*`, jetons `--lc-event-calendar-*` ; ceux du mouvement reprennent les valeurs de `calendar.*`.
- **Libellés** par `LC_LABELS`, français et anglais : précédent, suivant, « + n », nombre d'événements, « toute la journée ».
- **Regarder n'est pas choisir** **[maquette]** : `date` est le jour choisi. Au mois et à la semaine, boutons, flèches et défilement ne changent que la période affichée (`rangeChange`). Choisir un jour, ou « Aujourd'hui », change `date` ; choisir un jour voisin affiche aussi son mois. En vue jour, le jour affiché est le jour choisi : précédent et suivant changent `date`. Changer de vue garde la période autour de `date` si elle est visible, sinon autour du premier jour visible ; seul le passage à la vue jour change alors `date`.
- **Limite** : quand l'application écrit un autre jour dans `date`, sa période s'affiche ; réécrire la même valeur ne fait rien (un signal ne le voit pas). Une entrée de période s'ajouterait plus tard sans casse.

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
  /** Couleur du thème ; `neutral` par défaut. */
  readonly colorSlot?: LcColorSlot | 'neutral';
  /** Forme devant le titre et forme du point, pour ne pas dépendre de la couleur seule. */
  readonly marker?: LcMarker;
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
| `maxPerDay` | `number`, 3 : rangées d'événements par case, « + n » en plus **[maquette]** |

| Sortie | Contenu |
|---|---|
| `dateChange` | le jour choisi a changé dans le composant |
| `daySelect` | `{ date, events, origin }` à **chaque** activation d'un jour ou de son « + n », même déjà choisi : c'est là que l'application ouvre sa feuille ou son volet |
| `eventSelect` | `{ event, origin }` ; `origin` : l'élément à l'écran, pour y ancrer un panneau |
| `rangeChange` | `LcCalendarRange` à charger, qui couvre au moins les jours visibles ; émis à l'affichage, même sans données, puis à chaque changement |

**Livraisons suivantes** (la forme peut encore bouger avec la maquette, sans toucher à la livraison 1)

| | Nom | Forme |
|---|---|---|
| L2 | `view` (`model`) | `'month' \| 'week' \| 'day'`, `'month'` |
| L3 | `density` (`model`) | `'dots' \| 'bars' \| 'titles'` : mois qui se suivent sur un calendrier étroit **[maquette]** |
| L4 | `creatable`, `movable` | `boolean`, `false` |
| L4 | `createRequest` | `{ start, end?, origin }` : jour ou plage tirée ; rien n'est créé par le composant |
| L4 | `eventMove` | `{ event, start, end? }` : durée gardée ; l'événement revient à sa place si l'application ne change pas `events` |
| L5 | `zoomable` | `boolean`, `false` : mois, semaine, jour ; au téléphone, d'abord les densités du mois **[maquette]** |

- **Gabarit** `ng-template[lcCalendarEvent]`, facultatif : `$implicit` (l'événement), `place` (`'bar' | 'block'` ; seul `'bar'` est donné en L1), `continuesBefore`, `continuesAfter`. Le composant garde le bouton, son nom, son focus et sa place ; le gabarit ne contient rien d'interactif.
- **Emplacement** `[lcCalendarActions]` : fin de l'en-tête (boutons, choix de la vue).
- **En-tête intégré** : précédent, « Aujourd'hui », suivant, titre **[maquette]**.
- **Hauteur** : l'hôte remplit la hauteur qu'on lui donne ; sans hauteur, un seul mois, à la hauteur du contenu. Les mois ne se suivent (L3) que si l'hôte a une hauteur, donc L3 ne change pas un écran déjà livré. La grille d'heures (L2) a une hauteur par défaut, réglable par jeton.
- **Repères pour les tests** (pas un contrat de style) : jour `[role=gridcell][data-date]` ; événement `button.lc-event-calendar__event[data-event-id]` avec `data-continues-before` et `data-continues-after` ; `button.lc-event-calendar__more`.

**Ce que l'application doit fournir** (écrit dans la documentation du composant) :
- la liste du jour choisi (volet ou feuille), seul accès aux événements en points et derrière « + n » ;
- la catégorie en mots dans cette liste ou une légende, et un `marker` si la couleur a un sens ;
- avec `creatable`, un bouton « Ajouter » ; avec `movable`, un changement de date dans le détail ; avec `density` ou `zoomable`, un contrôle visible. Aucun geste sans équivalent (WCAG 2.5.1 et 2.5.7).

### 5.4 Interface
Direction : la maquette validée **[maquette]**. Acquis :
- **Mois** : semaines du lundi au dimanche ; jours voisins atténués, avec leurs événements, et activables.
- **Barres** : une par semaine traversée, coupée net du côté où elle continue. Une seule rangée par semaine. Ordre : plusieurs jours d'abord (début, puis le plus long), puis heure, titre, ordre d'entrée. Une barre sans rangée libre est cachée sur toute la semaine et compte dans le « + n » de chacun de ses jours.
- **Textes longs** : coupés (`lcTruncateGroup`, ADR 0016) ; le titre entier est dans le nom accessible et dans le détail de l'application.
- **Couleur** : forme devant le titre quand `marker` existe ; points à 3:1 de contraste.
- **Calendrier étroit** : décidé par la largeur du composant, en `rem`, pour que le texte agrandi compte aussi. Points (trois, puis une marque « + » **[maquette]**) ; la case entière est la cible, 44 px de haut au moins ; les boutons d'événement et « + n » y sont retirés du focus et du lecteur d'écran ; un focus qui s'y trouvait revient au jour.
- **Cibles sur calendrier large** : barres et « + n » de 24 px au moins. Écart écrit aux 44 px du `DESIGN.md` : à 44 px, une case de trois événements dépasserait 130 px.
- **Aujourd'hui** : pas le point de `lc-date-input`, qui se confondrait avec un événement **[maquette]**.
- **Mouvement** : glissement selon le sens et lignes en cascade ; choisir un jour n'anime pas la grille ; rien en mouvement réduit.
- **Chargement** : l'en-tête et la grille restent, un squelette remplace les seuls événements (`lcDataState`) ; le focus n'est jamais perdu. Sans événement, la grille reste, sans message : écart voulu à la règle 1 de l'ADR 0012, le calendrier vide se lit et sert à créer.

**Clavier et lecteur d'écran**
- `role="grid"`, un seul jour dans l'ordre de tabulation, le jour actif, distinct du jour choisi. Il est toujours dans le mois affiché : même quantième au changement de mois, ramené au dernier jour (31 janvier donne 28 février). Flèches, Début, Fin, Page préc., Page suiv. (Maj : une année), comme `lc-date-input` ; sortir du mois affiche le mois voisin. Entrée ou Espace choisit. Sur un jour, Alt, Ctrl et Cmd restent au navigateur.
- **Un événement sur plusieurs jours est un bouton dans chaque case qu'il couvre** : le premier de la semaine porte la barre visible, les suivants sont masqués à l'œil, de même nom, restent focalisables, et leur focus se dessine sur la barre. L'ordre de lecture et de tabulation est donc celui du document.
- Tab passe du jour actif à ses événements, puis à « + n », puis sort. Les événements des autres jours sont hors tabulation.
- Nom d'un jour : date complète, nombre total d'événements (aucun nombre pendant le chargement) ; `aria-selected`, `aria-current="date"`. Nom d'un événement : titre, description, dates ou heures. Nom de « + n » : nombre et date.
- Titre de la période annoncé à chaque changement.

**Règles déjà connues pour la suite**
- L2 : bande « toute la journée » fixe en haut, de hauteur plafonnée ; chevauchements côte à côte puis « + n », une seule colonne si c'est étroit **[maquette]** ; ligne de l'heure.
- L3 : bande des sept jours au-dessus du jour ; `touch-action: pan-y pinch-zoom` pour garder le zoom de la page ; aucun glissement démarré au bord de l'écran, réservé au retour d'iOS.
- L4 : souris, double clic ou tirer ; doigt, double appui, ou appui long puis tirer. Le jour retenu est celui du premier appui. Rien n'est émis avant le relâchement ; Échap ou un geste interrompu annule. Clavier : Alt + flèches ouvre un aperçu annoncé, puis les flèches seules ; Entrée valide, Échap annule. L'événement d'origine garde le focus, un double suit. Le premier appui d'un double appui émet déjà `daySelect` : avec `creatable`, L4 pourra le différer, sinon une feuille ouverte avalerait le second. Le jour visé se calcule sur la grille, pas sur le bouton touché.
- L5 : molette **[maquette]** ; le zoom tactile de la page est retenu sur la grille seulement, d'où `zoomable` éteint par défaut. Pincement au pavé tactile de Safari : à vérifier.

## 6. Cas limites
- Ignorés avec avertissement en développement, les autres s'affichent : `end` avant `start`, date impossible, « T24:00 », secondes, « Z » ou décalage, formes mêlées, `id` en double (le second).
- Fin à 00:00 : le jour suivant n'est pas occupé.
- `date` invalide : mois d'aujourd'hui, avertissement, aucun `dateChange`.
- Années 1000 à 9999 : précédent et suivant désactivés au bout (le focus passe alors au jour actif), cases hors plage vides et inactives.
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
- [ ] CA-4 : à `maxPerDay` événements, pas de « + n » ; au-delà, n est le nombre exact d'événements non montrés ce jour-là. L'activer émet `daySelect` une fois, avec tous les événements du jour dans l'ordre affiché, et `date` prend ce jour.
- [ ] CA-5 : le gabarit reçoit l'événement, `place` et les deux marques de continuité justes sur chaque barre. Sans gabarit : heure de début puis titre, ou titre seul pour une journée entière.
- [ ] CA-6 : au clic, à Entrée et à Espace, activer un événement émet `eventSelect` une fois, sans `daySelect` ni `dateChange`. Activer un jour émet `daySelect` une fois, et `dateChange` seulement si le jour change. Choisir un jour voisin affiche son mois, le focus suit.
- [ ] CA-7 : précédent et suivant changent le titre et émettent `rangeChange`, sans toucher `date` ; le jour actif reste dans le mois affiché (31 janvier donne 28 février 2027). « Aujourd'hui » choisit aujourd'hui et l'affiche.
- [ ] CA-8 : `rangeChange` est émis une fois à l'affichage, même avec `events` indéfini, puis une fois par changement des jours à charger ; jamais pour de nouveaux `events` ou `loading`. Une `date` écrite par l'application émet `rangeChange` si le mois change, jamais `dateChange`.
- [ ] CA-9 (ordre de Tab : N) : touches de la section 5.4, le focus suit le jour même quand le mois change ; Tab et Maj + Tab suivent l'ordre jour, ses événements, « + n », sortie, barre commencée plus tôt comprise.
- [ ] CA-10 (axe : N, en clair, sombre et Relief) : noms de la section 5.4, « aujourd'hui » marqué, titre dans une zone annoncée, aucune violation axe.
- [ ] CA-11 : `undefined` ou `loading` : squelette des événements, grille et focus gardés ; `null` ou `[]` : grille navigable ; `stale` : événements gardés, `aria-busy`.
- [ ] CA-12 (N) : dans un conteneur étroit d'une page large, dans une page à 200 %, et avec le texte seul à 200 % : points, aucun défilement horizontal, chaque jour activable et son nom donne le total.
- [ ] CA-13 : avec 500 puis 5 000 événements dans l'année, puis 500 le même jour, la borne de la section 7 tient.
- [ ] CA-14 (N) : en mouvement réduit, changer de mois ne lance aucune animation ; sans la réduction, il y en a une.
- [ ] CA-15 : chaque cas de la section 6.
- [ ] CA-16 (N) : mêmes données sous UTC, Pacific/Kiritimati, America/Los_Angeles et America/Santiago (mois du changement d'heure) : mêmes jours, mêmes barres, mêmes noms.
- [ ] CA-17 : le contenu `[lcCalendarActions]` est dans l'en-tête, atteignable au clavier.

Les critères des livraisons 2 à 5 s'écrivent avant chacune d'elles, maquette lue.

## 11. Livraisons
Chacune sert seule, sans casser la précédente.
- [ ] **L1, le mois** : plusieurs jours, « + n », gabarit, choix d'un jour, navigation, points sur calendrier étroit.
- [ ] **L2, semaine et jour** : heures, bande toute la journée, ligne de l'heure, chevauchements.
- [ ] **L3, téléphone** : mois qui se suivent (points, barres, titres), bande des sept jours, glissement de côté.
- [ ] **L4, créer et déplacer**.
- [ ] **L5, zoom** : molette et pincement.

Tâches de L1, une à la fois :
- [ ] T1 : dates et types partagés, `forms`, `charts` et `data` corrigés (CA-16 pour partie)
- [ ] T2 : `month-layout.ts` (CA-3, 13, 15)
- [ ] T3 : point d'entrée, composant, clavier, noms, libellés (CA-1, 2, 4 à 11, 15, 17)
- [ ] T4 : étroit, jetons, mouvement, thèmes, stories, fiche, `CLAUDE.md`, `README.md`, `CATALOGUE.md` (CA-2, 10, 12, 14, 16)

## 12. Risques et questions ouvertes
- La maquette prime sur tout point **[maquette]** ; la spec est corrigée avant le code.
- Safari, iPhone réel et lecteurs d'écran ne sont pas essayables ici : à porter dans `2026-12-reste-a-faire-du-kit.md`.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-27 | `cadreur` | spec | écarts, corrigés | `daySelect`, accès aux événements en étroit, critères précisés ; en-tête réglable, réglages d'heures et `locked` retirés |
| 2026-12-27 | `architect` | conception | à revoir, corrigé | conflit de nom `LcColorSlot`, `colorSlot`, `ariaLabel`, `now` et méthodes retirés, fonctions déplacées réduites, hauteur |
| 2026-12-27 | `ui-ux-designer` | conception | non conforme, corrigé | un bouton par case couverte, grille gardée au chargement, équivalents des gestes, cibles, textes longs |
| 2026-12-27 | `qa-engineer` | plan de test | critères réécrits | repères du DOM, cas limites, plancher mesuré ; `now` écarté : les tests règlent l'horloge |
| 2026-12-27 | `cadreur`, `architect`, `ui-ux-designer` | second tour | aligné, solide, conforme pour L1 | précisions ajoutées : jour voisin, jour actif, semaine, hauteur, points hors lecteur d'écran, double appui. Aucun désaccord restant |

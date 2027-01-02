# Animations du ui-kit : suite

Branche `claude/mouvement` (partie de `d4ff7d6`), un commit poussé par point. Référence : `essai.html` (colonne « Après »), `point.md`.

## Appui, réglages en touches, places qui s'ouvrent (2027-01-02)
**ui-kit prêt pour main : 2494fca** (après `fa929ae`, catalogue régénéré par la conversation principale). Suite longue jouée par elle, cinq suites en échec :
- **drawer** : un vrai défaut, corrigé : en feuille, le pied d'un dialogue n'avait plus le fond de la feuille. La marge d'une confirmation est bien de 16 px : plus de trait sur les côtés, demande de l'utilisateur.
- **page-header** : pas un défaut. Le bouton dit « Mes demandes » et y mène, la page d'où l'on vient (audit n° 14, [proposé] : l'utilisateur n'a pas encore jugé au doigt) ; l'essai attendait le parent.
- **relief-controls** : le relief au repos d'une tuile d'icône est sur sa couche (M13). **multiselect** : l'essai vise la recherche. **motion** : bouton « Rejouer » ajouté.
- `page-header` rejouée : 85 sur 85. Les quatre autres demandent Storybook : leurs points précis sont vérifiés à part, sauf la story de `lcUnfold` ; à rejouer par la conversation principale.

**À l'écran**
- M1, M2, M13 : tout ce qui se touche répond aussitôt, à sa forme (100 ms, puis 250 ms au relâchement) ; plus de rectangle du navigateur. L'agenda répond aussi.
- Réglages en touches, version A (D1239) : la ligne choisie s'enfonce et tient jusqu'à l'arrivée de sa page, l'ancienne remonte ; rien ne glisse.
- M6, M7, M8 : ce qui apparaît pousse la suite en douceur : 150 ms pour un champ ou un message, 250 ms pour une liste dépliée, 100 ms pour se refermer.

**Syndeo change** (sous `frontend/projects/`, lignes lues sur `claude/audit-animations`)
- **Important** : le rectangle gris du navigateur n'existe plus. Un lien ou un bouton dessiné par l'application, avec une classe à elle, ne répond plus tant qu'il n'a pas `lcPress` :
  - cartes (`.app-plate`, `shell/src/theme/coque.css:215`) : `lcPress`, et retirer leur `box-shadow` ; l'ombre et le trait viennent du kit. `::before` et `::after` de la carte sont pris ;
  - lignes dans une carte (`tickets/src/staff/dashboard-page.component.html:35`, demandes en cours du copropriétaire, logo) : `lcPress="row"`.
- Réglages : `shell/src/app/settings-nav.component.ts` devient `<lc-nav-list variant="grouped" [opensPage]="!compact()">`, un `lc-nav-group` par groupe, `a[lcNavItem]` par sujet avec `icon` et `[value]`. Garder `[replaceUrl]="compact()"` et le `<nav aria-label>`. Ses lignes ne comptent pas comme des rubriques.
- « À compléter » et « 4 copropriétés » (`deadlines/src/staff/todo-page.component.html:48-60` et `:132`) : `lcPress` sur le bouton, qui reste enfoncé tant que `aria-expanded="true"` ; `lcUnfold="group"` sur la liste. D'un repli à l'autre, l'échange reste immédiat si la même liste reste affichée.
- Champs et lignes ajoutés (`announcements/.../announcement-panel.component.html:46-53` et `:94`, `tickets/src/staff/hours-tab.component.html:11`) : `lcUnfold` sur le bloc du `@if` ou du `@for`. Jamais avec `lcReveal` sur le même élément. Dans une grille, l'écart (`gap`) est pris d'un coup : préférer une colonne `flex`.
- Erreurs de champ et `lc-alert live` : rien à écrire.
- `.lc-field-stack` est maintenant une colonne `flex`, plus une grille : rien à faire, sauf si un écran y pose `grid-column`.

**Contrôles** : 4 156 essais unitaires, 244 contrôles statiques, suite navigateur des pages 296 sur 296 (jouée juste avant le dernier retrait, la sortie de l'alerte) ; essais à part dans Chromium, thèmes en relief et du kit, clair et sombre, couleurs forcées. Ouvrir une liste coûte au plus 2 ms de mise en page par image, processeur ralenti six fois.
**Relecture** : un agent neuf, 3 bloquants et 4 points plus légers, tous corrigés ; les corrections ont été vérifiées par la conversation, pas relues par un second agent (quota).
**Non vérifié** : vrai iPhone, Safari, lecteur d'écran, Syndeo, toutes les suites qui demandent Storybook (dont `press`, `relief-controls`, `multiselect`, `event-calendar`, `event-calendar-zoom`), la grande colonne collée d'un tableau pendant l'appui.
**Limites** : une alerte s'ouvre en douceur mais part d'un coup (ADR 0011). Une place qui s'ouvre refait la mise en page à chaque image : seule exception à la règle de fluidité, écrite dans `DESIGN.md`. M10, M12 et le reste de l'audit ne sont pas faits.

## Cases de `lc-multiselect` (2027-01-01)
**ui-kit, cases en relief : 1e75288.** La liste emploie la vraie case `.lc-checkbox`, comme le filtre de colonne du tableau ; rien à changer dans Syndeo.
- La case passe de 24 à 20 px, la taille du kit ; la ligne garde 44 px. Sans relief dans le thème, c'est la case du navigateur, comme ailleurs.
- **Vérifié** (Chromium, thèmes en relief et du kit, clair et sombre) : clic sur la case, état mixte, clavier, axe, couleurs forcées, mouvement réduit.
- **Pas joué** : la suite navigateur `multiselect`, qui demande Storybook. Sa mesure des 44 px vise maintenant la recherche et les lignes, pas la case décorative.
- **Dessin gardé à un seul endroit** (`c70b9c5`) : un contrôle de la suite statique échoue si un composant redessine sa case ou son rond ; il échoue sur l'ancien code et passe sur le nouveau. Il lit les feuilles des composants, pas la feuille globale, où vit le dessin commun.
- **Une vraie case dans une ligne `role="option"`** : permise ici, car inerte et cachée aux lecteurs d'écran ; axe ne signale rien. Un dessin partagé sur un `<span>` n'aurait rien affiché sans thème en relief, où la case est celle du navigateur.
- **Autres cases ou ronds redessinés** : aucun. La coche de `lc-combobox` et celle des étapes sont des signes, pas des cases.

## ui-kit pour la version n° 3 (2027-01-01)
**ui-kit pour la version n° 3 : 79f0543**, sur `fix/mouvement-des-pages`. Réunit le mouvement des pages, les feuilles, l'aspect (`3669284`) et l'agenda fluide (`claude/mouvement`, `f9e04212`), par une fusion ordinaire. Seul conflit : ce fichier.
- **Contrôles sur le code réuni** : 4 123 essais unitaires, dont ceux de l'agenda ; suite navigateur des pages 296 sur 296 ; 242 contrôles statiques.
- **Pas joué : les suites navigateur `event-calendar` et `event-calendar-zoom`.** Elles demandent de construire Storybook, que le mode automatique a refusé ; cela attend l'accord de l'utilisateur. Elles étaient vertes sur `claude/mouvement` avant la réunion, et la fusion n'a modifié aucun fichier de l'agenda.
- **Rouge connu** : `catalogue:check`, le catalogue est à régénérer (même accord). À faire avant `main`, avec la suite longue.
- **Corrigé en route** : l'outil de mesure des pages pouvait se figer et prendre un relevé vide pour un changement de rubrique. Un relevé figé est maintenant un échec ; tout a été rejoué.
- **À faire dans Syndeo** : les sections ci-dessous ; l'obligatoire est `LcPageNav.forget()` à la déconnexion.

## Place retrouvée et aspect (2027-01-01)
**place et aspect prêts : 3669284** (contient les feuilles et la première partie).

**Obligatoire dans Syndeo, avant de livrer** : appeler `inject(LcPageNav).forget()` à la déconnexion, et à tout changement de compte sans rechargement. Le kit garde en mémoire la photo des cinq dernières pages ; sans cet appel, Précédent pourrait montrer jusqu'à deux secondes une page de la personne d'avant. À appeler avant ou après la navigation vers la connexion, aussi quand la session expire. À juger pour un changement de copropriété. L'historique du navigateur, lui, ne s'efface pas : les gardes de route restent nécessaires.

**À l'écran**
- Revenir retrouve la liste à la même hauteur, sans squelette ; la fiche redevient sa ligne même si la liste est relue (7 côté kit, 8, 10).
- Flèche, Précédent et glissement du bord ont le même effet. Un toucher pendant que la page se remplit n'ouvre jamais autre chose que ce qu'on voit ; une erreur ou une liste vide n'est jamais cachée.
- A4 : une page sans barre d'onglets s'arrête au-dessus de la barre d'accueil. A7 : erreur rouge en sombre. A8 : pas d'erreur pendant qu'on cherche, liste ou calendrier ouvert. A9 : sens du tri en tête. A11 : menu aligné sur la valeur. A12 : un seul écart entre les champs. A2 est dans les feuilles.

**Syndeo change** (sous `frontend/projects/`)
- Rien pour la place retrouvée, sauf `forget()`. Le routeur peut garder ou non `scrollPositionRestoration`.
- A4 : rien pour `lc-page`. `.page-frame` (`shell/src/theme/coque.css:28`) : `padding-block-end: max(var(--lc-page-padding, var(--lc-sys-space-4)), var(--lc-shell-safe-bottom, 0px))`. Avec le recouvrement de 16 points choisi par le thème, la marge passe de 16 à 18 points, pas à 34 : si c'est trop peu sur l'iPhone, baisser `--lc-sys-safe-area-overlap`.
- A9 : `sortLabels: { asc, desc }` sur les colonnes « Dernière nouvelle » et « En retard ». Sans lui : « Décroissant : … ».
- A11 : `lcMenuAlign="end"` sur les menus de `tickets/src/staff/ticket-facts.component.ts:23`.
- A12 : poser la classe `lc-field-stack` et retirer le `gap` : `tickets/src/staff/new-ticket-sheet.component.css:4`, `identity/src/staff/dialog-form.css:3`, `tickets/src/owner/new-request-page.component.css:3`, `registry/src/staff/new-structure-sheet.component.css:13`, `announcements/src/staff/announcement-panel.component.css:11`.

**Contrôles sur ce code** : suite navigateur des pages 296 sur 296, 4 105 essais unitaires, 242 contrôles statiques. Code relu par deux agents neufs ; les corrections de la place retrouvée ont été revérifiées par la conversation, pas par un agent neuf.
**Non vérifié** : vrai iPhone, Safari, Syndeo, suites qui demandent Storybook. Catalogue à régénérer. La suite longue attend la fin du lot.
**Limites** : recharger la page revient en haut si le routeur a `scrollPositionRestoration` à `'enabled'` ou `'top'` (Angular le fait seul). Interrompre une carte en plein voyage la fait encore sauter à sa place.

**En attente du signal**, dans l'ordre : spec `2027-01-mouvement-des-pages.md`, §13.

## Liste de réglages en touches (2027-01-01)
**touches prêtes : ad034a9**, `prototype-touches.html` : un seul fichier, rien n'est chargé. À montrer par une adresse web ouverte dans Safari.
- **A** : les lignes restent dans la même carte, la ligne choisie s'enfonce dedans. Plus compact ; l'ancienne ligne redevient plate, on voit peu qu'elle se relève.
- **B** : chaque ligne est une touche en relief, 8 px entre elles. L'ancienne retrouve son ombre pendant que la nouvelle s'enfonce.
- **Recommandé : B**, par l'auteur et par un second designer qui ne le savait pas : c'est la seule où la touche quittée redevient visiblement un bouton relevé. Coût : une exception à écrire dans `DESIGN.md`, qui met les lignes de liste à plat (D1032).
- Appui 100 ms, remontée 250 ms, opacité et déplacement seulement. Au téléphone, la dernière touche reste enfoncée pour qu'on voie l'effet ; la vraie application ouvrirait la page.
- **Choisi par l'utilisateur : A** (2027-01-01). À coder dans `lc-nav-list` ; au téléphone, la ligne est relevée au retour [proposé].
- Non vérifié : vrai iPhone, Safari, lecteur d'écran. Rien n'est codé dans le kit avant son choix.

## Feuilles du téléphone (2027-01-01)
**feuilles prêtes : 0699f45** (contient la première partie du mouvement des pages). Une seule forme, celle de la grande feuille d'iPhone, pour `lc-sheet`, `lc-sheet fullHeight` et `lc-dialog` ouvert en tiroir.
- **À l'écran** : coins ronds et poignée toujours, aucun trait en haut ni sur les côtés, la page assombrie visible sous l'heure même si l'écran demande 100dvh ; la hauteur suit le contenu, `fullHeight` ne règle que la hauteur ; clavier ouvert, le pied est juste au-dessus et le champ actif reste visible, par un déplacement et non une hauteur animée ; une seule marge au-dessus de la barre d'accueil ; encoche comptée en paysage. Les filets sous le titre et au-dessus du pied restent.
- **Syndeo retire** (sous `frontend/projects/`, lignes lues sur `claude/audit-animations`) :
  - `shell/src/theme/coque.css` : la règle qui arrête la feuille sous l'heure (`max-block-size` avec `env(safe-area-inset-top)`, `0ee9c95af`, pas lue ici : commit absent de la branche) ; et, sur ordinateur, `.lc-sheet > .lc-sheet__dialog { block-size: fit-content }` (568 à 573), car la carte ne s'étire plus ;
  - `--lc-sheet-max-height: 100dvh` et `--lc-sheet-top-radius: 0` dans `registry/src/staff/new-structure-sheet.component.css` (28 à 34), `announcements/src/staff/announcement-list-page.component.css` (154 à 160), `deadlines/src/staff/visit-sheet.component.css` (39 à 45) ;
  - `fullHeight` de `registry/src/staff/new-structure-sheet.component.html`, sinon le grand vide sous quatre champs reste. Le garder sur le panneau d'informations d'une demande ; à juger pour la visite.
- **Vérifié** : vrais composants avec les deux thèmes de Syndeo, 393 × 852, zones sûres d'iPhone et clavier simulés ; 4 066 essais unitaires ; code relu par un agent neuf, deux défauts du clavier trouvés puis corrigés.
- **Trait du haut** (A2 de la revue d'aspect) : retiré lui aussi, comme demandé d'abord (« aucun trait sur les côtés ni en haut »), alors que la revue propose de le garder. Si l'utilisateur le préfère, c'est une ligne dans `sheet.component.css`. Les zones sûres supposent `viewport-fit=cover`, déjà posé par `45318878`.
- **Non vérifié** : un vrai iPhone (ordre des événements du clavier, barre d'adresse qui se replie), la suite navigateur des feuilles et la story `QA/Overlays/Sheet phone`, qui demandent Storybook. `packages/angular/CATALOGUE.md` est à régénérer : `npm run qa` le dira. La construction du catalogue et de Storybook a été refusée à un agent ; elle attend l'accord de l'utilisateur.

## Mouvement des pages (2027-01-01, en cours)
**mouvement des pages, première partie prête : 3b66415** (`3b664155a9491abb6339b1cf94d61119f4a9e107`). Contrôles sur ce commit : 4 060 essais unitaires, statiques et outils verts ; suite navigateur des pages verte, hors la place retrouvée au retour, pas encore codée. Code et images relus par deux agents neufs, constats corrigés ; le second regard sur les images corrigées est le mien seul.
Branche `fix/mouvement-des-pages`. Règles et critères : `docs/specs/2027-01-mouvement-des-pages.md`. Elle contient `claude/mouvement` et remplace son code du sens des pages et de la cascade (même contrat, sauf `side`, qui s'appelle `section`).

| Audit | Ce qui change à l'écran |
|---|---|
| 1, 14 | Un lien avance, Retour recule vers la page vraiment quittée, le menu et la barre changent de rubrique |
| 2, 3, 13, 17 | La page qui part est une photo pleine et figée : champs, listes choisies, dessins, défilements et hauteur gardés |
| 6 | La carte grandit avec le contenu de la page dedans, et redevient sa carte au retour. Aussi quand la liste est relue, depuis « place et aspect prêts » |
| 19 | Changer de rubrique est immédiat [proposé] |
| 20, 24 | Un double toucher n'ouvre qu'une page ; un retour déjà animé par Safari ne rejoue pas (à essayer sur un iPhone) |
| Cascade | À chaque arrivée vers l'avant, 250 ms après le départ de la page ; tout de suite au changement de rubrique ; rien au retour. Dans une page née d'une carte, le contenu est là et monte de 8 px, l'un après l'autre [proposé] |

Retour en plein mouvement : les deux pages repartent de ce qui est affiché. Sauf pour une carte : son voyage se termine d'abord.

**À changer dans Syndeo au portage** (complété à chaque étape) :
- Retirer `pageEntry="once"` de `<lc-app-shell>` ; l'option disparaît, et la clé `lc-page-entered` de `browser-storage.ts` avec elle.
- `LcPageNav.direction` : `same` (ou `side`) s'appelle `section`. L'application ne le lit pas aujourd'hui.
- Un bouton de retour dessiné par l'application appelle `LcPageNav.back()` ou se place dans `[lcPageBack]` : un simple lien avance. `app-page-back` convient tel quel. Pour montrer ou cacher sa flèche : `LcPageNav.canReturn()`.
- `coque.css`, `main[style*='--lc-sys-color-background'] .page-action` (bouton caché pendant la transition) : à retirer, le kit prend le bouton fixé dans la page. Ce sélecteur ne trouve d'ailleurs plus rien.
- `SettingsReturn` (`settings.routes.ts`) : la flèche mène maintenant d'elle-même à la page d'avant ; à simplifier.
- Jetons retirés : `page.enter-*` et `page.exit-*`. Jeton ajouté : `page.cascade-delay`.

**La barre du bas vue en haut de l'écran** (capture à 170 ms, page défilée) : pas retrouvée. À vitesse réelle, sur le banc du kit, page défilée de 700 px, ligne touchée : 332 images examinées, captures et flux du navigateur mêlés, barre en bas et contenu présent sur toutes ; pareil sur l'ancien code. Chromium seulement, pas Syndeo : si elle revient, garder la vidéo de l'écran.

**Pas encore fait** : barre et en-tête qui bougent avec la page (9, 11), 4, 5, 12, 15, 16, 18, 21. **Non vérifié** : Safari, vrai iPhone, Syndeo. La suite complète du dépôt se lance une fois, à la fin.

## Zoom qui suit les doigts (2027-01-01)
**agenda fluide prêt : 1c2e475fcf9f345d8eb29071d4b2ec4ca040e53f**, sur `claude/mouvement`. Le zoom de `lc-event-calendar` suit les doigts, le pavé et la molette. Fiche, critères et limites : `docs/specs/2027-01-zoom-qui-suit-les-doigts.md`.
- **Dans Syndeo** : rien d'obligatoire si `zoomable` et `continuous` y sont déjà. Le pincement change `density` : si l'application la donne, la lier dans les deux sens, `[(density)]`, sinon son réglage et l'agenda se contrediront. Il change aussi `view` et `date`, au lâcher seulement.
- **Un seul réglage** pour A ou B : `zoomViews`. Par défaut [proposé] : au téléphone, le jour tout de suite (B) ; sur un calendrier large, la semaine puis le jour (A). Pour A au téléphone : `[zoomViews]="['month', 'week', 'day']"`.
- **Molette : proposition non suivie.** Une décision écrite existe : l'utilisateur a demandé expressément le zoom « avec le scroll de la souris », sans touche (`2026-12-calendrier-d-evenements.md`, §0). Inchangé : ce qui peut défiler défile d'abord.
- **Prouvé** (Chromium, doigts simulés) : 0 mise en page et 0 repaint pendant le pincement, processeur ralenti six fois ; suites `event-calendar-zoom` et `event-calendar` vertes, 249 essais unitaires de l'agenda, contrôles rapides. Pas de suite longue, comme demandé.
- **Relecture** : un agent neuf, 2 bloquants et 4 fragilités, corrigés. Les corrections n'ont pas été relues à leur tour ; pas de relecture d'écran (quota).
- **Corrigé en route** : en densité « barres », aucune barre ne se dessinait ; les rangées « barres » et « titres » sont un peu plus hautes qu'avant.
- **À essayer sur l'iPhone** : la fluidité sous les doigts (Safari y dessine 60 images par seconde par défaut, le Calendrier d'Apple 120), et la mémoire (environ 125 Mo de calques pendant le geste). Safari n'a pas été essayé.
- **Compteur d'images** : story `QA/Calendar zoom`, jamais dans le produit. Prototype gardé : `prototype-pincement.html` (`c9f6cb02`).
- **À demander à l'utilisateur** : A ou B au téléphone, et si « ou du scroll » voulait dire la molette ou l'élan du défilement.

## Prêt
Les archives se fabriquent en quelques secondes depuis le commit voulu : `docs/mouvement-2026-12-31/mesures/archives.sh <dossier>` (les deux `.tgz` et `KIT-COMMIT`). La conversation principale les fabrique et les porte dans Syndeo ; il n'y a pas de branche d'archives.

| Commit | Apporte | Emploi dans Syndeo |
|---|---|---|
| `0d7543d` | Points 0 à 4 : champ date et heure (un seul message), icônes, mouvement réduit en fondu de 200 ms, agenda (toucher un jour ou changer de vue par l'adresse joue l'ouverture, le titre glisse), menu, volet et panneau latéral en 280 et 200 ms | Rien à écrire : mettre les archives à jour. Une icône qui doit changer d'un coup : `<lc-icon data-lc-still …>` |
| `4956fddb` | Points 5 à 7 : vrai zoom de l'agenda (mois, semaine, jour, aller et retour), visite qu'on déplace, retire et remet, carte qui devient sa page, entrée de page une fois par onglet, `lcFlipFollow` | Voir « Emploi exact » ci-dessous. Le zoom et le déplacement n'ont rien à écrire |

### Emploi exact
**Une carte devient sa page.** Marquer la carte et son nom ; le lien reste un `routerLink` ordinaire, dans la carte ou la carte elle-même :
```html
<lc-card data-lc-page-tile>
  <a [routerLink]="['/coproprietes', c.id]"><span data-lc-page-name>{{ c.nom }}</span></a>
</lc-card>
<!-- ou -->
<a data-lc-page-tile routerLink="/lots"><lc-icon name="door-open" /><span data-lc-page-name>Lots</span></a>
```
- Rien à écrire sur la page d'arrivée. Le nom rejoint son titre (`h1`, ou `lcPageHeaderTitle`) si les deux textes sont les mêmes ; sinon la carte grandit seule (tuile « Toto », page « Tata »). `data-lc-page-name` est facultatif.
- Le retour joue l'inverse par « ‹ », par un bouton à soi (`inject(LcPageNav).back()`), par le retour de `lc-page` (`[lcPageBack]`), ou par le retour du navigateur, si la carte est à l'écran. Un simple lien, même vers la page des cartes, avance (2027-01-01).
- Dans un tiroir, un dialogue ou une feuille, c'est pareil : marquer la carte, et fermer la surface au clic ou par le garde de route (`dismissAll()`). La page sort de derrière le tiroir pendant qu'il s'en va. Au retour, la carte n'est plus là : transition habituelle.
- Une route avec `data: { lcPageTransition: false }` ne joue rien.

**Entrée de page** : à chaque arrivée par défaut, jamais au retour (2027-01-01, demande de l'utilisateur). Voir « Mouvement des pages ».

**Agenda, déplacer** : dans `(eventMove)`, changer `events` tout de suite, puis appeler le serveur ; s'il refuse, remettre l'ancienne valeur : la visite revient en glissant. Changer `events` seulement à la réponse la ferait revenir, puis repartir.

**Liste et ce qui la suit** : `<ul [lcFlip]="lignes()" lcFlipFollow>` ; à poser sur une seule liste parmi des listes voisines.

## Une carte dans un tiroir (2027-01-01, après `c0f5c971`, arrivé sur `main`)
Demande des écrans de Syndeo (les demandes de la vue sur plan). Simple et générique : fait, rien à écrire dans l'application en plus de `data-lc-page-tile`.
- Le clic s'écoute sur le document, et non plus sur `<main>` : un tiroir ou une feuille s'ouvre hors de lui. Dehors, seules les tuiles marquées comptent ; un lien du menu ou de l'en-tête ne change rien. La carte est relevée au clic, car sa surface se ferme pendant la navigation.
- L'aplat reste dans `<main>`, donc sous le tiroir : il ne peut pas passer devant une feuille modale.
- Défaut d'avant, trouvé en route et corrigé : au téléphone, tout lien suivi depuis une feuille perdait le focus (page inerte tant que la feuille est ouverte). Le titre le prend maintenant à sa fermeture, même si la feuille a été ouverte depuis un bouton de l'en-tête.
- Une navigation refusée ou en erreur oublie la carte touchée. Un élément de la page qui a pris le focus pendant la fermeture d'une feuille le garde.
- Prouvé par `tools/qa/page-transitions-browser.mjs`, scénario `tuile`, à 1100 et 390 px. Non vérifié : Syndeo lui-même.

## Agenda au téléphone, mouvement réduit (2026-12-31, après `bc46e0e0`)
**prêt : `6d65c20898f3af6fb4d01812f5a60dd22b1cb972`** (contient `bc46e0e0` et tout `main` ; le correctif est `a2413c9b`, la suite n'ajoute que des essais). Rien à écrire dans Syndeo.

- **Défaut** : avec « réduire les animations », la première semaine du mois restait cachée à l'ouverture.
- **Cause, démontrée** : la règle de base du kit donne une transition de 0,01 ms à tout changement de style ; si la page donne sa hauteur au calendrier après coup, il se mesure une première fois trop petit. `restore()` gardait ensuite le jour choisi à son écart d'avant, et le début du mois sortait par le haut. Reproduit avec les deux mêmes placements que sur Syndeo (dont 16 944 px, le même chiffre).
- **Correctif** (`months-view.component.ts`, `follow()`) : un mois à sa place de départ y reste quand la taille change. Dès qu'on a défilé, l'endroit lu est gardé, comme avant.
- **Essai** : CA-62 joue les deux modes à 360, 375, 390, 393, 412 et 430 px ; en mouvement réduit, il échouait aux six largeurs avant le correctif.
- **Ordre d'arrivée** : à 360, 390 et 430 px, dans les deux modes, événements et légende arrivent après 0, 60 ou 400 ms, avec deux largeurs de légende, trois fois chacun : 108 ouvertures sur 108 montrent la première semaine. Sur `bc46e0e0`, le mouvement réduit échoue aux trois largeurs, 360 px compris.
- **Retour au mois** (CA-65) : à 360, 390, 393 et 430 px, à la semaine et au jour, le bouton fait 44 px au moins, rien ne le recouvre et il répond. C'était déjà vrai sur `bc46e0e0` : l'essai sert de garde.
- **Contrôles** : `event-calendar` 414 sur 414, unitaires 4 013, statiques et outils verts. Relecture du correctif par un agent neuf : APPROUVÉ (les essais ajoutés ensuite ne sont pas relus). Non vérifié : Syndeo même, Safari, vrai téléphone. Suite longue non relancée.

## Agenda au téléphone (2026-12-31, après `2e04fc26`)
**prêt : `bc46e0e030f40d6bf566e88bb093aa1fa15ad04d`** (à partir de `2e04fc26`, qui est `main` ; aucun retard). Trois défauts vus sur Syndeo, un commit chacun ; chaque essai a échoué avant son correctif.

| Défaut | Cause | Correctif | Essai |
|---|---|---|---|
| L'ouverture cache les numéros de la première semaine (vu aussi sur `main`, à 390, 412 et 430 px) | L'ancien titre restait sous le nouveau pendant que les mois se mesuraient | Il sort du flux par le style, dès l'arrivée du nouveau | CA-62 |
| « Aujourd'hui » recouvre l'année (390 et 412 px), et le titre du jour | L'intitulé pouvait se réduire sous la largeur de son texte | `min-inline-size: fit-content` : la légende passe à la ligne. Pas `max-content` : à 320 px, texte à 200 %, le titre du jour débordait | CA-63 |
| Rond d'aujourd'hui illisible hors du mois affiché (contraste mesuré ici : 1,2 en clair, 1,4 en sombre) | Le gris des jours voisins l'emportait | Il ne vise plus aujourd'hui ni le jour choisi | CA-64 |

Rien à écrire dans Syndeo. Avec une légende de 230 px (celle de l'essai), elle passe à la ligne jusqu'à 430 px : les mois ont une cinquantaine de pixels de moins.

Contrôles : `event-calendar` 384 sur 384 (390 px ajouté aux largeurs habituelles), unitaires 4 013, statiques et outils verts. Relecture par un agent neuf : APPROUVÉ. Aucune suite ne s'appelle `calendar-browser` dans ce dépôt. Suite longue non relancée. Non vérifié : Safari, vrai téléphone.

## Prêt pour main
**Commit contrôlé : `2c6345d57118f7cb9eb496469ba5e37493897f9a`** (`claude/mouvement`). Il contient tout `origin/main` (`c0f5c971`, 0 commit de retard au 2027-01-01, 3 h 40 UTC) ; seul ce document est ajouté après lui. Rien n'a été poussé sur `main`.

Ce qu'il ajoute à `c0f5c971` : la carte d'un tiroir ou d'une feuille devient aussi sa page, le focus rendu au titre quand une feuille se ferme, et un essai de l'agenda qui comptait trop tôt.

| Commande (toutes sur `2c6345d5`) | Résultat |
|---|---|
| `npm run qa` (tout, une passe ; Storybook compris) | 79 suites sur 79 vertes, en 2 156 s, dont 4 013 essais unitaires |
| `npx vitest run --project storybook` (hors de `npm run qa` ; avec le Chromium du poste) | 694 stories sur 694 |
| `bash scripts/check-tests-not-weakened.sh origin/main` | aucun essai désactivé ni isolé |

**Rouge trouvé et corrigé** : une première suite longue, sur `ac52d119`, a donné 78 suites sur 79. CA-4 de l'agenda (« mêmes rangées qu'en ouverture directe ») envoyait ses données pendant que Storybook finissait son premier rendu ; elles n'étaient appliquées que 400 ms plus tard. Reproduit 7 fois sur 300 ouvertures, 0 sur 300 après correction. Le calendrier n'est pas en cause.

**Relecteurs (agents neufs)** : trois relectures, trois fois APPROUVÉ (`4f9c6e3f` ; `ac52d119` et `972306b3` ; `2c6345d5`). Remarques appliquées, sauf une, mineure, de la dernière : si un `resolve` de route se termine sans valeur, la carte touchée n'est pas oubliée ; une navigation suivante sans clic vers la même page partirait de la carte disparue. Correction : `page-transitions.directive.ts`, oublier sur toute `NavigationCancel` sauf `SupersededByNewNavigation` et `Redirect`.

## État par point
| Point | État |
|---|---|
| 0. Champ date et heure | **Fait** |
| 1. Icônes | **Fait**, regardé à 1280 et 360 px sous Chromium. WebKit absent de ce poste : **non vérifié** |
| 2. Mouvement réduit | **Fait**, relu |
| 3. Calendrier : jour touché, vue par l'adresse, titre | **Fait** |
| 4. Tiroir et volet : 280 / 200 ms | **Fait** |
| 5. Vrai zoom | **Fait**, relu, mesuré (`mesures/fluidite.md`) |
| 5 bis. Une carte devient sa page | **Fait**, relu |
| 6. Déplacer une visite, retrait et remise | **Fait**, relu |
| 7. `pageEntry`, `lcFlip` qui entraîne la suite | **Fait**, relu |

## Point 1 : choix pris
- `icon.component.ts` : `ngOnChanges` est le seul moment où l'ancien dessin est encore là ; il est remis par-dessus (`.lc-icon__last`), joué par `lcAnimate`, puis retiré. Jeton `icon.swap-scale` (0,6).
- `data-lc-still` coupe l'échange ; un badge d'état est reconnu par sa classe `lc-badge__icon`, car des essais figent son DOM. `lc-theme-toggle` a `data-lc-still` : la révélation en cercle montre déjà le changement.
- Tri : `arrow-up` seule, demi-tour par `--_turn` d'après `aria-sort`. Arbre, groupes, étapes : `chevron-right`, quart de tour (n° 42).
- Menu vers croix : CSS seul sur `.lc-shell__menu` (`icon.component.css`), sans attribut, car le HTML de `lc-app-shell` est figé (CA-1a). Tiroir seulement.
- Pas fait, car hors des consignes : avion d'envoi puis coche, demi-tour de `lc-disclosure`.

## Point 2 : choix pris
- `animate.ts` : en réduit, ne garde que l'opacité, 200 ms (`exit`), sans délai ; rien si elle ne change pas. Un glissement donne donc son opacité (`calm()` dans `overlay-motion.ts`, `fades()` dans `sheet.component.ts`, `slide()` du calendrier).
- `base.css` garde 0,01 ms pour le reste : `lcFill` et la barre d'onglets attendent les événements de fin. Les fondus remettent leur durée en `!important`.
- Restent d'un coup, écrit dans `DESIGN.md` : ligne de tableau retirée ou repliée, section qui se ferme, messages d'un fil, contenu d'un onglet, ce qui glisse.
- Les contrôles « reduced » des suites navigateur acceptent « coupé, ou fondu de 200 ms » (`tools/qa/reduced.mjs`), et exigent le fondu là où il est attendu.

## Points 5 à 7 : choix pris
- Zoom (`view-zoom.ts`) : des aplats sont étirés, jamais le texte. L'ancienne vue sort du flux avant le rendu et n'est pas mise en page pendant que la nouvelle se mesure. Au téléphone, un point du mois ne devient pas le bloc de la visite, qui apparaît en fondu.
- Carte vers page (`page-tile.ts`) : le lien est la carte touchée, jamais le nom. Le clic se note à la descente : `routerLink` navigue avant qu'il remonte jusqu'à `main`. Un titre coupé ou sur plusieurs lignes ne voyage pas. Pas de View Transitions (hors Baseline 2024, elles figent toute la page).
- Déplacer (`event-motion.ts`) : un double suit la main, la vraie visite devient le tracé de sa place. Un doigt ne déplace toujours pas. Mouvement réduit : pas de double, la visite saute de place en place comme avant.
- `pageEntry="once"` : après la première page, ce qui arrive plus tard dans une page le fait aussi en fondu (une carte lue tard ne se distingue pas d'une entrée). Les graphiques et `lc-stepper` gardent leur propre animation.

## Non vérifié
- Safari et WebKit (absents de ce poste), téléphone réel, écriture de droite à gauche à l'écran, lecteur d'écran.

## Mesures et pièges
- Tableau de 500 lignes (1 500 icônes), médianes de 10 passes : 144 ms avant, 140 après ; second passage 154 et 172. Refait au calme (charge < 2, six pages par version) : 128 ms avant, 133 après, écart plus petit que la dispersion (120 à 157).
- Refaire : copier `mesures/zz-bench.qa.stories.ts` dans `calendar/src/event-calendar/` avec l'outil Write (le garde-fou refuse la redirection), `sb.sh <dépôt> <sortie>`, puis `icones.mjs`, le tout remis dans `../`. Ne jamais commiter cette story. `../sb-avant` est la version d'avant (`efeaf31`), prête, avec la story `qa-bench--calendar` (71 événements) pour mesurer le zoom. Fluidité du zoom : `mesures/fluidite.md`.
- Navigateur : `QA_CHROMIUM=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Lancer **tous** les essais unitaires (`npx ng test ui-angular --watch=false`, moins d'une minute) : les essais ciblés avaient laissé passer deux régressions du point 1. « statique » demande un `npm run build:lib` à jour.
- Une valeur de mouvement en dur se déclare dans la liste blanche de `packages/tokens/lib/motion.static.test.mjs`. Commits : `mesures/commit.sh`.

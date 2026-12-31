# Animations du ui-kit : suite

Dépôt `scratchpad/kit-mouvement`, branche `feat/mouvement` (partie de `efeaf31`), arbre propre, rien poussé, aucune archive. Référence : `../essai.html` (colonne « Après »), `../point.md`.
**Hors tâche** : filtre de tableau. **Interdit** : `scratchpad/kit`, `forms/src/date-input`, `calendar-panel` (autre agent).

## État par point
| Point | État |
|---|---|
| 1. Icônes | **Fait** : `7608b78`, corrigé par `17eb244`. 3 960 essais unitaires, « statique » et « outils » verts. **Pas encore regardé à l'écran** (ni images 1280/360, ni WebKit), suites navigateur non lancées |
| 2. Mouvement réduit | **Commencé, pas vert** : `point-2-mouvement-reduit.patch` (`git apply` vérifié sur `17eb244`) |
| 3. Calendrier : toucher un jour, vue par l'adresse, titre qui glisse | À faire |
| 4. Tiroir et volet : 280 / 200 ms | À faire |
| 5. Vrai zoom | À faire |
| 5 bis. Une carte devient sa page (ajout du coordinateur) | À faire |
| 6. Déplacer une visite, retrait et remise | À faire |

## Point 1 : choix pris
- `icon.component.ts` : `ngOnChanges` est le seul moment où l'ancien dessin est encore là ; il est remis par-dessus (`.lc-icon__last`), joué par `lcAnimate`, puis retiré. Jeton `icon.swap-scale` (0,6).
- `data-lc-still` coupe l'échange ; un badge d'état est reconnu par sa classe `lc-badge__icon`, car des essais figent son DOM. `lc-theme-toggle` a `data-lc-still` : la révélation en cercle montre déjà le changement.
- Tri : `arrow-up` seule, demi-tour par `--_turn` d'après `aria-sort`. Arbre, groupes, étapes : `chevron-right`, quart de tour (n° 42).
- Menu vers croix : CSS seul sur `.lc-shell__menu` (`icon.component.css`), sans attribut, car le HTML de `lc-app-shell` est figé (CA-1a). Tiroir seulement.
- Pas fait, car hors des consignes : avion d'envoi puis coche, demi-tour de `lc-disclosure`.

## Point 2 : ce que fait le patch, ce qui manque
- `animate.ts` : en réduit, ne garde que l'opacité, 200 ms (`exit`), sans délai ; rien si elle ne change pas. Un glissement doit donc donner son opacité (`calm()` dans `overlay-motion.ts`, `fades()` dans `sheet.component.ts`).
- `motion.css` et `ui-angular.css` : images-clés sans déplacement, durée remise en `!important`. `base.css` garde 0,01 ms : `lcFill` et la barre d'onglets attendent les événements de fin, et le CSS ne sait pas viser la seule opacité.
- Deux essais décrivent l'ancien comportement, à mettre à jour : `data-table.component.spec.ts` (CA-R1, pastille sortante), `stepper.component.spec.ts` (CA-13).
- À revoir : contrôles « reduced » de `tools/qa/storybook-browser.mjs motion` (CA-3, CA-13 : durées ≤ 0,01 ms), `overlays-motion`, `ios-motion`, `message-thread` ; suites d'images lancées en `reducedMotion: 'reduce'`, qui peuvent maintenant saisir un fondu en cours.
- Reste : feuille tirée puis fermée en réduit (elle remonte avant de s'effacer) ; pages (`page-transitions.directive.ts:195`, `animates()` faux) ; `collapse.css` ; textes de `DESIGN.md` (n° 43 et « Don't »), bandeau des stories (« rien ne bouge »).

## Repères pour la suite
- **3 et 5** : `calendar/src/event-calendar/event-calendar.component.ts`, `zoomTo` (~569, `clip-path` actuel), `slide` / `enter` / `leave` (fin du fichier), `direction` (0 au changement de vue). L'application change `view` et `date` par ses entrées : l'état de départ doit être relevé avant le rendu, pas dans `zoomTo`. Repères : `data-date`, `data-event-id`, `data-period`. `leave` retire les deux premiers de la vue sortante, `querySelector` prend sinon la mauvaise. Mois : `lc-calendar-month` est détruit par le `@if`, donc copie figée ou `animate.leave`. Étroit : `lc-calendar-months` et pages (`pager.component.ts:94`).
- `hours-view.component.css` met `transition: none !important` sur la feuille : passer par `lcAnimate`.
- Aucun essai du calendrier ne vise `clip-path` (cherché dans `*.spec.ts` et `event-calendar-browser.mjs`).
- **4** : jetons `drawer.enter-duration` (600) et `exit-duration` (320) dans `motion.tokens.json:137`, lus aussi par le volet `lcPageAside` superposé. `slide.*` (500 / 250) sert au menu (`app-shell.component.css:266-278`) **et à la carte de `lc-sheet`** : ne pas le changer tel quel. Le voile du menu apparaît d'un coup. `sheet.*` (téléphone) ne bouge pas.
- **6** : `calendar-editing.ts` (`track`, brouillon `draft`), `drafted` dans le composant. Un dépôt refusé doit revenir en glissant. Le doigt ne déplace jamais : à garder.

## 5 bis : demandes reçues
- `layout/src/page-transitions` ; l'application marque seulement la tuile (attribut ou petite directive, avec le nom qui voyage). Réemployer copie figée (`cloneNode`, :43), lien d'origine (`clickedHref` :153, `openedBy` :155, `originLink` :264), sens (`run` :296).
- La carte part du rectangle de la tuile (`transform`, texte jamais étiré), le nom rejoint le titre, le reste en fondu. Retour inverse si la tuile est à l'écran, sinon l'empilement actuel. Sans tuile marquée, rien ne change. Préserver : geste de retour au bord, défilement, focus, titre lettre par lettre (non joué si le nom voyage).
- **Essai 1** : tuile « Toto », page « Tata » : lien par la tuile touchée, jamais par le nom ; noms différents, rien ne voyage (« Toto » s'efface sur place, « Tata » en fondu), la carte s'agrandit quand même.
- **Essai 2** : page sans « ‹ », bouton de retour à elle : `LcPageNav.back()` joue l'inverse ; un `routerLink` vers la page d'où elle a été ouverte par une tuile marquée aussi, même au même niveau (`/toto`, `/tata`, aujourd'hui « same »). Un bouton qui mène ailleurs garde l'animation actuelle.
- Pas de View Transitions (Baseline 2024) : corriger MVT-07 (`DESIGN.md:584`) et MVT-10 en disant pourquoi. Donner l'exemple d'emploi exact pour Syndeo.

## Mesures et pièges
- Tableau de 500 lignes (1 500 icônes), médianes de 10 passes : 144 ms avant, 140 après ; second passage 154 et 172. Bruit de la machine (charge 20 à 44) plus grand que l'écart : à refaire au calme.
- Refaire : copier `mesures/zz-bench.qa.stories.ts` dans `calendar/src/event-calendar/` avec l'outil Write (le garde-fou refuse la redirection), `sb.sh <dépôt> <sortie>`, puis `icones.mjs`, le tout remis dans `../`. Ne jamais commiter cette story. `../sb-avant` est la version d'avant (`efeaf31`), prête, avec la story `qa-bench--calendar` (71 événements) pour mesurer le zoom. **Fluidité du zoom ×1 et ×4 : pas encore mesurée**, modèle dans `../outils/fluide.cjs`.
- Navigateur : `QA_CHROMIUM=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Lancer **tous** les essais unitaires (`npx ng test ui-angular --watch=false`, moins d'une minute) : les essais ciblés avaient laissé passer deux régressions du point 1. « statique » demande un `npm run build:lib` à jour.
- Une valeur de mouvement en dur se déclare dans la liste blanche de `packages/tokens/lib/motion.static.test.mjs`. Commits : `mesures/commit.sh`.

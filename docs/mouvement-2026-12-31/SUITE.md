# Animations du ui-kit : suite

Branche `claude/mouvement` (partie de `d4ff7d6`), un commit poussé par point. Référence : `essai.html` (colonne « Après »), `point.md`.

## Prêt
Les archives se fabriquent en quelques secondes depuis le commit voulu : `docs/mouvement-2026-12-31/mesures/archives.sh <dossier>` (les deux `.tgz` et `KIT-COMMIT`). La branche `claude/archives-syndeo` n'est **pas** poussée : la session n'a le droit d'écrire que sur `claude/mouvement`, il faut l'accord de l'utilisateur.

| Commit | Apporte | Emploi dans Syndeo |
|---|---|---|
| `0d7543d` | Points 0 à 4 : champ date et heure (un seul message), icônes, mouvement réduit en fondu de 200 ms, agenda (toucher un jour ou changer de vue par l'adresse joue l'ouverture, le titre glisse), menu, volet et panneau latéral en 280 et 200 ms | Rien à écrire : mettre les archives à jour. Une icône qui doit changer d'un coup : `<lc-icon data-lc-still …>` |

## État par point
| Point | État |
|---|---|
| 0. Champ date et heure | **Fait** |
| 1. Icônes | **Fait**, regardé à 1280 et 360 px sous Chromium. WebKit absent de ce poste : **non vérifié** |
| 2. Mouvement réduit | **Fait**, relu |
| 3. Calendrier : jour touché, vue par l'adresse, titre | **Fait** |
| 4. Tiroir et volet : 280 / 200 ms | **Fait** |
| 5. Vrai zoom | En cours |
| 5 bis. Une carte devient sa page | À faire |
| 6. Déplacer une visite, retrait et remise | À faire |
| 7. `pageEntry`, `lcFlip` qui entraîne la suite | À faire |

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
- Tableau de 500 lignes (1 500 icônes), médianes de 10 passes : 144 ms avant, 140 après ; second passage 154 et 172. Refait au calme (charge < 2, six pages par version) : 128 ms avant, 133 après, écart plus petit que la dispersion (120 à 157).
- Refaire : copier `mesures/zz-bench.qa.stories.ts` dans `calendar/src/event-calendar/` avec l'outil Write (le garde-fou refuse la redirection), `sb.sh <dépôt> <sortie>`, puis `icones.mjs`, le tout remis dans `../`. Ne jamais commiter cette story. `../sb-avant` est la version d'avant (`efeaf31`), prête, avec la story `qa-bench--calendar` (71 événements) pour mesurer le zoom. **Fluidité du zoom ×1 et ×4 : pas encore mesurée**, modèle dans `../outils/fluide.cjs`.
- Navigateur : `QA_CHROMIUM=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Lancer **tous** les essais unitaires (`npx ng test ui-angular --watch=false`, moins d'une minute) : les essais ciblés avaient laissé passer deux régressions du point 1. « statique » demande un `npm run build:lib` à jour.
- Une valeur de mouvement en dur se déclare dans la liste blanche de `packages/tokens/lib/motion.static.test.mjs`. Commits : `mesures/commit.sh`.

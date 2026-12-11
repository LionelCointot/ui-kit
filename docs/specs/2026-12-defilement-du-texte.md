# Spec : défilement d'un texte coupé (modes, vitesse constante, réglage par le thème)

- **Statut** : validée par l'utilisateur le 2026-12-10 (« Validée, coder »), y compris la lecture de la session en section 0.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement). Aucun ADR nouveau.

## 0. Fiche de cadrage

- **Demande, mot pour mot** (utilisateur, 2026-12-10) :
  - « Je remarque aussi un manquement, je pense, dans UIKit. C'est sur le défilement du texte lorsqu'il est tronqué, lorsqu'il y a une ellipsis. Il faudrait avoir plusieurs modes de déplacement. Un qui est beaucoup plus lent parce qu'on n'arriverait pas à lire, parce que je crois qu'il est graduel actuellement. Il est rapide et il ralentit à la toute fin. Et il faudrait peut-être une vitesse constante, paramétrable, et faire le retour dans l'autre sens. Et non pas instantanément revenir au début. Et rajouter un mode continu. C'est-à-dire que lorsqu'il revient, il y a une petite attente et il recommence, etc. »
  - Sur la proposition « un seul mécanisme pour le titre et le texte coupé des listes » : « Mais faudrai rendre parametrable afin de laisser la possibilité pour l'integrateur du framwork ».
  - Modes : « Les 3 modes » (aller, aller-retour, continu, à vitesse constante, continu arrêtable au toucher ou au clic).
  - Valeurs par défaut : « Je choisis » (la session les fixe).
  - Réglage : « Dans le thème ».
- **Lecture de la session, à confirmer** : un seul mécanisme de défilement dans le kit, mais chaque usage (titre de page, texte coupé) a ses propres réglages, chacun réglable par le thème et, pour un texte précis, par l'écran. C'est la règle des jetons à trois couches du kit (`sys`, puis composant, puis l'élément).

## 1. État actuel (lu dans le code le 2026-12-10)

| Usage | Fichier | Déclenchement | Mouvement |
|---|---|---|---|
| Titre de page (`lcPageHeaderTitle`, classe interne `LcMarquee`) | `packages/angular/layout/src/page-header/marquee.ts`, `styles/motion.css:67-89` | à l'affichage et quand le texte change ; un toucher ou un clic le relance | un passage, courbe `--lc-sys-easing-inout` (rapide au milieu, lent aux bouts), durée `--lc-sys-duration-title` × longueur ; à la fin, retour **d'un coup** au début |
| Texte coupé (`[lcTruncate]`) | `packages/angular/src/lib/truncate/truncate.directive.ts`, `styles/ui-angular.css:1260-1279` | survol et focus clavier, jamais au toucher | vitesse constante `--lc-truncate-speed` (96 px/s), aller, pause, retour, en boucle tant que le pointeur reste |

Les deux s'arrêtent si la personne demande moins de mouvement ; `lcTruncate` donne alors le texte entier dans `title`.

## 2. Ce qui change

### 2.1 Un seul moteur, trois modes, vitesse constante
- **Aller** (`once`) : pause de départ, aller à vitesse constante jusqu'à la fin du texte, puis retour en douceur dans l'autre sens, à la même vitesse, sans pause au bout ; arrêt au début avec « … ».
- **Aller-retour** (`back-and-forth`) : pause de départ, aller, pause au bout (fin du texte lisible), retour, arrêt au début avec « … ».
- **Continu** (`loop`) : comme aller-retour, puis pause au début et recommence, sans fin. Un clic ou un toucher sur le texte l'arrête au début avec « … » ; un nouveau clic ou toucher le relance (critère WCAG 2.2.2 « Pause, Stop, Hide », non vérifié le 2026-12-10). Pour `lcTruncate`, sortir le pointeur ou le focus l'arrête aussi, comme aujourd'hui.
- Vitesse constante (courbe linéaire) dans tous les modes. Aucune courbe d'accélération.
- Jamais de retour instantané au début.

### 2.2 Réglages
Trois réglages : `mode`, `speed` (pixels par seconde), `pause` (durée de chaque pause).
- **Thème, valeur commune** : jetons système `sys.text-scroll.speed`, `sys.text-scroll.pause`, et le mode par défaut.
- **Thème, par usage** : jetons de composant `page-header.title-scroll-*` et `truncate.*`, qui retombent sur les jetons système (repli habituel du kit). Noms exacts laissés au développeur, dans la convention du kit.
- **Écran, pour un texte précis** : un objet de réglages (ADR 0010 : trois entrées d'une même fonction) sur l'élément, par exemple `[lcTruncate]="{ mode: 'loop' }"` ; même possibilité pour le titre de page. Une entrée absente prend la valeur du thème.
- Valeurs par défaut choisies par la session (l'utilisateur a dit « Je choisis ») : vitesse **40 px/s**, pause **1,5 s** ; mode **aller-retour** pour le titre de page, **continu** pour le texte coupé (comportement actuel au survol). À juger sur la maquette ; l'utilisateur peut les changer.
- Le jeton `--lc-truncate-speed` et la constante `FALLBACK_SPEED` doublée dans le code disparaissent au profit des nouveaux jetons ; la durée `--lc-sys-duration-title` cesse de régler le titre si plus rien ne la lit (à vérifier). Phase de développement : aucun alias.

### 2.3 Ce qui ne change pas
- Les déclencheurs de chaque usage (titre : à l'affichage et au toucher ; texte coupé : survol et focus, rien au toucher).
- Rien ne bouge si le texte tient.
- Mouvement réduit : rien ne bouge (Apple : « reducing automatic and repetitive animations », page Accessibility, lue le 2026-12-10), `title` comme aujourd'hui pour `lcTruncate`.
- Sens de lecture de gauche à droite seulement (raccourci déjà noté dans `marquee.ts`).
- Le texte reste le nom accessible de l'élément ; le lecteur d'écran ne voit pas le mouvement.

### 2.4 Avenant du 2026-12-11 : démarrer sans pointeur (`trigger`)
Demande de l'utilisateur, mot pour mot : « si le titre est trop long, eliosis et defilement automatique » (cartes d'une liste, sur téléphone). Choix de l'utilisateur, le 2026-12-11 : « En boucle continue » (recommandation écartée : une fois à l'affichage).
- `lcTruncate` reçoit un réglage générique de plus, `trigger` : `'hover'` (défaut, comportement actuel : survol et focus) ou `'visible'` (le défilement démarre quand l'élément est visible à l'écran et s'arrête quand il ne l'est plus, sans pointeur ni focus, au toucher comme à la souris).
- Réglable par le thème (`truncate.trigger`) et sur l'élément (`[lcTruncate]="{ trigger: 'visible' }"`), comme `mode`, `speed` et `pause`.
- Le mode reste celui réglé : avec `loop`, le texte tourne tant qu'il est visible. Un clic ou un toucher sur l'élément arrête et relance `loop` comme aujourd'hui (si l'élément est un lien, le toucher suit le lien : c'est à l'application de choisir).
- Mouvement réduit : rien ne bouge, comme pour les autres déclencheurs. Rien ne bouge si le texte tient.
- Risque accepté par l'utilisateur : plusieurs textes peuvent bouger en même temps dans une liste ; WCAG 2.2.2 (arrêt d'un contenu qui bouge plus de 5 s, non vérifié sur le texte officiel) n'est tenu que par le mouvement réduit et l'arrêt au toucher.

## 3. Critères d'acceptation

- **CA-1** : dans les trois modes, la position du texte progresse à vitesse constante (mesure en navigateur réel à plusieurs instants, écart à une droite faible).
- **CA-2** : `once` revient au début par un mouvement inverse, jamais par un saut ; aucune pause au bout.
- **CA-3** : `back-and-forth` marque une pause au bout, de la durée réglée, puis revient et s'arrête avec « … ».
- **CA-4** : `loop` recommence après une pause au début ; un clic ou un toucher l'arrête au début avec « … », un second le relance.
- **CA-5** : la vitesse et la pause du thème s'appliquent ; un jeton de composant l'emporte sur le jeton système ; un réglage sur l'élément l'emporte sur le thème.
- **CA-6** : valeurs par défaut sans thème : 40 px/s, 1,5 s, aller-retour pour le titre, continu pour le texte coupé.
- **CA-7** : mouvement réduit : rien ne bouge dans aucun mode ; `lcTruncate` garde son `title`.
- **CA-8** : texte qui tient : rien ne bouge, aucune classe de défilement.
- **CA-9** : `lc-tokens check` accepte les nouveaux jetons dans un thème et refuse `truncate.speed` s'il est retiré ; le tableau des jetons du catalogue les montre.
- **CA-10** : aucune durée ni vitesse en dur dans les feuilles ou le code (hors repli documenté, s'il en reste un).
- **CA-11** : avec `trigger: 'visible'`, un texte coupé défile sans pointeur ni focus dès qu'il entre à l'écran (contexte tactile en navigateur réel), s'arrête quand il en sort, repart quand il revient ; avec `'hover'`, rien ne change par rapport à CA-1 à CA-8.
- **CA-12** : `truncate.trigger` est accepté par `lc-tokens check` (valeurs `hover`, `visible`, toute autre refusée), apparaît au catalogue, et le réglage de l'élément l'emporte sur le thème ; mouvement réduit et texte qui tient : rien ne bouge avec `visible`.

## 4. Tâches

- **T1** : moteur commun (mesure, modes, pauses, arrêt et relance au clic ou au toucher pour `loop`), branché sur `LcMarquee` et `LcTruncateDirective`. Tests unitaires.
- **T2** : jetons système et de composant, schéma de `packages/tokens/lib/theme-data.mjs`, README des tokens, `DESIGN.md`, catalogue régénéré.
- **T3** : suite navigateur (`tools/qa`) pour CA-1 à CA-8 ; stories Storybook des trois modes.
- **T5** (avenant 2.4) : réglage `trigger` de `lcTruncate` (jeton, schéma, directive, tests unitaires, catalogue, story) ; suite navigateur pour CA-11 et CA-12.
- **T4** : consommateurs : la maquette Syndeo et copro-ticket n'ont rien à changer si les valeurs par défaut leur conviennent ; vérifier qu'aucun n'utilise `--lc-truncate-speed`.

## 5. Écarts constatés
Constatés à l'implémentation (2026-12-11, T1 à T3 ; T4 : vérification seule).

- **Moteur** : Web Animations (`LcTextScroller`, `packages/angular/src/lib/motion/runtime/text-scroll.ts`), images clés calculées en JavaScript à partir du décalage, de la vitesse et de la pause (un `@keyframes` ne peut pas porter des pourcentages variables). Les `@keyframes lc-marquee` et `lc-truncate-scroll` et les variables `--lc-marquee-shift`, `--lc-marquee-factor`, `--lc-truncate-overflow`, `--lc-truncate-duration` disparaissent. `--lc-sys-duration-title` ne règle plus le titre, mais reste lu par `lcReveal` (tilt) et `lcSplitText` : il reste.
- **Noms des jetons** : `sys.text-scroll.mode|speed|pause` (40, 1500ms, `back-and-forth`), `page-header.title-scroll-mode|speed|pause` (renvoient au `sys`), `truncate.mode|speed|pause` (`mode` vaut `loop`, les deux autres renvoient au `sys`). Le jeton `truncate.speed` garde son nom (CA-9 le cite) mais passe de 96 à un renvoi vers `sys.text-scroll.speed` ; ce que le § 2.2 appelle « disparaît » est sa valeur propre et `FALLBACK_SPEED`. Nouveau type de jeton `textScrollMode` (`once`, `back-and-forth`, `loop`), refusé pour toute autre valeur par `lc-tokens check`.
- **Aucune valeur de repli en code** (CA-10) : sans jeton résolu (feuille du kit non chargée), rien ne défile. Conséquence : un thème compilé avant ce changement n'a pas `--lc-sys-text-scroll-*` et ne défile plus tant qu'il n'est pas recompilé.
- **Entrées** : `[lcTruncate]="{ mode, speed, pause }"` et `[lcPageHeaderTitle]="{ ... }"` (`speed` en px/s, `pause` en ms). Lues au départ de chaque passage : un changement pendant un passage ne s'applique qu'au suivant.
- **Arrêt au clic** : `loop` seulement ; l'arrêt rend le texte au début d'un coup (shortcut noté dans le code), le retour doux ne vaut que pour la fin d'un passage. Pour `lcTruncate`, sortir le pointeur remet l'état « arrêté » à zéro.
- **Tests d'acceptation déjà écrits modifiés** (changements voulus par la spec, assertions conservées en force) : `truncate.acceptance.spec.ts` lisait `--lc-truncate-overflow`, il lit maintenant le décalage de la dernière image clé ; `tools/qa/motion-reveal.static.test.mjs` : `lc-truncate-scroll` retiré de la liste blanche des `@keyframes`.
- **À reprendre par `qa-engineer`** : `tools/qa/page-header-browser.mjs` cherche `animationName === 'lc-marquee'` et neutralise `--lc-sys-duration-title` (CT-CA-6) ; il ne voit plus l'animation (Web Animations sans nom) et doit lire `getAnimations()` sur `.lc-marquee__text`, avec les jetons `--lc-page-header-title-scroll-*`. La suite navigateur CA-1 à CA-8 (T3) n'est pas écrite ; `motion-probe.test.mjs` et `storybook-controls.mjs` ne tournent pas sur ce poste (Chromium absent).
- **Critères** : CA-2, CA-3, CA-5, CA-6 (jetons), CA-7, CA-8, CA-9, CA-10 couverts par des tests unitaires ; CA-1 (vitesse constante : segments linéaires prouvés par le plan, mesure en navigateur à faire), CA-4 (arrêt et relance au clic : unitaire pour `lcTruncate`, navigateur à faire pour le titre), CA-6 (défauts effectifs en navigateur) demandent une preuve en navigateur.
- **T4** : la maquette Syndeo et copro-ticket n'utilisent ni `--lc-truncate-speed` ni les variables retirées ; mais leurs thèmes compilés (`theme:build`) doivent être recompilés après `deps:refresh` pour recevoir `--lc-sys-text-scroll-*`.

### T5 (avenant 2.4), constatés le 2026-12-11
- **Jeton** : `truncate.trigger` (`--lc-truncate-trigger`), type de jeton `textScrollTrigger` (`hover`, `visible`, toute autre valeur refusée par `lc-tokens check`), valeur du kit `hover`. Il n'existe pas en jeton système ni pour le titre de page : le déclencheur ne concerne que `lcTruncate`.
- **Entrée** : `[lcTruncate]="{ trigger: 'visible' }"` ; le type est `LcTruncateSettings` (réglages du défilement plus `trigger`), exporté avec la directive. `LcTextScrollSettings`, partagé avec le titre de page, n'a pas changé.
- **Détection** : un `IntersectionObserver` par élément, créé même en `hover` (le jeton est relu à chaque événement : un thème peut changer) ; il ne déclenche une mesure que si le déclencheur résolu est `visible`. Sans `IntersectionObserver` (jsdom, vieux navigateur) : comportement `hover`. Seuil par défaut : le défilement démarre dès qu'un pixel est visible.
- **Arrêt au clic en `visible`** : un clic arrête `loop`, un second le relance ; sortir le pointeur ne remet plus l'état à zéro (sinon la souris relancerait un texte arrêté) ; c'est la sortie de l'écran qui le remet à zéro.
- **Non fait** : le commentaire d'en-tête de `lcTruncate` dans `packages/angular/styles/ui-angular.css` (ligne 1251) ne cite pas `trigger` : le fichier porte des changements non commités d'un autre agent. À ajouter au prochain passage sur ce fichier.
- **À écrire par `qa-engineer`** (navigateur réel, contexte tactile, `tools/qa/text-scroll-browser.mjs`) : CA-11 (un texte coupé avec `trigger: 'visible'` défile sans pointeur ni focus ; défile aussi dans `loop` tant qu'il reste visible ; s'arrête quand on le fait sortir de l'écran par défilement de la page, repart au retour ; avec `hover` rien ne bouge sans survol) ; CA-12 (thème : `--lc-truncate-trigger: visible` suffit sans réglage de l'élément ; `{ trigger: 'hover' }` sur l'élément l'emporte ; mouvement réduit émulé et texte qui tient : aucun `getAnimations()`).
- **Écart corrigé (qa-engineer, 2026-12-11)** : quand `--lc-truncate-trigger` passait de `visible` à `hover` pendant le défilement, la sortie de l'écran était ignorée et l'animation restait bloquée (`getAnimations()` = 1, classe `lc-truncate--scrolling`) sans pointeur ni focus. `setVisible` met désormais à jour l'état à chaque sortie de l'écran, quel que soit le déclencheur ; devenir visible ne démarre toujours rien hors `visible`. Test unitaire ajouté.

### Fin de lot (2026-12-11)
- **Vérification** (`qa-engineer`, HEAD `c044e46`) : CA-1 à CA-8, CA-11 et CA-12 prouvés en navigateur réel (Chromium) par `tools/qa/text-scroll-browser.mjs` (CA-1 : 14 contrôles, CA-4 : 20, CA-5 : 16, CA-11 : 10, CA-12 : 7) ; CA-2 à CA-10 aussi en tests unitaires et tokens ; CA-9 (catalogue) par `npm run catalogue:check` ; CA-10 en test unitaire seulement. `page-header-browser.mjs` lit `getAnimations()` (1b9cf91). Tous les critères sont tenus.
- **Faits depuis les lignes ci-dessus** : la suite navigateur CA-1 à CA-8 (cc128cb), la reprise de `page-header-browser.mjs` (1b9cf91), CA-11 et CA-12 (f223482), l'arrêt d'un texte qui sort de l'écran après passage du jeton à `hover` (9605a76, test unitaire rouge avant), le commentaire de `ui-angular.css` (c044e46). Les « À reprendre », « À écrire » et « Non fait » ci-dessus sont donc levés.
- **Limite connue, WCAG 2.2.2** (décision de l'utilisateur du 2026-12-11 : limite écrite) : avec `trigger: 'visible'` et `loop`, le texte défile sans fin tant qu'il est à l'écran. Un toucher l'arrête, sauf si l'élément est un lien (le toucher suit le lien) ; le réglage « réduire les animations » arrête tout. Un texte-lien qui défile plus de 5 s n'a donc pas d'autre moyen d'arrêt. Le texte officiel de WCAG n'a pas été relu.
- **Limites de la relecture** (`code-reviewer`, mineurs, non corrigés) : un défilement au survol qui sort de l'écran repart depuis zéro ; un `IntersectionObserver` par texte coupé même en `hover` ; `marquee.ts` n'arrête pas son défilement à la destruction (hôte retiré, pas de fuite) ; tests CA-K3 en double entre `truncate.acceptance.spec.ts` et `truncate.directive.spec.ts`.
- **Non essayé** : WebKit, Safari et iPhone réels.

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

## 4. Tâches

- **T1** : moteur commun (mesure, modes, pauses, arrêt et relance au clic ou au toucher pour `loop`), branché sur `LcMarquee` et `LcTruncateDirective`. Tests unitaires.
- **T2** : jetons système et de composant, schéma de `packages/tokens/lib/theme-data.mjs`, README des tokens, `DESIGN.md`, catalogue régénéré.
- **T3** : suite navigateur (`tools/qa`) pour CA-1 à CA-8 ; stories Storybook des trois modes.
- **T4** : consommateurs : la maquette Syndeo et copro-ticket n'ont rien à changer si les valeurs par défaut leur conviennent ; vérifier qu'aucun n'utilise `--lc-truncate-speed`.

## 5. Écarts constatés
(à remplir à la livraison)

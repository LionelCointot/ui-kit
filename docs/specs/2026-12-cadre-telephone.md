# Spec : cadre d'application sur téléphone (transitions, barre d'onglets, en-tête de page, saisie compacte)

- **Statut** : Implémentée le 2026-11-30 (branche `feat/cadre-telephone`) ; validée par l'utilisateur le 2026-11-30
- **Auteur** : session principale
- **Date** : 2026-11-30
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement)

## 0. Fiche de cadrage
- **Demande** (mots de l'utilisateur, 2026-11-30) : « pour moi c'est un bug de ui kit » ; « est-ce que ça serait pas la page elle-même de décider si oui ou non elle cache la barre de navigation ? C'est plus souple » ; « je mettrais en titre au milieu en haut le sujet (si trop long, alors le texte défile de droite à gauche) » ; « la partie d'envoi de message […] sur une ligne mais mieux rendue visuellement » ; « conserver tabbar par section et naviguer par swipe ». Citation complète et décisions : copro-ticket, spec `docs/specs/2026-12-detail-telephone.md` (jalon J1d), dont la fiche cite l'utilisateur mot pour mot. Résumé : « corriger les transitions entre les vues » (« pour moi c'est un bug de ui kit »), « on n'a pas beaucoup de place pour discuter », barre du bas masquée sur le détail et « c'est la page qui décide », sujet centré qui « défile de droite à gauche » s'il est trop long, actions de la page en haut à droite, thème et déconnexion dans le menu, saisie « sur une ligne mais mieux rendue », onglets du panneau « i » parcourus « par swipe ».
- **Consommateur** : copro-ticket (détail d'une demande, menu).
- **Taille** : Fonctionnalité (kit).
- **Angles** : architecture (contrat public : données de route, emplacements, entrées), écran, sécurité fermée (aucune donnée ; titres en texte).

## 1. Existant et défauts constatés (diagnostic WebKit du 2026-11-30)
- `lcPageTransitions` (`layout/src/page-transitions/page-transitions.directive.ts`) :
  - `pages()` (`:155-157`) retient tout enfant de `<main>` hors copie, voile et `router-outlet` : un élément projeté avant l'outlet (bandeau d'une application) est animé comme une page et reçoit `min-block-size` (`:203`), ce qui pousse la vraie page hors de l'écran ;
  - focus du `h1` après chaque changement (`:173-174`), sans moyen pour une page de placer son propre focus ;
  - changement de rubrique de même niveau en glissement ; la cascade (`lcReveal`, `lcSplitText`) démarre dans la même image : la page glisse presque vide.
- `lc-app-shell` : barre d'onglets toujours affichée ; en-tête : emplacement `[lcShellHeader]` seulement (marque, actions globales).
- `lc-message-composer` (`forms`) : saisie sur plusieurs lignes, boutons sous le champ.
- `lc-sheet` (`overlay`) : hauteur de son contenu, au plus 92 dvh.
- `lc-tabs` : glissement entre panneaux déjà fourni (`lcSwipePanel`).
- `lcNavItem` : seulement sur `a`.

## 2. Objectifs
- **O1** : transitions correctes avec un élément hors route dans `<main>`, focus propre à une page, fondu entre rubriques de même niveau.
- **O2** : une route cache la barre d'onglets.
- **O3** : une page fournit son en-tête (titre centré défilant, sous-titre, actions).
- **O4** : saisie compacte, panneau pleine hauteur, action dans la navigation.

## 3. Hors périmètre
- Anchor positioning, `popover` déclaratif (ADR 0009).
- Nouvelle animation de cascade (le système de mouvement reste celui de l'ADR 0011).

## 4. Solution
- **Données de route** : une interface exportée par `layout`, `LcRouteData { lcPageTransition?: boolean; lcOwnFocus?: boolean; lcTabbar?: 'hidden' }`, lue en un seul endroit (`LcPageNav.resolve`, `page-nav.service.ts:27-37`, au `ResolveEnd` comme `lcPageTransition`) ; posée sur la route **feuille**. Une donnée de route est le mécanisme d'Angular pour qu'une page déclare son comportement sans code et avant son affichage : le cadre le connaît dès le début de la navigation (barre et page bougent ensemble), et rien ne paraît dans l'adresse.
- **K1** `pages()` ne retient que les frères de `<main>` qui suivent le `router-outlet` (les composants routés s'insèrent après lui), hors copies, voiles et bords (ajoutés à la fin, filtre actuel conservé) ; sans outlet enfant direct de `<main>`, aucune page n'est animée. Règle documentée dans la JSDoc de `lc-app-shell` : **tout contenu hors page se place avant l'outlet**.
- **K2** `lcOwnFocus: true` : le kit ne place pas le focus après la navigation vers cette route (la page le fait). Ailleurs, focus du `h1` une fois, sans défilement (actuel). Un changement des seuls paramètres de requête ne déplace pas le focus (actuel, CA-32 du harnais).
- **K3** Sur téléphone (largeur de la barre d'onglets), deux rubriques de même niveau (`levelOf(from) === levelOf(to)`) passent par le mode `fade` existant (`page-transitions.directive.ts:185`) ; la cascade de la page entrante (`lcReveal`, `lcSplitText`) démarre à la fin du fondu (la directive pose la durée du fondu sur `<main>`, la cascade l'ajoute à son délai). Glissement inchangé entre niveaux, et à toutes les largeurs au-dessus du téléphone (ADR 0011 inchangé).
- **K4** `lcTabbar: 'hidden'` : `LcPageNav.tabbarHidden` (signal public) ; `lc-app-shell` cache la barre d'onglets (sortie animée vers le bas, jetons de mouvement, `inert`) dès le début de la navigation et la remet ailleurs ; le `padding` bas de `main` suit ; sans effet au-dessus de la largeur de la barre.
- **K5** En-tête fourni par la page : directive `lcPageHeader` sur un `ng-template` de la page, inscrite dans un service du shell (`signal<TemplateRef | null>`) et rendue dans l'en-tête par `ngTemplateOutlet` tant que la page est affichée ; désinscription seulement si le gabarit courant est le sien (ordre de création et de destruction des pages). Zones repérées par attributs : `lcPageHeaderTitle` (centré ; c'est le `h1` de la page), `lcPageHeaderSubtitle` (dessous), `lcPageHeaderActions` (à droite). Avec un en-tête de page, le retour du shell est un chevron seul (nom accessible conservé). L'en-tête change en fondu (jetons ADR 0011), il ne glisse pas avec la page. Titre trop large : `lcMarquee`, **interne** au kit (`layout/src/page-header/`, appliquée à `lcPageHeaderTitle` par `hostDirectives`, non exportée, faute d'autre consommateur) : un passage de droite à gauche, arrêt au début avec « … », relancé au toucher ou au clic ; aucun défilement en mouvement réduit ; mesure par `ResizeObserver` ; le texte réel reste le nom accessible.
- **K6** `lc-message-composer` : entrée `compact` (booléen ; une seule option, donc à plat selon l'ADR 0010) : un seul rectangle, pièce jointe et envoi à l'intérieur, une ligne qui grandit jusqu'à `maxRows` par la mesure actuelle (`message-composer.component.ts:381-393`, sans `field-sizing`).
- **K7** `lc-sheet` : entrée `fullHeight` (`block-size: var(--lc-sheet-max-height)`). `lcNavItem` accepte `button[lcNavItem]` (action : icône, libellé ; icône seule et info-bulle en navigation repliée), **non inscrit au registre de navigation** (ni rubrique, ni onglet, ni niveau). `lc-theme-toggle` : entrée `labelled` (icône et libellé du thème courant, présentation d'élément de navigation, révélation en cercle conservée), posée dans `[lcShellNav]`.

## 5. Critères d'acceptation
Libellés des contrôles du harnais préfixés `CT-` (registre `tools/qa/criteres.json`) pour ne pas heurter les anciens `CA-n`.
- [x] CA-1 (K1) : avec un élément placé avant le `router-outlet`, pendant un glissement en avant et en arrière à 390×844, l'élément n'est pas dans la copie et sa hauteur ne change à aucune image ; le haut de la page entrante est dans [0, hauteur de l'écran] dès la première image ; un élément placé après l'outlet est traité comme une page (documenté). Harnais `tools/qa/page-transitions`, Chromium et WebKit.
- [x] CA-2 (K2) : sur une route `lcOwnFocus`, le focus n'est pas déplacé par le kit ; sur une autre, `activeElement` est le `h1`, un seul `focusin`, défilement inchangé ; seuls les paramètres de requête changent : le focus reste (CA-32 existant, cité). Harnais, Chromium et WebKit.
- [x] CA-3 (K3) : à 390 px, entre deux rubriques de même niveau, les animations de page ne portent que `opacity` (aucun `translate` ni `transform`) et, à la fin du fondu, la cascade a démarré ; entre niveaux, glissement inchangé (contrôles d'empilement existants) ; à 1280 px, comportement actuel ; en mouvement réduit, aucune animation. Harnais, Chromium et WebKit.
- [x] CA-4 (K4) : sur une route `lcTabbar: 'hidden'`, sous la largeur de la barre, la barre est cachée et `inert` dès la première image de la transition, et le `padding` bas de `main` ne la compte plus ; elle revient ailleurs ; au-dessus, rien ne change ; `LcPageNav.tabbarHidden` suit. Unitaire et harnais (Chromium).
- [x] CA-5 (K5) : l'en-tête de page s'affiche tant que sa page est là, disparaît avec elle, et l'en-tête de la page suivante n'est pas effacé par la destruction de la précédente ; titre (`h1`) centré, sous-titre, actions à droite ; chevron seul avec son nom accessible. Unitaire (TestBed et routeur).
- [x] CA-6 (K5) : titre qui tient : aucune animation ; trop long : une animation d'une itération puis `text-overflow: ellipsis` ; clic ou toucher la relance ; en mouvement réduit, aucune ; le texte entier reste le nom accessible ; texte modifié : mesure refaite ; `lcMarquee` n'est exporté d'aucun `public-api.ts`. Harnais (Chromium et WebKit) et test statique.
- [x] CA-7 (K6) : `compact` : vide, une ligne ; la hauteur du champ grandit avec le texte et reste ≤ `maxRows` lignes ; pièce jointe et envoi dans le champ ; envoi au clavier et `FormValueControl` inchangés ; sans `compact`, rien ne change. Harnais `message-composer-browser.mjs` (Chromium et WebKit) et unitaires.
- [x] CA-8 (K7) : `lc-sheet` `fullHeight` : hauteur = `--lc-sheet-max-height` ; `button[lcNavItem]` dans `lc-nav-list` (déplié : icône et libellé ; replié : icône et info-bulle) et absent du registre (ni onglet, ni rubrique) ; `lc-theme-toggle labelled` change le thème et montre son libellé. Unitaires et harnais.
- [x] CA-9 : stories pour chaque nouvelle option, `npm run catalogue:check`, `npx ng test ui-angular`, `npm run build`, `npm run qa` (Chromium) et `npm run qa -- --browser webkit` verts, hors échecs connus listés au jalon J2 : `axe-autres` (contrastes), `motion` `layout-app-shell--animation`, `perf` `lc-tree-table`.
- [x] CA-10 (K8) : la barre de page est en haut du contenu, avant l'outlet. Ordinateur (1280 px) : retour « < parent » visible, à gauche du titre, nom accessible, qui ramène au parent ; l'en-tête du cadre n'a que la marque et ses commandes ; titre à gauche, actions à droite. Téléphone (390 px) : en-tête du cadre caché et `inert`, barre en haut, titre centré, retour en chevron seul. Un seul `h1` exposé à chaque image, en avant et au retour. Harnais `tools/qa/page-header-browser.mjs` (Chromium et WebKit).

## 6. Tâches
- [x] K1, K2 (correctif, branche `fix/transitions-pages-routees`) : `pages()`, `LcRouteData`, `lcOwnFocus` (CA-1, CA-2).
- [x] K3 (fondu entre rubriques sur téléphone, cascade après le fondu) (CA-3).
- [x] K4 (`lcTabbar`, `tabbarHidden`) (CA-4).
- [x] K5 (`lcPageHeader`, `lcMarquee` interne) (CA-5, CA-6).
- [x] K8 (barre de page dans le contenu, `lcPageHeader` rendu par le shell en tête de `<main>`, avant l'outlet) (CA-5, CA-6, CA-10). Écarts : le registre garde la pose directe de `inert` / `aria-hidden` (sur un conteneur `lc-shell__page-bar-host`), car le shell ne retire la barre qu'une image après la page suivante (deux `h1` exposés sans elle) ; barre fixe au défilement sur téléphone seulement ; sur téléphone, une page à barre de premier niveau n'a plus de bouton de menu (l'en-tête est caché) : « Plus » de la barre d'onglets, ou retour par la barre.
- [x] K7 (`fullHeight`, `button[lcNavItem]`, `labelled`) (CA-8).
- [x] K6 (`compact`) (CA-7).

## 7. Questions ouvertes
- Fondu entre rubriques limité au téléphone : confirmé par l'utilisateur le 2026-11-30 (« Téléphone seul »), ADR 0011 inchangé.

## 8. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-11-30 | `architect` | spec | Réserves, intégrées | `button[lcNavItem]` hors registre ; contrat de K1 écrit (contenu hors page avant l'outlet) ; `LcRouteData` lu en un seul endroit, `tabbarHidden` ; K3 = mode `fade` existant par niveau, limité au téléphone ; `lcPageHeader` et zones par attributs, titre = `h1` ; `lcMarquee` interne ; `compact` à plat (ADR 0010), pas de repli `field-sizing` (mesure déjà là) ; `fullHeight` ; `lc-theme-toggle labelled`. |
| 2026-11-30 | `qa-engineer` | plan de test | Constats intégrés | CA reformulés en contrôles de navigateur sans pixel (`getAnimations`, `focusin`, `inert`, bornes de position) ; libellés `CT-` ; WebKit par `--browser webkit` ; échecs connus de J2 listés. |
| 2026-11-30 | `cadreur` | spec | Écarts, intégrés | Citation de l'utilisateur en §0 ; contrat public arrêté (plus de « nom en conception ») ; justification des données de route ; cascade strictement après le fondu. |
| 2026-11-30 | `senior-developer` | K1 | Écart noté | `area()` : la zone de la copie, du voile et du geste part du haut de la première page (sinon un contenu avant l'outlet décale la copie) ; sans page, ni copie, ni voile, ni geste. |
| 2026-11-30 | `senior-developer` | K3 | Écart noté | Fondu de `--lc-page-exit-duration` (190 ms) ; `lcReveal`, `lcSplitText`, `lcFill` et `lcDraw` attendent la fin du fondu (`--lc-page-fade-delay`, retiré par génération après les animations) ; attente déplacée dans `lcAnimationsSettled` (runtime du mouvement). |
| 2026-11-30 | `senior-developer` | K4 | Écart noté | Entrée de `lc-app-tabbar` nommée `away` (pas `hidden`, attribut natif) ; `tabbarHidden` rétabli sur navigation annulée ; le bouton de menu reste masqué sur une page à barre cachée (retour par le chevron ou le geste). |
| 2026-11-30 | `senior-developer` | K5 | Écarts notés | `LcMarquee` est une classe interne construite par `lcPageHeaderTitle` (ng-packagr refuse une directive hôte non exportée, NG3001), elle anime `translate` (ADR 0011) ; fondu d'entrée de l'en-tête seulement ; titre en texte seulement (`shortcut:`) ; relance au clic ou au toucher, pas au clavier (nom accessible complet) ; RTL non géré ; focus sur le `h1` de l'en-tête après navigation. |
| 2026-11-30 | `senior-developer` | K6, K7 | Écarts notés | `compact` : pièce jointe avant le champ dans le DOM (ordre du focus = ordre visuel), marge de zone sûre conservée. `lc-theme-toggle` en `ViewEncapsulation.None` (classes préfixées) pour le repli en navigation repliée ; `button[lcNavItem]` doit porter `type="button"`. |
| 2026-11-30 | `qa-engineer` | livraison | GO après correction | NO-GO sur l'extrait de la story `PageHeader` (corrigé, 402/402) ; CA-1 à CA-8 prouvés en Chromium et WebKit (CA-7 : WebKit KO pour des causes antérieures à J1d) ; échecs restants connus (`axe-autres`, `motion` `layout-app-shell--animation`, `perf` `lc-tree-table`) ou instables ; sous WebKit, 8 suites échouent déjà sur main (`ios-motion`, `thread`, `composer`, `reveal`, `reloading`, `card-stack-sortable`, `controls`, `geste` par CDP) : jalon J2. |
| 2026-11-30 | utilisateur | après livraison | Décision, à réaliser (K8) | Constat sur ordinateur : plus de retour, titre et état dans le bandeau du cadre. Demande : « que ce soit pas dans le header du shell le titre avec le status, mais dans la page avec la flèche de retour et le titre et le status » ; sur téléphone, version iOS « sans usine à gaz », « cacher le header du shell un peu ce qu'on a fait pour la navigation en bas ». K8 : l'en-tête de page (`lcPageHeader`) devient une barre en haut de la zone de contenu (retour, titre `h1`, sous-titre, actions), au même endroit à toutes les largeurs ; sur ordinateur sous l'en-tête du cadre, avec le retour « < Parent » visible ; sur téléphone, l'en-tête du cadre se cache quand la page a une barre (comme `lcTabbar: 'hidden'`) et la barre prend sa place (titre centré). Le shell n'a plus de mise en page propre à l'en-tête de page ; la pose directe de `inert` par le registre est retirée si la barre suit la page. Critères : CA-5 et CA-6 rejoués, plus CA-10 (ordinateur : retour visible et fonctionnel, marque seule dans l'en-tête du cadre, barre dans le contenu ; téléphone : en-tête du cadre caché et `inert`, barre en haut ; un seul `h1` exposé à chaque image). |

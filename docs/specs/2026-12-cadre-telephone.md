# Spec : cadre d'application sur téléphone (transitions, barre d'onglets, en-tête de page, saisie compacte)

- **Statut** : Brouillon (à valider par l'utilisateur)
- **Auteur** : session principale
- **Date** : 2026-11-30
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0011 (mouvement)

## 0. Fiche de cadrage
- **Demande** : copro-ticket, spec `docs/specs/2026-12-detail-telephone.md` (jalon J1d), dont la fiche cite l'utilisateur mot pour mot. Résumé : « corriger les transitions entre les vues » (« pour moi c'est un bug de ui kit »), « on n'a pas beaucoup de place pour discuter », barre du bas masquée sur le détail et « c'est la page qui décide », sujet centré qui « défile de droite à gauche » s'il est trop long, actions de la page en haut à droite, thème et déconnexion dans le menu, saisie « sur une ligne mais mieux rendue », onglets du panneau « i » parcourus « par swipe ».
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
- **K1** `pages()` ne retient que les frères qui suivent le `router-outlet` (les composants routés s'insèrent après lui) ; un élément placé avant l'outlet n'est ni copié, ni animé, ni redimensionné.
- **K2** Donnée de route `lcOwnFocus: true` : le kit ne place pas le focus après la navigation vers cette route (la page le fait). Le changement d'adresse sans changement de chemin (paramètres de requête) ne déplace pas le focus (comportement actuel, désormais testé).
- **K3** Changement entre deux rubriques de même niveau : fondu court (jetons de durée et de courbe du mouvement), sans translation ; glissement conservé entre niveaux (liste vers détail et retour, geste). La cascade de la page entrante joue après le fondu ou pendant, sans que la page soit vide plus que la durée du fondu.
- **K4** Donnée de route `lcTabbar: 'hidden'` : `lc-app-shell` cache la barre d'onglets (sortie animée vers le bas, `inert`), et la remet sur les autres routes ; lue au début de la navigation pour que la barre et la page bougent ensemble ; sans effet au-dessus de la largeur de la barre.
- **K5** En-tête fourni par la page : une directive sur un `ng-template` de la page (nom arrêté en conception, par exemple `lcShellPageHeader`) que `lc-app-shell` rend dans l'en-tête tant que la page est affichée : titre centré, sous-titre facultatif (pastille), actions à droite ; le bouton retour du shell reste à gauche, en chevron seul quand le titre de page est présent. Titre plus large que sa place : directive `lcMarquee` (point d'entrée principal) : un passage de droite à gauche, arrêt au début avec « … », relancé au toucher ou au clic ; aucun défilement en mouvement réduit ; texte entier comme nom accessible.
- **K6** `lc-message-composer` : présentation compacte (entrée à arrêter en conception, ADR 0010) : un seul rectangle, bouton de pièce jointe et bouton d'envoi à l'intérieur, une ligne qui grandit jusqu'à `maxRows` ; repli par script pour `field-sizing: content` (postérieur à Baseline 2024, ADR 0009) ; aide reliée au champ.
- **K7** `lc-sheet` : hauteur pleine (92 dvh fixes) en option ; `button[lcNavItem]` : action dans la navigation (icône, libellé ; icône seule et info-bulle en navigation repliée) ; `lc-theme-toggle` utilisable dans la navigation sous cette forme.

## 5. Critères d'acceptation
- [ ] CA-1 (K1) : avec un élément placé avant le `router-outlet`, pendant un glissement en avant et en arrière à 390×844, cet élément garde sa taille et n'est pas copié ; la page entrante a son haut dans l'écran dès la première image (scénario navigateur WebKit et Chromium, harnais `tools/qa/page-transitions`).
- [ ] CA-2 (K2) : sur une route `lcOwnFocus`, le kit ne déplace pas le focus ; sur une autre, le focus va au `h1` une fois, sans défilement ; changer seulement les paramètres de requête ne déplace pas le focus.
- [ ] CA-3 (K3) : entre deux rubriques de même niveau, aucune translation horizontale (fondu) ; entre niveaux, glissement inchangé ; en mouvement réduit, aucune animation.
- [ ] CA-4 (K4) : sur une route `lcTabbar: 'hidden'`, la barre d'onglets est cachée et `inert` ; elle revient sur une route sans cette donnée ; aucun changement au-dessus de la largeur de la barre ; le `padding` bas de `main` suit.
- [ ] CA-5 (K5) : l'en-tête fourni par la page s'affiche tant qu'elle est là et disparaît avec elle ; titre centré, sous-titre, actions à droite ; chevron seul et nom accessible du retour conservé.
- [ ] CA-6 (K5) : `lcMarquee` : un texte qui tient ne bouge pas ; un texte trop long défile une fois puis s'arrête avec « … » ; toucher ou clic le relance ; en mouvement réduit, aucun défilement ; nom accessible = texte entier.
- [ ] CA-7 (K6) : présentation compacte : une ligne vide, grandit avec le texte jusqu'à `maxRows` (avec et sans `field-sizing`), pièce jointe et envoi dans le champ, envoi au clavier et `FormValueControl` inchangés.
- [ ] CA-8 (K7) : `lc-sheet` pleine hauteur ; `button[lcNavItem]` dans `lc-nav-list` (déplié et replié) ; `lc-theme-toggle` dans la navigation.
- [ ] CA-9 : stories et catalogue à jour ; `npx ng test ui-angular`, `npm run build`, `npm run qa` (hors échecs connus de J2) verts.

## 6. Tâches
- [ ] K1, K2 (correctif, branche `fix/transitions-pages-routees`).
- [ ] K3 (fondu entre rubriques).
- [ ] K4, K5 (cadre : barre cachée par la route, en-tête de page, `lcMarquee`).
- [ ] K6 (saisie compacte).
- [ ] K7 (`lc-sheet` pleine hauteur, `button[lcNavItem]`, thème dans la navigation).

## 7. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|

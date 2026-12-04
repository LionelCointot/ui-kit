# Spec : carte entièrement cliquable (`lc-card` avec `a[lcCardLink]`)

- **Statut** : à réaliser (lot 3 de `2026-12-reste-a-faire-du-kit.md`), 2026-12-03. Dessin C4 validé par l'utilisateur.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0011 (mouvement : `transform` au survol, coupé sous mouvement réduit).
- **Dessin** : `docs/design/explorations/2026-12-saisie-en-tableau/C4-fleche-et-relief.html`, `C4-etats.png`, `C4-etats-sombre.png`, `C4-390.png`. (dossier supprimé le 2026-12-04, voir l'historique git)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (2026-12-03) : « la flèche, si il y a, on va dire, un lien, donc ça veut dire qui emmène quelque part, c'est bien qu'il y ait une flèche, mais j'aimerais juste une petite animation lorsqu'on passe sa souris dessus. Donc au survol, la carte se lève un peu, quoi. » Puis : « Ben normalement pour la carte c4 ui kit propose déjà l'animation non ? » (oui : `lc-lift`), et « C4 me convient ».
- **Besoin** : une `lc-card` qui mène quelque part se clique en entier, montre une flèche, et se soulève au survol de la souris. Une carte sans lien ne change pas.
- **Taille** : tâche. **Angles** : écran (dessin choisi), architecture légère (une directive de plus dans `layout`). Sécurité : sans objet (le kit ne touche pas à l'adresse, l'application la donne).

## 1. Solution
- Même mécanisme que `lc-kpi-card`, déjà dans le kit (`data/src/kpi-card/kpi-card-link.directive.ts`, `kpi-card.component.ts` lignes 47-49 et 60-61, `styles/ui-angular.css` lignes 196-208) : une ancre projetée dans la carte couvre toute la carte. Le kit ne dépend pas du routeur : l'application met `href` ou `routerLink` sur l'ancre.
- Nouvelle directive `LcCardLinkDirective`, sélecteur `a[lcCardLink]`, exportée par `layout`, projetée par `lc-card` (`<ng-content select="a[lcCardLink]" />`).
- Quand la carte contient cette ancre :
  - l'hôte porte `lc-card--linked` et se soulève au survol comme `lc-lift` (déplacement `--lc-lift-offset`, ombre `--lc-lift-shadow`, fond mélangé par `--lc-lift-surface-mix`, filet conservé), sans que l'application ajoute de classe ; rien sous mouvement réduit ni au toucher (règles actuelles de `lc-lift`) ;
  - une flèche `chevron-right` (`aria-hidden="true"`), en fin de ligne, centrée en hauteur, de la couleur du texte, comme le chevron de `lc-kpi-card` ;
  - au clavier : l'anneau de focus du kit entoure toute la carte, sans soulèvement ;
  - nom accessible : le texte de l'ancre ou son `aria-label`, écrits par l'application ; sans l'un ni l'autre, avertissement console en développement (`isDevMode()`), jamais d'exception.
- Sans ancre : la carte est inchangée (ni flèche, ni soulèvement, ni focus).
- Hors périmètre : un bouton ou un champ à l'intérieur d'une carte cliquable (une ancre ne doit pas contenir d'élément interactif) ; les propositions du designer non demandées par l'utilisateur (flèche bleue au survol, carte sans lien plus plate).
- Aucune couleur, taille ni durée en dur ; aucun libellé ajouté.

## 2. Critères d'acceptation
- [ ] **CA-1** : une `lc-card` contenant `<a lcCardLink href="/x">Ouvrir</a>` porte `lc-card--linked` ; elle contient un `lc-icon` `chevron-right` avec `aria-hidden="true"` ; sans ancre, ni la classe ni la flèche.
- [ ] **CA-2** (navigateur) : un clic au centre de la carte, hors du texte de l'ancre, navigue vers `href` (le point cliqué appartient à l'ancre : `elementFromPoint` rend l'ancre ou un descendant du pseudo-élément) ; idem près de chaque coin intérieur (à 8 px des bords).
- [ ] **CA-3** (navigateur, pointeur fin) : au survol, `transform` de l'hôte vaut le déplacement `--lc-lift-offset`, `box-shadow` contient l'ombre de `--lc-lift-shadow` et garde le filet `inset`, le fond change ; une carte sans lien survolée ne change pas.
- [ ] **CA-4** (navigateur) : sous `prefers-reduced-motion: reduce`, aucun `transform` au survol ; au focus clavier (Tab), l'anneau du kit (`outline` non nul de la couleur `--lc-sys-color-focus-ring`) entoure la carte entière (rectangle de l'ancre égal à celui de l'hôte, ± 1 px) et l'hôte n'a pas de `transform`.
- [ ] **CA-5** : une ancre sans texte ni `aria-label` produit un avertissement console en développement, une seule fois ; avec un texte, aucun avertissement.
- [ ] **CA-6** (navigateur) : axe sans violation sur la story des cartes cliquables, en clair et en sombre.
- [ ] **CA-7** (contraintes) : `LcCardLinkDirective` s'importe de `layout` ; `layout` n'importe aucun autre point d'entrée ; `npm run catalogue:check` passe ; aucun test existant de `lc-card` affaibli.
- [ ] **CA-8** (story) : une story « Cartes cliquables » reprend C4 : une grille de cartes à lien et une carte sans lien.

## 3. Tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation CA-1 à CA-8.
- [ ] **T1** (`senior-developer`) : directive, styles, story, export, catalogue, tests unitaires.

## 4. Relectures et écarts
- (à remplir)

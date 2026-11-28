# Spec : compléments du mouvement (empilement sur ordinateur, groupes, retraits, données des graphiques)

- **Statut** : Brouillon (2026-11-28), à valider par l'utilisateur
- **Auteur** : Lionel Cointot (rédaction Claude)
- **Date** : 2026-11-28
- **ADR liés** : [0011 Système de mouvement](../adr/0011-systeme-de-mouvement.md) (mécanismes réutilisés, aucun nouveau)
- **Complète** : [2026-12-mouvement-v2](2026-12-mouvement-v2.md) (§5.4.3 amendé pour l'ordinateur)
- **Consommateur** : copro-ticket (listes de demandes, journal d'audit, puis tableau de bord)

## 0. Fiche de cadrage

- **Demande, dans les mots de l'utilisateur** : « Il y aussi quelque bug d'animation ou manquante, je pense au "voir les donne" des hraphique qui n'a pas danimation d'ouverture/fermeture dans la demo, lorsque passe de liste à reglage, on voit la page reglage arrive mais ne pousse pas la page précédente ( un peu a l'ios) les table quand ils sont groupés il y a pas animation. Juste avant le dashboard, il faudrait regarder ce qu'il manque en animation »
- **Besoin en trois phrases** : l'audit du 2026-11-28 (navigateur réel, copro-ticket et Storybook) a relevé les interactions du kit qui changent la mise en page sans animation. L'utilisateur veut l'empilement façon iOS aussi sur ordinateur pour la navigation en profondeur, et des ouvertures, fermetures, retraits et réordonnancements animés. `lc-table` doit faire apparaître ses lignes en cascade comme `lc-data-table`.
- **Décisions prises pendant le cadrage** (2026-11-28, utilisateur, questions fermées) :
  - D-1 ordinateur : « Empilement iOS seulement en profondeur » (page plus profonde ou moins profonde) ; entre rubriques de même niveau, le fondu décalé actuel (comme Talmo) reste.
  - D-2 groupes de `lc-table` et lignes de `lc-tree-table` : « Ouverture et fermeture ».
  - D-3 retraits (fichier déposé, pièce jointe, ligne d'une liste) et réordonnancements : « Oui, sortie et glissement ».
  - D-4 cascade de `lc-table` : « Cascade intégrée à lc-table ».
  - D-5 (remarque de l'utilisateur, sans alternative ouverte) : « Voir les données » des graphiques s'ouvre et se ferme avec animation.
- **Taille** : fonctionnalité · **Angles ouverts** : écran (mouvement), architecture (réutilisation des primitives). Sécurité et données : fermé.

## 1. Contexte et problème

Audit du 2026-11-28 (journaux et captures : `scratchpad/audit-mouvement/`) : arrivent d'un coup le tableau de « Voir les données » de `lc-chart-frame` (432 → 760 px en une image), les groupes de `lc-table` et les lignes dépliées de `lc-tree-table`, les lignes de `lc-table` (pas de cascade, contrairement à `lc-data-table`), le retrait d'un fichier (`lc-file-upload`) ou d'une pièce jointe (`lc-message-composer`), le réordonnancement de `lc-list-editor`. Sur ordinateur, liste → détail se fait en fondu décalé, que l'utilisateur ne perçoit pas comme un changement de page.

## 2. Objectifs

- O1 : sur ordinateur, une navigation en profondeur empile la page comme sur téléphone (D-1).
- O2 : ouvrir et fermer les groupes de `lc-table`, les lignes de `lc-tree-table` et le tableau de « Voir les données » est animé (D-2, D-5).
- O3 : retirer un élément et réordonner une liste est animé (D-3).
- O4 : les lignes de `lc-table` apparaissent en cascade (D-4).

## 3. Hors périmètre

- Retour au geste sur ordinateur (reste < 768 px) ; transitions entre rubriques de même niveau (inchangées).
- Balisage propre à copro-ticket (cartes faites main, squelettes posés à la main, chiffres clés) : tâche copro-ticket séparée.
- Nouvelles durées ou courbes : tout réutilise les jetons de Motion v2.

## 5. Solution proposée

- **O1, `lcPageTransitions`** : sur ordinateur, quand la fonction de sens (inchangée, §5.4.3 de Motion v2) rend « avancer » ou « reculer » **à cause d'un changement de profondeur**, la zone de contenu joue l'empilement du téléphone (nouvelle page 100 % → 0 de la largeur de la zone, ancienne qui recule de 30 % avec voile, 500 ms `stack` ; inverse au retour). La barre latérale et l'en-tête restent immobiles. Même profondeur : fondu décalé actuel. La fonction de sens expose donc la cause (`depth` / `order` / `history`) ; un retour navigateur vers une page moins profonde compte comme profondeur.
- **O2, ouverture et fermeture** : mécanisme de `lc-disclosure` réutilisé (hauteur `grid-template-rows` 0fr → 1fr, opacité, jetons `disclosure.*` : 300 ms à l'ouverture, 100 ms à la fermeture). Tableau de `lc-chart-frame` : enveloppé comme un panneau de disclosure. Lignes de tableau (`<tr>`, qui ne se replient pas en hauteur) : à l'ouverture, les lignes du groupe ou des enfants entrent en cascade (`lcReveal`, rythme des lignes) ; à la fermeture, elles sortent (`lc-leave`, `lcReveal`) avant d'être retirées, et les lignes suivantes remontent par `lcFlip`. Le focus clavier reste sur le bouton de groupe ou la ligne parente (régression du 2026-11-28 sur `lc-tree-table` à ne pas reproduire).
- **O3, retraits et réordonnancement** : `lc-file-upload` et `lc-message-composer` : l'élément retiré sort (`lcReveal`, sortie) puis les suivants remontent (`lcFlip`) ; `lc-list-editor` : `lcFlip` sur les lignes. Le focus va à l'élément voisin, comme aujourd'hui.
- **O4, `lc-table`** : cascade d'entrée des lignes comme `lc-data-table` (classe de couche `rows`, 30 premières lignes, sans sortie animée au tri), y compris après le squelette.
- **Mouvement réduit** : état final immédiat partout ; jamais d'animation de hauteur.

## 6. Cas limites

- Groupe replié pendant que ses lignes entrent : la sortie l'emporte, pas de ligne fantôme.
- Tri ou filtre pendant une sortie : les lignes sortantes disparaissent sans attendre.
- 2 000 lignes de `lc-tree-table` : cascade plafonnée (30 lignes), suite `perf` non régressée (comparée à la médiane de `main`, la pire passe étant instable).
- Lien direct ou premier affichage : aucune animation de page (inchangé).

## 9. Plan de test

Suites existantes, cas ajoutés, aucune nouvelle suite : `page-transitions` (empilement sur ordinateur en profondeur, fondu en même niveau, retour navigateur), `treegrid` et `motion` (groupes et arbre : animations à l'ouverture et à la fermeture, focus conservé, mouvement réduit), `motion-final` ou `overlays-motion` (« Voir les données »), suite du composant pour fichiers et pièces jointes (`composer`), `flip` (liste éditable), `perf` en médiane, `unit` pour la fonction de sens (cause exposée).

## 10. Critères d'acceptation

- [ ] CA-1 (O1) : à 1280 px, liste → détail et retour jouent l'empilement dans la zone de contenu (nouvelle page depuis 100 % de la largeur de la zone, ancienne qui recule, 500 ms `stack`) ; barre latérale et en-tête immobiles ; Liste → Réglages (même niveau) garde le fondu décalé ; lien direct : aucune animation.
- [ ] CA-2 (O2) : ouvrir un groupe de `lc-table` et une ligne de `lc-tree-table` fait entrer les lignes en cascade ; les fermer les fait sortir avant retrait, les lignes suivantes glissent ; le focus reste sur le déclencheur ; sous mouvement réduit, aucune animation.
- [ ] CA-3 (O2) : « Voir les données » de `lc-chart-frame` s'ouvre et se ferme en animant hauteur et opacité aux jetons `disclosure.*` ; mouvement réduit : immédiat.
- [ ] CA-4 (O3) : retirer un fichier de `lc-file-upload` ou une pièce jointe de `lc-message-composer` fait sortir l'élément puis glisser les suivants ; réordonner `lc-list-editor` fait glisser les lignes ; le focus va au voisin.
- [ ] CA-5 (O4) : les lignes de `lc-table` entrent en cascade à l'arrivée des données (squelette compris), pas au tri.
- [ ] CA-6 : `perf` (médiane de 5 passes) sous 500 ms ; suites `axe`, `controls`, `snippets` vertes sur les stories touchées ; tests existants verts sans assertion retirée.

## 11. Découpage en tâches

- [ ] T1 `lcPageTransitions` : empilement en profondeur sur ordinateur (CA-1). M.
- [ ] T2 `lc-table` (cascade, groupes) et `lc-tree-table` (ouverture et fermeture) (CA-2, CA-5). M.
- [ ] T3 `lc-chart-frame` « Voir les données » (CA-3). S.
- [ ] T4 `lc-file-upload`, `lc-message-composer`, `lc-list-editor` (CA-4). S.
- [ ] T5 `perf` en médiane, stories touchées, catalogue, note de migration copro-ticket (CA-6). S.

## 12. Risques et questions ouvertes

- **Choix par défaut à confirmer** : empilement sur ordinateur à la largeur de la zone de contenu (pas de l'écran) ; fermeture de « Voir les données » à 100 ms comme les disclosures ; `perf` mesurée en médiane au lieu de la pire passe (instable : la pire passe dépasse aussi sur `main` sous charge).
- **Risque** : animation de sortie de `<tr>` et focus (régression connue sur `lc-tree-table`) ; à prouver en navigateur réel.
- **Questions ouvertes** : aucune.

## 13. Relectures et écarts

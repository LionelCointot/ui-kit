# Spec : des listes plus calmes (`lc-data-table`, `lc-filter-bar`, flèches de tri)

- **Statut** : En revue
- **Date** : 2026-12-27
- **ADR liés** : 0010 (réglages), 0012 (états), 0016 (textes longs)

## 0. Fiche de cadrage
- **Demande, mot pour mot** : « Faut avoir un peu de réflexion » (l'utilisateur, 2026-12-27), qui a donné une relecture de tous les écrans d'une application. Cinq constats reviennent au kit.
- **Règle du pilote** : un comportement par défaut ne change que s'il suit une décision de `DESIGN.md` ; sinon, un réglage.
- **Décidé par l'utilisateur, jamais codé** : bouton « Filtres », pastilles, « n sur total », plus d'entonnoir (D727, K-06) ; une flèche sur la seule colonne triée (n° 53) ; pastilles du téléphone sur une rangée qui défile (n° 28).
- **Besoin** : on voit la liste, pas ses outils. Les outils apparaissent quand ils servent.
- **Taille** : fonctionnalité, en deux livraisons. **Angles** : architecture et écran ouverts ; sécurité fermé (aucune donnée nouvelle).

## 1. Aujourd'hui
- Ordinateur : un entonnoir et une double flèche par colonne ; `lc-filter-bar` : un bouton par champ.
- Téléphone : « Filtres », un tri en liste déroulante, pastilles sur plusieurs rangées, « Tout effacer », compteur, même pour une ligne ou aucune ; cartes et outils rentrés de 16 px ; une carte touchée se teinte par cellules, à angles droits.
- Liste vide : cadre, en-tête et une phrase grise.

## 2. Hors périmètre
Pagination, colonnes au choix, recherche, vues enregistrées ; rendre toutes les colonnes triables par défaut (D735 q23, à faire à part) ; `lc-table` et `lc-tree-table`, sauf la flèche de tri.

## 3. Solution
### 3.1 Livraison A : par défaut, déjà décidé
- **Un seul bouton « Filtres (N) »** à toutes les largeurs, dans `lc-data-table` comme dans `lc-filter-bar`. Il ouvre le panneau du téléphone partout : `lc-sheet`, donc une feuille au téléphone et une carte centrée sur ordinateur, sans code de présentation nouveau ; les choix en cours survivent à un changement de largeur. Plus d'entonnoir dans les en-têtes ni de bouton par champ.
- **Dates** : le panneau ne force plus le sélecteur du système (`lcNativeDatePicker` retiré) ; `auto` choisit seul (ADR 0008).
- **Pastilles** : toujours montrées quand un filtre est actif ; l'entrée `chips` disparaît, elle ne servait qu'à choisir entre pastilles et entonnoirs. Toucher une pastille ouvre le panneau sur sa section, focus sur le champ ; en fermant, le focus revient à la pastille, ou à « Filtres » si elle n'est plus là. L'en-tête d'une colonne filtrée garde une marque et le dit au lecteur d'écran.
- **Une rangée** : « Filtres », les pastilles, « Tout effacer », le compteur. Téléphone : seules les pastilles défilent, bord estompé seulement s'il reste à voir (n° 28) ; à 320 px ou texte à 200 %, elles ont leur propre rangée. Ordinateur : elles passent à la ligne.
- **Tri** : une flèche sur la colonne triée seulement (n° 53), dans les trois tableaux ; sa place reste réservée, aucune colonne ne bouge. Les autres se trient en touchant leur nom, souligné au survol et au focus ; nom accessible et `aria-sort` inchangés.
- **Tri en cartes (téléphone)** [proposé, à montrer à l'utilisateur avant et après] : première section du panneau, avec « Ordre par défaut », appliquée par « Afficher » comme les filtres ; plus de liste déroulante dans la page. Changer le tri ne relance pas le compte. Propriété de colonne `sortLabels?: { asc: string; desc: string }` (« Plus récentes », « Plus anciennes ») ; sans elle, les libellés actuels. Sans filtre mais triable : le bouton s'appelle « Trier ».
- **Compteur** : « 2 sur 9 », seulement si des lignes sont cachées. Le résultat reste annoncé au lecteur d'écran. Un compte en attente se dit sur le bouton « Filtres » (`aria-busy`).
- **« Tout effacer (2) »** : à partir de deux filtres. Le tableau vidé par un filtre garde « Effacer les filtres » dans son message.
- **Cartes du téléphone** : au bord du conteneur ; toute la carte se teinte au survol et à l'appui, coins compris. Anneau de focus à l'intérieur ; les thèmes à cartes détachées gardent l'écart de leurs ombres.

**Retiré** : menu de l'entonnoir (gabarit, état, positions, piège de focus, info-bulle), boutons de champ de la barre, liste de tri, ligne de résumé, leurs styles, jetons et libellés. `column-filter.component` reste le corps du panneau ; Entrée dans un filtre texte applique.

### 3.2 Livraison B : des réglages
- `toolsFrom` : `number`, `0` (toujours), sur `lc-data-table` : la rangée d'outils, « Trier » compris, n'apparaît qu'à partir de ce nombre de lignes sans filtre (`LcPage.total`). Un filtre actif, de départ compris, la montre toujours. Une fois montrée, elle reste. Elle arrive avec les premières lignes ; en erreur avant toute réponse, elle n'est pas là.
- `emptyIcon` : `string`, absente : comme aujourd'hui. Donnée : chargé, sans ligne ni filtre, un `lc-empty-state` avec cette icône et `emptyMessage` remplace le tableau, sans en-tête ni cadre ; il garde le nom du tableau. Emplacement `[lcTableEmptyActions]` pour une action. Si le focus était dans le tableau, il passe à cet état.

## 4. Cas limites
- Panneau ouvert et fenêtre qui change de largeur : choix et focus gardés.
- `query.sort` donné par l'application au téléphone : visible dans le panneau.
- Dernière ligne supprimée, puis une ligne ajoutée : l'état vide et le tableau se remplacent sans perdre le focus.

## 5. Critères d'acceptation
**A**
- [ ] CA-1 (N) : à 1280 et 390 px, un seul bouton « Filtres », aucun entonnoir, dans le tableau et la barre ; valeurs, nombres, texte (Entrée) et plages de dates filtrent ; appliquer, annuler, changer de largeur pendant le choix ; focus rendu.
- [ ] CA-2 : flèche visible sur la seule colonne triée, dans les trois tableaux, sans déplacement des colonnes (N) ; nom accessible et `aria-sort` inchangés ; tri à la souris et au clavier.
- [ ] CA-3 (N) : en cartes, tri dans le panneau, `sortLabels` ou libellés actuels, « Ordre par défaut », « Trier » sans filtre ; annoncé une fois appliqué.
- [ ] CA-4 : compteur seulement si des lignes sont cachées ; résultat annoncé ; compte en attente ; « Tout effacer (2) » à partir de deux filtres.
- [ ] CA-5 (N) : une pastille ouvre sa section et y met le focus ; à 390 px les pastilles tiennent sur une rangée qui défile, chacune visible quand elle a le focus ; à 320 px et à 200 %, rien n'est coupé.
- [ ] CA-6 (N) : cartes et outils au bord du conteneur ; teinte sur toute la carte ; anneau et ombres entiers.
- [ ] CA-7 (N) : axe, quatre thèmes, couleurs forcées, sélecteur de date du kit dans le panneau sur ordinateur.
**B**
- [ ] CA-8 : `toolsFrom` : sous le seuil rien, au seuil la rangée ; filtre actif ; source locale et serveur ; erreur ; ne disparaît plus une fois montrée.
- [ ] CA-9 : `emptyIcon` : liste vide sans filtre, avec filtre, pendant le chargement, en erreur ; action ; nom ; focus.
- [ ] CA-10 : sans ces réglages, rien ne change au-delà de la livraison A.

## 6. Tâches
- [ ] T1 : flèches des trois tableaux (CA-2).
- [ ] T2 : panneau à toutes les largeurs, menu et boutons de champ retirés (CA-1, 5, 7).
- [ ] T3 : rangée unique, `chips` retirée, compteur, « Tout effacer » (CA-4, 5).
- [ ] T4 : tri dans le panneau (CA-3).
- [ ] T5 : cartes au bord et teinte (CA-6).
- [ ] T6 : `toolsFrom`, `emptyIcon` (CA-8 à 10).

Essais existants à reprendre, sans les affaiblir : `data-table.component.spec`, `filter-bar.component.spec`, `storybook-browser`, `data-table-narrow-browser`, `ios-motion-browser`, `press-browser`, `relief-surfaces.static`, stories du filtre de période. Fiches K-06 et K-13, `DESIGN.md` (n° 28, 53, ligne D592) avec chaque tâche.

## 7. Relectures et écarts
- 2026-12-27 : `architect` et `ui-ux-designer`, à revoir, corrigé. Écarté : panneau latéral sur ordinateur (il faudrait deux présentations ; la note demande « le panneau du téléphone »).

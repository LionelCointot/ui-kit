# Spec : appliquer au kit les choix d'interface du 2026-12-20

- **Statut** : Brouillon (cadrage ; à valider par l'utilisateur avant tout code)
- **Date** : 2026-12-20
- **Branche de travail prévue** : `feat/choix-d-interface-2026-12-20` (une évolution par commit)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (session Syndeo) : « faire des critiques pour justement prendre en compte ces nouvelles règles et les mettre à jour sur le kit et sur Syndeo ».
- **Besoin** : `DESIGN.md`, section « Décisions du 2026-12-20, à appliquer au code », liste 51 décisions sur les composants et les thèmes, avec l'état du code pour chacune. Cette spec les range en lots et y ajoute ce que deux critiques des écrans de Syndeo ont trouvé en plus. Rien n'est codé tant que l'utilisateur n'a pas validé, lot par lot.
- **Règle du kit** : un composant décrit un comportement, jamais un usage ; durées, seuils, libellés et couleurs sont des réglages (`CLAUDE.md`, « À ne pas faire »).
- **Taille** : Fonctionnalité, en plusieurs lots.
- **Angles ouverts** : Écran (tous) ; Architecture (nouveaux composants : point d'état, appui maintenu, palette, pied d'écran mobile) ; Sécurité et données : fermé (aucune donnée).

## 1. Décisions à confirmer avant de coder (touchent toutes les applications)
- n° 22 gris teintés de l'accent au lieu des neutres chauds ; n° 4 ombres teintées ; n° 17 à 19 titres à 24 ou 25 px et échelle de 1,25 ; n° 12 et 14 marges de 48 px. Chacune se montre en deux rendus (A et B, avec les vrais jetons) avant de coder.

## 2. Lots
Le détail de chaque décision et l'état du code : `DESIGN.md`, section « Décisions du 2026-12-20 ».

1. **Thèmes et jetons** : n° 2 (carte à plat par défaut), 8, 20, 21, 24, 86, 95 ; puis, après confirmation, 4, 22, 17 à 19.
2. **Mise en page** : n° 12 à 16, 63.
3. **Champs et contrôles** : n° 9, 26, 28, 31 à 36, 73, 99.
4. **Listes, tableaux, navigation** : n° 5, 6, 42 et 98, 50 (point d'état), 52, 53, 65, 80, 82.
5. **Messages et mouvement** : n° 40, 41, 43, 44, 45, 51, 60, 61, 66.
6. **Nouveaux composants** : n° 69 (appui maintenu, durée réglable), 78 (glisser une ligne), 96 (palette et Ctrl K).

## 3. Ajouts relevés par les critiques des écrans de Syndeo (2026-12-20)
Trace : dépôt syndeo, `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/critiques-2026-12-20/`.
- **Pied d'écran mobile** : une barre fixe en bas pour l'action principale d'un écran, au-dessus de la barre d'onglets (règle commune n° 67 ; critiques A19, B11).
- **Titre de la barre de page coupé sans « … »** sur téléphone et dans une grille étroite (`ui-angular.css:378-387`) : défilement ou « … » comme `lcTruncate` (critiques A12, B22).
- **Sous-menu flottant de `lc-nav-list` avec petits intitulés de groupe**, et largeur qui ne coupe pas les noms (critique A10).
- **Recherche texte dans `lc-data-table`** (aujourd'hui seulement des filtres par colonne).
- **Fond gris de l'en-tête de `lc-data-table`** réglable par jeton, comme `lc-table` (critique A8).
- **Symbole monétaire dans l'en-tête** avec `format: 'money'` (règle commune n° 54) ; **graphique sans légende** quand les courbes portent leur nom (n° 56).
- **Trait sous le titre de page** (`page.component.css:35`, 3 px, accent) : relevé comme décoration par Impeccable ; à montrer en deux rendus (critique A23).
- **Icônes manquantes** : `share`, `link`.

## 4. Plan de test
Les tests du kit (unitaires, Storybook, contrôles de contraste et d'espacement) pour chaque composant touché, au fil des commits ; la suite longue au passage sur `main`.

## 5. Questions ouvertes
- Ordre des lots, et lesquels faire d'abord.
- Les décisions de la section 1 (rendus A et B à montrer).

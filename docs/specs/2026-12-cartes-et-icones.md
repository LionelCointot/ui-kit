# Spec : cartes de choix illustrées et icônes par familles

- **Statut** : Implémentée le 2026-11-29 (main du kit) ; validée le 2026-11-29 (tâche K0 de la spec copro-ticket `docs/specs/2026-12-depot-guide.md`, validée par l'utilisateur ; ce document la précise pour le kit)
- **Auteur** : session principale
- **Date** : 2026-11-29
- **ADR liés** : 0009 (cible navigateurs, CDK), 0010 (options groupées)

## 0. Fiche de cadrage
- **Demande** (copro-ticket, mots de l'utilisateur) : dépôt guidé en cartes, « ils auront également une icône que la gestionnaire peut définir à partir des icônes disponibles » ; « on pourra rajouter des icônes, et même par familles » ; « il faudra réutiliser l'ensemble des composants de UIKit ».
- **Consommateur** : copro-ticket (dépôt guidé, Paramétrage).
- **Jalon** : J1c du plan de copro-ticket.
- **Taille** : Fonctionnalité (kit).
- **Angles** : architecture (registre d'icônes = contrat public, points d'entrée), écran (nouveaux composants), sécurité fermée (aucune donnée, noms d'icônes résolus dans le registre, jamais en HTML libre).

## 1. Existant
- `lc-choice-card` (`forms`) : carte autour d'un `input[type=radio][lcRadio]`, dans un `lc-radio-group` (groupe de choix natif, clavier des boutons radio, `FormValueControl`). Elle a un titre et une description, pas d'icône.
- Registre d'icônes (`src/lib/icon`, `default-icons.ts`, `provideLcIcons`) : environ 92 icônes Lucide, sans familles ni nom français.
- `lc-list-editor` (`forms`) : liste triable, sans icône par ligne.

## 2. Objectifs
- **O1** : `lc-choice-card` porte une icône facultative et sait se présenter en grande carte verticale (icône, titre, description).
- **O2** : le registre s'enrichit (eau, électricité, bâtiment, sécurité, propreté…) ; chaque icône a une famille et un libellé français, par des métadonnées à côté du registre ; la liste des noms est un contrat public figé par test.
- **O3** : un sélecteur d'icônes `lc-icon-picker` (`forms`), grille en ligne par familles, contrôle de formulaire.
- **O4** : `lc-list-editor` montre une icône facultative par ligne et un bouton qui demande à l'application d'en choisir une.

## 3. Hors périmètre
- Ouvrir le sélecteur dans une fenêtre ou un menu (l'application l'héberge dans son `lc-dialog`, `forms` n'importe pas `overlay`).
- Recherche par nom dans le sélecteur.
- Icônes envoyées par l'application hors registre.

## 4. Solution

### 4.1 `lc-choice-card` (K1)
- Entrée `icon` (nom du registre, facultatif) : affichée au-dessus du titre (`lc-icon`, décorative, `aria-hidden`).
- Entrée `layout` : `'row'` (défaut, l'actuel) ou `'tile'` (grande carte verticale, icône en tête, texte centré).
- Le choix reste un bouton radio natif dans `lc-radio-group` : clavier, focus, état choisi, `FormValueControl` du groupe, inchangés.
- Les cartes d'un groupe peuvent porter `lcReveal` (variante `card`) sous un `lcStagger` de l'application.

### 4.2 Registre et familles (K2)
- Icônes ajoutées (Lucide, même tracé que les autres) : au moins `droplet`, `droplets`, `zap`, `plug`, `flame`, `thermometer`, `wind`, `bug`, `tree-pine`, `car`, `door-open`, `lamp`, `paint-roller`, `hammer`, `shield`, `siren`, `volume-2`, `brick-wall`, `building`, `fence`, `sparkles` (liste exacte arrêtée en K2, chacune avec sa source Lucide).
- Métadonnées : `LC_ICON_CATALOG` (point d'entrée principal, fichier à part du registre, chargé seulement par qui l'importe) : pour chaque nom, `family` (clé stable : `water`, `electricity`, `heating`, `building`, `security`, `cleaning`, `outdoor`, `general`…) et `label` français (libellés anglais fournis par `LC_LABELS`, comme le reste du kit).
- Contrat : un test du kit fige la liste triée des noms du registre ; retirer ou renommer une icône fait échouer ce test (les noms sont stockés en base par les applications).

### 4.3 `lc-icon-picker` (K3)
- `forms`, contrôle de formulaire (`FormValueControl<string | null>`) : grille des icônes du catalogue, regroupées par famille (titre de famille, puis icônes).
- Chaque icône est un bouton radio du groupe (`radiogroup` par famille ou unique), avec le libellé français comme nom accessible ; flèches et Tab comme un groupe de choix ; la valeur choisie est le nom de l'icône.
- Entrée `families` (facultative) : restreindre aux familles données.
- Aucune dépendance vers `overlay`.

### 4.4 `lc-list-editor` (K3)
- `LcListEditorItem.icon?: string` : icône affichée en tête de la ligne (repli : aucune icône si le nom est absent du registre).
- Entrée `withIcons` (booléen) : montre l'icône de chaque ligne et un bouton « Changer l'icône de … » ; sortie `iconRequest` `{ id }`.

## 5. Critères d'acceptation
- [x] CA-1 (O1) : `lc-choice-card` avec `icon` affiche l'icône du registre, décorative (`aria-hidden`), le nom accessible restant le titre ; sans `icon`, rien ne change.
- [x] CA-2 (O1) : `layout="tile"` garde le bouton radio natif, le clavier du groupe et la valeur du `lc-radio-group` (mêmes tests que `row`).
- [x] CA-3 (O2) : chaque nom du registre a une entrée dans `LC_ICON_CATALOG` (famille et libellé), et inversement.
- [x] CA-4 (O2) : la liste triée des noms du registre est figée par un test ; les icônes ajoutées en K2 y sont.
- [x] CA-5 (O3) : `lc-icon-picker` présente les icônes par famille ; choisir une icône met sa valeur dans le contrôle ; flèches et Tab parcourent le groupe ; chaque icône a son libellé français comme nom accessible.
- [x] CA-6 (O3) : `families` restreint la grille ; `forms` n'importe aucun autre point d'entrée secondaire (test statique).
- [x] CA-7 (O4) : `withIcons` affiche l'icône de chaque ligne et un bouton qui émet `iconRequest { id }` ; une ligne sans icône ou avec un nom inconnu n'affiche pas d'icône ; sans `withIcons`, rien ne change.
- [x] CA-8 : catalogue (`CATALOGUE.md`) à jour, `npx ng test ui-angular`, `npm run build`, `npm run qa` (hors échecs connus du jalon J2) verts.

## 6. Tâches
- [x] K1 : `lc-choice-card` (`icon`, `layout`), stories, tests (CA-1, CA-2).
- [x] K2 : icônes ajoutées, `LC_ICON_CATALOG`, libellés, test de contrat (CA-3, CA-4).
- [x] K3 : `lc-icon-picker` et icône par ligne de `lc-list-editor` (CA-5 à CA-7) ; dépend de K2.

## 7. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-11-29 | code-reviewer | K1 | approuvé avec réserves | Flèches du clavier en mode `tile` non testées en jsdom (radios natifs) : elles viennent du radio natif et seront vérifiées dans le parcours de bout en bout de copro-ticket (C5). |
| 2026-11-29 | code-reviewer | K2 | approuvé avec réserves | `LC_ICON_CATALOG` ne porte que la famille ; les libellés (icônes et familles, français et anglais) sont dans `LC_LABELS.iconCatalog`, donc dans le paquet principal (quelques Kio) : écart accepté, à sortir dans un jeton chargé à la demande s'il gêne. 13 familles au lieu de 8, pour couvrir aussi les icônes d'interface (navigation, état, personnes, communication, données) ; le sélecteur les restreint par `families`. |
| 2026-11-29 | session principale | livraison | `npm run qa` | Seuls échecs : déjà connus (`axe-autres` contrastes, `motion` `layout-app-shell--animation`, `perf` `lc-tree-table`) ; `axe` `forms-date-input--animation` et `reveal` CA-9 en échec sous charge, verts à la relance. |

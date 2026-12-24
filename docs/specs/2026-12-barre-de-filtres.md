# Spec : barre de filtres indépendante (`lc-filter-bar`)

- **Statut** : Implémentée sur la branche `feat/filter-bar`, rendu à montrer à l'utilisateur avant toute intégration
- **Date** : 2026-12-24
- **ADR liés** : [0013](../adr/0013-fusion-de-composants-par-mode.md)

## 0. Fiche de cadrage
- **Accord de l'utilisateur** (2026-12-24) : une barre de filtres indépendante dans le kit, utilisable sans tableau, qui ne connaît que les champs qu'on lui donne et les choix cochés ; le tableau garde ses filtres actuels ; les deux peuvent partager les mêmes choix.
- **Besoin** : les filtres ne vivaient que dans `lc-data-table`. Une page qui montre les mêmes données autrement (carte, tuiles, graphique) devait garder un tableau et en cacher les lignes.
- **Taille** : fonctionnalité. **Angle ouvert** : écran.

## 1. Contrat public
`lc-filter-bar`, point d'entrée `@lionelcointot/ui-angular/data`.

| Nom | Type | Rôle |
|---|---|---|
| `source` (requis) | `LcDataSource<T>` ou `readonly T[]` | valeurs distinctes des menus et, sans `count`, nombre de résultats |
| `count` | `LcFilterCount` (`{ shown, total }`), `'auto'` (défaut), `null` ou `undefined` | compte fourni par la page |
| `columns` (requis) | `readonly LcDataColumn<T>[]` | les champs ; seuls ceux qui ont un `filter` ont un bouton |
| `query` (model) | `LcTableQuery` | les choix ; la même entrée que le tableau, `sort` est conservé tel quel |

**Mode par défaut (`count` non lié)**, limites : la barre appelle `source.rows` en plus de la requête de la page ; un changement de tri seul la relance ; le nombre est faux si `rows` ne rend qu'une page.

**Compte fourni** : la barre n'appelle jamais `source.rows`. `null` ou `undefined` = pas encore connu (le dernier compte reste, avec un signe d'attente). La feuille du téléphone dit « Appliquer », sans « Afficher n résultats » : la page ne connaît pas le compte de choix pas encore appliqués. Les erreurs de chargement sont à la charge de la page.

**Changement cassant** : `LcDataTableLabels` gagne la clé obligatoire `bar`.

La page filtre son propre contenu : `filterRows(rows, columns, query.filters)` pour des lignes locales, ou `source.rows(query)` de sa source.

## 2. Conception
- `lc-filter-bar` est un composant public mince au-dessus de la présentation « barre » de `lc-data-table`, choisie par un jeton interne non exporté. Menu, feuille, pastilles, résumés, annonces et clavier ont une seule implémentation.
- Pourquoi pas un mode public de `lc-data-table` (ADR 0013) : `caption` et `trackBy` sont requis par le tableau et sans objet pour la barre ; un mode public les rendrait facultatifs. La règle 1 de l'ADR est satisfaite pour la valeur et la vie privée, pas utilement pour le contrat : deux noms publics, un seul code.
- Écart à la consigne : rien n'est déplacé dans des composants à part. Extraire menu, feuille et pastilles aurait demandé de modifier des tests statiques existants qui lisent les fichiers du tableau, pour le même résultat visible. À faire si la présentation de la barre s'éloigne de celle du tableau.
- Contrat, rendu et comportement de `lc-data-table` inchangés.

## 3. Hors périmètre
- Le tri (la barre n'a pas de sélecteur de tri).
- Une recherche globale, des filtres enregistrés, une synchronisation avec l'adresse de la page.
- Toute intégration dans une application.

## 4. Critères d'acceptation
Tests : `packages/angular/data/src/filter-bar/filter-bar.component.spec.ts`.
- [x] CA-1 : aucun `<table>` dans la page ; un bouton par champ filtrable, aucun pour les autres.
- [x] CA-2 : un bouton ouvre le menu de l'entonnoir ; « Appliquer » écrit dans `query`, le bouton est marqué actif, la pastille et le compte suivent ; Échap ferme et rend le focus au bouton.
- [x] CA-3 : « Tout effacer » vide les filtres, garde le tri et rend le focus au premier bouton ; retirer la dernière pastille rend le focus au bouton de son champ.
- [x] CA-4 : sous 768 px, « Filtres (n) » et la même feuille que le tableau ; ni boutons par champ ni tri.
- [x] CA-5 : une barre et un tableau sur le même signal restent d'accord dans les deux sens.
- [x] CA-6 : sans champ filtrable, seul le compte est affiché.
- [x] CA-7 : la source en erreur montre une alerte avec « Réessayer ».
- [x] CA-8 : les tests existants de `lc-data-table` passent sans modification.
- [x] CA-9 : la barre ne dit ni « tableau » ni « lignes » (`LC_LABELS.dataTable.bar` : aide du menu, valeurs vides, erreurs) ; le tableau garde ses textes.
- [x] CA-11 : avec `count`, aucun appel à `source.rows` (feuille comprise) ; avec `[query]` et `(queryChange)` sur un service, un choix = une émission, une écriture du service = aucune.
- [x] CA-12 : sans pastille, la barre n'a pas de région « Filtres actifs ».
- [x] CA-10 : sous 768 px, les pastilles de la barre tiennent sur une rangée qui défile, bord estompé (`DESIGN.md` n° 28 ; vérifié sur captures, pas par un test).

## 5. Limites
- `LcDataTableLabels` gagne la clé `bar` : une application qui écrit tous ses libellés doit l'ajouter.
- **Écart** : `DESIGN.md` n° 28 n'est appliqué qu'à la barre ; les pastilles de `lc-data-table` passent toujours à la ligne (rendu du tableau inchangé).
- Le bord estompé est à droite (écriture de gauche à droite).
- Sans `count`, la barre appelle `source.rows` pour compter (limites au §1).
- Une barre et un tableau sur une source serveur qui fournit des `label` : chacun n'apprend un libellé qu'en ouvrant son propre filtre (`filter.format` évite cela).

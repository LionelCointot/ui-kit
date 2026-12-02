# ADR-0013 : Fusion de composants par mode

- **Statut** : Acceptée (2026-12-02)
- **Date** : 2026-12-02
- **Spec** : [2026-12-kit-restructure-j1f1](../specs/2026-12-kit-restructure-j1f1.md)

## Contexte
- Le catalogue propose des familles de composants qui ne diffèrent que par un réglage :
  - trois saisies numériques ;
  - le dialogue et le tiroir ;
  - deux badges ;
  - quatre champs géographiques.
- Le 2026-12-01, l'utilisateur a demandé de les réunir « dans le même composant avec un paramétrage ».
- La relecture d'architecture a montré qu'une fusion n'est pas toujours un gain. Fusionner des composants dont la valeur, le contrat de vie privée ou les entrées diffèrent :
  - remplace un type précis par une union ;
  - rend une garantie (« aucun texte ne quitte l'appareil ») dépendante d'une entrée ;
  - pousse vers des `switch` sur le mode qu'il faut retoucher à chaque nouveau mode.
- Contraintes :
  - contrat public (CLAUDE.md) ;
  - pas de rétrocompatibilité pendant la phase de développement (2026-11-21) ;
  - options groupées (ADR 0010) ;
  - valeurs des champs géographiques (ADR 0007).

## Options considérées
- **Ne rien fusionner, partager le code** : le doublon reste visible dans le catalogue, alors que l'utilisateur a demandé de le réduire.
- **Tout fusionner par un mode** : valeurs en union, garanties conditionnelles, gabarits à embranchements.
- **Fusionner selon une règle explicite** : retenue.

## Décision
1. Deux composants se fusionnent en un composant à mode seulement si trois conditions sont réunies :
   - ils ont le même type de valeur (contrat Signal Forms identique) ;
   - ils ont la même garantie de vie privée et de réseau ;
   - leurs entrées sont communes, à l'exception de celles que le mode rend sans objet.
   Sinon, ils restent séparés et partagent une base.
2. Le mode est une entrée nommée par ce qu'elle choisit : `format`, `placement`, `status`. Une entrée sans objet dans un mode est ignorée, avec un avertissement en développement (`isDevMode()`), jamais avec une exception.
3. La fusion garde l'apparence et le comportement de chaque mode. Seuls le nom et les entrées changent.
4. Application :
   - **Fusionnés** :
     - `lc-number-input` avec `format` ;
     - `LcDialogService` et `lc-dialog` avec `placement`, qui reçoivent le tiroir ;
     - `lc-badge` avec `status` ;
     - `lc-code-select` avec `level: 'region' | 'department'`.
   - **Séparés** : `lc-commune-input` et `lc-address-input`, car leur valeur est un objet et leur texte est envoyé à l'API publique.

## Conséquences
- Le catalogue perd 6 composants. Les consommateurs sont corrigés dans la même passe. Les renommages sont des changements cassants, signalés dans les commits (`!` ou pied `BREAKING CHANGE:`) pour le CHANGELOG.
- Les jetons suivent le composant fusionné : `--lc-status-badge-*` devient `--lc-badge-status-*` et `--lc-status-badge-radius` devient `--lc-badge-radius`. Les classes et jetons du tiroir (`lc-drawer-*`, `--lc-drawer-*`) restent, car ils nomment la mise en page du panneau latéral.
- ADR 0007 est amendé : `lc-code-select` (région, département) renvoie un code, et ses filtres sont inchangés.
- Ajouter un mode à un composant fusionné touche ce seul composant. Ajouter une famille de valeur différente donne un nouveau composant, pas un nouveau mode.
- Risque : un composant à mode qui grossit au fil des modes. La règle 1 le borne, et la relecture d'architecture l'applique.

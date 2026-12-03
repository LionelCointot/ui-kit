# ADR-0014 : Portée de couleurs locale d'un composant

- **Statut** : Proposée (2026-12-03)
- **Date** : 2026-12-03
- **Spec** : [2026-12-cadre-couleurs-d-entete](../specs/2026-12-cadre-couleurs-d-entete.md)

## Contexte
- Une application veut un en-tête de `lc-app-shell` d'une autre couleur que la page (en-tête sombre sur page claire). Tout ce que l'en-tête contient doit rester lisible : texte, boutons plats, champ, avatar, filet, anneau de focus.
- Les composants du kit lisent les rôles `--lc-sys-color-*` (ADR 0001). Aujourd'hui aucun composant du kit ne redéfinit un rôle `sys` : deux applications le font à la main, dans leur feuille de style, sur `.lc-shell__header` (une douzaine de rôles, avec des `color-mix`).
- Décision de l'utilisateur (2026-12-03) : ces couleurs sont « purement du thème » ; elles se donnent dans le fichier de thème, pas dans le style de l'application.
- Faits vérifiés :
  - `lc-tokens build` émet déjà tout jeton écrit dans le fichier du thème, y compris un jeton de composant (`packages/tokens/lib/tokens.mjs`, `productThemeFilter`) ;
  - un jeton déclaré par le kit a une valeur sur `:root`, résolue sur `:root` : il ne suit pas une redéfinition locale des rôles `sys`, et il ne peut pas servir de déclencheur « absent = rien ne change » ;
  - une propriété personnalisée dont la valeur référence une variable absente, sans repli, est invalide et n'hérite pas.
- Contraintes : contrat public (jetons), aucune couleur ni pourcentage en dur, rien ne change pour les applications qui ont déjà leur contournement, contraste contrôlé (`lc-tokens check`).

## Options considérées
- **Laisser chaque application redéfinir les rôles** : écarté par l'utilisateur ; le calcul des teintes est recopié, sans contrôle de contraste, et un jeton de composant résolu sur `:root` (fond du champ) ne suit pas.
- **Un second thème complet pour l'en-tête** (`data-theme` posé sur l'en-tête) : une cinquantaine de rôles à écrire pour trois couleurs voulues ; les rôles de statut et de graphique n'ont pas à changer.
- **Des jetons d'en-tête par composant** (`--lc-button-header-*`, `--lc-input-header-*`…) : chaque composant connaîtrait l'en-tête ; tout nouveau composant posé dans l'en-tête demanderait ses jetons.
- **Une portée de couleurs locale, déduite de quelques jetons du thème** : retenue.

## Décision
1. Un composant conteneur peut redéfinir, **pour ses descendants**, les rôles `--lc-sys-color-*` de surface, de texte, de filet, d'accent et de focus. C'est une « portée de couleurs locale ». Les rôles de statut, de graphique et d'élévation ne sont pas redéfinis.
2. La portée se donne par le **thème** : un fond (jeton existant du composant), une couleur de texte, et en option un accent et son texte. Les autres rôles sont **déduits** par mélange du fond et du texte ; les forces des mélanges sont des jetons du composant, déclarés par le kit et réglables par le thème.
3. **Déclencheur** : le jeton de couleur de texte, que le kit ne déclare pas (aucune valeur sur `:root`). Absent, chaque rôle garde la valeur de la page, au pixel près. Mécanisme : alias privés des rôles de la page sur l'hôte, teintes dans des intermédiaires privés, puis `--lc-sys-color-x: var(--_teinte-x, var(--_page-x))`.
4. **Priorité** : les règles de portée ont une spécificité nulle (`:where()`). Une feuille d'application qui redéfinit déjà ces rôles sur le même élément garde la main.
5. **Jetons de composant** : un jeton `--lc-<composant>-*` de couleur déclaré sur `:root` et qui référence un rôle redéfini est redéclaré dans la portée, par un bloc **généré** à partir des fichiers de jetons ; un contrôle échoue si le bloc est périmé.
6. **Contraste** : `lc-tokens check` contrôle les paires de la portée (texte, texte discret, texte sur accent, filet fort) quand le thème pose le déclencheur.
7. Ce qui est rendu hors du conteneur (panneaux CDK, feuilles, info-bulles) garde les couleurs de la page.
8. Première application : l'en-tête de `lc-app-shell` et sa barre de page. Une autre portée (un bandeau, un volet) demande un consommateur identifié et suit ces sept règles.

## Conséquences
- Une application colore son en-tête par trois ou quatre lignes de son fichier de thème ; les contournements des applications peuvent être retirés chez elles, sans urgence (règle 4).
- Le kit porte un motif nouveau : des rôles `sys` qui ne valent pas la même chose partout dans la page. Un composant qui lit un rôle par un jeton déclaré sur `:root` doit figurer dans le bloc généré (règle 5), sinon il garde la couleur de la page : le contrôle de péremption est la garde.
- Les mélanges (`color-mix`) sont dans la cible navigateurs (Baseline 2023).
- Le contrôle de contraste calcule les mélanges hors du navigateur (interpolation sRGB) : à tenir aligné avec le CSS, par un test qui compare les deux sur un thème de démonstration.
- Risque : une portée qui grossit (rôles ajoutés un à un). La règle 1 borne la liste ; l'ajouter à un autre composant passe par la règle 8.
- Limite : en contrastes forcés, la portée ne s'applique pas (couleurs du système).

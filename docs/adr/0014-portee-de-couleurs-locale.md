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
2. La portée se donne par le **thème** : un fond (jeton existant du composant), une couleur de texte, et en option un accent et son texte, en littéraux, admis par `lc-tokens check` dans une liste fermée. Les autres rôles sont **déduits** par mélange du fond et du texte ; les forces des mélanges sont des propriétés privées de la portée, écrites une fois côté outil (un test compare les deux) ; elles deviennent des jetons à la première demande d'un thème.
3. **Déclencheur** : le jeton de couleur de texte, que le kit ne déclare pas (aucune valeur sur `:root`). Absent, chaque rôle garde la valeur de la page, au pixel près. Mécanisme : alias privés des rôles de la page sur l'hôte, teintes dans des intermédiaires privés, puis `--lc-sys-color-x: var(--_teinte-x, var(--_page-x))`.
4. **Priorité** : les règles de portée ont une spécificité nulle (`:where()`). Une feuille d'application qui redéfinit déjà ces rôles sur le même élément garde la main.
5. **Jetons de composant** : un jeton `--lc-<composant>-*` de couleur a sa valeur résolue sur `:root` et ne suit pas la portée. Les composants posables dans le conteneur qui en lisent forment une **liste fermée** ; leurs jetons sont redéclarés dans la portée avec le même motif que les rôles (alias de la valeur de la page, puis repli), donc sans effet quand le déclencheur manque. Un test statique échoue si un jeton d'un composant de la liste manque.
6. **Contraste** : `lc-tokens check` contrôle les paires de texte de la portée (texte, texte discret, texte sur accent) quand le thème pose le déclencheur. Les jetons de la portée sont des couleurs opaques (une couleur translucide est refusée : son contraste ne se calcule pas). Si le thème ne pose que l'accent, ou que son texte, l'autre vaut la valeur de la page, et la paire est contrôlée ainsi. Le texte le plus pâle (`on-surface-subtle`) n'est pas contrôlé, comme sur la page.
7. Ce qui est rendu hors du conteneur (panneaux CDK, feuilles, info-bulles) garde les couleurs de la page.
8. Première application : l'en-tête de `lc-app-shell` et sa barre de page. Une autre portée (un bandeau, un volet) demande un consommateur identifié et suit les règles 1 à 7.

## Conséquences
- Une application colore son en-tête par trois ou quatre lignes de son fichier de thème ; les contournements des applications peuvent être retirés chez elles, sans urgence (règle 4).
- Le kit porte un motif nouveau : des rôles `sys` qui ne valent pas la même chose partout dans la page. Un composant ajouté dans le conteneur et qui lit un jeton de couleur déclaré sur `:root` doit entrer dans la liste de la règle 5 (deux lignes par jeton), sinon il garde la couleur de la page.
- Les références d'un thème sont résolues sur `html`, pas dans le conteneur : les jetons de la portée sont des littéraux.
- Limite : une application qui garde une redéfinition à la main **et** pose le déclencheur cumule les deux ; la redéfinition se retire dans la même passe.
- Dette connue : une seconde portée dupliquerait la liste des rôles ; à factoriser à ce moment-là. Les alias de la page sont posés sur l'hôte du composant : une portée hors de cet hôte les repose sur le sien.
- Limite : l'éditeur de thème du navigateur (`theme-builder`) ne connaît pas les jetons de la portée ; il les signale comme inconnus. Ils s'écrivent dans le fichier de thème et se contrôlent par `lc-tokens check`.
- Limite : les rôles de statut ne sont pas redéfinis (règle 1) : le rouge d'un champ en erreur posé dans le conteneur est celui de la page, son contraste sur un fond très différent n'est pas contrôlé.
- Les mélanges (`color-mix`) sont dans la cible navigateurs (Baseline 2023).
- Le contrôle de contraste calcule les mélanges hors du navigateur (interpolation sRGB) : à tenir aligné avec le CSS, par un test qui compare les deux sur un thème de démonstration.
- Risque : une portée qui grossit (rôles ajoutés un à un). La règle 1 borne la liste ; l'ajouter à un autre composant passe par la règle 8.
- Limite : en contrastes forcés, la portée ne s'applique pas (couleurs du système).

# Spec (brouillon, sans code) : cadre de l'application, couleurs de l'en-tête

- **Statut** : **décidé, à réécrire au lot 2 ou 3** (2026-12-03) : Q1 et Q2 sont tranchées (voir ci-dessous), la proposition technique n'est pas réécrite ; aucun code. Sorti de la passe « menu latéral qui reste en place » (`2026-12-cadre-menu-en-place.md`) après relecture par `architect` et `qa-engineer` : ce n'est pas un ajout de jetons, c'est un motif nouveau.
- **Auteur** : session principale
- **ADR liés** : 0001 (tokens à trois couches). **ADR nouveau à écrire avant le code** : « portée de couleurs locale d'un composant » (numéro suivant).

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
- **Besoin en deux phrases** :
  - Une application peut donner à l'en-tête de `lc-app-shell` une couleur de fond et une couleur de texte ; tout ce qu'elle y pose (texte, boutons plats, champ, avatar, filet, anneau de focus) reste lisible sans qu'elle redéfinisse elle-même les jetons `sys`.
  - Rien ne change pour une application qui n'emploie pas les propriétés nouvelles, **y compris celles qui portent déjà leur propre contournement**.
- **D'où vient le besoin** : deux applications qui consomment le kit redéfinissent aujourd'hui, dans leur propre feuille de style, une douzaine de jetons `sys` sur `.lc-shell__header`.
- **Questions pour l'utilisateur** (une seule décision suffit pour lancer) :
  - **Réponse de l'utilisateur (2026-12-03, `2026-12-reste-a-faire-du-kit.md` §3)** : « Ben c'est du style non? C'est purement du thème normalement ». Les couleurs de l'en-tête viennent du thème (jetons de composant) ; la barre de page a son jeton, par défaut aux couleurs de la page.
  - **Q1** : faire porter ces couleurs par le kit (cette spec), ou laisser chaque application garder ses quelques lignes de style ? Le gain est de la propreté, pas une fonction nouvelle à l'écran.
  - **Q2**, si oui : hors téléphone, la barre de page est sous l'en-tête. Doit-elle rester aux couleurs de la page (proposé), ou prendre celles de l'en-tête ?

## 1. Proposition (à reprendre si Q1 est « oui »)
Quatre propriétés CSS publiques, facultatives, à poser sur `lc-app-shell` ou un ancêtre :

| Propriété | Rôle | Sans elle |
|---|---|---|
| `--lc-shell-header-color` | texte et icônes de l'en-tête ; déclenche les teintes déduites | l'en-tête lit les jetons de la page, comme aujourd'hui |
| `--lc-shell-header-accent` | fond des éléments d'accent dans l'en-tête (bouton plein, avatar) | le `primary` de la page |
| `--lc-shell-header-on-accent` | texte sur cet accent | idem |
| `--lc-shell-page-bar-background` | fond de la barre de page | `--lc-shell-header-background` |

Teintes déduites du fond et de la couleur, par `color-mix(in srgb, …)` : fond d'un champ (12 % vers le texte), texte secondaire (15 % vers le fond), texte discret (30 %), filet (25 %), filet fort (65 %), anneau de focus (la couleur). Les panneaux ouverts depuis l'en-tête sont rendus hors de lui et gardent les jetons de la page. Sur téléphone, la barre de page qui remplace l'en-tête reçoit la même portée.

## 2. Ce que les relectures ont établi
**`architect`, 2026-12-03 (tient avec corrections)**
1. **Le mécanisme écrit d'abord était faux** : une propriété personnalisée dont la valeur référence une variable absente, sans repli, devient invalide ; elle n'hérite pas de son parent. Écriture qui tient, sans JavaScript : les rôles `sys` de la page sont copiés dans des alias privés sur l'hôte ; chaque teinte déduite est un intermédiaire privé sur l'hôte ; l'en-tête écrit `--lc-sys-color-x: var(--_teinte-x, var(--_page-x))`. Un intermédiaire dont une variable manque est invalide, et le repli rend la valeur de la page.
2. **Collision avec les applications existantes** : cette redéclaration est toujours posée sur l'en-tête, avec la spécificité de l'encapsulation (0,2,0). Elle écraserait les redéfinitions que les applications portent déjà sur `.lc-shell__header` (0,1,0) : leur en-tête deviendrait illisible à la mise à jour, alors qu'elles n'emploient rien de nouveau. À régler par une spécificité nulle (`:where()`, règles dans la feuille globale) ou une couche (`@layer`), et à prouver par un critère dédié.
3. **`color` de l'en-tête** : l'hôte pose `color` déjà résolu ; l'en-tête et la barre de page du haut doivent le reposer sur le rôle `on-surface` local.
4. **Les jetons de composant résolus à la racine ne suivent pas** : `--lc-input-background` et `--lc-input-border` (et ceux d'autres composants) sont calculés sur `:root`. Redéfinir `sys` dans l'en-tête ne les atteint pas. **Vérifié à l'écran dans une application** : le champ de recherche de son en-tête n'est lisible que parce qu'il est en lecture seule (fond « enfoncé ») ; son filet garde la couleur de la page, et un champ modifiable aurait un fond blanc sous un texte blanc. Il faut redéclarer dans la portée les jetons du champ, et le dire dans l'ADR.
5. **ADR nécessaire** : l'ADR 0001 dit qu'un composant ne lit que ses jetons, avec repli sur `sys` ; aucun composant du kit ne redéfinit aujourd'hui un `--lc-sys-*`. L'ADR doit dire que seules des propriétés publiques `--lc-<composant>-*` déclenchent la redéfinition, que les mélanges sont littéraux, et que le contraste n'est plus garanti par construction ni vérifié par `lc-tokens check`.
6. **Barre de page hors téléphone** : avec un fond d'en-tête sombre, elle garde le texte de la page sur ce fond sombre tant que l'application n'a pas posé `--lc-shell-page-bar-background` (question Q2).
7. Précédents de propriétés sans valeur dans les jetons générés : `--lc-shell-nav-duration`, `--lc-shell-aside-width` ; elles ne sont documentées qu'en partie. Les quatre propriétés devront être écrites dans le commentaire du composant et reprises par le catalogue.

**`qa-engineer`, 2026-12-03 (testable avec corrections)**
- Une valeur calculée de jeton se lit par une sonde (`background: var(--jeton)`) puis une normalisation (canvas), pas par `getPropertyValue` (qui rend le texte non résolu) ; les attendus se calculent dans le test par interpolation sRGB (± 1 par canal, ± 2 pour les mélanges) ; le contraste se calcule après composition sur le fond de l'en-tête ; le focus se prend par un vrai `Tab`.
- Critères à écrire : jetons de l'en-tête égaux à ceux de l'hôte sans la couleur (thèmes clair et sombre) ; entrées chiffrées (fond `#101828`, texte `#f8fafc`) ; contraste d'au moins 4,5 pour le texte d'un champ **modifiable** et pour le texte discret, dans les deux sens (fond sombre, fond clair) ; menu ouvert depuis l'en-tête aux jetons de la page ; accent ; barre de page (téléphone, ordinateur, fond propre, en-tête resté) ; couleur donnée sans fond ; contrastes forcés ; application qui redéfinit déjà des `sys` sur `.lc-shell__header` sans les propriétés nouvelles : rien ne change.

## 3. Hors périmètre
- Verrouiller le schéma de couleurs d'une application (`color-scheme`) : reste dans l'application.
- La mise en page de la barre de page sans action ni sous-titre.

# K-18 · Coque d'application : menu, en-tête, barre du bas, tiroir        Classe : D    Statut : en vigueur ; n° 63 pas codé

**Rôle** : naviguer entre les rubriques.

**Composants du kit** : `lc-app-shell` (`navMode`, `navOpen`, `navCollapsed`, `navLabel`, `navSticky` : `layout/src/app-shell/app-shell.component.ts:129`), emplacements `[lcShellHeader]` et `[lcShellNav]` ; `lc-nav-list`, `lc-nav-group` (`label`, `collapsible`, `expanded`), `a[lcNavItem]` (`icon`, `badge`, `primary`, `tabLabel`, `subItems`) ; `lc-app-tabbar` (4 rubriques au plus, `LC_TABBAR_MAX_TABS`) ; `lc-shell-search`.

**Une seule façon** (portés ici, choix de colonne « kit » : n° 40, 63, 82, 95, 96 ; ce que dit le code s'écrit « comportement du code » ; n° 91 à 94 : exemples d'application, décisions consignées dans le projet Syndeo, non comptés ; n° 23 et 47 : portés par C-06)
- En-tête : fond neutre, ombre `shadow-1`, sans filet ; marque, recherche, profil. La recherche peut aussi être une loupe à toutes les largeurs (`lc-shell-search`, `collapse="always"`), au choix de l'application.
- Entrée de menu : libellé sur **une ligne**, coupé par « … » ; **44 px** de haut ; pas de trait d'accent ; fermeture du sous-menu du panneau flottant en **300 ms** ; le kit fournit `a[lcNavItem]` et le sous-menu de `lc-nav-list` (`subNav`). Exemple d'application : n° 92 (mêmes valeurs, décision consignée dans le projet Syndeo), non compté.
- **Seuil de mise en page du téléphone : 768 px** (`LC_PHONE_QUERY`, `layout/src/phone-query.ts`), porté ici pour tout le kit : barre du bas, tableaux en cartes, dialogues en feuilles ; aucune autre valeur de mise en page écrite à la main (exemples d'application : D591, n° 94, décisions consignées dans le projet Syndeo). **Deux composants ont encore un seuil propre de 480 px dans le code** : le toast (K-05, MSG-03) et `fullWidthMobile` de l'envoi de fichier (K-20) ; D738 q26 : ils suivent ce seuil de 768 px (écart de code connu, à aligner).
- **Contrôle aux largeurs** 360, 768 et 1 280 px (1 024 px : à confirmer), sans défilement horizontal de page.
- Compteur d'entrée : texte discret ; menu replié : un point (n° 82). Une pastille de compteur à « 99+ » (MSG-13) ne vaut que pour une icône de la barre du bas ; une entrée du menu n'en a pas (DESIGN.md du kit, MSG-13 : « le compteur du menu reste un texte discret, n° 47, 82 »). Pastille de compteur sur la barre du bas : aucun choix ne la prévoit ni ne l'interdit (à confirmer). Lecture combinée avec le n° 47 (un nombre qui dit seulement « combien » en texte muet ; en rouge (`error`) seulement ce qui demande une décision ; un point pour « ça a changé ») : lecture retenue (D738 q30) : à coder (« demande une décision », « a changé », point du menu replié). Point du menu replié (D739) : rouge (`error`) si l'application dit que l'entrée a quelque chose « à décider », sinon `primary` ; quelles entrées comptent « à décider » est un réglage de l'application ; le nom lu par le lecteur d'écran : (proposé, à confirmer).
- Recherche : Ctrl K (⌘ K) ouvre la recherche (n° 96).
- Le tiroir reprend les mêmes groupes, un niveau par groupe.

**Selon l'endroit** ([C-01](../../.claude/skills/common-ui-rules/references/fiches/C-01-mise-en-page.md), [C-08](../../.claude/skills/common-ui-rules/references/fiches/C-08-navigation.md))

| Endroit | Représentation |
|---|---|
| 1 024 px et plus | menu latéral 16 rem, réductible à 4,5 rem (DESIGN.md, Layout) |
| 768 à 1 023 px | **barre d'icônes toujours visible, pas de tiroir** (n° 63) |
| Téléphone (moins de 768 px) | barre du bas : 3 rubriques et « Plus » (menu complet en tiroir), libellés de 12 px au moins (n° 95 ; le nombre de rubriques est un choix d'application, exemple d'application : n° 93, 3 rubriques et « Plus », décision consignée dans le projet Syndeo) |
| Dialogue, feuille | sans objet |
| Formulaire de parcours | barre du bas cachée seulement pendant la saisie (`lcTabbar: 'hidden'`) (D735 q18) |

**États** : entrée active · survol · focus à l'intérieur · replié · tiroir ouvert (focus piégé, Échap ferme) ; mouvement du tiroir 280 ms à l'ouverture, 200 ms à la fermeture (n° 40).

**Interdit** : arbre dans le menu ; libellé sur deux lignes ; tiroir entre 768 et 1 023 px ; « Plus » vide.

**Source** : choix n° 40, 63, 82, 95, 96 de l'utilisateur (2026-12-20) ; exemples d'application non comptés : n° 91 à 94 ; portés par C-06 : n° 23, 47. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : « Plus » ; libellés d'un ou deux mots.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **NAV-11** : Le champ de recherche affiche son raccourci à droite (Ctrl K, ⌘K sur Mac, choix n° 96 ; ou /) et le raccourci marche depuis toute la page.
- **NAV-15** : Sur téléphone, la recherche s'ouvre en feuille plein écran : une seule tâche à la fois (D738 q34, recommandation acceptée ; écart de code connu : la loupe ouvre aujourd'hui un champ sur toute la barre du haut, `shell-search.component.css:40-135`).
- **NAV-18** : Avant la frappe, la recherche propose les recherches récentes : la plupart des recherches commencent par un appui.
- **MSG-13** : Un compteur de pastille plafonne à « 99+ » : la forme reste stable. Sur une icône de la barre d'onglets, la pastille est fixée au coin et l'icône ne bouge pas.
- **ACC-05** : Le premier élément de la page est un lien « Aller au contenu », invisible tant qu'il n'a pas le focus.
- **MOB-03** : La barre fixe du bas est décalée de la zone sûre de l'écran (encoche, barre d'accueil) et laisse de la place sous le contenu pour la dernière ligne. La page déclare viewport-fit=cover, sinon la zone sûre reste à 0.
- **n° 40** : Durée d'un déplacement : le menu qui glisse : 280 ms à l'ouverture, 200 ms à la fermeture
- **n° 63** : Navigation entre 768 et 1023 px (tablette) : Barre d'icônes toujours visible
- **n° 82** : Le nombre d'éléments à côté d'une entrée du menu : Texte muet, un point quand le menu est replié
- **n° 95** : Plus petit texte : le libellé de la barre du bas : 12 px au minimum
- **n° 96** : Raccourci Ctrl K de la recherche : Recherche et palette ouvertes par Ctrl K

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

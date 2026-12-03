# Spec : dépôt de fichier sur une ligne (`lc-file-upload`, disposition `row`)

- **Statut** : brouillon (2026-12-03), à relire par `architect`, `qa-engineer` et `cadreur` avant tout code. Dessin choisi par l'utilisateur (F2).
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0013 (fusion de composants par mode). Aucun ADR nouveau prévu.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `F2-pastille-et-icones.html`, `F2-1280.png`, `F2-390.png`, `F2-sombre-1280.png`, `brief.md`.

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-03, sur les trois directions dessinées : « Pour l'autre, F2, c'est très bien. »
- **Besoin en deux phrases** :
  - Quand une page attend plusieurs documents, chacun tient sur une ligne : son état écrit (fourni ou manquant), son nom, le fichier déposé, et les actions (déposer, remplacer, retirer).
  - Rien ne change pour un `lc-file-upload` qui n'emploie pas la disposition nouvelle.
- **D'où vient le besoin** : une application empile aujourd'hui un `lc-file-upload` complet (zone de dépôt et liste) par document attendu ; la page est longue et l'on ne voit pas d'un regard ce qui manque.
- **Décisions de l'utilisateur** : direction F2 (état en tête, actions en icônes sur grand écran, boutons écrits sur écran étroit) ; le fichier refusé garde l'état « Manquant » avec la raison écrite dessous (comme dessiné).
- **Décisions de la session, à confirmer sur le résultat** :
  - **S1** : une disposition de `lc-file-upload` (`layout="row"`), pas un composant nouveau (ADR 0013 : même contrat, mêmes sorties).
  - **S2** : une ligne = un `lc-file-upload` ; l'application écrit la liste (`ul`) et le compteur (« 3 sur 6 fournis »), qui sont les siens.
  - **S3** : la raison d'un refus est un texte de l'application, passé au composant, qui l'affiche sous la ligne et l'annonce.
- **Taille** : Fonctionnalité (petite). **Jalon** : lot « saisie en tableau ».
- **Angles ouverts** : [x] Architecture (entrées publiques, mode). [x] Écran (dessin choisi : F2). [ ] Sécurité et données : fermé, le composant n'envoie rien et le filtre des fichiers ne change pas (`shared/file-filter.ts`).

## 1. Contexte et problème
`lc-file-upload` rend une zone de dépôt avec un bouton, puis la liste des fichiers (`file-upload.component.ts`, gabarit lignes 81-150). Il convient à « des pièces jointes », pas à « six documents attendus, un fichier chacun » : six zones font plusieurs écrans.

## 2. Objectifs
- **O1** : une ligne compacte par document attendu, conforme à F2, sur grand écran et sur conteneur étroit.
- **O2** : l'état est toujours écrit, avec une icône, jamais par la couleur seule ; chaque action a un nom accessible qui contient le nom du document.
- **O3** : aucun changement de HTML ni de rendu sans la disposition nouvelle.

## 3. Hors périmètre
- La liste elle-même, son titre et son compteur : à l'application.
- Un troisième état « Refusé » ; une limite de poids dans le kit (le filtre ne connaît que le type et le nombre) : l'application refuse et passe sa raison.
- L'aperçu d'image (`previewUrl`) dans la ligne compacte.
- La disposition en petites cartes (F3) et les boutons toujours écrits (F1).

## 4. Utilisateurs et cas d'usage
Une personne qui complète un dossier : elle voit ce qui manque, dépose un fichier par document, remplace ou retire un fichier déposé, et comprend pourquoi un fichier a été refusé.

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Entrée `layout` sur `lc-file-upload` : `'zone'` (défaut, l'existant) ou `'row'`.
- En `row`, le composant rend **une ligne**, dans cet ordre : pastille d'état, nom du document, fichier, actions ; dessous, la raison d'un refus ou l'erreur d'envoi. Il ne rend ni zone de dépôt, ni texte « glissez un fichier », ni liste.
- La ligne entière reste une cible de dépôt à la souris (même filtre, mêmes sorties).
- Au plus un fichier : `items` porte zéro ou un élément ; `multiple` et `maxFiles` sont sans objet et ignorés, avec un avertissement en développement (ADR 0013, règle 2).

### 5.2 Modèle de données
- `LcFileUploadItem` : champ facultatif `detail` (texte libre de l'application affiché après le poids, par exemple une date). Aucun autre changement.

### 5.3 API
| Entrée | Type | Défaut | Rôle |
|---|---|---|---|
| `layout` | `'zone' \| 'row'` | `'zone'` | Disposition. |
| `label` | `string` | aucun | En `row` : nom du document attendu, affiché dans la ligne et nom accessible du groupe. Requis en `row` (avertissement en développement s'il manque). |
| `rejection` | `string \| null` | `null` | En `row` : raison du dernier refus, écrite par l'application, affichée sous la ligne (`role="alert"`). L'application la remet à `null` quand elle n'a plus lieu d'être. |

Libellés ajoutés à `LC_LABELS` (français et anglais) : état « Manquant », état « Fourni », « Déposer », « Remplacer », « Aucun fichier », et les noms accessibles « Déposer : {document} », « Remplacer : {document} », « Retirer : {document} ». `statusLabel` de l'élément remplace toujours le texte d'état par défaut.

Sorties inchangées : `filesAdded` (déposer et remplacer : l'application remplace son élément), `rejected`, `remove`, `retry`.

### 5.4 Interface (F2)
- **États de la pastille** : sans élément, « Manquant » (icône, ton d'avertissement) ; élément `done`, « Fourni » (icône, ton de succès) ; `pending` et `uploading`, le texte d'état existant, avec la barre de progression sous le nom du fichier ; `error`, « Manquant » et l'erreur dessous avec « Réessayer ».
- **Fichier** : icône, nom, poids (si `showSize`), `detail` ; sans élément : « Aucun fichier ».
- **Actions** : sans fichier, « Déposer » (contour) ; avec fichier, « Remplacer » (plat) et « Retirer » (plat, ton d'erreur, icône seule). Cibles d'au moins 44 px.
- **Largeur** : requête de **conteneur** sur l'hôte (comme la disposition existante, `container-type: inline-size`), seuil 48 rem. Au-dessus : quatre colonnes de largeur fixée par des jetons du composant (les lignes voisines s'alignent sans se connaître) ; « Déposer » et « Remplacer » en icône seule, avec `title` et nom accessible complet. En dessous : état et actions sur la première ligne, puis le nom, puis le fichier ; « Déposer » et « Remplacer » gardent leur texte.
- Jetons du kit seulement ; thèmes clair et sombre ; contrastes forcés.

## 6. Cas limites
- `items` avec plus d'un élément en `row` : seul le premier est rendu, avertissement en développement.
- Nom de fichier ou de document très long : il passe à la ligne, rien ne déborde, les actions restent visibles.
- `disabled` : actions inertes, ligne non déposable.
- Dépôt de plusieurs fichiers d'un coup sur la ligne : un seul est émis, les autres sont refusés (`count`).
- Retrait : le focus va sur « Déposer » de la même ligne ; dépôt réussi : il va sur « Remplacer ».
- `rejection` et erreur d'envoi en même temps : l'erreur d'envoi l'emporte.

## 7. Sécurité, performance, accessibilité
- Aucun envoi, aucune adresse d'objet créée ; filtre inchangé.
- Annonces polies existantes (début et fin d'envoi, retrait) ; le refus s'annonce par son `role="alert"`.
- Mouvement : aucun nouveau (la barre de progression existe).

## 8. Alternatives envisagées
- **Composant nouveau `lc-file-slot`** : même contrat et mêmes sorties que `lc-file-upload` ; l'ADR 0013 demande alors un mode, pas un composant. À contester par l'architecte si le gabarit devient deux gabarits sans rien de commun.
- **Une entrée `slots` qui rend toute la liste** : le kit porterait la liste, son titre et son compteur, qui sont à l'application.
- **Option booléenne `compact`** : un mode se nomme par ce qu'il choisit (ADR 0013).

## 9. Plan de test
- Unitaire (Vitest) : référence HTML de la disposition `zone` capturée avant le code ; états, libellés, noms accessibles, sorties, focus, avertissements.
- Navigateur (Chromium ; WebKit non disponible) : harnais ou story, mesures à 1 280 px et 390 px de conteneur, clair et sombre, axe.

## 10. Critères d'acceptation
- [ ] **CA-1** (O3) : sans `layout`, le HTML rendu par `lc-file-upload` dans ses états existants (vide, un fichier par état, plein) est égal à une référence capturée sur `main` avant le code.
- [ ] **CA-2** (O1) : en `row` sans élément : pastille « Manquant » avec icône, `label`, « Aucun fichier », un bouton « Déposer » ; pas de zone, pas de liste.
- [ ] **CA-3** (O1) : en `row` avec un élément `done` : pastille « Fourni », nom, poids et `detail`, boutons « Remplacer » et « Retirer » ; `statusLabel` remplace « Fourni ».
- [ ] **CA-4** (O1) : « Déposer » et « Remplacer » ouvrent le sélecteur et émettent `filesAdded` avec un seul fichier ; « Retirer » émet `remove` avec l'identifiant ; un type refusé émet `rejected`.
- [ ] **CA-5** (O1) : `rejection` non vide : le texte est sous la ligne, dans un élément `role="alert"`, avec une icône ; l'état reste « Manquant ».
- [ ] **CA-6** (O1) : `uploading` : barre de progression avec son nom accessible ; `error` : message et « Réessayer » (sauf `retryable: false`), qui émet `retry`.
- [ ] **CA-7** (O1, navigateur) : conteneur de 1 280 px, deux lignes voisines (une fournie, une manquante) : les bords gauches de la pastille, du nom et du fichier sont alignés d'une ligne à l'autre (± 1 px) ; « Déposer » et « Remplacer » n'ont pas de texte visible ; aucune barre de défilement horizontale.
- [ ] **CA-8** (O1, navigateur) : conteneur de 390 px : pastille et actions sur la même ligne, nom dessous, fichier dessous ; « Déposer » et « Remplacer » ont leur texte visible ; rien ne déborde avec un nom de 80 caractères.
- [ ] **CA-9** (O2) : chaque bouton a un nom accessible qui contient `label` ; le groupe a `label` pour nom ; chaque cible fait au moins 44 px de côté ; axe sans violation, clair et sombre.
- [ ] **CA-10** (cas limites) : après « Retirer » suivi du retrait de l'élément, le focus est sur « Déposer » ; après un dépôt suivi de l'ajout de l'élément, sur « Remplacer ».
- [ ] **CA-11** (contrainte) : aucune couleur ni taille en dur dans les lignes ajoutées de la feuille de style ; `multiple`, `maxFiles` ou un second élément en `row` donnent un avertissement en développement et aucune exception ; `npm run catalogue:check` passe ; une story montre la liste de F2.
- [ ] **CA-12** (non-régression) : `npx ng test ui-angular --watch=false`, `npm test --workspace @lionelcointot/ui-tokens`, `npm run build`, `npm run build-storybook` passent ; aucun test existant modifié ni retiré.

## 11. Découpage en tâches
- [ ] **T0** (`qa-engineer`) : référence HTML de `zone` commitée avant le code ; tests d'acceptation de CA-2 à CA-11, qui échouent tant que la disposition n'existe pas.
- [ ] **T1** (`senior-developer`) : entrées, gabarit et styles de `row`, libellés, story, catalogue.

## 12. Risques et questions ouvertes
- Deux gabarits dans un composant : s'ils ne partagent rien, l'architecte peut préférer un composant séparé qui partage une base (ADR 0013).
- Icônes seules sur grand écran : acceptées avec F2 ; le nom complet reste dans `title` et dans le nom accessible.
- Non prouvé à prévoir : WebKit, lecteur d'écran.

## 13. Relectures et écarts
- (à remplir)

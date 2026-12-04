# Spec : dépôt d'un fichier sur une ligne (`lc-file-slot`)

- **Statut** : v5 (2026-12-03), décisions de l'utilisateur toutes recueillies (section 0 bis) ; à réaliser au lot 3 de `2026-12-reste-a-faire-du-kit.md`. v3 : réduit à ce que le dessin F2 montre, après deux tours de relecture (`architect`, `qa-engineer`, `cadreur`). v4 : même icône pour « Remplacer », dépôt par glisser (dessin `F2b`). v5 : composant à part accepté, icône seule ou mot écrit en réglage, limite de fichiers par emplacement en réglage avec la direction C (résumé dans la ligne, fichiers gérés par l'application dans un panneau). **Livré le 2026-12-04** (branche `feat/reste-a-faire-du-kit`) : voir la fin de la dernière section.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0013 (fusion de composants par mode). Aucun ADR nouveau.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `F2-pastille-et-icones.html`, `F2-1280.png`, `F2-390.png`, `F2-sombre-1280.png`, `brief.md`. (dossier supprimé le 2026-12-04, voir l'historique git)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-03, sur les trois directions dessinées : « Pour l'autre, F2, c'est très bien. »
  - 2026-12-03, après lecture du résumé de la v3 : « pour f2 je mettrais pas un icône refresh mais comme le "importer", de plus il faudrait supporter le drop ça serait possible ? Je pense que c'est un composant ui kit il faudrait qu'il émette des événements de drag afin que notre application puisse y réagir non ? »
- **Besoin en deux phrases** :
  - Quand une page attend plusieurs fichiers, un par emplacement nommé, chaque emplacement tient sur une ligne : son état écrit, son nom, le fichier déposé, et les actions (déposer, remplacer, retirer).
  - `lc-file-upload` ne change pas.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit attend plusieurs documents, un fichier chacun ; elle empile aujourd'hui un `lc-file-upload` complet (zone de dépôt et liste) par document, la page est longue et l'on ne voit pas d'un regard ce qui manque.
- **Décisions de l'utilisateur** : la direction F2 (« F2, c'est très bien ») ; « Remplacer » porte la même icône que « Déposer » (l'import), pas une flèche circulaire ; la ligne accepte un fichier déposé par glisser. Il parle de la ligne comme d'« un composant ui kit » : la session le lit comme l'acceptation de S1, **à lui faire confirmer**.
- **Décisions de la session, à confirmer par l'utilisateur** :
  - **S1, un composant nouveau.** Il lui avait été annoncé qu'aucun composant nouveau ne serait créé. La session change d'avis : cette ligne devient un petit composant à part, `lc-file-slot`, parce que la greffer sur le composant de dépôt actuel le rendrait confus (sept de ses réglages n'auraient plus d'effet : `items`, `multiple`, `maxFiles`, `chooseIcon`, `errorPlaceholderIcon`, `fullWidthMobile`, `removeLabelVisible` ; ADR 0013, condition 3). Le composant actuel ne change pas. L'utilisateur peut refuser : on resterait sur l'existant, avec un résultat moins propre.
  - **S2** : une ligne = un `lc-file-slot`. La liste, son titre, son compteur (« 3 sur 6 fournis »), son texte d'aide (formats acceptés), son cadre et les traits entre les lignes sont à l'application.
  - **S3** : la raison d'un refus est un texte de l'application, passé au composant ; le composant n'écrit jamais de raison lui-même.
  - **S4** : un fichier refusé ne crée pas de troisième état : l'emplacement reste « Manquant », la raison est écrite dessous, comme dessiné.
  - **S5** : sur conteneur large, « Déposer » et « Remplacer » sont en icône seule, comme dessiné. **Question posée à l'utilisateur, sans réponse à ce jour** : icône seule, ou mot écrit partout. Isolé en 5.4 et en CA-17 : sa réponse change une ligne.
  - **S6** : la largeur qui fait basculer la disposition est celle du **conteneur** (768 px), pas celle de la fenêtre comme dans le dessin : la ligne se range bien aussi dans une colonne étroite d'un grand écran.
  - **S7** : un refus répété est annoncé de nouveau aux lecteurs d'écran (5.5). Détail technique, sans question pour l'utilisateur.
  - **S8, « émettre des événements de drag »** : le composant traite lui-même le glisser (il se signale, filtre le fichier) et rend le résultat par les mêmes sorties que le choix au bouton, `fileAdded` et `rejected` ; c'est ce que fait `lc-file-upload` (`file-upload.component.ts:316-356`). Il n'ajoute pas de sortie « glisser en cours » : les événements natifs `dragenter`, `dragover`, `dragleave` et `drop` remontent de l'hôte, l'application peut les écouter sur `<lc-file-slot>` si elle en a l'usage. Réponse donnée à l'utilisateur en mots simples ; à revoir s'il nomme un usage que cela ne couvre pas.
  - **S9** : l'aspect de la ligne survolée par un fichier et son texte ne sont pas dans F2 : dessin `F2b` demandé, à lui montrer avant tout code.
- **Taille** : Fonctionnalité (petite). **Jalon** : lot « saisie en tableau ».
- **Angles ouverts** : [x] Architecture (composant nouveau, entrées publiques). [x] Écran (dessin choisi : F2). [ ] Sécurité et données : fermé, le composant n'envoie rien, ne crée aucune adresse d'objet et rend tout texte reçu comme du texte (CA-13).

## 0 bis. Décisions de l'utilisateur pour la v5 (2026-12-03)
Elles remplacent ce qui, plus haut ou plus bas, dit « à confirmer » ou « à trancher ».
- **S1, composant à part** : accepté, mot pour mot « Oui, on pourrait faire un composant, je ne sais pas comment on pourrait l'appeler génériquement, mais oui » (après les images de la page « Questions en images »). Nom : `lc-file-slot`.
- **S4, refus** : « Oui, comme dessiné » : l'emplacement reste « Manquant », la raison dessous.
- **S5, icône seule ou mot écrit** : « Encore une fois c'est spécifique ça » : **réglage de l'application**, entrée `iconOnly` (vrai par défaut, comme dessiné). Vrai : à partir de 768 px de conteneur, le mot de « Déposer », « Remplacer » et « Ajouter » est masqué à l'œil (il reste dans le nom accessible et dans `title`) ; en dessous, le mot est écrit. Faux : le mot est écrit à toutes les largeurs.
- **F2b** (ligne survolée par un fichier glissé) : montré à l'utilisateur avec la page « Questions en images », retenu.
- **Limite de fichiers par emplacement** : « Ben c'est configurable non ? On choisit la limite (qui actuellement est un, non ?) » : entrée `maxFiles`, 1 par défaut.
- **Plusieurs fichiers sur une ligne** : « La C » : **direction F2c-C**, résumé dans la ligne, fichiers gérés dans un panneau (`F2c-C-resume-et-panneau.html`, `F2c-C-*.png`). Le panneau (`lc-sheet` contenant `lc-file-upload`) est composé par l'application : `forms` n'importe aucun autre point d'entrée (`CLAUDE.md`, « À ne pas faire ») ; `lc-file-slot` émet `manage`, l'application ouvre son panneau. La story montre cette composition.
- **Règle générale** (`2026-12-reste-a-faire-du-kit.md` section 1) : le composant décrit un comportement (un emplacement qui attend un ou plusieurs fichiers), jamais un usage ; durée, icône, libellés métier et limite viennent de l'application.

## 1. Contexte et problème
`lc-file-upload` rend une zone de dépôt avec un bouton, puis la liste des fichiers (`file-upload.component.ts`, gabarit lignes 81-150). Il convient à « des pièces jointes », pas à « six fichiers attendus, un par emplacement » : six zones font plusieurs écrans.

## 2. Objectifs
- **O1** : une ligne compacte par fichier attendu, conforme à F2, sur conteneur large et sur conteneur étroit.
- **O2** : l'état est toujours écrit, avec une icône, jamais par la couleur seule ; chaque action a un nom accessible qui contient le nom de l'emplacement.
- **O3** : `lc-file-upload` intact : aucun fichier de `file-upload/` modifié.

## 3. Hors périmètre
Ce que F2 ne dessine pas n'est pas fait. Chaque point ci-dessous demandera d'abord un dessin.
- **Les états d'un envoi** (en attente, envoi en cours avec barre, échec avec « Réessayer ») : l'application passe le fichier au composant quand elle le tient pour fourni.
- Un état « Refusé » (S4) ; un libellé d'état au choix de l'application (« Facultatif ») ; le poids masqué.
- Une limite de poids dans le kit : le filtre ne connaît que le type (`shared/file-filter.ts`) ; l'application refuse le reste et passe sa raison.
- La liste, son titre, son compteur, son cadre, ses traits (S2) ; l'aperçu d'image ; plusieurs fichiers par emplacement ; les directions F1 et F3.
- Tout code commun nouveau avec `lc-file-upload` au-delà des fonctions déjà dans `shared/`.

## 4. Utilisateurs et cas d'usage
Une personne doit fournir plusieurs fichiers attendus : elle voit ce qui manque, dépose un fichier par emplacement, remplace ou retire un fichier déposé, et comprend pourquoi un fichier a été refusé.

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Nouveau composant `lc-file-slot` (`LcFileSlotComponent`), dans `packages/angular/forms/src/file-slot/` : `file-slot.component.ts`, `.css`, `.spec.ts` (développeur), `file-slot.acceptance.spec.ts` (QA), story. Exporté par `forms/src/public-api.ts`, avec le type `LcFileRefusal` de `shared/file-filter.ts`, qui n'est pas exporté sous ce nom aujourd'hui (`export type { LcFileRefusal, LcFileRejectionReason } from './shared/file-filter'`).
- Il réutilise `filterFiles`, `fileSizeText`, `dragHasFiles`, `dragLeftZone` et `droppedFiles` de `forms/src/shared/` et n'importe ni `file-upload/` ni un autre point d'entrée. Aucun code de `lc-file-upload` n'est recopié.
- Il rend **une ligne** : état, nom de l'emplacement, fichier, actions ; dessous, la raison du refus. Pas de zone de dépôt, pas de liste, ni cadre ni trait.
- Ce n'est pas un contrôle de formulaire : l'application tient le fichier, comme pour `lc-file-upload`.
- Une icône ajoutée au jeu par défaut du kit : `circle-minus` (Lucide, comme les autres) : le fichier `default-icons.ts` est généré par `tools/generate-icons.mjs`, on ajoute le nom à sa liste et on régénère, sans modifier le fichier à la main ; le jeu a `circle-alert`, `circle-check`, `circle-dashed`, `circle-x`, `minus`, mais pas celle du dessin. Les autres icônes citées en 5.4 existent.
- Classes des parties (contrat des tests) : `lc-file-slot__row`, `__status`, `__label`, `__file`, `__actions`, `__message`.

### 5.2 Modèle de données
```ts
export interface LcFileSlotFile {
  readonly name: string;
  readonly size: number; // octets
}
```

### 5.3 API
| Entrée | Type | Défaut | Rôle |
|---|---|---|---|
| `label` | `string` | requise (`input.required`) | Nom de l'emplacement : affiché dans la ligne, nom accessible du groupe, repris dans le nom accessible de chaque bouton. |
| `file` | `LcFileSlotFile \| null` | `null` | Le fichier fourni. |
| `detail` | `string` | `''` | Texte libre de l'application affiché après le poids (par exemple une date). Ignoré sans fichier. |
| `rejectionMessage` | `string \| null` | `null` | Raison du dernier refus, écrite par l'application. L'application la remet à `null` quand elle accepte un fichier. |
| `accept` | `string` | `''` | Types acceptés, au format de l'attribut natif. |
| `disabled` | `boolean` | `false` | Boutons inactifs (`disabled`). |

| Sortie | Charge | Quand |
|---|---|---|
| `fileAdded` | `File` | Un fichier choisi au bouton ou déposé par glisser passe le filtre (premier dépôt comme remplacement). |
| `rejected` | `LcFileRefusal[]` | Fichiers écartés : type non accepté (`type`), ou fichiers en trop d'un dépôt de plusieurs (`count`). |
| `remove` | aucune | Clic sur « Retirer ». |

Six entrées à plat, de fonctions différentes : rien à grouper (ADR 0010).

Libellés ajoutés à `LC_LABELS`, en français et en anglais : `fileSlotMissing` (« Manquant »), `fileSlotProvided` (« Fourni »), `fileSlotEmpty` (« Aucun fichier »), `fileSlotChoose` (« Déposer »), `fileSlotReplace` (« Remplacer »), `fileSlotChooseFor(label)` (« Déposer : {label} »), `fileSlotReplaceFor(label)` (« Remplacer : {label} »). Repris tels quels : `fileUploadRemove(label)` (« Retirer {label} »), `fileUploadRemoveShort` (« Retirer »), `fileUploadAnnounceDone(nom)`, `fileUploadAnnounceRemoved(nom)`.

### 5.4 Interface (F2)
| Situation | État (pastille : icône + texte) | Fichier | Actions |
|---|---|---|---|
| `file` nul | « Manquant », ton d'avertissement, icône `circle-minus` (cercle barré d'un trait, comme dessiné ; **à ajouter** au jeu d'icônes du kit) | « Aucun fichier » | « Déposer » (contour, icône `upload`) |
| `file` présent | « Fourni », ton de succès, icône `circle-check` | icône `file-text`, nom · poids · `detail` | « Remplacer » (à plat, icône `upload`, la même que « Déposer » : demande de l'utilisateur), « Retirer » (à plat, ton d'erreur, icône `trash-2`, icône seule) |

- Chaque séparateur « · » est un élément du DOM (`aria-hidden="true"`), absent quand ce qu'il sépare est absent (`detail` vide).
- **Un seul bouton de choix**, toujours le même élément : son libellé, son icône et son style passent de « Déposer » à « Remplacer » quand un fichier est présent.
- Boutons du kit (`lcButton`), taille par défaut (44 px) : aucune taille écrite dans le composant.
- **Ligne survolée par un fichier glissé** (S9, selon le dessin F2b, choisi par l'utilisateur) : l'hôte porte la classe `lc-file-slot--dragging` ; la ligne se signale avec les jetons de la zone active de `lc-file-upload` (`lc-file-upload__zone--active`) et un court texte dit quoi faire (libellés à ajouter d'après le dessin : dépôt, et remplacement quand un fichier est déjà là).
- **Message de refus** : sous la ligne, icône `triangle-alert` et texte, ton d'erreur, `role="alert"`. Sur conteneur large, il commence sous la colonne du nom ; sur conteneur étroit, il prend toute la largeur.
- **Largeur** (S6) : requête de **conteneur**, `container-type: inline-size` sur l'hôte, règles posées sur `.lc-file-slot__row` (une requête ne s'applique pas à son propre conteneur). Seuil `768px` en valeur littérale (une requête de conteneur ne lit pas de variable ; précédent : `file-upload.component.css:182`).
  - À partir de 768 px : une seule ligne, quatre colonnes ; les largeurs des colonnes d'état et de nom viennent de `--lc-file-slot-status-width` et `--lc-file-slot-label-width` (repli sur des jetons `sys`), pour que des lignes voisines s'alignent sans se connaître.
  - En dessous : état et actions sur la première ligne, puis le nom, puis le fichier, puis le message.
- **Variante à trancher (S5)** : à partir de 768 px, le mot de « Déposer » et de « Remplacer » est masqué à l'œil (il reste dans le nom accessible) ; le bouton de choix porte à toutes les largeurs un `title` égal à son mot, « Retirer » un `title` égal à `fileUploadRemoveShort` (choix de la session : le dessin écrit des phrases, « Déposer un fichier » ; le mot seul évite trois libellés de plus). Si l'utilisateur préfère le mot écrit partout : le masquage et CA-17 tombent, rien d'autre.
- Jetons du kit seulement ; thèmes clair et sombre ; contrastes forcés (la pastille garde son icône et un contour).

### 5.4 bis Changements de la v5 (priment sur 5.2 à 5.4)
- **Modèle** : `LcFileSlotFile` gagne `readonly detail?: string` (texte libre de l'application, par exemple une date, affiché après le poids). L'entrée `file` devient **`files: readonly LcFileSlotFile[]`** (défaut `[]`) ; l'entrée `detail` disparaît (portée par chaque fichier). Dans les critères, « `file` nul » se lit `files` vide, « `file` présent » se lit un fichier.
- **Nouvelles entrées** : `maxFiles: number` (défaut `1`, au moins 1) ; `iconOnly: boolean` (défaut `true`, voir 0 bis S5).
- **Sorties** : `fileAdded: File` devient **`filesAdded: File[]`** (même nom que `lc-file-upload`) ; `rejected` inchangée ; `remove` porte le `LcFileSlotFile` retiré (mode à un fichier) ; nouvelle **`manage`** (sans charge) : clic sur « Gérer ».
- **`maxFiles` = 1** : tout ce qui précède (F2, F2b), à l'identique.
- **`maxFiles` > 1** (dessin F2c-C) :
  - `files` vide : pastille « Manquant » ; zone fichier « Aucun fichier · jusqu'à {maxFiles} » ; un bouton « Ajouter » (contour, icône `upload`), qui ouvre le sélecteur natif **avec `multiple`**.
  - au moins un fichier : pastille « Fourni » (la limite est un maximum, pas un minimum) ; zone fichier : icône `file-text`, les noms séparés par « , » sur une seule ligne coupée par des points de suspension sur conteneur large (retour à la ligne sur conteneur étroit), puis le compte « {n} sur {max} fichiers », ou « {n} sur {max} · maximum atteint » à la limite ; un bouton **« Gérer »** (contour, icône `folder-open`, mot toujours écrit, nom accessible « Gérer les fichiers : {label} ») qui émet `manage`. Pas de corbeille dans la ligne : on retire dans le panneau de l'application.
  - Filtre au choix et au dépôt : `filterFiles` avec la place restante (`maxFiles − files.length`) ; ce qui dépasse part dans `rejected` (`count`). À la limite, un dépôt est refusé en entier (`count`).
  - Invite de glisser (F2b) : selon les places libres, textes du dessin (`F2c-commun.js`, fonction `invite`).
- **Libellés ajoutés**, en français et en anglais, en plus de 5.3 : `fileSlotAdd` (« Ajouter »), `fileSlotAddFor(label)`, `fileSlotUpTo(max)` (« Aucun fichier · jusqu'à {max} »), `fileSlotCount(n, max)`, `fileSlotCountFull(n, max)`, `fileSlotManage` (« Gérer »), `fileSlotManageFor(label)`, et ceux de l'invite de glisser.
- **Icône** : `circle-minus` à ajouter au jeu par défaut (5.1) ; `folder-open` et `upload` existent déjà.
- **Story « Plusieurs fichiers »** : six emplacements dont trois à `maxFiles = 3` (vide, 2 sur 3, 3 sur 3), comme `F2c-commun.js` ; « Gérer » ouvre un `lc-sheet` qui contient un `lc-file-upload` tenu par la story, ce qui montre la composition attendue de l'application.
- **Critères ajoutés** :
  - [x] **CA-29** (`maxFiles` = 3, `files` vide) : texte « Aucun fichier · jusqu'à 3 », un seul bouton, nom accessible `fileSlotAddFor(label)`, son `input[type=file]` a `multiple`.
  - [x] **CA-30** (`maxFiles` = 3, deux fichiers) : pastille « Fourni », les deux noms, « 2 sur 3 fichiers », un seul bouton « Gérer », dont le clic émet `manage` une fois ; aucune corbeille dans la ligne. Trois fichiers : « 3 sur 3 · maximum atteint ».
  - [x] **CA-31** (`maxFiles` = 3, un fichier) : un dépôt de trois fichiers acceptés émet `filesAdded` avec les deux premiers et `rejected` avec le troisième (`count`) ; à trois fichiers, un dépôt émet seulement `rejected`.
  - [x] **CA-32** (S5) : `iconOnly` faux : à 1 280 px, `innerText` du bouton de choix vaut son mot. `iconOnly` vrai : CA-17.
  - [x] **CA-33** (`maxFiles` > 1) : CA-15 et CA-16 tiennent aussi pour une ligne à plusieurs fichiers, avec des noms longs.

### 5.5 Comportement
- **Choix** : le bouton ouvre le sélecteur natif (`input[type=file]` sans `multiple`, avec `accept`). Le champ natif est vidé après chaque choix : le même fichier peut être rechoisi.
- **Filtre** : `filterFiles` avec une seule place ; un fichier d'un type non accepté part dans `rejected`, sinon dans `fileAdded`.
- **Dépôt par glisser** : la ligne entière est la cible. Elle se signale (`lc-file-slot--dragging`) tant que des fichiers la survolent (`dragHasFiles`), pas pour du texte ou un lien ; un passage du pointeur sur un descendant ne retire pas le signal (`dragLeftZone`). Au lâcher : les dossiers sont écartés (`droppedFiles`), puis le premier fichier d'un type accepté, dans l'ordre du dépôt, est émis par `fileAdded`, les autres par `rejected` (`type` ou `count`). Un fichier déjà présent n'empêche pas le dépôt : c'est un remplacement. `dragover` et `drop` de fichiers sont toujours `preventDefault`, même inactif, pour que le navigateur n'ouvre pas le fichier à la place de la page. Pas de `skipEmpty` : un fichier vide déposé est traité comme un autre.
- **Focus** : le bouton de choix ne change pas d'élément, le focus y reste après un choix. Après « Retirer », quand `file` devient nul, le focus va sur le bouton de choix.
- **Annonces** : une région `aria-live="polite"` annonce un fichier fourni (`file` passe de nul à présent, ou change de nom : `fileUploadAnnounceDone`) et un retrait (`fileUploadAnnounceRemoved`). Le message de refus n'y est pas : il s'annonce par son `role="alert"`.
- **Refus répété (S7)** : chaque choix ou dépôt qui émet `fileAdded` ou `rejected` est une tentative. À chaque tentative, l'élément d'alerte est détruit et recréé dans le même rendu (compteur interne, `@for` à un élément suivi par ce compteur), avec le message courant. Un refus identique au précédent est donc un nœud nouveau, annoncé de nouveau. La tentative compte même quand elle émet `fileAdded`, parce que le refus dessiné (fichier trop lourd) est décidé par l'application après `fileAdded`. Contrat : l'application pose ou efface `rejectionMessage` dans le gestionnaire de la sortie, sans attendre.

## 6. Cas limites
- Nom de fichier ou d'emplacement très long (80 caractères, sans espace) : il passe à la ligne ou se coupe, rien ne déborde, les actions restent visibles.
- `rejectionMessage` non nul avec un fichier présent (remplacement refusé) : l'état reste « Fourni », le message est affiché.
- `disabled` : boutons inactifs, dépôt ignoré (sans signal), aucune sortie.
- Dépôt de texte ou de lien : ignoré, la ligne ne se signale pas. Dossier déposé : ignoré.
- Sélecteur natif annulé : aucune sortie, l'alerte n'est pas recréée.

## 7. Sécurité, performance, accessibilité
- Aucun envoi, aucune adresse d'objet ; `label`, `detail`, `name` et `rejectionMessage` sont rendus par interpolation, jamais par `innerHTML`.
- Un seul élément `role="group"`, nommé par `label` ; aucun `ariaLabel` en entrée.
- Mouvement : aucun.

## 8. Alternatives envisagées
- **Mode `layout="row"` de `lc-file-upload`** (v1) : écarté, ADR 0013 condition 3.
- **Reprendre les états d'envoi de `lc-file-upload`** (v2) : écarté, non dessinés et sans demande. Le glisser-déposer, écarté en v3 pour la même raison, revient en v4 à la demande de l'utilisateur.
- **Une sortie « glisser en cours »** : pas d'usage nommé ; les événements natifs remontent déjà de l'hôte (S8).
- **Une entrée qui rend toute la liste** : le kit porterait le titre et le compteur, qui sont à l'application.
- **`rejectionMessage` en objet** (une identité nouvelle par refus) : plus lourd pour l'application qu'une chaîne.
- **Deux boutons distincts « Déposer » et « Remplacer »** : le focus se perdrait au changement d'état.

## 9. Plan de test
- **Unitaire d'acceptation** (`file-slot.acceptance.spec.ts`, Vitest) : états, libellés, noms accessibles, sorties, filtre, focus, annonces, texte échappé.
- **Statique** (`tools/qa/file-slot.static.test.mjs`) : pas de couleur ni de taille en dur dans toute la feuille de style (seul littéral admis : la condition `@container`), pas d'`innerHTML`, pas de chaîne visible en dur dans le gabarit, imports.
- **Navigateur** (`tools/qa/file-slot-browser.mjs`, modes `behaviour|style|axe|all`, inscrit dans `tools/qa/run.mjs` ; Chromium seul) : story-harnais `packages/angular/forms/src/stories/file-slot.acceptance.qa.stories.ts` (titre `QA/Forms/File slot`), qui fixe la largeur de l'hôte lui-même (`window.__slot.width` : 1 280, 768, 767, 390 px) et journalise les sorties (`window.__qa.events`) ; thème du kit, clair et sombre, contrastes forcés (`forcedColors: 'active'`).
- `node tools/qa/criteres.mjs` après ajout, `criteres.json` commité.

## 10. Critères d'acceptation
**États**
- [x] **CA-1** (O1) : `file` nul : pastille « Manquant » avec icône, `label`, « Aucun fichier », un seul bouton, dont le nom accessible est « Déposer : {label} » ; `detail` non vide n'est pas affiché.
- [x] **CA-2** (O1) : `file` présent : pastille « Fourni » avec icône ; la zone fichier contient le nom, le poids (`fileSizeText`) et `detail`, séparés par « · » ; deux boutons, « Remplacer : {label} » et « Retirer {label} ».
- [x] **CA-3** (O1) : avec `detail` vide, la zone fichier contient le nom et le poids, un seul « · », et aucun texte de détail.

**Sorties**
- [x] **CA-4** (O1) : un clic sur le bouton de choix appelle `click()` du `input[type=file]` natif une fois (unitaire, espion) et déclenche un `filechooser` (navigateur) ; ce champ n'a pas `multiple` et son `accept` égale l'entrée `accept`.
- [x] **CA-5** (O1) : un fichier choisi émet `fileAdded` une fois, avec ce `File`, et n'émet pas `rejected`.
- [x] **CA-6** (5.5, navigateur) : après un choix, `input.value === ''` ; choisir deux fois de suite le même fichier émet `fileAdded` deux fois.
- [x] **CA-7** (O1) : avec `accept=".pdf"`, un fichier `.png` choisi émet `rejected` avec `[{ file, reason: 'type' }]` et n'émet pas `fileAdded`.
- [x] **CA-8** (O1) : « Retirer » émet `remove` une fois. Avec `disabled`, tous les boutons ont l'attribut `disabled` et un clic n'émet rien.

**Refus**
- [x] **CA-9** (S3, S4) : `rejectionMessage` non nul et `file` nul : exactement un élément `role="alert"`, dans `.lc-file-slot__message`, avec une icône et ce texte ; la pastille reste « Manquant ». `rejectionMessage` nul : aucun élément `role="alert"`. Avec un fichier présent : pastille « Fourni » et message affiché.
- [x] **CA-10** (S7) : `rejectionMessage` restant le même : après un choix qui émet `rejected`, l'élément `role="alert"` d'avant n'est plus dans le document et le nouveau porte le même texte ; de même après un choix qui émet `fileAdded` ; de même une seconde fois. Après un changement de `detail` sans tentative, l'élément `role="alert"` est le même nœud. Non prouvé par ce critère : l'annonce réelle par un lecteur d'écran.

**Accessibilité**
- [x] **CA-11** (O2) : exactement un élément `[role=group]` dans l'hôte, dont le nom accessible est `label` ; l'élément `role="alert"` n'a pas d'ancêtre `[aria-live]`.
- [x] **CA-12** (5.5) : après un choix de fichier puis `file` rendu présent, `document.activeElement` est le même bouton qu'avant et son nom accessible est « Remplacer : {label} » ; la région polie contient `fileUploadAnnounceDone(nom)`. Après « Retirer » puis `file` rendu nul, `document.activeElement` est le bouton de choix ; la région polie contient `fileUploadAnnounceRemoved(nom)`.
- [x] **CA-13** (sécurité) : `label`, `detail`, `file.name` et `rejectionMessage` valant `<b>x</b>` apparaissent tels quels en texte, sans élément `b` créé (unitaire) ; les sources du composant ne contiennent pas `innerHTML` (statique).
- [x] **CA-14** (conventions) : chaque libellé ajouté existe en français et en anglais ; avec un `LC_LABELS` fourni où chaque libellé vaut sa clé entre guillemets, tout texte visible, tout `aria-label` et tout `title` des deux situations est soit une clé, soit une donnée injectée ; le gabarit ne contient aucune chaîne visible en dur (statique).

**Navigateur**
- [x] **CA-15** (O1) : hôte de 1 280 px, deux lignes voisines (une fournie, une vide avec un refus) : dans chaque ligne, les centres verticaux de `__status`, `__label`, `__file` et `__actions` diffèrent de 4 px au plus ; d'une ligne à l'autre, les bords gauches de `__status`, `__label` et `__file` diffèrent de 1 px au plus ; le bord gauche de `__message` égale celui de `__label` (± 1 px) ; `scrollWidth <= clientWidth` sur l'hôte et sur le document.
- [x] **CA-16** (O1) : hôte de 390 px : les centres verticaux de `__status` et du bouton de choix diffèrent de 4 px au plus (la pastille garde sa hauteur naturelle, centrée, comme dessiné ; corrigé en v5 après le contrôle de design : un alignement des hauts forçait une pastille de 40 px), `haut(__label) ≥ bas(__status)`, `haut(__file) ≥ bas(__label)`, `haut(__message) ≥ bas(__file)` ; le bord gauche de `__message` égale celui de `__status` (± 1 px) ; avec des noms de 80 caractères sans espace, le rectangle de chaque descendant est inclus dans celui de l'hôte (± 0,5 px) et chaque bouton est entièrement dans la fenêtre. À 767 px, mêmes mesures qu'à 390 px ; à 768 px, mêmes mesures qu'à 1 280 px.
- [x] **CA-17** (S5, avec `iconOnly` vrai, le défaut) : à partir de 768 px, `innerText` du bouton de choix vaut `''` ; en dessous, il vaut son mot (« Déposer » ou « Remplacer ») ; à toutes les largeurs, son `title` vaut son mot et celui de « Retirer » vaut `fileUploadRemoveShort`.
- [x] **CA-18** (O2) : à 1 280 px et à 390 px, sous le thème du kit, chaque `button` mesure au moins 44 px de large et de haut.
- [x] **CA-19** (O2) : axe sans violation (contrastes compris) sur la story des situations, en clair et en sombre, à 1 280 px et à 390 px.
- [x] **CA-20** (O2) : en contrastes forcés (`matchMedia('(forced-colors: active)').matches` vrai), `__status` a une bordure de largeur non nulle, de style autre que `none` et de couleur non transparente, et contient un `lc-icon` de rectangle non nul ; `__message` aussi contient un `lc-icon` de rectangle non nul.

**Dépôt par glisser (ajoutés en v4)**
- [x] **CA-25** (5.5) : avec `accept=".pdf"`, un dépôt de `a.png`, `b.pdf`, `c.pdf` émet `fileAdded` avec `b.pdf`, et `rejected` avec `a.png` (`type`) et `c.pdf` (`count`). Même dépôt avec un fichier déjà présent : même résultat.
- [x] **CA-26** (5.5) : `dragenter` dont les types contiennent `Files` : l'hôte porte `lc-file-slot--dragging` ; avec `text/plain` ou `text/uri-list` seulement : il ne la porte pas. Un `dragleave` vers un descendant la laisse ; un `dragleave` sorti de la ligne ou un `drop` la retire.
- [x] **CA-27** (5.5) : `dragover` et `drop` de fichiers ont `defaultPrevented` vrai, y compris avec `disabled` ; avec `disabled`, un dépôt n'émet rien et l'hôte ne porte jamais `lc-file-slot--dragging`.
- [x] **CA-28** (S9, navigateur, **selon F2b**) : la ligne survolée par un fichier a une bordure et un fond différents du repos (valeurs calculées), et le texte d'invite du dessin est visible ; une ligne voisine ne change pas.

**Livraison**
- [x] **CA-21** (contraintes) : `LcFileSlotComponent`, `LcFileSlotFile` et `LcFileRefusal` s'importent du point d'entrée `forms` ; `file-slot/` n'importe ni `file-upload/` ni un autre point d'entrée ; aucune couleur ni taille en dur dans sa feuille de style, hors la condition `@container` ; `npm run catalogue:check` passe ; `lc-icon name="circle-minus"` se rend sans avertissement d'icône inconnue.
- [x] **CA-22** (stories) : une story « Liste » rend six `lc-file-slot` dans une liste écrite par la story, avec au moins un « Manquant », un « Fourni » et un `role="alert"` ; une story « Situations » rend : vide, fourni, vide avec refus, fourni avec refus, inactif.
- [ ] **CA-23** (O3, vérification de livraison) : `git diff $(git merge-base main HEAD) --stat -- packages/angular/forms/src/file-upload` est vide ; `git diff $(git merge-base main HEAD) --diff-filter=DM --stat -- '*.spec.ts' 'tools/qa/*.test.mjs'` ne montre aucun test existant modifié ni retiré (hors `criteres.json` et `run.mjs`, complétés).
- [x] **CA-24** (non-régression) : `npx ng test ui-angular --watch=false`, `npm test --workspace @lionelcointot/ui-tokens`, `npm run build`, `npm run build-storybook` passent.

## 11. Découpage en tâches
- [x] **T0** (`qa-engineer`) : tests d'acceptation de CA-1 à CA-22 et de CA-25 à CA-33, avec la story-harnais (le dépôt se simule par un faux `DataTransfer`, précédent : `message-composer.acceptance.spec.ts`). Décisions de l'utilisateur recueillies (0 bis). À savoir : tant que le composant n'existe pas, l'import du test unitaire d'acceptation casse la compilation de toute la suite `ng test ui-angular` ; « échoue pour la bonne raison » ne se constate que sur la branche, avant T1.
- [x] **T1** (`senior-developer`) : composant, styles, libellés, icône `circle-minus`, stories, exports, catalogue.

## 12. Risques et questions ouvertes
- **Composant nouveau** pour un seul consommateur identifié à ce jour (section 0).
- **Refus répété** : la ré-annonce suppose que l'application pose `rejectionMessage` dans le gestionnaire de la sortie, sans attendre ; si elle le pose plus tard sans l'avoir effacé, l'ancien message est annoncé une fois de trop. Annonce réelle non prouvée (lecteur d'écran).
- **`title` sur icône seule** (si S5 est confirmé) : invisible au clavier et au toucher ; le nom accessible reste complet.
- **Sans états d'envoi** : pendant un envoi long, la ligne ne dit rien ; l'application peut l'écrire dans `detail` en attendant un dessin.
- **Même icône** pour « Déposer » et « Remplacer » : sur conteneur large, en icône seule (S5), les deux boutons ne se distinguent plus que par leur style et leur `title`.
- **Non prouvé à prévoir** : un vrai glisser depuis le bureau (les tests le simulent), WebKit, lecteur d'écran réel, vrai tactile, thème autre que celui du kit (taille des boutons).
- **Questions pour l'utilisateur, une à la fois, en mots simples** :
  1. « Sur grand écran, les boutons Déposer et Remplacer : une icône seule, ou le mot écrit ? » (répondu le 2026-12-03 : réglage de l'application, entrée `iconOnly`)
  2. « Acceptez-vous un petit composant nouveau pour ces lignes, alors que j'avais annoncé qu'il n'y en aurait pas ? » (répondu le 2026-12-03 : accepté, section 0 bis)
  3. « Quand un fichier est refusé, la ligne reste-t-elle "Manquant" avec la raison en rouge dessous, comme dessiné ? » (répondu le 2026-12-03 : « Oui, comme dessiné »)
  4. Plus tard, si le besoin vient : « Pendant l'envoi d'un fichier, voulez-vous voir "envoi en cours" sur la ligne ? ». Cela demandera un dessin.
  5. « Votre application a-t-elle besoin de savoir qu'un fichier est en train d'être glissé, avant qu'il soit lâché ? » (S8 ; par défaut : non).

## 13. Relectures et écarts
- **v1, 2026-12-03** : `architect` « tient avec corrections », S1 à inverser (composant séparé) ; `qa-engineer` « testable avec corrections » ; `cadreur` « conforme avec corrections » (décisions attribuées à tort à l'utilisateur).
- **v2, 2026-12-03** : les trois rendent « avec corrections ». `cadreur` et `architect` : la v2 portait ce que F2 ne dessine pas (états d'envoi, « Réessayer », glisser-déposer, `statusLabel`, `showSize`) ; retiré en v3. `architect` : type `LcFileRefusal` non exporté, requête de conteneur sur un élément interne, seuil littéral, libellés existants à reprendre, alerte recréée par un compteur. `qa-engineer` : critères réécrits en mesures, classes des parties, story-harnais, commandes de livraison ; sa remarque sur le focus perdu par un bouton inactif pendant l'envoi tombe avec les états d'envoi.
- **v3, 2026-12-03** : contrôle final du `cadreur`, « conforme avec corrections », portées ici : icône de « Manquant » reprise du dessin, `fileUploadRemoveShort` cité, `title` en mot seul dit comme choix de la session. Non relue en v3 par `architect` ni `qa-engineer` : la v3 retire du périmètre et applique leurs corrections ; `qa-engineer` la relira en ouvrant T0.
- **v5, 2026-12-03** : décisions de l'utilisateur portées (0 bis, 5.4 bis). Non relue en v5 : `qa-engineer` la relit en ouvrant T0 ; la règle de la branche (une évolution, ses tests rapides, validation complète à la fin des 4 lots) s'applique.
- **v4, 2026-12-03** : même icône pour « Remplacer » et dépôt par glisser, à la demande de l'utilisateur ; le texte du dépôt reprend les corrections que `architect` et `qa-engineer` avaient données sur la v2 (dossiers par `droppedFiles`, `preventDefault` même inactif, signal observable par une classe). Non relue en v4 ; dessin F2b en cours.
- **Livraison, 2026-12-04** : T0 et T1 faits, les critères ouverts sont prouvés, sauf CA-23, laissé ouvert : son texte est dépassé (voir plus bas). Contrôle de livraison (`cadreur`, puis session) : chaque case cochée a une preuve, retrouvée dans les journaux des deux passes complètes de `npm run qa` toutes vertes à `91550db` (bancs navigateur, tests statiques, outils) ou dans un test Vitest lu (suite `unit` verte à ces deux passes). Une troisième passe à la même version a deux échecs : voir `2026-12-reste-a-faire-du-kit.md`, « Validation de fin de lot ».
  - CA-19 (axe à 1280 px, thème clair) : vert à deux passes ; à la troisième, le banc a levé l'exception « Axe is already running » : ce n'est pas une violation relevée ; cause non établie.
  - Écarts de texte, sans effet sur le résultat : CA-5, CA-7 et CA-25 écrivent `fileAdded`, la sortie livrée est `filesAdded` (`File[]`), comme le prévoit 5.4 bis ; CA-1 écrit « `file` nul », le modèle livré est `files` (une liste) et `detail` est porté par chaque fichier : la clause « `detail` non vide n'est pas affiché » sans fichier n'a plus d'objet.
  - CA-23 est lu par spec, pas par branche : le dossier `file-upload` est inchangé et aucun commit de `lc-file-slot` ne modifie ni ne retire un test existant ; la seconde commande, telle qu'elle est écrite, liste des tests modifiés par d'autres specs de la même branche. `scripts/check-tests-not-weakened.sh origin/main` est vert.
  - CA-24 : `npm run build` refait sur un clone neuf, suites `unit` et `outils` vertes, Storybook construit à chaque passe.
  - Le code affiché des stories « List » et « Several files » est écrit à la main (`5e2bf84`) : version simplifiée de la démonstration, à tenir à jour avec elle.
  - Non vérifié : lecteur d'écran réel, WebKit, vrai glisser depuis le bureau.

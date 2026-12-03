# Spec : dépôt d'un fichier sur une ligne (`lc-file-slot`)

- **Statut** : brouillon v2 (2026-12-03), réécrit après les relectures de `architect`, `qa-engineer` et `cadreur` sur la v1 ; à relire en delta, puis **à valider par l'utilisateur avant tout code**. Dessin choisi par l'utilisateur : F2.
- **Auteur** : session principale
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0013 (fusion de composants par mode). Aucun ADR nouveau.
- **Dessins** : branche `docs/dessins-saisie-en-tableau`, `docs/design/explorations/2026-12-saisie-en-tableau/` : `F2-pastille-et-icones.html`, `F2-1280.png`, `F2-390.png`, `F2-sombre-1280.png`, `brief.md`.

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-03, sur les trois directions dessinées : « Pour l'autre, F2, c'est très bien. »
- **Besoin en deux phrases** :
  - Quand une page attend plusieurs fichiers, un par emplacement nommé, chaque emplacement tient sur une ligne : son état écrit, son nom, le fichier déposé, et les actions (déposer, remplacer, retirer).
  - `lc-file-upload` ne change pas.
- **D'où vient le besoin (consommateur identifié)** : une application consommatrice du kit attend plusieurs documents, un fichier chacun ; elle empile aujourd'hui un `lc-file-upload` complet (zone de dépôt et liste) par document, la page est longue et l'on ne voit pas d'un regard ce qui manque.
- **Décision de l'utilisateur** : la direction F2 (« F2, c'est très bien »). Rien d'autre n'a été dit par lui sur ce sujet.
- **Décisions de la session, à confirmer par l'utilisateur** :
  - **S1** : un composant séparé `lc-file-slot`, pas un mode de `lc-file-upload`. Cela revient sur la v1 et sur « aucun composant nouveau » annoncé au cadrage du lot : relu par l'architecte, le mode laisserait sept entrées de `lc-file-upload` sans objet (`items`, `multiple`, `maxFiles`, `chooseIcon`, `errorPlaceholderIcon`, `fullWidthMobile`, `removeLabelVisible`), ce que l'ADR 0013 (condition 3) écarte.
  - **S2** : une ligne = un `lc-file-slot` ; la liste (`ul`), son titre, son compteur (« 3 sur 6 fournis ») et le texte d'aide (formats acceptés) sont à l'application.
  - **S3** : la raison d'un refus est un texte de l'application, passé au composant ; le composant n'écrit jamais de raison lui-même.
  - **S4** : un fichier refusé ne crée pas de troisième état : l'emplacement reste « Manquant », la raison est écrite dessous (comme dessiné). Un état « Refusé » n'est pas retenu par défaut.
  - **S5** : sur conteneur large, « Déposer » et « Remplacer » sont en icône seule, le mot dans `title` (comme dessiné). **Question posée à l'utilisateur, sans réponse à ce jour** : icône seule, ou mot écrit partout. Isolé en 5.4 et en CA-20 : sa réponse change une ligne.
  - **S6** : les états `pending`, `uploading` et `error` ne sont pas dessinés dans F2 ; ils sont repris de `lc-file-upload` (mêmes libellés, même barre de progression) et rangés dans la ligne par la session (5.4).
- **Taille** : Fonctionnalité (petite). **Jalon** : lot « saisie en tableau ».
- **Angles ouverts** : [x] Architecture (composant nouveau, entrées publiques). [x] Écran (dessin choisi : F2). [ ] Sécurité et données : fermé, le composant n'envoie rien, ne crée aucune adresse d'objet et rend tout texte reçu comme du texte (CA-16).

## 1. Contexte et problème
`lc-file-upload` rend une zone de dépôt avec un bouton, puis la liste des fichiers (`file-upload.component.ts`, gabarit lignes 81-150). Il convient à « des pièces jointes », pas à « six fichiers attendus, un par emplacement » : six zones font plusieurs écrans.

## 2. Objectifs
- **O1** : une ligne compacte par fichier attendu, conforme à F2, sur conteneur large et sur conteneur étroit.
- **O2** : l'état est toujours écrit, avec une icône, jamais par la couleur seule ; chaque action a un nom accessible qui contient le nom de l'emplacement.
- **O3** : `lc-file-upload` intact : aucun fichier de `file-upload/` modifié.

## 3. Hors périmètre
- La liste, son titre, son compteur, le texte « Formats acceptés… » : à l'application.
- Un état « Refusé » (S4) ; une limite de poids dans le kit : le filtre ne connaît que le type et le nombre (`shared/file-filter.ts`, `LcFileRejectionReason = 'type' | 'count'`), l'application refuse le reste et passe sa raison.
- Un libellé d'état propre à l'emplacement vide (par exemple « Facultatif ») : non demandé, non dessiné.
- L'aperçu d'image ; plusieurs fichiers par emplacement ; les directions F1 et F3.
- Toute classe de base ou tout code commun nouveau avec `lc-file-upload` au-delà des fonctions déjà dans `shared/`.

## 4. Utilisateurs et cas d'usage
Une personne doit fournir plusieurs fichiers attendus : elle voit ce qui manque, dépose un fichier par emplacement, remplace ou retire un fichier déposé, et comprend pourquoi un fichier a été refusé.

## 5. Solution proposée
### 5.1 Vue d'ensemble
- Nouveau composant `lc-file-slot` (`LcFileSlotComponent`), dans `packages/angular/forms/src/file-slot/` (`.component.ts`, `.component.css`, `.spec.ts`, story), exporté par `forms/src/public-api.ts`.
- Il réutilise les fonctions de `forms/src/shared/` (`filterFiles`, `dragHasFiles`, `dragLeftZone`, `droppedFiles`, `fileSizeText`) et n'importe ni `file-upload/` ni un autre point d'entrée.
- Il rend **une ligne** : état, nom de l'emplacement, fichier, actions ; dessous, l'erreur d'envoi ou la raison du refus. Pas de zone de dépôt, pas de liste.
- La ligne entière est une cible de dépôt à la souris.
- Ce n'est pas un contrôle de formulaire (pas de `FormValueControl`, pas de `LC_FORM_FIELD_CONTROL`) : l'application tient le fichier, comme pour `lc-file-upload`.

### 5.2 Modèle de données
```ts
export interface LcFileSlotFile {
  readonly name: string;
  readonly size: number;
  readonly status: 'pending' | 'uploading' | 'done' | 'error';
  readonly progress?: number;       // 0 à 100, pour `uploading`
  readonly errorMessage?: string;   // pour `error`
  readonly statusLabel?: string;    // remplace le texte d'état par défaut
  readonly retryable?: boolean;     // défaut : vrai
}
```
Type propre au composant (rien n'est importé de `file-upload/`).

### 5.3 API
| Entrée | Type | Défaut | Rôle |
|---|---|---|---|
| `label` | `string` | requise (`input.required`) | Nom de l'emplacement : affiché dans la ligne, nom accessible du groupe, repris dans le nom accessible de chaque bouton. |
| `file` | `LcFileSlotFile \| null` | `null` | Le fichier de l'emplacement. |
| `detail` | `string` | `''` | Texte libre de l'application affiché après le poids (par exemple une date). Ignoré sans fichier. |
| `rejectionMessage` | `string \| null` | `null` | Raison du dernier refus, écrite par l'application. L'application la remet à `null` quand elle accepte un fichier. |
| `accept` | `string` | `''` | Types acceptés, au format de l'attribut natif. |
| `showSize` | `boolean` | `true` | Affiche le poids. |
| `disabled` | `boolean` | `false` | Boutons inertes, dépôt ignoré. |

| Sortie | Charge | Quand |
|---|---|---|
| `fileAdded` | `File` | Un fichier choisi ou déposé passe le filtre (premier dépôt comme remplacement). |
| `rejected` | `LcFileRefusal[]` | Fichiers écartés par le filtre (`type`, `count`). |
| `remove` | aucune | Clic sur « Retirer ». |
| `retry` | aucune | Clic sur « Réessayer ». |

Libellés ajoutés à `LC_LABELS`, en français et en anglais : états « Manquant » et « Fourni », « Aucun fichier », « Déposer », « Remplacer », et les noms accessibles « Déposer : {emplacement} », « Remplacer : {emplacement} », « Retirer : {emplacement} », « Réessayer : {emplacement} ». Repris tels quels : `fileUploadPending`, `fileUploadUploading`, `fileUploadFailed`, `fileUploadProgress`, `fileUploadAnnounceDone`, `fileUploadAnnounceRemoved`.

### 5.4 Interface (F2)
**État, fichier et actions, par situation**

| Situation | État (icône + texte) | Fichier | Actions |
|---|---|---|---|
| `file` nul | « Manquant », ton d'avertissement | « Aucun fichier » | « Déposer » |
| `done` | « Fourni », ton de succès | nom · poids · `detail` | « Remplacer », « Retirer » |
| `pending` | `fileUploadPending`, ton neutre | nom · poids | bouton de choix présent mais inactif, « Retirer » |
| `uploading` | `fileUploadUploading(progress)`, ton neutre | nom · poids, barre de progression dessous | bouton de choix présent mais inactif, « Retirer » |
| `error` | `fileUploadFailed`, ton d'erreur | nom · poids ; `errorMessage` sous la ligne | « Réessayer » (sauf `retryable: false`), « Remplacer », « Retirer » |

- `statusLabel` remplace le texte d'état dans toutes les situations avec fichier.
- Le poids et son séparateur « · » disparaissent ensemble si `showSize` est faux ; de même `detail` et le sien s'il est vide.
- **Un seul bouton de choix**, toujours le même élément : son libellé et son icône passent de « Déposer » à « Remplacer » quand un fichier est présent. « Déposer » est en contour, « Remplacer » à plat ; « Retirer » à plat, ton d'erreur, icône seule (nom accessible complet).
- Boutons du kit (`lcButton`), taille par défaut (44 px) : aucune taille écrite dans le composant.
- **Sous la ligne**, un seul message : l'erreur d'envoi (`error`) s'il y en a une, sinon `rejectionMessage`. Icône, texte, `role="alert"`.
- **Largeur** : requête de **conteneur** sur l'hôte (`container-type: inline-size`), seuil `768px`.
  - À partir de 768 px : une seule ligne, quatre colonnes ; les largeurs des colonnes d'état et de nom viennent de variables du composant (`--lc-file-slot-status-width`, `--lc-file-slot-label-width`, repli sur des jetons `sys`), pour que des lignes voisines s'alignent sans se connaître. Un `statusLabel` plus long que sa colonne passe à la ligne.
  - En dessous : état et actions sur la première ligne, puis le nom, puis le fichier, puis le message.
- **Variante à trancher (S5)** : à partir de 768 px, « Déposer » et « Remplacer » sont en icône seule, avec `title` égal au mot ; en dessous, le mot est écrit et il n'y a pas de `title`. Si l'utilisateur préfère le mot écrit partout : cette ligne et CA-20 changent, rien d'autre.
- Jetons du kit seulement ; thèmes clair et sombre ; contrastes forcés (l'état garde son icône et un contour).

### 5.5 Comportement
- **Choix** : le bouton ouvre le sélecteur natif (un seul fichier). Le champ natif est vidé après chaque choix : le même fichier peut être rechoisi.
- **Dépôt à la souris** : la ligne se signale pendant le survol avec des fichiers. Au lâcher, `filterFiles` avec une seule place : le premier fichier du type accepté, dans l'ordre du dépôt, est émis par `fileAdded` ; les autres sont émis par `rejected` (`type` ou `count`). Un fichier déjà présent n'empêche pas le dépôt : c'est un remplacement.
- **Inactif** : `disabled`, `pending` et `uploading` : ni choix ni dépôt, aucune sortie.
- **Focus** : le bouton de choix ne change pas d'élément, le focus y reste après un choix. Après « Retirer », quand `file` devient nul, le focus va sur le bouton de choix.
- **Annonces** : région polie pour la fin d'envoi et le retrait (libellés existants). Le message sous la ligne s'annonce par son `role="alert"` et n'est pas dans la région polie.
- **Refus répété (décision de la session)** : à chaque tentative (choix ou dépôt), l'élément d'alerte est retiré, puis réinséré au rendu suivant avec le message courant. Un refus identique au précédent est donc annoncé de nouveau. Sans tentative, l'élément n'est pas recréé.

## 6. Cas limites
- Nom de fichier ou d'emplacement très long (80 caractères, sans espace) : il passe à la ligne ou se coupe, rien ne déborde, les actions restent visibles.
- `file` en `error` et `rejectionMessage` non nul : seule l'erreur d'envoi est affichée.
- `rejectionMessage` non nul avec un fichier `done` (remplacement refusé) : l'état reste « Fourni », le message est affiché.
- Dépôt de texte ou de lien (pas de fichier) : ignoré, la ligne ne se signale pas.
- Dossier déposé : ignoré (`droppedFiles`).
- `progress` absent en `uploading` : barre indéterminée, comme `lc-file-upload`.

## 7. Sécurité, performance, accessibilité
- Aucun envoi, aucune adresse d'objet ; `label`, `detail`, `name`, `errorMessage`, `statusLabel`, `rejectionMessage` sont rendus par interpolation, jamais par `innerHTML`.
- Groupe (`role="group"`) nommé par `label` ; aucun `ariaLabel` en entrée.
- Mouvement : aucun nouveau (la barre de progression existe).

## 8. Alternatives envisagées
- **Mode `layout="row"` de `lc-file-upload`** (v1) : écarté, ADR 0013 condition 3 (sept entrées sans objet, deux gabarits sans rien de commun).
- **Une entrée qui rend toute la liste** : le kit porterait le titre et le compteur, qui sont à l'application.
- **`rejectionMessage` en objet** (une identité nouvelle par refus, pour la ré-annonce) : plus lourd pour l'application qu'une chaîne ; la ré-insertion à chaque tentative suffit.
- **Deux boutons distincts « Déposer » et « Remplacer »** : le focus se perdrait au changement d'état.

## 9. Plan de test
- **Unitaire** (Vitest) : états, libellés, noms accessibles, sorties, filtre, focus, texte échappé.
- **Statique** (`tools/qa/file-slot.static.test.mjs`) : pas de couleur ni de taille en dur, pas d'`innerHTML`, pas de chaîne visible en dur, imports.
- **Navigateur** (`tools/qa/file-slot-browser.mjs`, Chromium ; WebKit non disponible) : une story-harnais dont le test pilote la largeur du **conteneur** (1 280, 768, 767 et 390 px), clair et sombre, contrastes forcés, axe.

## 10. Critères d'acceptation
**États**
- [ ] **CA-1** (O1) : `file` nul : état « Manquant » avec icône, `label`, « Aucun fichier », un seul bouton, « Déposer ».
- [ ] **CA-2** (O1) : `done` : état « Fourni » avec icône, nom, poids, `detail`, boutons « Remplacer » et « Retirer ». Avec `showSize` faux : ni poids ni son séparateur. Avec `detail` vide : ni détail ni son séparateur.
- [ ] **CA-3** (O1) : `statusLabel` remplace le texte d'état pour `done`, `pending`, `uploading` et `error`.
- [ ] **CA-4** (S6) : `pending` et `uploading` : texte d'état existant ; en `uploading`, barre de progression avec son nom accessible (`fileUploadProgress(nom)`) et sa valeur ; bouton de choix présent et inactif ; « Retirer » actif.
- [ ] **CA-5** (S6) : `error` : état `fileUploadFailed`, `errorMessage` sous la ligne en `role="alert"`, « Réessayer » présent sauf `retryable: false`, « Remplacer » et « Retirer » présents.

**Sorties**
- [ ] **CA-6** (O1) : un clic sur le bouton de choix déclenche le sélecteur natif ; un fichier choisi émet `fileAdded` une fois, avec ce `File` ; le même fichier choisi une seconde fois émet de nouveau.
- [ ] **CA-7** (O1) : avec `accept=".pdf"`, un fichier `.png` choisi émet `rejected` avec `[{ file, reason: 'type' }]` et n'émet pas `fileAdded`.
- [ ] **CA-8** (O1) : dépôt de trois fichiers (`a.png`, `b.pdf`, `c.pdf`) avec `accept=".pdf"` : `fileAdded` émet `b.pdf` ; `rejected` émet `a.png` (`type`) et `c.pdf` (`count`). Même dépôt avec un fichier `done` déjà présent : même résultat.
- [ ] **CA-9** (O1) : « Retirer » émet `remove` ; « Réessayer » émet `retry`.
- [ ] **CA-10** (5.5) : avec `disabled`, ou en `pending`, ou en `uploading` : un dépôt n'émet rien et le bouton de choix est inactif ; avec `disabled`, tous les boutons sont inactifs.

**Refus**
- [ ] **CA-11** (S3, S4) : `rejectionMessage` non nul et `file` nul : le texte est sous la ligne, avec une icône, dans un élément `role="alert"` ; l'état reste « Manquant ». `rejectionMessage` nul : aucun élément `role="alert"`.
- [ ] **CA-12** (cas limites) : `error` et `rejectionMessage` ensemble : un seul `role="alert"`, qui porte `errorMessage`. `done` et `rejectionMessage` : état « Fourni », message affiché.
- [ ] **CA-13** (5.5, navigateur) : deux tentatives de suite qui laissent le même `rejectionMessage` : après chacune, l'élément `role="alert"` est un nœud nouveau (différent du précédent), avec le même texte. Sans tentative, un nouveau rendu ne remplace pas le nœud.

**Accessibilité**
- [ ] **CA-14** (O2) : l'hôte ou son conteneur a `role="group"` et `label` pour nom accessible ; chaque bouton a un nom accessible qui contient `label` ; l'élément `role="alert"` n'est pas dans la région `aria-live="polite"`.
- [ ] **CA-15** (5.5) : après un choix de fichier puis `file` passé à `done`, l'élément qui a le focus est le même bouton qu'avant, et son nom est « Remplacer : … ». Après « Retirer » puis `file` passé à nul, le focus est sur le bouton de choix.
- [ ] **CA-16** (sécurité) : `label`, `detail`, `name`, `errorMessage`, `statusLabel` et `rejectionMessage` valant `<b>x</b>` apparaissent tels quels en texte, sans élément `b` créé ; le source du composant ne contient pas `innerHTML`.
- [ ] **CA-17** (conventions) : chaque libellé ajouté existe en français et en anglais ; avec les libellés anglais fournis, aucun mot français visible dans les cinq situations ; le gabarit ne contient aucune chaîne visible en dur.

**Navigateur**
- [ ] **CA-18** (O1) : conteneur de 1 280 px, deux lignes voisines (une `done`, une vide) : dans chaque ligne, état, nom, fichier et actions ont le même haut (± 4 px) ; d'une ligne à l'autre, les bords gauches de l'état, du nom et du fichier sont alignés (± 1 px) ; pas de défilement horizontal.
- [ ] **CA-19** (O1) : conteneur de 390 px : état et actions sur la même ligne, nom dessous, fichier dessous, message en dernier ; « Déposer » et « Remplacer » ont leur mot visible ; avec des noms de 80 caractères sans espace, rien ne dépasse du conteneur et les boutons restent dans la zone visible. À 767 px la disposition est celle de 390 px ; à 768 px, celle de 1 280 px.
- [ ] **CA-20** (S5, **à trancher**) : à partir de 768 px, « Déposer » et « Remplacer » n'ont pas de texte visible et portent un `title` égal à leur mot ; en dessous de 768 px, le mot est visible et il n'y a pas de `title`.
- [ ] **CA-21** (O2) : à 1 280 px et à 390 px, chaque bouton mesure au moins 44 px de large et de haut.
- [ ] **CA-22** (O2) : axe sans violation sur la story des cinq situations, en clair et en sombre, à 1 280 px et à 390 px (contrastes compris).
- [ ] **CA-23** (O2) : en contrastes forcés, l'état garde son icône et un contour visible (bordure non nulle), et le message garde son icône.

**Livraison**
- [ ] **CA-24** (O3, contraintes) : `LcFileSlotComponent` et `LcFileSlotFile` sont exportés par `forms/src/public-api.ts` ; `git diff main --stat` ne touche aucun fichier de `forms/src/file-upload/` ; `file-slot/` n'importe ni `file-upload/` ni un autre point d'entrée ; aucune couleur ni taille en dur dans sa feuille de style ; `npm run catalogue:check` passe ; une story montre la liste de F2 (six lignes, états mêlés, un refus) et une autre les cinq situations.
- [ ] **CA-25** (non-régression) : `npx ng test ui-angular --watch=false`, `npm test --workspace @lionelcointot/ui-tokens`, `npm run build`, `npm run build-storybook` passent ; aucun test existant modifié ni retiré.

## 11. Découpage en tâches
- [ ] **T0** (`qa-engineer`) : tests d'acceptation de CA-1 à CA-24 (unitaires, statiques, navigateur avec sa story-harnais), qui échouent tant que le composant n'existe pas. **Pas avant** la validation de la spec par l'utilisateur et sa réponse à S5.
- [ ] **T1** (`senior-developer`) : composant, styles, libellés, stories, export, catalogue.

## 12. Risques et questions ouvertes
- **Composant nouveau** : la règle du dépôt demande un consommateur identifié ; il existe (section 0) mais il est unique à ce jour.
- **Petite répétition avec `lc-file-upload`** (région d'annonce, gestion du glisser) : acceptée pour ne pas toucher `file-upload/` ; à revoir à l'audit de simplification de la livraison.
- **`title` sur icône seule** (si S5 est confirmé) : invisible au clavier et au toucher ; le nom accessible reste complet.
- **Refus répété** : la ré-insertion de l'alerte annonce de nouveau l'ancien message si l'application ne l'a pas remis à `null` avant d'accepter le fichier ; c'est le contrat de `rejectionMessage` (5.3).
- **Non prouvé à prévoir** : WebKit, lecteur d'écran réel, dépôt au doigt.
- **Questions pour l'utilisateur** : S5 (icône seule ou mot écrit) ; S4 (« Manquant » avec la raison, ou état « Refusé »).

## 13. Relectures et écarts
- **v1, 2026-12-03** : `architect` « tient avec corrections », S1 à inverser (composant séparé) ; `qa-engineer` « testable avec corrections » (critères réécrits et ajoutés, harnais qui pilote le conteneur) ; `cadreur` « conforme avec corrections » (décisions attribuées à tort à l'utilisateur, états non dessinés à marquer, texte d'aide hors périmètre). La v2 les reprend.
- **v2** : relecture en delta à faire.

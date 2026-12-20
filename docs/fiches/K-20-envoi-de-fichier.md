# K-20 · Envoi de fichier (`lc-file-upload`)        Classe : D    Statut : composant en code ; zone de dépôt au survol pas encore codée (n° 73)

**Rôle** : choisir ou déposer un ou plusieurs fichiers, voir où en est chacun, le retirer ou le renvoyer.

**Composant du kit** : `LcFileUploadComponent`, sélecteur `lc-file-upload` (`packages/angular/forms/src/file-upload/file-upload.component.ts:80`), placé dans un `lc-form-field` (K-03). Entrées : `items` (ligne : `id`, `name`, `size`, `status` `pending` | `uploading` | `done` | `error`, `progress`, `errorMessage`, `previewUrl`, `statusLabel`, `retryable`), `accept`, `multiple`, `maxFiles`, `disabled`, `showSize`, `fullWidthMobile`, `removeLabelVisible`, `ariaLabel` ; sorties `filesAdded`, `remove`, `retry`, `rejected`. **Le composant n'envoie rien** : l'application envoie et met `items` à jour. Pour un seul fichier attendu, avec son état « fourni / manquant » : `lc-file-slot` (`forms/src/file-slot/`) ; pour une pièce jointe dans une zone de message : `lc-message-composer` (K-03, SAI-36, SAI-37).

**Une seule façon**
- Un bouton « Choisir un fichier » (« Choisir des fichiers » si `multiple`) ouvre le sélecteur natif ; la zone de dépôt est un complément à la souris, pas le seul chemin (code `file-upload.component.ts:67-69`).
- **Progression honnête** (ECR-53) : barre `progressbar` et « Envoi en cours… 45 % » ; sans pourcentage connu, barre indéterminée. Le temps restant estimé que dit la règle n'est pas dans le code.
- **Échec** (ECR-54) : la ligne reste, message annoncé (`role="alert"`) et « Réessayer » sur la ligne ; jamais repartir de zéro.
- **Une ligne prouve que c'est le bon fichier** (ECR-55) : vignette si l'application fournit `previewUrl`, sinon icône ; nom, taille (désactivable : `showSize`), état en texte. Le type du fichier n'est pas affiché par le code.
- **Plusieurs fichiers** (ECR-56) : une ligne, une progression et un « Réessayer » chacun ; une erreur ne bloque pas les autres. Le compteur global (« 2 sur 5, 1 en échec ») n'est pas dans le code.
- **Zone de dépôt au survol** (n° 73, règle d'origine ECR-52) : bordure, halo, « Relâcher pour envoyer », nom et taille du fichier. Code : bordure et fond seulement (`file-upload.component.css:47-58`).
- **Refus** : le type (`accept`) et le nombre (`maxFiles`) sont filtrés, la sortie `rejected` dit la raison (`shared/file-filter.ts`) ; le texte du refus est écrit par l'application. Le poids maximal d'un fichier n'existe pas dans le code.
- **Nom accessible** : le libellé du `lc-form-field`, sinon `ariaLabel` ; retrait : « Retirer <nom> », avec le mot visible en option ; fin d'envoi annoncée.
- **Téléphone** : `fullWidthMobile` donne au bouton la pleine largeur sous le seuil du téléphone de K-18, 768 px (D738 q26 ; écart de code connu : le code mesure encore 480 px de largeur de cadre, `file-upload.component.css:182,226`). Prise de photo ou appareil : non traité (à confirmer).

**À confirmer** (aucune source) : poids maximal et types acceptés par défaut ; texte d'un refus ; comportement de plusieurs fichiers déposés dans un dialogue ; la troncature du nom au milieu est retenue (DON-17, D738 q14, K-06).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Formulaire | `lc-form-field` + `lc-file-upload` ; fiche d'écran : C-05 |
| Dialogue, feuille | idem ; un seul champ prend le focus à l'ouverture (K-03) |
| Tête de page, ligne de tableau, carte de liste | sans objet (la ligne d'un fichier envoyé est celle du composant, pas une ligne de tableau) |

**États** : vide (bouton et zone) · survol de dépôt · limite atteinte (« Maximum atteint : n fichiers. Vous ne pouvez plus en ajouter. ») · ligne en attente, en cours, terminée, en erreur · désactivé. Erreur de champ : K-03.

**Interdit** : une roue qui tourne pour une progression connue (ECR-53) ; repartir de zéro après un échec (ECR-54) ; bloquer les autres fichiers sur une erreur (ECR-56).

**Source** : n° 73 ; ECR-52 à ECR-56 ; code du composant. Les règles ECR-53 à ECR-56 sont portées ici (elles étaient dans K-03).

**Image cible** : à produire.

**Textes** : ceux du kit (`packages/angular/src/lib/core/labels.ts:728-742`) ; message d'erreur en mots qui disent comment corriger.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ECR-53** : Un envoi de fichier montre une progression honnête : pourcentage et temps restant estimé, pas une roue qui tourne.
- **ECR-54** : Si un envoi échoue en cours de route, « Réessayer » est sur la ligne du fichier, qui reste : jamais repartir de zéro.
- **ECR-55** : Une ligne de fichier envoyé prouve que c'est le bon : miniature (ou icône), nom, type et taille.
- **ECR-56** : Pour plusieurs fichiers : une ligne, une progression et un « Réessayer » chacun ; un échec ne bloque pas les autres ; un compteur global (« 2 sur 5, 1 en échec »).
- **n° 73** (règles d'origine : ECR-52) : Zone de dépôt de fichier pendant le survol : Bordure, halo, texte, nom et taille

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

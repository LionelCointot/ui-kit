# @lionelcointot/ui-angular/forms

Champs de formulaire (`lc-form-field`, saisies, sélecteurs, `lc-file-upload`, `lc-file-slot`, `lc-message-composer`…). Cette page ne détaille que
`lc-date-time-input`, `lc-message-composer`, l'apparence et `indicatorProgress` de `lc-segmented-control` ; les autres composants sont décrits dans `CATALOGUE.md` et dans la vitrine Storybook.

## `lc-date-time-input` : date et heure dans un seul champ

Le champ de `lc-date-input` avec deux zones de plus (« 12/11/2026 14:30 », toujours sur 24 heures) et une ligne « Heure » sous le même calendrier.

```html
<button lcSwitch type="button" aria-label="Journée entière" [(checked)]="allDay"></button>
<lc-form-field label="Début"><lc-date-time-input [formField]="f.start" [allDay]="allDay()" /></lc-form-field>
<lc-form-field label="Fin"><lc-date-time-input [formField]="f.end" [allDay]="allDay()" /></lc-form-field>
```

- **Valeur** : texte ISO local `AAAA-MM-JJTHH:mm`, sans fuseau ni secondes, ou `null` tant que la date ou l'heure manque. L'application pose son fuseau (une heure sautée au passage à l'heure d'été n'est pas refusée ici).
- **`allDay`** : cache l'heure, garde la date. La valeur garde la même forme et la dernière heure connue (`00:00` si aucune) : l'application ignore l'heure quand elle enregistre une journée entière, et compare alors les jours seuls (début à 14:30 et fin à 10:00 le même jour restent une journée valable).
- **`minuteStep`** (15) : pas de la liste du panneau, rien d'autre. Toute minute se tape ; une heure hors du pas s'ajoute à la liste. Un pas invalide (0, négatif, une journée ou plus) vaut 15.
- **`min`, `max`** : même forme que la valeur, ou une date seule (toute la journée comprise). Ils désactivent les heures du panneau, et les jours où aucune heure de la liste n'est permise ; une saisie hors bornes est transmise telle quelle, comme pour `lc-date-input`, et l'application la valide (fin avant début, par exemple). Avec `[(value)]`, ce sont des entrées (`[min]="start() ?? undefined"`). Avec `[formField]`, Angular interdit de les lier dans le gabarit (NG8022) : la borne s'écrit dans le schéma.

```ts
const EARLIEST = createMetadataKey<string | undefined>();

form(this.model, (path) => {
  metadata(path.end, EARLIEST, ({ valueOf }) => valueOf(path.start) ?? undefined); // ce que le panneau désactive
  metadata(path.end, MIN, () => EARLIEST);
  validate(path.end, …); // ce que le formulaire refuse
});
```

- **Frappe et collage** : « 12/11/2026 14:30 » se tape avec ou sans ses séparateurs ; se collent aussi « 12/11/2026 à 14h », l'ISO sans fuseau, une date seule, une heure seule (pas en journée entière).
- **Saisie incomplète**, à la sortie du champ (son bouton en fait partie) ou à la fermeture du panneau : erreur `parse` avec un texte (« Indiquez l'heure et les minutes. »), affichée par `lc-form-field`, avec ou sans formulaire. Hors de `lc-form-field`, seul le cadre passe en erreur.
- **Panneau** : il reste ouvert après le choix du jour ; « Terminé », Échap ou un clic à côté le ferme. En journée entière, il se ferme au choix du jour.
- **Téléphone et tablette** : sélecteur du système (`datetime-local`, `date` en journée entière), comme `lc-date-input` (`LC_DATE_PICKER`, ADR 0008) ; `minuteStep` n'y a pas d'effet.

## `lc-segmented-control` : apparence et `indicatorProgress`

Une seule apparence, sans réglage (l'entrée `fillMode` n'existe plus) : la pastille (piste creusée `surface-sunken`, pastille `surface-raised` ombrée par `pill-shadow` (une seule couche, en valeur de `drop-shadow`) qui glisse vers le segment choisi, au clic comme au clavier ; texte `on-surface-muted` puis `on-surface`). Jetons : `--lc-segmented-control-track-bg|track-radius|track-padding|pill-bg|pill-shadow|pill-radius|pill-fg|muted-fg`, durée et courbe du glissement `--lc-segmented-control-indicator-front-duration|front-easing` (bord avant ; le bord arrière a `-back-duration|back-easing|back-delay`, comme `lc-tabs`). Pas de glissement au premier affichage, à la remesure, avec `indicatorProgress` ni sous `prefers-reduced-motion` ; en `forced-colors` et en contraste élevé (`prefers-contrast: more`), le segment choisi est entouré. Pas de coche sur l'option choisie : la pastille porte seule le choix (décision de l'utilisateur, 2026-12-24). Un thème dont la pastille se voit mal sur la piste peut régler `--lc-segmented-control-selected-outline`.

### `indicatorProgress`

`[indicatorProgress]` (nombre de 0 à n - 1, ou `null` : rendu habituel) pose un fond unique qui suit cette position entre deux segments voisins, sans transition (`transform`) ; le segment choisi perd son propre fond. À lier à `progress()` d'un `lc-swipe-panels` (voir `navigation/src/swipe-panels/README.md`) pour que le fond suive le doigt ; `value` reste la source du choix. Ce fond est la pastille.

## `lc-message-composer`

Zone de saisie de message en un seul rectangle : texte, trombone, actions libres, flèche d'envoi, vignettes de pièces jointes et
glisser-déposer. Contrôle de formulaire (`FormValueControl<string>`) : libellé, aide et erreurs viennent de `lc-form-field` ; hors champ,
`ariaLabel` est obligatoire.

```html
<lc-form-field label="Votre message">
  <lc-message-composer [(value)]="text" [attachments]="{ accept: 'image/*,.pdf' }" [items]="uploads()"
    (send)="post($event.text)" (sendBlocked)="onBlocked($event)"
    (filesAdded)="upload($event)" (rejected)="log($event)" (remove)="drop($event)" (retry)="upload([])" />
</lc-form-field>
```

### Contrat avec l'application
- **Le composant n'envoie rien et ne modifie jamais `value`.** `send` donne `{ text }` (texte rogné) : l'application envoie, puis vide le champ.
  Elle passe `sending` à vrai pendant l'attente : le texte devient en lecture seule et un second envoi est refusé.
- `sendBlocked` dit pourquoi un envoi n'est pas parti : `'empty'` (rien à envoyer), `'sending'` (envoi en cours ou déjà parti),
  `'uploading'` (une pièce jointe est encore en cours d'envoi). Une pièce jointe en erreur ne bloque pas. L'application peut s'en servir
  à la place d'un indicateur à elle.
- Pièces jointes : `attachments` vaut `true` (défauts), `false` (aucune) ou un objet `LcComposerAttachments` (`icon`, `accept`, `acceptLabel`, `maxFiles`, `showSize`) ; `items` reste à plat (ADR 0010). Le composant émet les `File` acceptés (`filesAdded`) ; l'application les envoie et tient `items`
  (`LcFileUploadItem` : `id`, `name`, `size`, `status`, `progress`, `previewUrl`…) à jour, et retire un item sur `remove`.
  Le composant ne crée ni ne révoque d'adresse d'objet.
- **Refus** : le composant affiche lui-même le message (nom et raison, un par raison) sous le rectangle et secoue le rectangle ;
  il émet aussi `rejected`. L'application n'a pas à répéter le message. Raisons : `type` (hors `accept` ; le message liste les types acceptés, déduits de `accept` : « .jpg, .png, .pdf », ou le texte de `acceptLabel`), `count` (au-delà de `maxFiles`, 10 par défaut ;
  `null` : sans limite).
- **Actions de l'intégrateur à gauche** : un élément portant `lcComposerStart` se range juste après le trombone, avant le texte (sur une ligne en `compact`, dans la barre basse sinon) ; l'ordre de Tab est l'ordre affiché. Sans contenu, l'emplacement ne prend aucune place ; `[attachments]="false"` retire le trombone et laisse les seules actions de l'application. Pour un bouton qui déplie d'autres actions, mettre un `lc-menu` dans l'emplacement. `[lcComposerAction]` reste l'emplacement de droite, avant l'envoi.
- Apparence : une classe de l'application sur l'hôte redéfinit `--lc-message-composer-border-style|width|color` et `--lc-message-composer-background` (dimensions des vignettes : `-thumb-width`, `-thumb-preview-height`, `-remove-size`)
  (exemple : la note interne de la vitrine, bordure en pointillés).

### Fichiers : ce qui est accepté, ce qui est ignoré
- **`accept` n'est pas un contrôle de sécurité.** Le nom et le type déclarés viennent du client et se falsifient : l'application (le serveur)
  doit vérifier le contenu des fichiers. `accept` ne fait qu'éviter une erreur de choix.
- Dossiers, éléments qui ne sont pas des fichiers et fichiers de 0 octet sont ignorés, sans refus.
- **Dépôt** : un glisser contenant des fichiers sur le rectangle allume un calque « Déposez vos fichiers ici ». Un glisser sans fichier
  (texte, lien) n'est pas touché. Avec `disabled` ou `attachments` faux, rien n'est ajouté.
- **Fichier lâché hors du rectangle** : tant que le composant est affiché, le navigateur n'ouvre pas le fichier et rien n'est ajouté
  (le composant pose des écouteurs `dragover` et `drop` sur le document, retirés à sa destruction ; ils n'annulent que les glissers avec fichiers, et pas ceux qui visent un autre `input[type=file]` de la page).
- **Collage** : une image ou un fichier seul (capture d'écran) collé dans le champ suit le même filtrage et n'insère pas de texte ; un texte ou du HTML collé n'insère que du texte brut. **Collage mixte** (cellules Excel ou Word, qui portent aussi une image) : le texte prime, il est collé normalement et aucun fichier n'est joint.
- **Vignettes** : le nom est affiché en texte, nettoyé des caractères de contrôle et des marqueurs bidirectionnels, isolé (`<bdi>`) et coupé ;
  nom accessible et annonces limités à 80 caractères. `File.name` est émis tel quel.
- **`previewUrl`** n'est rendu que par `<img>`, et seulement s'il commence par `blob:` ou `data:image/`, ou s'il est de même origine
  que la page ; sinon (ou si l'image ne se charge pas), une icône. Aucune requête vers un tiers.
  Un aperçu `data:image/svg+xml` est inoffensif dans `<img>` (aucun script ne s'y exécute) ; ne réutilisez pas cette adresse ailleurs (`<object>`, `<iframe>`, ouverture dans un onglet).
- Sous une CSP stricte (`img-src 'self' blob: data:`, sans `unsafe-inline`), le composant n'écrit aucun attribut `style` en chaîne ;
  il n'utilise pas `innerHTML`. Aucun nom de fichier ni texte saisi n'est écrit dans la console.
- Hors glisser-déposer : sur iOS, il n'y a pas de glisser de fichiers, le trombone sert.

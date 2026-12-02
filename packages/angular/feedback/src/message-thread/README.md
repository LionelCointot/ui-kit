# lc-message-thread

Fil de messages générique : bulles regroupées par auteur, séparateurs de jour, lignes système, pièces jointes en vignettes.

```html
<lc-message-thread [messages]="messages" />
```

- **Contrat** : `messages` (du plus ancien au plus récent) est la seule entrée obligatoire ; `showAvatars`, `pageSize` (30 par défaut, entier > 0) et `ariaLabel` sont facultatifs. Un message : `id` stable, `authorId`, `authorName`, `mine`, `sentAt` (ISO 8601) ; en option `text`, `attachments`, `kind: 'system'`, `cssClass`, `mention`.
- **Repères** (`kind: 'system'`) : `text` est le mot court d'une pastille `lc-badge [status]` suivie de l'heure ; `tone` (`neutral` par défaut, `info`, `success`, `warning`, `error`, `highlight`), `icon`, `detail` (seconde ligne), `ariaLabel` (phrase lue à la place du repère ; sans elle : mot court, seconde ligne et heure) et `actionLabel` (bouton sous le repère, sortie `systemAction` avec le message). Une couleur propre à l'application se pose par `cssClass` sur les jetons `--lc-badge-status-*` de `lc-badge`. Jetons : `system-rule-color`, `system-gap`, `system-detail-color` (remplace `system-color`).
- **Note interne** : une classe posée par `cssClass` redéfinit `--lc-message-thread-bubble-background`, `-bubble-color` et les jetons `-bubble-border-*` ; `mention` ajoute une marque sous l'en-tête. `cssClass` et `mention` viennent de l'application, jamais du contenu d'un utilisateur (une classe arbitraire restyle la bulle). Une bulle ne dépasse jamais `bubble-max-share` (80 %) de la largeur du fil : il reste du vide du côté opposé.
- **Pièces jointes** : l'événement `attachmentOpen` (`{ message, attachment }`) laisse l'application décider ; `previewUrl` est filtrée (`isSafePreviewUrl`).
- **Liens sûrs** : seules les adresses `http(s)` deviennent des liens (`target="_blank"`, `rel="noopener noreferrer"`), le reste est du texte.
- **Défilement selon le conteneur** : le fil remplit son parent ; si le parent limite sa hauteur, il défile à l'intérieur (ouverture sur le dernier message) et la saisie projetée (`[lcThreadComposer]`) reste en bas, sinon la page défile.
- **Affichage progressif** : seuls les `pageSize` derniers messages sont rendus, les plus anciens se révèlent en remontant, sans saut. Le fil doit pouvoir défiler (hauteur limitée par le parent) ou s'allonger (la page défile) pour que les anciens messages se révèlent ; si un parent à hauteur limitée n'est pas rempli par les `pageSize` derniers messages, les paliers s'enchaînent seuls jusqu'à le remplir ou jusqu'au premier message (en défilement de page, rien ne se révèle avant de remonter). Un message d'`id` nouveau entre en ressort (fondu seul si le système réduit les animations).
- **Ouverture** : le premier rendu du composant, vide ou non, n'est jamais animé ; ensuite, tout `id` nouveau entre en ressort, y compris le premier message d'un fil vide. Montez donc le fil avec ses données (pas vide pendant le chargement, sinon l'historique entre en lot) ; un `@if` qui ne crée le fil qu'au premier message en ferait une ouverture.

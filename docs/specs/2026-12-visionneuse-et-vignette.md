# Spec : une visionneuse d'images et une seule forme de vignette

- **Statut** : Validée (demande et forme données par l'utilisateur, précisions du pilote)
- **Date** : 2026-12-27
- **ADR liés** : 0009 (`dialog` natif), 0011 (mouvement), 0016 (textes longs)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (transmise par le pilote) : « Faut avoir un peu de réflexion. C'est une petite croix en haut à droite, normalement, de l'image ».
- **Précisions du pilote** : toucher une vignette ouvre l'image en grand sur fond sombre ; croix en haut, Échap, clic hors de l'image ; suivante et précédente (balayage, flèches) ; nom et « Télécharger » ; pincement si c'est simple ; retour du focus sur la vignette ; mouvement réduit. Une vignette avec une action dans le coin haut droit, croix ronde ou « ⋯ », zone de toucher de 44 px, lisible sur une photo claire ou sombre : une seule forme pour tous.
- **Besoin** : reconnaître une image, l'ouvrir en grand, la retirer, sans qu'aucun écran redessine la vignette.
- **Taille** : fonctionnalité, en deux livraisons (A visionneuse, B vignette). **Angles** : architecture et écran ouverts ; sécurité ouvert pour les adresses fournies (`href`, `src`).

## 1. Ce qui existe
- `lc-message-composer` : vignette avec la croix ronde dans le coin (disque opaque à bord fin, zone de 44 px) ; c'est la forme demandée, elle sert de modèle.
- `lc-message-thread` : vignettes boutons, sans action. `lc-file-upload` : lignes avec aperçu, hors sujet. Une application consommatrice dessine la sienne, avec le nom et l'action dessous.

## 2. Hors périmètre
Pivoter, recadrer, annoter ; vidéos ; charger les images (l'application donne les adresses) ; la liste, ses droits et la suppression.

## 3. Solution
### 3.1 A, la visionneuse
`LcImageViewerService` (`overlay`) :
```ts
interface LcViewerImage {
  readonly src: string;
  /** Affiché, et texte de remplacement. */
  readonly name: string;
  /** Adresse du fichier à enregistrer ; sans elle, pas de bouton « Télécharger ». */
  readonly downloadUrl?: string;
}
viewer.open(images: readonly LcViewerImage[], options?: { index?: number }): LcImageViewerRef; // closed: Promise<void>, index: Signal<number>, close()
```
- Ni `LcDialogService` ni `lc-sheet` : le premier devient une feuille sous 768 px, la seconde monte du bas ; il faut le plein écran partout. `dialog` natif modal, avec les mêmes précautions que `lc-sheet` : conteneur des surcouches déplacé (info-bulles et notifications visibles), page bloquée puis rendue, Échap qui ne ferme qu'elle, même ouverte depuis un dialogue ou une feuille.
- Fond sombre, identique dans tous les thèmes (jeton `--lc-image-viewer-background`), bord à bord ; commandes dans les zones sûres (`env(safe-area-inset-*)`), hauteur en `dvh`.
- En haut : nom (coupé, entier au lecteur d'écran), « Télécharger », croix. Précédente et suivante sur les côtés à la souris, en bas au doigt, avec « 2 sur 5 ». Commandes de 44 px en icônes nommées, claires sur un disque sombre opaque ; nom et rang sur un aplat sombre.
- L'image entière, jamais agrandie au-delà de sa taille. Chargement et échec en `role="status"` ; en échec, le nom et un message, « Télécharger » et la navigation restent.
- Fermer : croix, Échap, navigation (retour du système compris), clic hors de l'image. Ce clic compte seulement si l'appui et le relâchement sont hors de l'image affichée et des commandes, sans déplacement.
- Changer : flèches du clavier, boutons, balayage natif à accrochage, une image par geste. Pas de boucle : au bout, le bouton est inactif sans perdre le focus. Le rang est gardé à la rotation, et suivi sans `scrollend` (ADR 0009).
- Focus : la croix à l'ouverture ; à la fermeture, l'élément qui l'avait, s'il existe encore. Images voisines `inert`. Changement annoncé (« nom, 2 sur 5 »).
- `index` hors bornes : ramené dans la liste. Liste vide : rien ne s'ouvre, avertissement. Un second `open` remplace la première visionneuse.
- Mouvement : fondu et légère échelle à l'ouverture ; en mouvement réduit, tout est immédiat.
- **Zoom** (repris le 2027-01-02, l'agrandissement de la page était insuffisant) : deux doigts et double appui agrandissent l'image, qui suit alors le doigt ; changer d'image ou tourner l'appareil la rend entière. Page déjà agrandie avant d'ouvrir : ses gestes lui restent.
- Seules l'image courante et ses voisines ont un `src`.

### 3.2 B, la vignette
`lc-thumbnail`, point d'entrée principal, car `forms`, `feedback` et les applications peuvent l'employer :

| Entrée | Rôle |
|---|---|
| `name` (requise) | nom du fichier ; affiché dessous si `showName` |
| `src` | aperçu ; absent, refusé ou en échec : icône |
| `icon` | `file-text` par défaut |
| `showName` | `false` |
| `openable` | `false` ; vrai : l'aperçu est un bouton « Ouvrir {nom} » et la sortie `open` est émise |

- **Forme, dans les mots de l'utilisateur** : la croix est « en haut à droite […] de l'image » : l'image va bord à bord, coins arrondis, et l'action est sur son coin, sans carte autour.
- Emplacement `[lcThumbnailAction]` : un bouton du kit (`lcButton iconOnly`) posé dans le coin haut droit, au-dessus de l'aperçu. Disque de 28 px, zone de 44 px, fond opaque, bord fin : l'icône tient 3:1 sur son disque, le disque se voit sur une photo blanche ou noire. L'icône, le nom (« Retirer {nom} », « Actions pour {nom} ») et l'effet sont à l'application : croix qui retire, ou « ⋯ » qui ouvre un `lc-menu`. Règles dans `styles/ui-angular.css`, un style encapsulé n'atteignant pas un bouton projeté.
- L'action n'est jamais cachée jusqu'au survol. Ordre : l'aperçu, puis l'action. La toucher n'ouvre pas l'image.
- Contenu libre dessous : auteur, état, erreur en mots avec son icône.
- Taille : la largeur de la colonne, 88 px au moins, ratio 4/3, réglables par jeton.
- À l'application : « Annuler » après un retrait, et le focus sur la vignette voisine.

`lc-message-composer` a déjà la croix ronde et des lignes que la vignette n'a pas (poids, progression, réessayer) ; `lc-message-thread` n'a pas d'action. Les refaire sur `lc-thumbnail` ne change rien à l'écran et touche des jetons publics : reporté, noté dans `2026-12-reste-a-faire-du-kit.md`.

## 4. Sécurité
- `src` passe par `isSafePreviewUrl`, déjà employé par le kit : une adresse refusée n'est jamais demandée et donne l'icône, ou le message d'échec.
- Les noms passent par `lcStripUnsafeChars`.
- `downloadUrl` : lien avec `download`, `target="_blank"` et `rel="noopener noreferrer"`. Vers une autre origine, le navigateur ignore `download` : à documenter.
- Rien n'est lu, stocké ni envoyé.

## 5. Critères d'acceptation
**A**
- [x] CA-1 (N) : ouvrir à un rang donné montre cette image entière ; croix, Échap et clic dans la bande à côté de l'image ferment ; un clic sur l'image, sur une commande, ou un glissement qui finit dehors ne ferment pas.
- [x] CA-2 (N) : flèches, boutons et balayage changent d'une seule image, dans le bon sens, sans boucle ; `index` suit ; une rotation garde l'image.
- [x] CA-3 (N) : focus sur la croix, piégé, rendu à la vignette ; si elle a disparu, aucune erreur ; ouverte depuis un dialogue et depuis une feuille, Échap ne ferme que la visionneuse ; une navigation la ferme ; la page ne défile pas derrière et défile de nouveau après.
- [x] CA-4 : nom, rang, « Télécharger » seulement avec `downloadUrl` ; une seule image : ni rang ni flèches ; liste vide, rang hors bornes, second `open` : section 3.1.
- [x] CA-5 : adresse refusée ou image en échec : message, navigation et téléchargement possibles ; aucune requête pour une adresse refusée.
- [x] CA-6 (N) : axe, quatre thèmes, photo claire et sombre, 320 px, paysage, texte à 200 %, couleurs forcées, mouvement réduit, info-bulle visible.
- [x] CA-7 : seules la courante et ses voisines ont un `src`.
**B**
- [x] CA-8 : aperçu, icône sans `src`, refusé ou en échec, nom, contenu dessous ; bouton seulement avec `openable`.
- [x] CA-9 (N) : action sur le coin de l'image, zone de 44 px, disque visible sur une photo blanche et une photo noire ; l'activer n'émet pas `open` ; un `lc-menu` s'y accroche.
- [x] CA-10 (N) : axe, quatre thèmes, 320 px, couleurs forcées ; ordre du clavier.

## 6. Tâches
- [x] T1 : vignette, story, fiche.
- [x] T2 : visionneuse, story avec des vignettes, fiche.

## 7. Relectures et écarts
- 2026-12-27 : `architect` et `ui-ux-designer`, à revoir, corrigé : `openable`, filtre des adresses, boutons au doigt, zones sûres, fermeture à la navigation, clic dehors plus strict ; zoom propre et reprise dans le composer et le fil retirés.
- 2026-12-27, écarts à l'implémentation :
  - Balayage vers l'extérieur à la première ou la dernière image : `overscroll-behavior` ne retient pas le retour d'historique du Chromium de contrôle (vérifié sur une page nue) ; la piste y pose aussi `touch-action` (`pan-right` ou `pan-left`), levé quand la page est zoomée. Safari et Firefox ignorent la valeur : non vérifié.
  - La piste est un arrêt de tabulation nommé dès deux images (axe `scrollable-region-focusable`).
  - Surcouches déjà ouvertes (dialogue appelant, menu) : cachées tant que la visionneuse porte leur conteneur, puis rouvertes. Les toasts (`lc-toast-outlet`, à la racine) restent dessous, comme sous `lc-sheet` : noté dans le reste à faire.
  - Ouverture animée (`lcAnimate`), fermeture immédiate.
  - Story de la vignette : `data-thumbnail--playground` et `--grid`.
  - Relecture `code-reviewer` : trois corrections faites (focus de « Télécharger » qui disparaît, fond du thème derrière le disque, page rendue si le composant est détruit sans `close`). Cases cochées sur les essais ciblés verts (unitaires, `image-viewer`, `statique`, `outils`) ; pas de verdict `qa-engineer`, arrêté en cours. Non vérifié : Safari, téléphone réel, lecteur d’écran.
- 2027-01-02, reprise demandée par l'utilisateur (« lancer dans une petite pop-up […] voir l'image en grand […] lorsqu'on clique en dehors de l'image, ça la ferme ») :
  - Zoom propre à l'image. Le pincement de l'agenda (`watchPinch`) n'est pas repris : il faudrait le mettre dans le point d'entrée principal, donc dans la première page de chaque application, pour dix lignes.
  - Le fond assombrit la page au lieu de la cacher ; fondu de sortie des fenêtres à la fermeture, sauf par une navigation.
  - « Télécharger » dans l'application installée sur iPhone passe par la feuille de partage du système (WebKit 290847).
  - Essais unitaires seulement : `tools/qa/image-viewer-browser.mjs` n'est pas rejoué, Storybook n'étant pas reconstruit. Non vérifié : un vrai iPhone (zoom, partage), Safari, le lecteur d'écran.
- 2027-01-02, les PDF, à la demande de l'utilisateur (« tout endroit où il y a un PDF ou une image, avoir un aperçu au lieu de télécharger directement ») :
  - **PDF.js** (`pdfjs-dist`, Apache-2.0, accord de l'utilisateur pour cette bibliothèque) : Safari sur iPhone ne montre que la première page d'un PDF intégré (WebKit 253671) et bloque l'écran de l'application installée (290847). Dépendance pair facultative : l'application la donne dans `open(…, { pdf: { load, assetsUrl } })`, rien ne se charge avant le premier PDF affiché. Build `legacy` : la documentation ne destine l'autre qu'aux derniers navigateurs.
  - Même fenêtre, même barre, mêmes gestes : un fichier de `mediaType` `application/pdf` est une pièce de la liste. Ses pages (`pdf-pages.component.ts`) défilent ; celles à l'écran et leurs voisines sont dessinées, les autres libérées, et redessinées plus nettes après un zoom.
  - Sécurité : le PDF est hostile. Ni bac à sable, ni couche d'annotations, ni XFA : rien n'est actif. Les annotations sont peintes dans l'image de la page (un formulaire rempli, une signature, resteraient sinon invisibles). Ni `eval` ni WebAssembly (`useWasm: false`). Au-delà de 2 000 pages, le document n'est pas ouvert.
  - Accessibilité : un nom par page, le texte des pages dessinées au lecteur d'écran, le défilement au clavier. Pas de sélection du texte : elle demanderait la couche de texte de PDF.js, sous le double appui et le glisser.
  - Libellés à part (`LC_PDF_LABELS`) : `LC_LABELS` est dans la première page de chaque application. « Image précédente » et « Image suivante » deviennent « Précédent » et « Suivant ».
  - Non vérifié : un vrai iPhone, Safari, le lecteur d'écran ; la story, Storybook n'étant pas reconstruit. Les polices asiatiques non incorporées (`cmaps/`) ne sont pas prévues.

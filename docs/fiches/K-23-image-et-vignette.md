# K-23 · Vignette et visionneuse d'images (`lc-thumbnail`, `LcImageViewerService`)        Classe : D    Statut : en code

**Rôle** : reconnaître un fichier à son image, l'ouvrir en grand, agir dessus, sans qu'un écran redessine la vignette.

**Composants du kit**
- `lc-thumbnail` (`packages/angular/src/lib/thumbnail/thumbnail.component.ts`, point d'entrée principal). Entrées : `name` (requise), `src`, `icon` (`file-text`), `showName`, `openable` ; sortie `open`. Emplacement `[lcThumbnailAction]` : un `button lcButton iconOnly` posé sur le coin haut droit ; contenu libre dessous.
- `LcImageViewerService.open(images, { index })` (`overlay`) : rend `{ closed, index, close() }` ; image : `src`, `name`, `downloadUrl`.

**Une seule façon**
- L'image va bord à bord, coins arrondis, sans carte autour ; une seule action, sur son coin : croix « Retirer {nom} » ou « ⋯ » « Actions pour {nom} » (qui ouvre un `lc-menu`). Disque de 28 px, zone de 44 px, jamais cachée jusqu'au survol (la forme de la petite croix en haut à droite de l'image, demande de l'utilisateur du 2026-12-27).
- Toucher l'image l'ouvre en grand (`openable` + `open`) ; l'action n'ouvre pas l'image.
- La visionneuse : fond sombre dans tous les thèmes, plein écran ; croix, Échap, navigation ou clic à côté de l'image ferment ; flèches, boutons et balayage changent d'une image, sans boucle ; « Télécharger » seulement avec `downloadUrl` (vers une autre origine, le navigateur ignore `download`). Zoom : celui de la page.
- Adresses : `blob:`, `data:image/` ou même origine ; sinon icône (vignette) ou message (visionneuse), sans requête.
- À l'application : « Annuler » après un retrait, et le focus sur la vignette voisine.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Grille de fichiers | `lc-thumbnail`, colonnes de 88 px au moins |
| Zone de message, fil de messages | vignettes propres au composant (reprise sur `lc-thumbnail` reportée) |
| Ligne d'un envoi | `lc-file-upload` (K-20) |
| Dialogue, feuille | `lc-thumbnail` ; la visionneuse s'ouvre par-dessus et se ferme seule |
| Tête de page, ligne de tableau | sans objet |

**États** : aperçu · icône (sans `src`, refusé, en échec) · visionneuse : chargement, image, échec.

**Source** : `docs/specs/2026-12-visionneuse-et-vignette.md`.

**Textes** : `thumbnailOpen`, `imageViewer*` (`packages/angular/src/lib/core/labels.ts`).

## Règles portées

Aucune règle de DESIGN.md propre à ces deux composants.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

# Spec : une grande zone cliquable pour joindre un fichier (`lc-file-upload`)

- **Statut** : Implémentée (rendu choisi par l'utilisateur, 2026-12-27)
- **Date** : 2026-12-27

## 0. Fiche de cadrage
- **Demande, mot pour mot** : « J'aime pas trop le rendu pour joindre un fichier en desktop », puis, sur trois rendus : « La b et lorsqon clique dessus ca fait comme le bouton » (la deuxième proposition, « Une grande zone »).
- **Besoin** : sur grand écran, une seule grande zone, qui est elle-même le bouton. Aujourd'hui, une phrase et un bouton sont posés dans un cadre en creux.
- **Taille** : tâche. **Angles** : écran (choisi) ; architecture et sécurité fermés (ni donnée ni dépendance nouvelle).

## 1. Ce qui change
**À partir de 768 px de fenêtre**
- Une seule zone en pointillés (`border-strong`), sans fond ni creux, coins `radius-lg`, 6,5 rem de haut au moins. L'icône (24 px) est au-dessus d'un seul texte, centrés, couleur `primary`. La phrase « Glissez vos fichiers ici, ou » disparaît, avec son libellé.
- Toute la zone **est** le bouton : le même `<button lcButton>`, un seul arrêt au clavier, Entrée, Espace, anneau de focus, survol et appui du kit. Il ouvre le sélecteur natif, et la zone reçoit le dépôt.
- Fichier au-dessus (n° 73) : fond `primary-container`, bord `primary`, texte « Relâcher pour joindre ». Le nom et la taille n'y sont pas : le navigateur ne les donne qu'au dépôt. Le nom accessible du bouton ne change pas pendant le survol.
- Avec des fichiers : la liste d'abord, la zone dessous, dans le document comme à l'écran. Le texte de limite reste avec la zone.
- Limite atteinte, désactivé, erreur du champ : comme avant.

**Sous 768 px** : rien ne change, ni le bouton en pleine largeur sans cadre, ni l'ordre (bouton, puis liste).

**API**
- Entrée `chooseText` : `string`, facultative ; texte du bouton (« Joindre des photos »). Par défaut, les libellés actuels.
- `chooseIcon` : `paperclip` par défaut au lieu de `upload`, à toutes les largeurs [proposé].

**`lc-file-slot` ne partage pas ce morceau** : c'est une ligne qui montre un état et un nom, avec un petit bouton ; il n'a pas de zone. Les deux partagent déjà le filtre des fichiers et la détection du glisser (`forms/src/shared/`).

## 2. Critères d'acceptation
- [x] CA-1 (N) : à 1280 px, un clic dans un coin de la zone ouvre le sélecteur, une seule fois ; il n'y a qu'un arrêt au clavier ; Entrée et Espace l'ouvrent.
- [x] CA-2 (N) : un fichier déposé dans un coin de la zone sort par `filesAdded` ; pendant le survol, le texte est « Relâcher pour joindre » ; il revient quand le fichier quitte la zone.
- [x] CA-3 (N) : à 1280 px, la liste précède la zone à l'écran et au clavier ; à 390 px, le bouton précède la liste, sans cadre, en pleine largeur.
- [x] CA-4 : `chooseText` remplace le texte et le nom du bouton ; sans lui, « Choisir un fichier » ou « Choisir des fichiers ».
- [x] CA-5 : limite atteinte : zone inactive, texte de limite lié ; désactivé : ni clic ni dépôt ; en erreur : bord d'erreur.
- [x] CA-6 (N) : axe sans violation en clair, sombre et Relief ; anneau de focus visible ; couleurs forcées : la zone garde son bord.
- [x] CA-7 (N) : à 320 px et à 200 %, aucun défilement horizontal, texte entier, y compris avec un `chooseText` long.
- [x] CA-8 : après un retrait, le focus va à la ligne voisine, sinon au bouton, dans les deux ordres.

## 3. Relectures et écarts
- 2026-12-27 : `code-reviewer` APPROUVÉ, `qa-engineer` GO. Preuves : `file-upload.acceptance.spec.ts` et `tools/qa/file-upload-browser.mjs`.
- Corrigé en relecture : une largeur qui passe 768 px pendant le survol d'un fichier laissait la zone sur « Relâcher pour joindre ».
- Écarts : en survol, texte en `on-primary-container` pour le contraste ; en erreur, le bord d'erreur l'emporte sur celui du survol ; en couleurs forcées, seul le texte change au survol. Jeton neuf `--lc-file-upload-zone-min-height`. La zone sort des gardes de creux du relief, puisqu'elle n'en a plus ; un contrôle « aucune ombre » les remplace.
- Non vérifié : vrai glisser depuis le bureau, Safari, Firefox, lecteurs d'écran.

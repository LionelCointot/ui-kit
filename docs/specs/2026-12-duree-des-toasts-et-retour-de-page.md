# Spec : durée des toasts, retour à côté du titre, libellé de la carte horizontale

- **Statut** : Implémentée (pas encore vue par l'utilisateur)
- **Date** : 2026-12-27
- **Taille** : trois tâches courtes, un commit chacune ; tests rapides et relecteur neuf (demande transmise). Suite longue et verdict de `qa-engineer` au passage sur main.

## 0. Cadrage
- **Toasts, mots de l'utilisateur** (2026-12-27) : « Ha oui normalement lorsqu'on supprime un element, lorsque c'est simple il y a la petite notifcation qui permet de redo l'action ( il y a une regle qui avait ete ecrite qui se base sur la taille du texte pour la durée. Ainsi la supression d'un rdv doit egalement pouvoir etre redo ». Règles écrites et jamais codées : n° 51, 68.
- **Retour et carte** : deux manques signalés par une application, qui les contourne. Retour : D586, D736 q17, fiche K-12 (« un chevron seul à gauche du titre, sans mot, nom accessible « Retour à <parent> » »).
- **Hypothèse de la session** : pas de validation préalable de cette spec ; l'utilisateur juge avant le passage sur main.
- **À part** : la pile « le plus récent devant » (n° 66) demande une autre mise en page et un autre mouvement que la colonne actuelle : elle n'est pas simple, elle reste au reste à faire.

## 1. Durée d'un toast (`LcToastService`)
- Sans `durationMs` : 4 s plus 0,1 s par mot du message (1 s par 10 mots) ; `warning` : 7 s ; `error` : reste. Avec une `action` : jamais moins de 5 s [proposé]. `durationMs` donné : respecté tel quel.
- Pause tant que le pointeur **ou** le focus est dans le toast : quitter l'un ne relance pas si l'autre y est encore.
- **Au clavier** : la pile est en fin de page, son action ne s'atteint pas en 5 s. Un toast qui a une action ne part donc pas tant que la dernière entrée de la personne est le clavier (`data-lc-modality="keyboard"`) : à l'échéance, son temps repart [proposé]. Sans `provideLcUiKit()`, l'attribut manque et la durée normale vaut.
- [x] **CA-1** 3 mots : 4,3 s ; 20 mots : 6 s ; avertissement : 7 s ; erreur : reste ; 3 mots et une action : 5 s ; 20 mots et une action : 6 s ; `durationMs` respecté ; espaces multiples et message vide sans effet anormal.
- [x] **CA-2** Focus dans le toast puis souris qui sort : pas de départ ; l'inverse aussi ; les deux partis : le temps restant court.
- [x] **CA-3** Dernière entrée au clavier et action : encore là après 60 s, l'action s'atteint par Tab et s'exécute ; dès une entrée à la souris ou au doigt, il part à l'échéance suivante ; sans action : durée normale.

## 2. Retour de `lc-page`
- Emplacement `[lcPageBack]` à gauche du titre, rempli par l'application (lien ou bouton, avec son nom accessible) ; `lc-page` ne connaît ni route ni libellé :
```html
<lc-page title="Tableau de bord">
  <a lcPageBack lcButton iconOnly fillMode="flat" themeColor="neutral" routerLink="/demandes" aria-label="Retour à Demandes"><lc-icon name="chevron-left" /></a>
```
- Centré sur la première ligne du titre ; le titre, son trait et la description gardent le reste de la largeur et passent à la ligne sans glisser sous le chevron. Sans cet emplacement, rien ne change.
- Sur téléphone, si la page affichée a ce retour, celui de l'en-tête de `lc-app-shell` ne s'affiche pas et la marque (`lcShellBrand`) reste. Page défilée, quand le titre de l'en-tête apparaît, le retour de l'en-tête revient : le chevron de la page est alors hors de l'écran. Le geste de retour ne change pas.
- [x] **CA-4** Chevron à gauche du titre, 360 et 1280 px, titre court et long, avec description et actions ; cible de 44 px ; `h1` inchangé ; rendu d'une page sans retour inchangé.
- [x] **CA-5** Sous-page au téléphone : un seul retour, marque visible ; page défilée : le retour de l'en-tête est là ; sous-page sans `[lcPageBack]` : comme aujourd'hui.

## 3. `lc-kpi-card` horizontale
- Sans variation ni précision, le libellé est centré en hauteur sur le chiffre, avec ou sans lien. Avec l'une d'elles : inchangé.
- [x] **CA-6** Centres du libellé et du chiffre à moins de 2 px, avec et sans lien, squelette compris ; carte avec précision ou variation, et carte verticale : inchangées.

## 4. À mettre à jour
Commentaires et README, stories (`Feedback/Toast`, `Layout/Page`, `Data/KPI card`), `CATALOGUE.md`, `DESIGN.md` n° 51 (« Aujourd'hui… ») et fiches K-05, K-12 (statut et composants, sans toucher aux choix datés), `2026-12-reste-a-faire-du-kit.md` (deux lignes retirées, n° 66 notée).

## 5. Relectures et écarts
- `code-reviewer` (2026-12-27) : trois évolutions APPROUVÉES. Retenus : retour de l'en-tête rendu une fois la page défilée, test du gabarit des toasts, JSDoc, sélecteur plus lisible. À montrer à l'utilisateur : une personne à la souris qui vient de taper dans un champ compte comme « au clavier » jusqu'à son prochain clic.
- **Non vérifié** : Safari, vrai téléphone, lecteur d'écran, suite complète et verdict de `qa-engineer` (au passage sur main).

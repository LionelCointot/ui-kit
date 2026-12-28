# K-04 · Dialogue et feuille        Classe : D    Statut : en vigueur ; verbes en miroir et focus pas encore codés

**Rôle** : demander une réponse ou une saisie en gardant la page : modifier (tiroir), confirmer une suppression lourde, arrêter (fenêtre).

**Tiroir par défaut** (demande de l'utilisateur, 2026-12-28) : « il faut autoriser uniquement la pop-up pour faire de la friction lorsque généralement c'est pour la suppression de quelque chose qui a d'énormes impacts, et utiliser […] le drawer par la droite qui apparaît par-dessus, car ça coupe moins le travail de l'utilisateur. »
- Modifier, consulter, saisir : tiroir à droite, non modal. La fenêtre au centre avec voile : seulement pour une suppression lourde de conséquences (`confirm()`, `role: 'alertdialog'`).
- Un seul réglage d'application : `provideLcDialogDefaults({ placement: 'end', modal: false })` (`overlay/src/dialog/drawer.ts`), pris par `open()` quand l'appel ne dit rien et par `lc-sheet` à partir de 768 px. Un appel qui précise `placement` ou `modal` l'emporte.
- Tiroir non modal : pas de voile ; la page reste lisible, défilable et utilisable ; le focus y entre sans être piégé et revient au déclencheur ; Échap ferme (si `dismissible`) ; toucher à côté ne ferme pas ; `dialog` sans `aria-modal` ; relief et ombre du volet `overlay` de `lcPageAside` ; sous l'en-tête de `lc-app-shell`. Largeur par `size` : `small` = celle du volet, `medium` (défaut, et `lc-sheet`) 30 rem, `large` 40 rem ; la page reste visible à côté.
- Un seul à la fois : un second demande au premier de se fermer. Saisie à garder : `inject(LcDialogRef).canClose = …` (ou `[canClose]` sur `lc-sheet`) ; refus = le second ne s'ouvre pas. La croix et Échap la demandent aussi, et sous 768 px le geste et le voile de la feuille (refus : la feuille revient en place) ; `ref.close()` appelé par le code, non.
- Ouvert depuis l'intérieur d'un tiroir ou d'un dialogue (`lc-sheet` placé dedans, ou `open()` alors que le focus y est) : par-dessus, en modal ; le parent et sa saisie restent. Limite : une liste ou un calendrier ouvert depuis une feuille placée dans un tiroir ne répond pas (dialogue modal hors du conteneur CDK) ; dans une telle feuille, pas de champ à panneau.
- Quitter une saisie n'est pas une suppression lourde : pas de fenêtre au centre. Dans `canClose`, `ask({ title, message, actions })` (`message` facultatif, une ligne sous le titre) (`lc-sheet`, ou `LcDialogRef` pour un `lc-dialog`, en tiroir, en feuille comme au centre) pose la question au pied, à la place des boutons, la saisie restant visible ; une à deux actions de l'appelant ; la croix, Échap, le voile et le geste = rester. La promesse rend la `value` choisie, ou `undefined`. Exemple : `(await this.sheet().ask({ title: 'Quitter sans enregistrer ?', actions: [{ value: 'leave', label: 'Quitter', themeColor: 'error' }] })) === 'leave'`. `confirm()` reste au centre, pour les suppressions.
- Deux niveaux dans un tiroir (une liste, puis un élément) : `backLabel` et `(back)` sur `lc-sheet` ou `lc-dialog` (en tiroir), un retour devant le titre, pas une ligne « Retour » dans le corps. Absent sans `backLabel` ; sur `lc-sheet`, pas avec `closeText`.
- En tiroir, `lc-dialog` et `lc-sheet` ont le même aspect : celui de `lc-sheet` (en-tête avec filet, titre `lg`, pied à `space-default`, corps du dialogue à `space-4`).
- `canClose` et `ask()` se posent depuis le composant ouvert (`inject(LcDialogRef)`), pas sur la référence rendue par `open()` : quand le tiroir attend qu'un autre se ferme, celle-ci ne porte que `close()` et `closed`.
- Changement de page : ce qui est ouvert se ferme après avoir demandé `canClose` ; un refus retient la page. Le kit ne connaît pas le routeur : poser sur les routes `canDeactivate: [() => inject(LcDialogService).dismissAll()]`. « Précédent » demande aussi `canClose` à un dialogue gardé, sans le détruire ; sans la garde de route, la page change et le dialogue refusé reste affiché.
- Un champ de recherche rempli garde Échap (il se vide). Une garde qui échoue vaut refus.
- Sous 768 px : la feuille du bas. Fenêtre rétrécie tiroir ouvert : le même contenu s'ancre en bas (`lc-sheet`) ou reste en tiroir (dialogue), sans perdre la saisie.

**Composants du kit**
- `LcDialogService.open(composant, { size, placement, role })` et `<lc-dialog title hideClose>` : titre, contenu, pied `[lcDialogActions]` (`overlay/src/dialog/dialog.service.ts:18,57`). Tailles `small` | `medium` | `large` | `fullscreen` ; **une fenêtre est petite par défaut** (D735 q24) ; écart de code connu : le composant prend `medium` sans réglage, donc l'application règle `small` (ligne dans `regles-hors-fiche.md`).
- `LcDialogService.confirm({ title, message, confirmLabel, cancelLabel, destructive })` : `role="alertdialog"`, taille `small`, pas de croix, bouton de gauche `outline` `neutral`, bouton de droite `solid` (`error` si `destructive`) (`confirm-dialog.component.ts:15-16`). Place des boutons (garde à gauche, confirmation à droite, là où va d'habitude « Enregistrer ») et rouge du bouton de confirmation : retenus (D738 q17 et q16). ACT-06 (le destructeur jamais à la place habituelle) n'est pas retenue (D738 q17).
- `lc-sheet` (`open`, `title`, `closeLabel`, `closeText`, `fullHeight`) : feuille du bas sur téléphone, carte centrée au-dessus du seuil de mise en page (valeur : K-18 ; `sheet.component.ts:5-6`). Un dialogue ouvert sur téléphone devient une feuille.
- `[lcDialogInitialFocus]` : pose le focus initial sur un élément choisi.

**Une seule façon de confirmer** (D735 q14 ; le n° 80 est porté ici ; les n° 68 et 70, mots et délai, sont portés par [C-03](../../.claude/skills/common-ui-rules/references/fiches/C-03-vocabulaire-et-confirmation.md))
- Action qu'on peut défaire : pas de fenêtre, exécution immédiate, toast « Annuler » (n° 68, C-03 ; durée : K-05).
- Sinon : deux verbes en miroir (n° 70, C-03) : `cancelLabel` = le bouton qui garde, `confirmLabel` = le verbe de l'action. Focus clavier sur le bouton qui garde ; Échap = garder. Jamais « OK », « Oui », « Confirmer ».
- « Annuler » reste le mot d'un dialogue de saisie (abandonner), pas d'une confirmation. Ce que disent les sources : le n° 80 (« le clavier démarre sur « Annuler » », texte du kit) et le n° 70 (verbes en miroir) ont été lus ensemble ; D735 q14 (décision de l'utilisateur, consignée dans le projet Syndeo) confirme cette lecture : verbes en miroir, focus sur le bouton qui garde. Aucune source ne se contredit sur ce point ; l'exemple « Annuler » du n° 80 vaut pour une saisie.
- Rouge (`error`) seulement sur le bouton de confirmation d'une action destructive (D738 q16 ; le n° 97 vise l'item « Supprimer » d'un menu, pas ce bouton).

**Selon l'endroit** (règles d'écran : [C-02](../../.claude/skills/common-ui-rules/references/fiches/C-02-actions-selon-l-endroit.md), [C-03](../../.claude/skills/common-ui-rules/references/fiches/C-03-vocabulaire-et-confirmation.md))

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | l'action destructive ouvre la confirmation, dialogue centré `small` |
| Tête de page, téléphone | la confirmation devient une feuille du bas, boutons pleine largeur (à confirmer ; comportement du code : un dialogue devient une feuille sous le seuil de mise en page de K-18, `sheet.component.ts:5-6`) |
| Ligne de tableau | l'item « Supprimer » du menu ⋮ (K-10) ouvre la confirmation ; « Retirer » (réversible) n'en ouvre pas (D735 q14) |
| Carte de liste, téléphone | idem, feuille du bas (à confirmer ; comportement du code : feuille sous le seuil de mise en page de K-18) |
| Dialogue, feuille | jamais deux empilés (MSG-04) : une feuille ouverte depuis une feuille **remplace** son contenu, avec une flèche de retour (n° 65) ; Échap ferme un seul niveau |
| Formulaire | tiroir (feuille sur téléphone) pour modifier en gardant la page, dialogue pour un arrêt, page pour un parcours (D735 q24, précisé le 2026-12-28) |

**États** : ouverture avec rebond (n° 39), le tiroir glisse depuis la droite ; focus enfermé (fenêtre modale seulement), rendu au déclencheur à la fermeture ; bouton de confirmation en `loading` ; échec : `lc-alert` `error` dans le dialogue.

**Interdit** : deux dialogues empilés (MSG-04) ; confirmation d'un geste réversible ; croix dans une confirmation ; focus initial sur le bouton destructeur.

**Source** : MSG-04 ; n° 39, 65, 68, 70, 72, 80 ; D735 q14, q24 ; DESIGN.md « Règles de placement des actions destructives ». Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : titre « Supprimer <objet> » ; message qui dit ce qui est perdu ou récupérable.


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-11** : Le bouton d'un formulaire est à 16 ou 24 px sous le dernier champ, jamais rejeté dans un coin lointain.
- **FRM-12** : Un élément collé à un bord n'a pas de rayon de ce côté : feuille du bas, coins hauts arrondis, bas à zéro.
- **MVT-09** : Un dialogue grandit depuis le bouton qui l'ouvre ; sur téléphone, il devient une feuille qui monte du bas.
- **ACC-04** : Dans un dialogue modal ouvert, le focus reste enfermé et boucle ; Échap le ferme et rend le focus au bouton qui l'a ouvert.
- **ACT-06** : Le bouton destructeur n'est jamais à la place du bouton de confirmation habituel : la mémoire du geste clique à l'aveugle. Non retenue (D738 q17) : la garde est à gauche (contour neutre, focus), le verbe de l'action à droite (plein, `error` si destructeur) ; les deux verbes sont différents (n° 70) et le focus part sur le bouton qui garde, donc un clic à l'aveugle ne détruit pas.
- **MOB-17** : Une feuille a trois positions (aperçu, moitié, plein) et revient à la plus proche quand on la lâche.
- **MOB-18** : Fermer en glissant se juge à la vitesse : un geste vif ferme de partout, un glissement lent doit passer la moitié de la hauteur.
- **MOB-19** : Sur ordinateur, la feuille devient un tiroir latéral de 320 px au moins et de 40 % de l'écran au plus.
- **n° 39** (règles d'origine : MVT-03 remplacée par le choix n° 39 (durées du code)) : Durée d'entrée et de sortie d'un dialogue : Entrée 500 ms avec rebond, sortie 200 ms
- **n° 65** (règles d'origine : MOB-20) : Une feuille ouverte depuis une feuille : Le contenu est remplacé, avec une flèche de retour
- **n° 80** : Où est le curseur clavier quand la confirmation s'ouvre : Le clavier démarre sur « Annuler » ; avec les verbes en miroir, c'est le bouton qui garde (`cancelLabel`), comme dit plus haut

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

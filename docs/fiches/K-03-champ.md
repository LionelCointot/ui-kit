# K-03 · Champ de saisie        Classe : D    Statut : en vigueur (n° 16, 33, 34 pas encore codés)

**Rôle** : demander une valeur à la personne, lui dire ce qui ne va pas, sans qu'elle perde sa saisie.

**Composants du kit** : `lc-form-field` (libellé requis, `hint`, `errors`, `required`, `state`, `layout` `stacked` | `inline`, `labelHidden` : `forms/src/form-field/form-field.component.ts:54-65`) autour d'un contrôle : `input[lcInput]`, `textarea[lcInput]`, `select[lcSelect]`, `lc-combobox`, `lc-number-input`, `lc-date-input`, `lc-date-time-input` (date et heure), `lc-date-range-input`, `lc-password-input`, `lc-code-input` (code en cases, une par signe), `lc-radio-group`, `input[lcCheckbox]`, `button[lcSwitch]`, `lc-slider`, `lc-file-upload` (fiche K-20), `lc-message-composer`.

**Préfixe et suffixe** (`[lcPrefix]`, `[lcSuffix]`) — demande de l'utilisateur : « l'icône de la loupe doit être dans l'intérieur comme ornement ».
- Ornement (icône `lc-icon`, texte court comme « € » ou « mois », rien à actionner) devant un champ à boîte simple (`lcInput`, `lcSelect`, nombre, date, mot de passe, combobox, multiselect) : **dans** la boîte, atténué ; le texte commence après lui ; la boîte garde la hauteur, la largeur, le bord et l'anneau d'un champ sans ornement ; plusieurs ornements d'un côté se suivent.
- Bouton, lien, `summary`, `label`, élément avec `tabindex`, rôle `button` ou `link`, `contenteditable`, ou qui en contient un : **à côté** du champ. De même devant tout autre contrôle (curseur, code, cases, interrupteur, `<input>` nu, plage de dates).
- Un appui sur un ornement place le curseur dans le champ ; son `(click)` ou son infobulle marchent toujours. S'il doit s'actionner au clavier, en faire un bouton (il passe à côté).
- Rien à régler : la règle se lit sur l'élément posé, et suit ce qui arrive après coup.


**Choisir plusieurs éléments** : `lc-multiselect` (`forms/src/multiselect/`), pas des pastilles ni une liste de cases dans la page dès que la liste est longue.
- Champ fermé : rien (`placeholder`), la valeur seule, ou le nombre par `countLabel` (« 4 copropriétés »).
- Liste avec recherche et cases, qui reste ouverte pendant qu'on coche ; les choix passent en tête à l'ouverture seulement.
- Échap et toucher à côté ferment en gardant les choix (rien à valider). Clavier : motif ARIA APG « listbox » à choix multiple (Espace, Entrée, Début, Fin, Ctrl+A).
- Au toucher, la liste prend le focus, pas la recherche : le clavier ne s'ouvre que si on la touche. Zones de 44 px.
- Exiger un choix : `minLength(path, 1)` ; `required()` de Signal Forms accepte une liste vide.
- « Tout sélectionner » : première ligne facultative (`selectAllLabel`), à trois états, sur les résultats de la recherche en cours ; atteinte par Tab.


**Code en cases** : largeur naturelle par défaut ; `fullWidth` partage la largeur du champ à parts égales (formulaire étroit où le code est le seul champ).

**Une seule façon**
- Libellé **au-dessus** du champ, à 8 px (n° 16) ; 24 px entre deux champs ; une colonne.
- Champ de 44 px de haut, texte de 16 px au moins (SAI-02), bordure `border-strong`, coins : jeton de rayon du thème (champ et bouton), valeur choisie par le projet (exemple d'application : choix n° 1, décision de l'utilisateur consignée dans le projet Syndeo).
- Obligatoire : l'astérisque du kit (`required`) ; facultatif : rien (D735 q24).
- Aide : `hint` du kit, en `on-surface-subtle` (4,7:1 ; un seul gris de texte secondaire, D737 C) ; sur le verre sombre, `--lc-ref-color-neutral-200` (6,5:1, D737 B ; c'est un jeton de référence, il n'y a pas de jeton de rôle pour la ligne d'aide du verre sombre : **jeton à ajouter au thème**, liste unique dans `regles-hors-fiche.md`).
- Erreur : sous le champ, icône + mot + couleur (SAI-15), place réservée pour que le bouton suivant ne bouge pas (n° 34), vérifiée à la sortie du champ puis à chaque frappe (n° 33). À l'envoi, le focus va au premier champ en erreur, sans résumé en haut (D735 q24, SAI-18).

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Formulaire | comme ci-dessus ; fiche d'écran : [C-05](../../.claude/skills/common-ui-rules/references/fiches/C-05-formulaires.md) |
| Dialogue, feuille | idem, un seul champ prend le focus à l'ouverture (premier champ, n° 72) |
| Barre de filtres d'un tableau | recherche : champ avec texte indicatif de l'objet (K-06) ; pas de `lc-form-field` visible, libellé caché (`labelHidden`) (à confirmer) |
| Tête de page, ligne de tableau, carte de liste | pas de champ (la saisie en tableau est un formulaire en grille : `lc-table` avec `lcCell`) (comportement du code) |

**États** : normal · survol · focus (anneau collé au bord, décalage 0, n° 100 ; au clavier et à la souris, pas au doigt) · désactivé (fond gris `neutral`, curseur interdit, sans opacité : n° 31) · erreur (bordure + message) · chargement (une recherche garde la saisie libre, filet fin sous le champ : n° 46). « Réussite » : coche **grise** (`neutral`, ou `on-surface-subtle` pour le trait) dans le champ, pas de vert (D581, D736 q12) ; pas encore codée.

**Interdit** : bloquer le collage ; effacer une saisie refusée ; erreur seulement par la couleur ; ligne d'aide à 2,1:1 (n° 76 remplacé par D736 q11) ; deux colonnes de champs.

**Source** : n° 16, 31, 33, 34, 72, 100 ; D735 q24 ; D736 q11 ; D737 B et C ; SAI-02, 15, 18. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : libellé court sans deux-points ; message d'erreur en mots qui disent comment corriger.


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **COU-10** : Le texte indicatif d'un champ est du texte : contraste de 4,5:1 au moins, en clair comme en sombre.
- **FRM-24** : À même surface perçue, un cercle est environ 13 % plus grand qu'un carré : case à cocher et bouton radio ne partagent pas la même taille.
- **CTL-09** : Une case parente a trois états : cochée, vide, tiret pour un mélange ; cliquer sur le tiret coche tout.
- **CTL-10** : Le libellé fait partie du contrôle : toute la ligne de la case ou du radio est cliquable, avec une hauteur de 44 px au moins au doigt. Suit le choix Apple n° 1 (choix Apple n° 1 : source Apple, à ne pas confondre avec le n° 1 des 101 choix) : 44 px au doigt, 28 px à la souris, jamais moins de 24. Code : case de 20 px sans hauteur de ligne, écart connu (`styles/ui-angular.css:152-160`).
- **CTL-13** : Un interrupteur se bascule à la barre d'espace, montre un anneau de focus et annonce son état (role="switch", aria-checked).
- **CTL-14** : La zone de prise d'un curseur est bien plus large que son rail de 4 px : toute la ligne réagit au glissement, avec 44 px de haut au doigt.
- **CTL-15** : Le rail est rempli à gauche de la poignée : la valeur se lit avant le chiffre.
- **CTL-16** : Pour des valeurs discrètes, le curseur a des crans : chaque arrêt est exact.
- **CTL-17** : Pendant le geste, la valeur exacte s'affiche au-dessus de la poignée, puis s'efface.
- **CTL-18** : Une plage (minimum, maximum) se règle avec deux poignées dans un seul contrôle.
- **CTL-19** : Au clavier, les flèches avancent d'un cran, Début et Fin vont aux bords.
- **CTL-28** : Une sélection de période propose d'abord des raccourcis (aujourd'hui, hier, 7 derniers jours, 30 jours, dernier trimestre), puis la période libre ; une application peut y ajouter les siens.
- **CTL-29** : Choisir une période : un clic pour le début, un pour la fin, aperçu au survol, bords réglables en glissant.
- **CTL-30** : Montrer deux mois côte à côte (trois sur grand écran), pour qu'une période traverse les mois.
- **CTL-31** : Saisie directe de la date au clavier ; flèches, Entrée, Échap ; Page préc. d'un mois, Maj + Page préc. d'une année.
- **CTL-32** : Sur téléphone, le choix d'une date ou d'une période ouvre une feuille plein écran, calendrier à défilement vertical, avec un grand bouton de confirmation en bas.
- **CTL-38** : Une liste déroulante montre son déclencheur : flèche, état au survol, 44 px de cible.
- **CTL-39** : Une liste déroulante se manœuvre au clavier : flèches, Entrée, Échap.
- **CTL-40** : Une liste déroulante de plus de 10 éléments offre une recherche ; de plus de 100, elle est virtualisée.
- **SAI-02** : Un champ fait 44 px de haut et son texte 16 px au moins : en dessous, Safari sur iPhone zoome la page au focus. Pas de taille small de champ sur téléphone.
- **SAI-04** : Un champ dessine six états : normal, focus, erreur, réussite, désactivé, chargement ; un état oublié se voit comme un bogue.
- **SAI-06** : Pendant une vérification à distance, une petite roue s'affiche dans le champ et la saisie est bloquée le temps de la réponse. Exception (choix n° 46) : une recherche qui charge garde la saisie libre et n'a pas de roue (fin trait sous le champ).
- **SAI-08** : Grouper les chiffres pendant la frappe (quatre par quatre pour un IBAN ou une carte) : une suite de chiffres est illisible. Retenu : le groupement se fait pendant la frappe ; l'application garde le curseur à sa place et accepte un collage avec ou sans espaces (D738 q27). Le kit n'a pas de champ à masque : le groupement vient de l'application.
- **SAI-10** : Quand un caractère d'un masque est inséré pendant la frappe, le curseur reste là où était le doigt.
- **SAI-11** : Coller une valeur pleine de tirets ou d'espaces : la nettoyer et la reformater, ne jamais refuser ce qu'on peut nettoyer.
- **SAI-12** : Le masque est pour l'œil, la valeur pour le code : afficher formaté, stocker brut.
- **SAI-14** : Styler l'erreur avec :user-invalid (après interaction seulement) et l'état d'une carte avec :has(:checked) : l'état vient du navigateur, pas d'un drapeau JavaScript.
- **SAI-15** : Une erreur de champ tient en trois signes ensemble : couleur, icône, message dessous.
- **SAI-16** : Un champ juste le dit dans le champ (coche verte (le jeton `success` existe, la règle ne l'emploie pas pour un état), avec le texte), pas par un toast. [coche grise (`neutral`), pas de verte : D581, D736 q12]
- **SAI-18** : À l'envoi d'un formulaire invalide, un résumé en haut liste les champs en erreur, chacun avec un lien vers son champ. [tranché : le focus va au premier champ en erreur, pas de résumé en haut (D735 q24)]
- **SAI-21** : À la création d'un mot de passe, la liste des exigences est visible pendant la frappe, chacune cochée en direct ; jamais des règles révélées après l'envoi.
- **SAI-22** : La jauge de force d'un mot de passe encourage (« presque ») plutôt qu'une barre rouge (`error`) « faible ».
- **SAI-23** : Un bouton œil affiche le mot de passe ; le collage n'est jamais bloqué (gestionnaires de mots de passe).
- **SAI-24** : À la création, autocomplete="new-password" laisse le navigateur proposer un mot de passe généré.
- **SAI-25** : Coller un code à usage unique remplit toutes les cases (espaces retirés, un chiffre par case). Portée par `lc-code-input`.
- **SAI-26** : Un chiffre tapé passe à la case suivante ; retour arrière sur une case vide revient à la précédente. Portée par `lc-code-input`.
- **SAI-27** : Un code à cases est une seule valeur répartie sur ses cases, pas six champs à état séparé. Portée par `lc-code-input`.
- **SAI-28** : « Renvoyer le code » reste inactif derrière un compte à rebours de 30 s.
- **SAI-29** : Code faux : secousse (650 ms, n° 41 ; avec mouvement réduit, fondu de 200 ms sans glissement, n° 43), cases vidées, focus sur la première ; code juste : cases verrouillées en vert (le jeton `success` existe dans le thème, mais D581 et D736 q12 écartent le vert pour un état : voir le crochet). Jamais d'échec silencieux. [à confirmer : extension de D581 au composant de code, coche grise `neutral`]
- **SAI-36** : La zone de message grandit vers le haut jusqu'à 5 lignes puis défile, barre d'outils en place ; Entrée envoie sur ordinateur (n° 76), Maj + Entrée va à la ligne ; les pièces jointes s'affichent en aperçu au-dessus du texte.
- **SAI-37** : Un fichier déposé dans la zone de message s'ajoute sur place, sans fenêtre.
- **NAV-12** : Une recherche répond pendant la frappe après 150 à 200 ms de silence, et met en évidence les lettres trouvées.
- **NAV-13** : Le bouton d'effacement d'un champ de recherche n'apparaît que quand le champ contient du texte.
- **NAV-25** : La recherche accepte les fautes de frappe et les lettres éloignées (« stg » trouve « Settings ») et surligne les lettres trouvées.
- **NAV-27** : Tout se fait au clavier : flèches pour choisir, Entrée pour valider, Échap pour fermer.
- **ACT-12** : Un texte modifiable sur place le signale discrètement : crayon au survol, fond légèrement teinté.
- **ACT-13** : Le passage du texte au champ ne bouge aucun pixel : même police, même taille, même marge, bordure transparente.
- **ACT-14** : Dans une édition sur place, Entrée valide et Échap annule ; la perte du focus suit une seule règle (enregistrer ou abandonner), la même partout.
- **ACT-21** : À la saisie d'un élément qu'on déplace, trois signaux : le curseur change, l'élément se soulève (ombre, et inclinaison d'environ 3° pour une carte de kanban), sa place d'origine est atténuée.
- **ACT-22** : La zone de dépôt parle d'abord : ligne d'insertion entre deux éléments, zone surlignée au-dessus d'un conteneur ; l'emplacement a la taille exacte de l'élément, la colonne s'ouvre une fois et rien d'autre ne bouge (pas un trait fin qui fait sauter les cartes).
- **ACT-23** : Une liste structurée est aimantée aux lignes ou colonnes ; un canevas est libre : le mauvais choix fait lutter contre l'interface.
- **n° 16** (règles d'origine : ESP-08) : Espaces dans un formulaire : Libellé à 8 px, champ suivant à 24 px
- **n° 25** (règles d'origine : CTL-11 pour la forme du rail (proposé, à confirmer) ; CTL-12 remplacée par le choix n° 25 (durées du code)) : Interrupteur : forme et mouvement : Le bouton rebondit (465 ms), le rail suit (200 ms)
- **n° 31** (règles d'origine : SAI-05) : Champ désactivé : Fond gris (`neutral`) et curseur interdit, sans opacité
- **n° 32** (règles d'origine : SAI-07) : Champ rempli automatiquement par le navigateur : État dessiné exprès, assorti au thème
- **n° 33** (règles d'origine : SAI-13) : Quand vérifier un champ : À la sortie du champ, puis à chaque frappe
- **n° 34** (règles d'origine : SAI-17) : Place de l'erreur sous un champ : Place réservée sous le champ : le bouton reste
- **n° 35** (règles d'origine : SAI-35) : Bouton d'envoi d'un message : Éteint tant qu'il n'y a rien à envoyer
- **n° 36** (règles d'origine : NAV-14) : Touche Échap dans une recherche avec liste : Échap efface, puis ferme la liste
- **n° 41** (règles d'origine : MVT-04) : Secousse d'un champ en erreur : Secousse de 650 ms qui s'amortit
- **n° 100** : Écart entre un champ et son anneau de focus : Champ : anneau collé au bord (0 px)
- **n° 101** : Choisir une date dans le calendrier : animé ou d'un coup : Le rond de sélection apparaît en fondu

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

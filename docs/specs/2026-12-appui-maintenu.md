# Spec : appui maintenu (`[lcLongPress]`)

- **Statut** : Implémentée
- **Auteur** : session principale
- **Date** : 2026-12-27
- **ADR liés** : 0002 (sélecteurs), 0009 (Baseline 2024), 0011 (mouvement)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-27, devant une maquette où un bouton « Annuler » est suivi d'une question) : « C'est mizux, par contre et c'etait ecrit ( peux etre une evolution de ui kit a faire) mais il faudrait plutot un appuie long pour confirmer une suprression ( au lieux d'avoir une etape supplementaire) ca serai un composant generique long press button »
- **Déjà décidé** : n° 69 de `DESIGN.md` (« composant générique (durée, icône, libellé réglables), anneau qui se remplit, relâcher avant annule ; 300 ms pour retirer un élément qu'on retire souvent ») ; règle du kit : un composant décrit un comportement, jamais un usage.
- **Complément transmis** (2026-12-27) : décision consignée dans le projet Syndeo, D1186 (modifie D735 pour la confirmation d'une suppression seulement). « Couleur : D738 (q16) réserve le rouge plein au bouton de la fenêtre de confirmation, jamais au déclencheur. Ici le déclencheur confirme lui-même. Montre deux rendus côte à côte : A, bouton neutre au repos et remplissage rouge pendant l'appui ; B, rouge dès le repos. Conseille ; l'utilisateur choisira. Par défaut en attendant : A. »
- **À garantir, tel que transmis** : « un comportement qui se pose sur le bouton du kit, ou un composant : le plus simple ; tous les réglages de lcButton (taille, couleur, icône seule ou mot) doivent rester ; le remplissage montre le temps qui reste ; relâcher, sortir du bouton, défiler ou Échap annule ; l'action part une seule fois, quand la durée est atteinte ; un appui trop court ne fait rien d'autre que dire en deux mots qu'il faut maintenir ; clavier : Entrée ou Espace maintenu fait pareil (sans compter la répétition des touches) ; lecteur d'écran, commande vocale, contrôle de sélection : ils envoient un clic sans maintien ; il leur faut un autre chemin (par exemple un second clic pour confirmer dans le même bouton, annoncé), jamais une suppression au premier clic ; iPhone : pas de sélection de texte, de loupe ni de menu système pendant l'appui ; pas de vibration à promettre dans Safari ; prefers-reduced-motion : la progression reste lisible sans mouvement ; durée : pour remplacer une question de confirmation il faut plus long que 300 ms (autour d'une seconde), une valeur par défaut, en jeton. » Et aligner `DESIGN.md`, en marquant [proposé]. Images : repos, à mi-chemin, fini, appui trop court, clair et sombre, Relief compris, 390 et 1280 px.
- **Décisions** : pas de question à l'utilisateur sauf vrai blocage, la forme la plus simple, notée ici. **Hypothèse de la session** : le code part sans validation préalable de cette spec ; l'utilisateur juge sur captures, avant tout passage sur main.
- **Taille** : fonctionnalité.
- **Angles** : [x] Architecture (contrat public) ; [x] Écran (la forme, un anneau, est choisie : n° 69 ; pas d'exploration) ; [ ] Sécurité et données : fermé, aucune donnée ; l'application garde ses contrôles côté serveur.

## 1. Hors périmètre
Vibration, son, geste sur une ligne, une carte ou un élément de menu (`lcMenuItem`), action annulée après coup, texte de confirmation propre à l'application, choix de la forme du remplissage.

## 2. Solution
### 2.1 Forme
Une directive du point d'entrée `overlay` (elle réemploie la bulle et le placement de `lcTooltip`), sur le bouton du kit, dont tous les réglages restent :
```html
<button lcButton themeColor="neutral" fillMode="outline" (lcLongPress)="remove()"><lc-icon name="trash-2" /> Supprimer</button>
```
`LcLongPressDirective`, sélecteur `button[lcButton][lcLongPress]` : une seule sortie, `lcLongPress`, émise une fois par appui mené au bout. Aucune entrée. Elle impose `type="button"`, même si le gabarit écrit `type="submit"`. L'icône et le libellé sont le contenu du bouton ; la durée est le jeton `--lc-long-press-duration`, qu'un thème, un conteneur ou le bouton lui-même (`style`) redéfinit. **Durée par défaut : 1000 ms** (§2.5), aussi quand la valeur est absente, illisible, nulle ou négative. Sans l'import, `(lcLongPress)` ne fait rien : le README le dit.

### 2.2 Appui
- Départ : bouton principal de la souris, doigt ou stylet, premier contact seulement ; ou première `keydown` d'Entrée ou d'Espace (`repeat` ignoré). Rien si le bouton est `disabled`, `aria-disabled` ou `loading`.
- `preventDefault` sur chaque `keydown` d'Entrée et d'Espace, répétitions comprises, et sur leur `keyup` : le clavier ne produit aucun `click`.
- Annulé par : relâchement (écouté sur le document), pointeur sorti, `pointercancel`, défilement de la page ou d'un conteneur du bouton (à la molette aussi : le bouton s'en va sous la souris), Échap (écouté sur le document : Safari ne donne pas le focus au bouton cliqué), perte du focus au clavier, page masquée, fenêtre quittée (`blur`), second doigt, bouton devenu inactif, retiré de la page ou détruit. Les écouteurs du document sont en phase de capture : un parent qui arrête la propagation ne cache pas un relâchement.
- « Sorti » se juge par `pointermove` contre le rectangle mesuré à l'appui (la capture du doigt empêche `pointerleave`), agrandi à la zone de frappe de 44 px et de 12 px de tolérance, pour une main qui tremble.
- Une seule boucle `requestAnimationFrame` mesure le temps, écrit la progression (0 à 1) sur le bouton et déclenche : l'anneau et l'action ne peuvent pas se contredire. Aucune animation CSS (la règle globale du mouvement réduit les ramène à 0,01 ms).
- Au bout de la durée : `lcLongPress` part une fois ; rien d'autre avant un nouvel appui, même si le doigt reste. Après une fin au clavier, les `keydown` répétés de la touche sont annulés sur le document jusqu'à son `keyup`, même bouton détruit : ils n'activent pas le bouton d'une fenêtre qui s'ouvre.
- Après une fin à la souris ou au doigt, le relâchement n'active rien, même si l'action a retiré le bouton, sa feuille ou son volet : à partir du `pointerup` du même pointeur, `mousedown`, `mouseup` et `click` sont avalés sur le document, en capture, jusqu'au premier `click`, jusqu'à un nouveau `pointerdown` ou pendant une seconde. Un clic au clavier ou par programme (`detail` à 0 : un téléchargement que l'action lance) passe toujours.
- L'Échap qui annule un appui, ou qui désarme, est consommé (`preventDefault`, propagation arrêtée) : la feuille, le volet ou la fenêtre qui contient le bouton reste ouvert.
- Le `click` natif n'atteint jamais l'application ni le formulaire (capté et arrêté) : `(click)` ne sert pas sur ce bouton.
- Pendant l'appui : ni sélection de texte, ni loupe, ni menu système (`user-select`, `-webkit-touch-callout`, `contextmenu` annulé). Le défilement reste possible.
- Appui trop court : une bulle « Maintenir appuyé » pendant 4 s, retirée au nouvel appui, annoncée par `LiveAnnouncer`. Rien d'autre, même au second appui court. Bulle au-dessus au doigt (la main cache le dessous), au-dessous sinon (l'info-bulle est au-dessus).

### 2.3 Clic sans maintien (technologies d'assistance)
Un clic d'assistance est un `click` qu'aucun geste réel n'a précédé. Geste réel : `keydown` d'Entrée ou d'Espace, ou `pointerdown` sur le bouton, sauf la signature synthétique `pressure === 0 && width <= 1 && height <= 1`, qui ne lance ni appui ni bulle. La marque du geste réel dure jusqu'au `click` suivant, ou une seconde après la fin de ce geste-là (même pointeur ou même touche ; au doigt, Safari envoie le `click` bien après `pointerup` : plus tôt, un appui court armerait, et le suivant supprimerait) ; une annulation ne l'efface pas (sinon le `click` qui la suit armerait).
- Premier clic d'assistance : **arme**. La bulle dit « Activer encore pour confirmer » et reste tant que c'est armé ; c'est annoncé ; le bouton prend le focus.
- Second : émet `lcLongPress`, s'il arrive plus de 500 ms après (une touche maintenue peut répéter le clic).
- Désarmé par la perte du focus, Échap, un appui réel, un défilement ou un bouton devenu inactif : la bulle est visible tant que c'est armé. Pas de limite de temps.
- **Limite** : un outil qui imite un vrai doigt ou une vraie souris (commande vocale et certains contrôles de sélection, supposé) n'est pas reconnu : il voit « Maintenir appuyé », jamais une suppression. De même, une personne qui ne peut pas tenir une seconde n'a pas d'autre chemin que le clavier maintenu. Ouvrir le second clic à tous contredirait « un appui trop court ne fait rien d'autre » : question à l'utilisateur.

### 2.4 Rendu
- `::after` du bouton, hors chargement : un anneau dégradé conique, **autour** du bouton (dedans, le doigt le cacherait), au-delà de l'anneau de focus, épais de 3 px, coins concentriques. Départ en haut, sens horaire, vitesse constante.
- Couleur : `--lc-long-press-color`, par défaut `--lc-sys-color-on-surface`, la même pour toutes les variantes (l'anneau est sur le fond de la page). Le composant ignore ce que fait l'action : pour une suppression, l'application pose `--lc-sys-color-error` ; piste entière de la même couleur à 20 % dès l'appui : on voit ce qui reste. Le bouton ne change ni de taille, ni de place, ni de fond.
- Plein tant qu'on tient ; au relâchement ou à l'annulation, il disparaît en fondu.
- Mouvement réduit : la progression est écrite par quarts. `forced-colors` : arc `Highlight`.
- Limite : un conteneur qui rogne ses débordements coupe l'anneau, comme l'anneau de focus.

- Suppression, deux rendus montrés à l'utilisateur dans la story `Destructive` : **A**, bouton `outline` `neutral`, anneau rouge pendant l'appui (retenu en attendant, conseillé : le rouge n'apparaît qu'au moment où l'action se confirme, et D738 q16 tient) ; **B**, bouton `solid` `error` dès le repos, même anneau.

### 2.5 Durée par défaut
Les systèmes prennent un appui long à 500 ms (iOS, `minimumPressDuration`) et 400 ms (Android). Pour remplacer une question de confirmation, il faut nettement plus, le temps de lire l'anneau et de renoncer : 1000 ms [proposé], un jugement à essayer, pas une mesure. 300 ms reste le réglage de ce qu'on retire souvent (n° 69).

### 2.6 Textes
`LC_LABELS` (français, anglais) : « Maintenir appuyé », « Activer encore pour confirmer ».

## 3. Critères d'acceptation
- [x] **CA-1** Souris, doigt : maintenu pendant la durée, `lcLongPress` part une fois, pas avant, pas deux fois si on garde l'appui ; un nouvel appui la refait partir.
- [x] **CA-2** Annulation par chacun des cas du §2.2 : rien n'est émis, l'anneau disparaît ; un écart de moins de 12 px ne l'annule pas.
- [x] **CA-2 bis** Molette, `blur` de la fenêtre et relâchement caché par un parent (`stopPropagation`) : rien n'est émis.
- [x] **CA-2 ter** Échap pendant l'appui, ou armé, dans `lc-sheet`, `lc-dialog` et le menu en tiroir : seul l'appui s'annule ; l'Échap suivant ferme.
- [x] **CA-3** Entrée et Espace maintenus : comme CA-1, répétitions ignorées ; relâchés avant : comme CA-4. Si l'action ouvre une fenêtre ou retire le bouton, la touche encore enfoncée n'active rien.
- [x] **CA-3 bis** Appui abouti à la souris et au doigt, l'action ferme la feuille ou retire le bouton : ce qui se trouve dessous ne reçoit aucun clic au relâchement ; un nouvel appui, même aussitôt après, marche.
- [x] **CA-4** Appui court, puis second appui court, à la souris, au doigt et au clavier : jamais d'émission ; « Maintenir appuyé » visible puis retiré, et annoncé.
- [x] **CA-5** Clic d'assistance (`click` seul, ou précédé d'un `pointerdown` de signature synthétique) : le premier n'émet rien, arme, montre et annonce ; un second avant 500 ms n'émet rien ; après, il émet une fois ; perte du focus, Échap ou appui réel désarment et retirent la bulle. Le `click` qui suit un appui court ou annulé n'arme pas, même s'il arrive en retard.
- [x] **CA-6** `(click)` de l'application et envoi du formulaire : jamais déclenchés ; Entrée deux fois dans un champ du formulaire n'arme rien, même si le gabarit écrit `type="submit"`.
- [x] **CA-7** `disabled`, `aria-disabled`, `loading` : rien ne part ni ne s'arme ; devenu inactif pendant l'appui : annulé.
- [x] **CA-8** Durée : 1000 ms sans réglage ou avec une valeur illisible ou nulle ; `--lc-long-press-duration` posé sur le bouton ou un parent est suivi, et l'anneau est à moitié à la moitié de la durée.
- [x] **CA-9** Anneau visible à mi-chemin et plein à la fin, à 3:1 au moins sur le fond, sur `solid`, `outline`, `flat`, toutes les tailles, icône seule et mot, clair, sombre, Relief clair et sombre, 390 et 1280 px, `forced-colors` ; le bouton ne change ni de taille ni de place ; distinct de l'anneau de focus ; avec `--lc-long-press-color` à `error`, 3:1 aussi.
- [x] **CA-10** Mouvement réduit : progression par quarts, mêmes durée et émission.
- [x] **CA-11** Pendant un appui au doigt : aucun texte sélectionné, `contextmenu` annulé ; un défilement qui part du bouton défile et annule.
- [x] **CA-12** Nom accessible inchangé ; axe sans violation ; `lcTooltip` sur le même bouton continue de marcher. Bouton détruit ou retiré pendant l'appui : aucune émission, aucune bulle ni écouteur restant.

## 4. Preuves
Vitest (CA-1 à CA-8, CA-12) ; navigateur réel `tools/qa/long-press-browser.mjs`, inscrit dans `run.mjs` (CA-1, CA-3, CA-4, CA-6, CA-9 à CA-12, toucher par CDP). Captures pour l'utilisateur : rendus A et B côte à côte ; repos, mi-chemin, fini, appui trop court, clair, sombre et Relief, 390 et 1280 px. Non automatisable : vrai iPhone (loupe, menu système), VoiceOver, TalkBack, NVDA, JAWS, commande vocale, contrôle de sélection.

## 5. À mettre à jour avec le code
Jeton `long-press.duration` (`motion.tokens.json`, instantanés), `LC_LABELS`, `public-api.ts` d'`overlay`, story `Overlays/Long press` (`Playground`, `Variants`, `Durations`, `Destructive`), `CATALOGUE.md`, `criteres.json`, README du paquet, fiche K-01 (n° 69, qui ne dit plus seulement « 300 ms »). `DESIGN.md`, sans effacer une décision datée :
- n° 69 : « Composant : `[lcLongPress]`. L'appui maintenu remplace la fenêtre de confirmation d'une suppression (D1186) ; [proposé] 1000 ms par défaut dans ce cas, 300 ms pour retirer un élément qu'on retire souvent. » Même texte dans K-01.
- « Confirmation selon l'impact » : « [proposé] Quand l'action est un bouton visible et qu'il n'y a rien à lire ni à saisir avant, l'appui maintenu remplace la fenêtre de confirmation d'une suppression. La fenêtre reste pour un élément de menu, une conséquence à lire ou une saisie (un motif). Une action qu'on peut défaire reste immédiate, avec « Annuler » (n° 68). »
- Règles de placement, règle 1 : « [proposé] ou par l'appui maintenu, dans le cas ci-dessus. » Le déclencheur reste `neutral`.
- Ligne « Supprimer », confirmation : « [proposé] bouton visible, rien à lire ni à saisir : appui maintenu, sans fenêtre. »

Touché par la proposition, à trancher par l'utilisateur et laissé tel quel : D738 q16, q18 et q20, n° 70, « Do » de `DESIGN.md` ; `C-03` du skill `common-ui-rules`, qui se corrige dans son dépôt d'origine.

## 6. Relectures et écarts
- `architect` (2026-12-27) : directive et contrat confirmés. Retenus : aucun `click` au clavier, `type="button"`, signature synthétique, marque du geste réel, boucle unique sans animation CSS, durée illisible, sortie par `pointermove`, Échap sur le document, touche encore enfoncée après l'action, répétition du clic d'assistance.
- `ui-ux-designer` : retenus : anneau dehors, une seule couleur par défaut, piste, bulle de 4 s en deux mots, tolérance de 12 px, textes de `DESIGN.md`. Relevé : l'action part sur une minuterie et non au relâchement (WCAG 2.5.2, à faire confirmer) ; relâcher avant la fin annule.
- `cadreur` : retenus : description permanente retirée (non demandée, et `lcTooltip` l'aurait effacée), bulle visible tant que c'est armé, captures, portée des textes [proposé] écrite.
- Réalisation : la marque du geste réel, d'abord effacée à la tâche suivante, dure une seconde (relecture de la session). Le texte du `LiveAnnouncer` s'affichait en clair dans la page, faute du style `cdk-visually-hidden` du CDK : ajouté à `base.css`, ce qui vaut aussi pour `lc-data-table` et les autres composants qui annoncent.
- `code-reviewer`, 1er tour : changements requis, tous retenus : défilement à la molette, écoute en capture, fenêtre quittée, `type` imposé, fin de la marque limitée au même geste, désarmement au défilement et à l'inactivité, bouton retiré de la page, textes de `DESIGN.md` et K-01.
- `qa-engineer` : NO-GO au 1er tour (la molette n'annulait pas), puis au 2e pour un seul défaut sans émission à tort, trouvé aussi par `code-reviewer` : le focus donné à l'armement faisait défiler un bouton hors écran, ce qui désarmait. Corrigé (`preventScroll`), contrôle navigateur vert.
- Limites vues et acceptées : l'anneau est coupé en haut dans le contenu de `lc-dialog` et de la feuille au téléphone (conteneurs qui rognent) ; en `forced-colors`, pas de piste ; un appui lancé pendant un défilement en cours est annulé sans bulle.
- **Questions à l'utilisateur** : ouvrir le second clic à tous ; portée des textes [proposé] ; K-01 modifiée sans rendus A et B (D734).
- **Non vérifié** : Safari (WebKit absent du poste), vrai iPhone (loupe, menu système, clic tardif), VoiceOver, TalkBack, NVDA, JAWS, commande vocale, contrôle de sélection, vraie bascule de fenêtre (simulée), WCAG 2.5.2, suite complète (réservée au passage sur main).
- 3e tour : `qa-engineer` GO, `code-reviewer` APPROUVÉ.
- Après livraison (2026-12-27), deux défauts trouvés à l'intégration dans une application : le clic du relâchement tombait sur l'élément découvert par la fermeture ; Échap fermait aussi le volet. CA-2 ter et CA-3 bis.
- Relecture des correctifs : changements requis, retenus : laisser passer les clics au clavier et par programme, retirer l'écoute si le `pointerup` s'est perdu, Échap maintenu, prouver le cas du doigt.
- Correctifs relus : `code-reviewer` APPROUVÉ.
- Défaut corrigé (2026-12-27) : l'info-bulle `lcTooltip` du même bouton s'ouvrait sur le message de l'appui. Elle se ferme à l'appui et à l'armement, ne s'ouvre pas tant que l'appui ou son message est à l'écran, puis revient à la prochaine arrivée de la souris ou du focus.
- **Choix de l'utilisateur** (2026-12-27, mots transmis) : « Oui, pour moi, le rouge est vraiment lorsqu'on fait une opération dangereuse. Donc oui, on va prendre la 1. […] Et aussi les icônes, peut-être de poubelle ». Rendu A retenu, icône `trash-2` devant le mot ; la story ne montre plus que lui.

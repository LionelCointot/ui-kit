# Cadrage (brouillon, sans code) : lot « saisie en tableau »

- **Statut** : **brouillon de cadrage, aucun code** ; les trois choix sur dessin sont faits (2026-12-03, section 1). Ce document ne remplace pas les specs : chaque sujet aura la sienne (skill `spec-writer`, critères `CA-n`) une fois son choix fait.
- **Auteur** : session principale
- **Dessins** : `docs/design/explorations/2026-12-saisie-en-tableau/` (brief du `ui-ux-designer` : `brief.md`)
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0012 (état des composants de données)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-03 : « finis le lot 2, puis après tu feras le lot 1. »
- **Besoin en deux phrases** : Une application saisit plusieurs lignes d'un coup dans un tableau, avec un total à contrôler, des documents attendus à déposer et des listes courtes à compléter ; aujourd'hui elle contourne le kit à six endroits. Le kit reçoit des options sur les composants existants, que l'application règle par ses modèles et ses gabarits, et un seul composant nouveau, petit (`lc-file-slot`, sujet 2) : l'architecte a écarté le mode de `lc-file-upload` annoncé d'abord (ADR 0013).
- **Conclusion de la contre-expertise (`architect`, 2026-12-03)** : `lc-table` avec ses gabarits de cellule (`lcCell`) et son pied suffit déjà pour un tableau de saisie ; il manque seulement ce qui suit.
- **Taille** : cinq petites évolutions indépendantes, une spec et une demande de fusion chacune.
- **Angles ouverts** : écran (sujets 1 à 3, dessins faits) ; architecture (sujets 4 à 6, à relire).

## 1. Sujets choisis sur dessin (2026-12-03)
| Sujet | Composant | Choix de l'utilisateur, mot pour mot | Ce que cela donne | Suite |
|---|---|---|---|---|
| 1. Tableau en cartes sur conteneur étroit | `lc-table` (`data`) | « ça sera un mélange entre T2 et T3. Globalement, c'est reprendre T2, mais pouvoir replier, déplier, avec généralement une propriété open qui peut être pilotée, et comme ça, on pourra par défaut tout déplier et les personnes pourront replier si jamais sur téléphone pour avoir un seul formulaire à la fois. » Et sur le rangement des champs : « ça doit être des flexbox, je suppose, wrapper. Est-ce qu'ils peuvent faire ça automatiquement en fonction de la place disponible » | Dessin **T4** (`T4-carte-repliable.html`) : carte compacte repliable, état ouvert piloté par l'application, tout déplié par défaut, champs rangés seuls (`flex-wrap`, largeur de colonne = largeur minimale du champ). | Dessin montré à l'utilisateur, **à valider** ; puis spec. |
| 2. Dépôt de fichier sur une ligne | nouveau `lc-file-slot` (`forms`) | « Pour l'autre, F2, c'est très bien. » | F2 : état en tête, puis nom, fichier, actions. | Spec v3 sur la branche `feat/file-upload-ligne-compacte` (`docs/specs/2026-12-depot-de-fichier-en-ligne.md`). |
| 3. Carte entièrement cliquable | `lc-card` (`layout`) | « la flèche, si il y a, on va dire, un lien, donc ça veut dire qui emmène quelque part, c'est bien qu'il y ait une flèche, mais j'aimerais juste une petite animation lorsqu'on passe sa souris dessus. Donc au survol, la carte se lève un peu, quoi. » | C1 (flèche visible dès que la carte mène quelque part) **plus** le relief au survol de C2, animé ; animation coupée si l'utilisateur a demandé moins de mouvement. | Dessin **C4** (`C4-fleche-et-relief.html`, `C4-etats.png`, `C4-390.png`) montré à l'utilisateur, **à valider** ; puis spec `a[lcCard]`. Propositions du designer dans C4, pas des demandes : contour de focus sans relief au clavier, flèche qui devient bleue au survol, carte sans lien un peu plus plate. |

**Propositions du designer dans T4, pas des demandes de l'utilisateur** (à lui faire valider sur le dessin) : le bouton unique « Tout replier / Tout déplier » ; la pastille « À corriger » et le contour sur une carte en erreur ; le contenu du résumé d'une carte repliée (désignation · quantité).

**Décision de l'utilisateur du 2026-12-03 sur la carte en erreur**, mot pour mot : « Je ne mettrai pas de pastille, car le contour rouge suffit et l'erreur du formulaire avec la raison sur la case en question est suffisante ». La pastille « À corriger » est retirée de T4c ; le contour reste. Conséquence relevée par la session, à traiter dans la spec : carte repliée, la raison n'est pas visible et le contour ne doit pas être le seul signal (texte pour lecteur d'écran dans le nom du bouton de repli, contour plus épais et pas seulement d'une autre couleur) ; l'état ouvert étant piloté par l'application, c'est elle qui ouvre les cartes en erreur à l'enregistrement.

**Question de l'utilisateur du 2026-12-03 sur le découpage**, mot pour mot : « tu as ui kit qui sont des composants ultra génériques et après notre projet peut faire des composants qui les wrap afin de mettre les labels, les icônes, les actions etc... je sais pas si c'est comme ça que tu avais prévu de faire lors de l'implémentation ? ». À vérifier contre les specs du lot : ce que le kit fige (icônes, mots par défaut de `LC_LABELS`, actions) et ce que l'application passe (entrées, gabarits, événements).

**Demande de l'utilisateur du 2026-12-03 sur l'erreur de formulaire**, mot pour mot : « pour moi c'est les composants de ui [kit] qui devraient gérer ça nativement lorsque c'est pertinent, c'est quand c'est des formulaires, qu'ils gèrent les form angular et qui s'occupent de mettre les contours adéquats, le libellé d'erreur (ça dépend du composant, par exemple la carte ne met pas de texte mais un champ oui), un peu à la manière de kendo ui (qu'il faudrait voir comment ils font car c'est bien fait je trouve) ; ainsi ui kit pourrait rajouter l'animation "d'erreur" (mouvement de gauche à droite) de manière totalement générique ».

Constat de la session (lecture du code, 2026-12-03) :
- Déjà dans le kit : `lc-form-field` (`packages/angular/forms/src/form-field/form-field.component.ts`) lit l'état Signal Forms du contrôle projeté (`[formField]`, ou entrée `state`), affiche le texte des erreurs sous le champ quand il est touché et invalide (lignes 76-95), plus les erreurs du serveur (`errors`), et relie `aria-describedby` ; les contrôles posent seuls le contour et `aria-invalid` (`input.directive.ts` lignes 17 et 20, `styles/ui-angular.css` lignes 58-60). Le texte vient de la validation, l'application n'écrit pas d'élément d'erreur.
- Kendo UI pour Angular (paquet `@progress/kendo-angular-inputs` 27.0.0, documentation de ses types ; le site de l'éditeur n'est pas joignable depuis la session) : `kendo-formfield` avec `showErrors` `'initial'` (défaut : erreur montrée quand le contrôle est invalide et touché ou modifié) ou `'always'` ; le texte est écrit par l'application dans `kendo-formerror` ; la classe `k-invalid` et `aria-invalid` sont posées d'après l'état du contrôle ; aucune animation de secousse trouvée dans ce paquet.
- Manque dans le kit : (1) un conteneur (carte du tableau) qui prend seul son contour quand un champ qu'il contient montre une erreur, sans que l'application le lui dise ; (2) la secousse, qui n'existe que dans `lc-message-composer`, en privé (`message-composer.component.css` lignes 361-383, jeton `message-composer.shake-duration`) : à sortir en mouvement commun (ADR 0011, mouvement réduit respecté) ; (3) rien ne sait qu'un envoi de formulaire a échoué : il faut dire qui déclenche la secousse.
- À faire dans les specs du lot, pas avant validation de l'utilisateur : (1) dans la spec du tableau en cartes ; (2) et (3) dans une petite spec à part.
- **Décision de l'utilisateur (2026-12-03)** sur le moment de la secousse, mot pour mot : « Lorsqu'on valide uniquement, pas lorsqu'on quitte un champ ». La secousse se joue à la validation du formulaire quand il reste des erreurs, jamais à la sortie d'un champ.

**Questions encore ouvertes, à poser une à la fois** :
- Sujet 1 : **place du chevron de repli** (l'utilisateur trouve « un peu moche » le chevron à gauche du titre de T4 ; puis : « le chevron devrait être un peu plus centré parce que la distance entre le chevron et le texte et le chevron avec la bordure de la carte n'est pas équidistante. » ; deux corrections dessinées et montrées, **à choisir** : T4b, chevron à droite après la corbeille ; T4c, chevron à gauche à 20 px de chaque côté ; **choix de l'utilisateur : T4c**, mot pour mot : « Ben la t4c mais il faudrait aussi que le chevron soit aligné » ; la session avait lu à tort son « Ok » précédent comme T4b. « Aligné » est lu comme : dessin du chevron sur la même verticale que le bord gauche des champs ; retouche faite ; puis, sur la carte repliée : « Mais pourquoi en version repliée c'est pas bien mis ? » : chevron et corbeille centrés en hauteur sur le bloc titre et résumé, commits `fde4c68` et `60f4ecb`) ; à l'enregistrement, une carte repliée qui contient une erreur s'ouvre-t-elle d'office (recommandé) ; une ligne ajoutée arrive-t-elle ouverte ; total toujours visible ou en bas de liste.
- Sujet 2 (demandes du 2026-12-03, mot pour mot : « pour f2 je mettrais pas un icône refresh mais comme le "importer", de plus il faudrait supporter le drop ») : même icône d'import pour « Remplacer » ; dépôt par glisser sur la ligne, dessin F2b fait et montré, à valider. Encore ouvert : icônes sans texte sur grand écran pour « Déposer » et « Remplacer », ou mot écrit partout (**posée, sans réponse**) ; fichier refusé = « Manquant » avec la raison, ou état « Refusé ».
- Sujet 3 : le compteur dit-il ce qu'il compte.

**À corriger dans le vrai composant par rapport au dessin T4** : la corbeille vient juste après le bouton de repli dans l'ordre de tabulation (dans la maquette, elle vient après les champs) ; le repli est animé (motif `collapse.css` existant).

## 2. Sujets sans dessin, à relire par `architect` avant spec
### 4. Total qui reste visible (pied de `lc-table`)
- **Besoin** : pendant la saisie, le total et son écart restent sous les yeux.
- **Constat dans le code** : le pied (`footer`, `table.component.ts:113-128`) n'affiche que des totaux par colonne, en texte ; le tableau défile dans sa propre boîte (`.lc-table__scroll`, `overflow: auto`, `table.component.css:8`), dont la hauteur n'est bornée qu'avec `stickyHeader` (`max-block-size`, ligne 15). Un `tfoot` collant ne colle donc qu'au bas de cette boîte : sans hauteur bornée, il ne suit pas la fenêtre ; en cartes (sujet 1) il n'y a plus de `tfoot` du tout.
- **Options** :
  - A. `stickyFooter` : le pied colle au bas de la boîte du tableau (comme l'en-tête avec `stickyHeader`). Simple, mais ne répond au besoin que si le tableau est borné en hauteur.
  - B. Le kit ne fait rien : la ligne de verdict reste dans l'application (un `<p role="status">` collant, quelques lignes de style). C'est déjà ce que dit la contre-expertise pour la couleur du verdict.
  - C. Un gabarit de pied (`lcTableFooter`) pour un contenu libre, rendu aussi en cartes.
- **Dépend de** : la réponse « total toujours visible ? » et la direction T retenue. **Rien à écrire avant.**

### 5. Saisie libre avec suggestions (`lc-combobox`)
- **Besoin** : un champ où l'on choisit une suggestion ou où l'on tape autre chose.
- **Constat dans le code** : `value = model<T | null>` (`combobox.component.ts:196`), `displayWith` et `trackBy` requis ; un texte hors liste n'a pas de valeur `T`.
- **Proposition à contester** : `allowCustom` avec une fonction qui fabrique un `T` depuis le texte saisi (précédent connu : `allowCustom` et `valueNormalizer` du combobox de Kendo UI). À trancher par l'architecte : forme de l'option (ADR 0010), moment où le texte libre devient la valeur (perte du focus, Entrée), annonce au lecteur d'écran, mode asynchrone (`search`), effacement.
- **Alternative** : ne rien ajouter ; `input[lcInput]` avec `<datalist>` natif (ce que fait l'application aujourd'hui). À comparer honnêtement : rendu du `<datalist>` hors thème, mais zéro code.

### 6. Liste modifiable avec retrait (`lc-list-editor`)
- **Besoin** : retirer un élément d'une liste courte, avec un refus expliqué quand l'élément est utilisé ailleurs.
- **Constat dans le code** : le composant annonce « pas de suppression » (`list-editor.component.ts:107`) ; chaque ligne porte un interrupteur d'activation (`active`, sortie `toggle`) ; `locked` et `lockedReason` existent déjà pour un élément protégé.
- **Proposition à contester** : entrée `removable` (bouton de retrait par ligne, sortie `remove` ; l'application retire ou republie `items`), refus par élément (`LcListEditorItem` : retrait impossible et sa raison, sur le modèle de `lockedReason`), et un moyen de masquer l'interrupteur quand l'activation n'a pas de sens. Trois réglages d'une même fonction : objet de réglages (ADR 0010) ?
- **Alternative** : ne rien ajouter ; un seul consommateur connu, qui garde sa liste maison. La règle du dépôt (« pas de composant sans consommateur identifié ») n'interdit pas une option, mais le doute profite à ne rien faire.

## 3. Relecture de l'architecte (2026-12-03) : avis « ne rien ajouter maintenant », à trancher par l'utilisateur
Cet avis revient sur la première contre-expertise du même jour, qui listait ces trois options comme petites ou triviales : relues dans le code, elles coûtent plus qu'annoncé ou ne répondent pas au besoin. **Rien n'est décidé** : si l'utilisateur ne suit pas l'avis, chaque sujet passe en spec ; s'il le suit, l'application garde ses trois contournements.
- **Sujet 4 : option B, le kit ne fait rien.** `.lc-table__scroll` est le défileur le plus proche : même borné en hauteur, rien de ce qui est dans le tableau ne peut coller au bas de la fenêtre. L'option A ne fait rien sur un tableau de trois ou quatre lignes et impose `stickyHeader` ; l'option C garde le même problème de boîte. Une ligne de verdict placée après `lc-table` par l'application colle à la fenêtre, survit au passage en cartes, et porte un texte et une couleur qui sont les siens. À faire côté kit : montrer ce motif dans les stories du tableau. Si l'utilisateur répond « en bas de liste suffit », le `tfoot` actuel convient.
- **Sujet 5 : ne rien ajouter, garder `<datalist>`.** Le refus du texte hors liste est voulu aujourd'hui (`showHint`, `combobox.component.ts:324` ; `selectIfSingleMatch`, lignes 492-499). Si on le faisait : une seule entrée `customValue: (text: string) => T`, pas de booléen. Piège : Entrée choisit la première proposition (`initialActiveIndex`, ligne 614 ; `onEnter`, lignes 464-470), donc taper « Par » puis Entrée donnerait « Paris » ; il faut une ligne « Utiliser “Par” » dans la liste et la prise en compte à la perte du focus. Coût moyen, clavier fragile, un seul consommateur.
- **Sujet 6 : ne rien ajouter tant qu'un deuxième besoin n'existe pas.** Le composant est « sans suppression » par conception ; `locked` ne porte pas un refus de retrait. Si on le faisait : `removable` et `withToggle` à plat, `LcListEditorItem.removeBlockedReason`, sortie `remove`, focus et annonce sur le motif existant, garde sur `minActive`. Coût moyen pour un seul consommateur dont la liste maison fonctionne.
- **Questions pour l'utilisateur**, en mots simples : le total doit-il rester visible même sur une longue liste (4) ; la liste de suggestions du navigateur, moins jolie et pas aux couleurs du kit, gêne-t-elle vraiment (5) ; la liste maison de retrait pose-t-elle un vrai problème ou est-elle seulement moins propre (6).
- Non vérifié par l'architecte : le pied en cartes (sujet 1 pas encore écrit), l'état des tests du combobox et de la liste.

## 4. Ordre proposé
1. Sujet 2 (dépôt sur une ligne) d'abord, puis sujet 3 (carte cliquable, après son dessin) : petits, indépendants.
2. Sujet 1 (cartes de `lc-table`), puis sujet 4 selon la réponse sur le total.
3. Sujets 4, 5 et 6 : rien, sauf réponse contraire de l'utilisateur aux questions de la section 3.

## 5. Hors périmètre
- Deux évolutions de la première contre-expertise qui ne sont dans aucun lot et restent à programmer : un état « indisponible » pour une étape de `lc-stepper` (`LcStep.unavailable`, petit) ; une option de sélecteur pour `lc-tokens build` (trivial).
- Les cartes de `lc-data-table` par requête de conteneur (seuil de 768 px figé aujourd'hui) : sujet voisin, à traiter après le sujet 1 pour réutiliser son mécanisme.
- Tout vocabulaire de métier : les libellés d'état, les verdicts et les noms de colonnes viennent de l'application.

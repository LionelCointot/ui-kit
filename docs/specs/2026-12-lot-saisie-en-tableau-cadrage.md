# Cadrage (brouillon, sans code) : lot « saisie en tableau »

- **Statut** : **brouillon de cadrage, aucun code, en attente des choix de l'utilisateur** (2026-12-03). Ce document ne remplace pas les specs : chaque sujet aura la sienne (skill `spec-writer`, critères `CA-n`) une fois son choix fait.
- **Auteur** : session principale
- **Dessins** : `docs/design/explorations/2026-12-saisie-en-tableau/` (brief du `ui-ux-designer` : `brief.md`)
- **ADR liés** : 0009 (cible navigateurs), 0010 (options groupées), 0012 (état des composants de données)

## 0. Fiche de cadrage
- **Demande, mot pour mot** (utilisateur) :
  - 2026-12-02 : « j'aimerais que tu me fasses les évolutions nécessaires dans UIKit et après, ils font les maquettes. »
  - 2026-12-03 : « [le kit] expose des composants génériques, comme un peu Kendo UI. Après, ces composants, ils ont des modèles que tu passes, des templates, afin de faire correspondre au projet. »
  - 2026-12-03 : « finis le lot 2, puis après tu feras le lot 1. »
- **Besoin en deux phrases** : Une application saisit plusieurs lignes d'un coup dans un tableau, avec un total à contrôler, des documents attendus à déposer et des listes courtes à compléter ; aujourd'hui elle contourne le kit à six endroits. Le kit ne reçoit aucun composant nouveau : des options sur les composants existants, que l'application règle par ses modèles et ses gabarits.
- **Conclusion de la contre-expertise (`architect`, 2026-12-03)** : `lc-table` avec ses gabarits de cellule (`lcCell`) et son pied suffit déjà pour un tableau de saisie ; il manque seulement ce qui suit.
- **Taille** : cinq petites évolutions indépendantes, une spec et une demande de fusion chacune.
- **Angles ouverts** : écran (sujets 1 à 3, dessins faits) ; architecture (sujets 4 à 6, à relire).

## 1. Sujets qui attendent un choix sur dessin
| Sujet | Composant | Ce qui manque | Directions dessinées | Conseil du designer |
|---|---|---|---|---|
| 1. Tableau en cartes sur conteneur étroit | `lc-table` (`data`) | Sous une largeur de conteneur (50 rem), chaque ligne devient une carte, chaque cellule sous le nom de sa colonne. | T1 un champ sous l'autre · T2 carte compacte, deux par deux · T3 résumé dépliable | T2 |
| 2. Dépôt de fichier sur une ligne | `lc-file-upload` (`forms`) | Une variante compacte : une ligne par document attendu, état écrit (`statusLabel` existe déjà). | F1 boutons écrits · F2 état en tête, icônes · F3 petite carte | F2 |
| 3. Carte entièrement cliquable | `lc-card` (`layout`) | `a[lcCard]`, sur le précédent `a[lcKpiCardLink]` (lien étiré, un seul lien par carte). | C1 chevron · C2 relief au survol · C3 trait au survol | C1 |

Questions du designer, à poser une à la fois : nombre de lignes habituel (1) ; total toujours visible ou en bas de liste (1) ; fichier refusé = « Manquant » avec la raison, ou troisième état (2) ; icônes sans texte sur grand écran (2) ; usage surtout au téléphone ou à la souris (3) ; compteur qui dit ce qu'il compte (3).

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
1. Sujets 3 (carte cliquable) et 2 (dépôt compact), dès le choix du dessin : petits, indépendants.
2. Sujet 1 (cartes de `lc-table`), puis sujet 4 selon la réponse sur le total.
3. Sujets 4, 5 et 6 : rien, sauf réponse contraire de l'utilisateur aux questions de la section 3.

## 5. Hors périmètre
- Deux évolutions de la première contre-expertise qui ne sont dans aucun lot et restent à programmer : un état « indisponible » pour une étape de `lc-stepper` (`LcStep.unavailable`, petit) ; une option de sélecteur pour `lc-tokens build` (trivial).
- Les cartes de `lc-data-table` par requête de conteneur (seuil de 768 px figé aujourd'hui) : sujet voisin, à traiter après le sujet 1 pour réutiliser son mécanisme.
- Tout vocabulaire de métier : les libellés d'état, les verdicts et les noms de colonnes viennent de l'application.

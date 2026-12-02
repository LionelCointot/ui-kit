# Spec : naviguer en posant la page précédente (retour après création)

- **Statut** : Implémentée (kit PR #21, copro-ticket PR #19, fusionnées le 2026-12-02)
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0011 (mouvement)
- **Consommateur** : copro-ticket, branche `fix/retour-apres-creation`. Le test e2e `frontend/e2e/features/requests/retour-apres-depot.spec.ts` est déjà écrit et rouge.

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-02) : « lorsqu'on crée une nouvelle demande, on arrive sur le ticket créé, mais lorsqu'on clique sur le retour, on revient sur nouvelle demande. Or, ça devrait nous ramener à la liste des tickets qu'on a sur CoproTicket. »
- **Besoin en trois phrases** :
  - Après l'envoi d'un formulaire de création, l'application ouvre l'objet créé. Le retour (bouton de la page ou du navigateur) doit mener à la liste de ces objets, pas au formulaire.
  - Le kit dérive la cible du retour de l'historique. Une application ne peut aujourd'hui y poser une autre page qu'avec deux navigations, ce qui affiche la liste une fraction de seconde, constaté en mouvement réduit.
  - Le kit offre donc une navigation unique qui pose une page donnée comme entrée précédente, puis ouvre la cible.
- **Décisions** : 2026-12-02, utilisateur : correction par une petite API du kit, plutôt que par deux navigations dans l'application.
- **Taille** : Tâche (une API, un consommateur).
- **Jalon** : correctif signalé par l'utilisateur pendant J1f-1, traité à part, sans toucher J1f-1.
- **Angles** :
  - Architecture : ouvert (nouvelle méthode publique de `LcPageNav`).
  - Écran : fermé (aucun rendu nouveau).
  - Sécurité : fermé.

## 2. Objectifs
- **O1** : `LcPageNav.navigateFrom(previousUrl, commands, extras?)` ouvre `commands` en une seule navigation du routeur. Le retour (bouton, geste, navigateur) mène ensuite à `previousUrl`, nommé par son titre.

## 3. Hors périmètre
- Aucun changement des transitions, du focus ni du libellé pour les navigations ordinaires.
- Pas de réécriture de plus d'une entrée d'historique.

## 5. Solution
- **Méthode** : `navigateFrom` ne modifie rien avant la navigation. Elle mémorise `previousUrl`, appelle `router.navigate(commands, extras)` et rend sa promesse : la navigation reste annulable par les gardes. Un `extras.replaceUrl` est refusé, avec un avertissement en développement.
- **Si l'entrée qui précède la page quittée est déjà `previousUrl`** (on venait de la liste) : la navigation se fait en `replaceUrl`. La pile devient [liste, détail], sans doublon.
- **Sinon** :
  - au `ResolveEnd`, une fois les gardes et les résolveurs passés, `Location.replaceState(previousUrl, '', location.getState())` remplace l'entrée courante en gardant l'état du routeur (`navigationId`, `ɵrouterPageId`) ;
  - au `NavigationEnd`, avant `lcNavStep`, l'entrée courante de la pile du kit devient `previousUrl`. La pile devient [page d'avant, liste, détail].
- **Titre de `previousUrl`** : celui déjà connu dans la pile du kit ; à défaut, le titre statique de la route qui correspond exactement à cette adresse dans `router.config` ; sinon, il reste vide.
- **Annulation** : `NavigationCancel` et `NavigationError` effacent la demande. Ni l'adresse, ni `history.state`, ni la pile ne sont modifiées.
- **Transition et focus** : `change.from` reste l'adresse réellement quittée (le formulaire), et la transition est celle d'une navigation vers l'avant. `openedBy[previousUrl]` est supprimé : au retour sur la liste, le focus va au `h1`, jamais sur un lien « Nouvelle demande » mémorisé à l'aller.
- **Limite** : `urlUpdateStrategy: 'eager'` n'est pas pris en charge (`shortcut:` dans le code).
- **À vérifier en T2** : les étapes du formulaire de copro-ticket ne changent pas d'adresse. Si elles en changent, des entrées du formulaire resteraient sous la liste : à signaler.

## 10. Critères d'acceptation
- [x] **CA-1** : depuis une page A, `navigateFrom('/liste', ['/liste', 42])` ouvre `/liste/42`. Ensuite, `history.back()` mène à `/liste`, et le bouton retour du kit (`backTarget`) porte le titre de `/liste` et y mène. Aucune autre page que A puis `/liste/42` n'est rendue entre les deux. Preuve : scénario `retourApresCreation` de `tools/qa/page-transitions-browser.mjs`, Chromium (PR #21).
- [x] **CA-2** : en mouvement réduit, CA-1 reste vrai. Preuve : même scénario en mouvement réduit, Chromium (PR #21).
- [x] **CA-3** (consommateur, copro-ticket) : les 4 tests de `retour-apres-depot.spec.ts` passent avec `navigateFrom('/requests', ['/requests', id])` dans `send()`. Preuve : `retour-apres-depot.spec.ts` (4 parcours), `scripts/check.sh` vert (copro-ticket PR #19).
- [x] **CA-4** : un `canDeactivate` qui refuse laisse l'adresse, `history.state` et la pile du kit inchangés. Preuve : même scénario et `page-nav.spec.ts` (garde, `skipLocationChange`, navigation remplacée, échec après `ResolveEnd`), Chromium (PR #21).
- [x] **CA-5** : Preuve : même scénario (taille de l’historique, focus sur le `h1`), Chromium (PR #21).
  - en venant de `/liste`, la pile devient [liste, détail], sans doublon ;
  - en venant d'une autre page P, elle devient [P, liste, détail] ;
  - au retour sur la liste, le focus est sur son `h1`.

## 11. Tâches
- [x] **T1** (kit, branche `feat/page-nav-navigate-from`) : la méthode, son test unitaire et un scénario navigateur dans `tools/qa/page-transitions-browser.mjs` (CA-1, CA-2, CA-4, CA-5), plus le catalogue et la JSDoc.
- [x] **T2** (copro-ticket, branche `fix/retour-apres-creation`) : une ligne dans `send()` et la reprise du kit (CA-3).

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-02 | `architect` | conception | À REVOIR | Tout retenu : modification seulement après la réussite de la navigation (`ResolveEnd`, `NavigationEnd`) ; état du routeur conservé ; pas de doublon quand on vient de la liste ; titre repris de la pile, puis de la configuration statique ; `openedBy[previousUrl]` supprimé ; `replaceUrl` refusé ; limite `eager`. Pas d'ADR (périmètre de l'ADR 0011). |

**Écarts constatés à l'implémentation** (kit, 2026-12-02) :
- `extras.replaceUrl` est ignoré avec un avertissement en développement (la navigation a lieu), et non rejeté.
- Limites écrites dans le code : `urlUpdateStrategy: 'eager'` et `canceledNavigationResolution: 'computed'` non pris en charge ; titre statique trouvé seulement pour une route exacte à titre texte.
- Corrigé au passage : régression de J1e (suite `outils` rouge sur main, `ORIGIN_LINK_WAIT_MS` mis en liste blanche comme `BACK_WAIT_MS`).
- `qa-engineer` : GO ; `code-reviewer` : approuvé, tests d'annulation ajoutés à sa demande.

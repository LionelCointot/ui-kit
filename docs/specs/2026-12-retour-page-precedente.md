# Spec : naviguer en posant la page précédente (retour après création)

- **Statut** : En revue
- **Auteur** : session principale
- **Date** : 2026-12-02
- **ADR liés** : 0011 (mouvement)
- **Consommateur** : copro-ticket, branche `fix/retour-apres-creation` (test e2e `frontend/e2e/features/requests/retour-apres-depot.spec.ts`, déjà écrit et rouge)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-02) : « lorsqu'on crée une nouvelle demande, on arrive sur le ticket créé, mais lorsqu'on clique sur le retour, on revient sur nouvelle demande. Or, ça devrait nous ramener à la liste des tickets qu'on a sur CoproTicket. »
- **Besoin en trois phrases** :
  - Après l'envoi d'un formulaire de création, l'application ouvre l'objet créé. Le retour (bouton de la page ou du navigateur) doit mener à la liste de ces objets, pas au formulaire.
  - Le kit dérive la cible du retour de l'historique. Une application ne peut aujourd'hui y poser une autre page qu'avec deux navigations, ce qui affiche la liste une fraction de seconde, mesuré en mouvement réduit.
  - Le kit offre donc une navigation unique qui remplace l'entrée courante de l'historique par une page donnée, puis ouvre la cible.
- **Décisions** : 2026-12-02, utilisateur : correction par une petite API du kit plutôt que par deux navigations dans l'application.
- **Taille** : Tâche (une API, un consommateur).
- **Jalon** : correctif signalé par l'utilisateur pendant J1f-1, traité à part, sans toucher J1f-1.
- **Angles** : Architecture ouvert (nouvelle méthode publique de `LcPageNav`) ; Écran fermé (aucun rendu nouveau) ; Sécurité fermé.

## 2. Objectifs
- **O1** : `LcPageNav.navigateFrom(previousUrl, commands, extras?)` remplace l'entrée courante de l'historique (navigateur et pile du kit) par `previousUrl`, puis navigue vers `commands`, en une seule navigation du routeur. Le retour (bouton, geste, navigateur) mène alors à `previousUrl`, nommé par le titre de sa route.

## 3. Hors périmètre
- Aucun changement des transitions, du focus ni du libellé pour les navigations ordinaires.
- Pas de réécriture de plus d'une entrée d'historique.

## 5. Solution
- `navigateFrom` :
  - appelle `Location.replaceState(previousUrl)` ;
  - met à jour l'entrée courante de la pile du kit (adresse et titre résolu sur la configuration du routeur, comme `resolve()`) ;
  - puis appelle `router.navigate(commands, extras)`.
- La transition joue comme une navigation vers l'avant ordinaire, de la page quittée (le formulaire) vers la cible.
- Une `previousUrl` qui ne correspond à aucune route titrée donne un libellé vide, comme une entrée sans titre aujourd'hui.

## 10. Critères d'acceptation
- [ ] **CA-1** : depuis une page A, `navigateFrom('/liste', ['/liste', 42])` ouvre `/liste/42`. Ensuite, `history.back()` mène à `/liste`, et le bouton retour du kit (`backTarget`) porte le titre de `/liste` puis y mène. Aucune autre page que A puis `/liste/42` n'est rendue entre les deux.
- [ ] **CA-2** : en mouvement réduit, CA-1 reste vrai.
- [ ] **CA-3** (consommateur, copro-ticket) : les 4 tests de `retour-apres-depot.spec.ts` passent avec `navigateFrom('/requests', ['/requests', id])` dans `send()`.

## 11. Tâches
- [ ] **T1** (kit, branche `feat/page-nav-navigate-from`) : méthode, test unitaire et scénario navigateur dans `tools/qa/page-transitions-browser.mjs` (CA-1, CA-2), catalogue et JSDoc.
- [ ] **T2** (copro-ticket, branche `fix/retour-apres-creation`) : une ligne dans `send()`, reprise du kit (CA-3).

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|

**Écarts constatés à l'implémentation** : aucun pour l'instant.

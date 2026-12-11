# Spec : grille d'espacement (une seule échelle, trois rôles)

- **Statut** : Validée (utilisateur, 2026-12-09, réponse « Oui, lancer »)
- **Auteur** : session principale
- **Date** : 2026-12-09
- **ADR liés** : ADR 0001 (tokens à 3 couches)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Il faudrait egalement verifier ces regles dans ui lit syndeo, des chiffre predefnis par des variables avec les valeurs que tu vois et utiliser uniquement ces valeurs, tu as plusieurs capture en fonction des formulaire, conversation etc... il faudrait en faire une regle pour ui ux designer voir impeccable » (2026-12-09). Elle accompagne quatre captures d'un carrousel de conseils de mise en page, montrées par l'utilisateur :
  - « One scale » : 4, 8, 16, 24, 32, 48, avec 13 barré.
  - « Group with space » : 8 px entre éléments d'un groupe, 32 px entre sections.
  - « Three values » : tight 8, default 16, section 32, sur une conversation.
  - « Check on the grid » : les bords tombent sur la grille de 8 (224 % 8 = 0).
- **Besoin en trois phrases** : les écarts des écrans ne prennent que des valeurs prédéfinies, sur une grille de 8 px (4 px pour les petits écarts). Trois rôles nommés couvrent la plupart des cas : serré, normal, section. La règle est écrite là où le designer et impeccable la lisent, et un contrôle automatique la fait tenir.
- **Décisions prises pendant le cadrage** (2026-12-09, utilisateur, réponses aux questions posées) :
  - D1 : la règle s'applique dans le kit (option « Dans le kit ») : le kit ne garde que 4, 8, 16, 24, 32, 48, et 64 pour les très grands écarts de page ; 12, 20 et 40 disparaissent, chaque emploi passe au cran voisin au cas par cas. Le changement est visible partout ; copro-ticket et la maquette Syndeo sont corrigés dans la même passe (phase de développement, aucune rétrocompatibilité).
  - D2 : trois variables nommées dans le kit pour les trois usages : serré 8, normal 16, section 32.
  - D3 : la règle s'écrit dans `DESIGN.md` du kit et de Syndeo, avec un contrôle automatique qui échoue sur une valeur hors échelle. Aucun agent modifié.
- **Taille** : Fonctionnalité
- **Jalon** : effets et décor (même branche `feat/effets-et-decor`, même PR) `[proposition]` ; **laissé à un autre jalon** : hauteurs des contrôles hors grille (§ 12).
- **Angles ouverts** :
  - [x] Architecture : contrat public des tokens (suppression de `sys.space.3`, `.5`, `.10`, ajout de trois rôles).
  - [x] Écran : tous les composants changent d'écarts.
  - [ ] Sécurité et données : aucune donnée, aucune entrée utilisateur.

## 1. Contexte et problème
L'échelle actuelle (`ref.space`) compte 10 crans : 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Le cran 12 (`space-3`) est le plus employé : environ 175 fois dans les composants du kit, 94 fois dans la maquette Syndeo et 74 fois dans copro-ticket (comptés le 2026-12-09 par `grep` sur `var(--lc-sys-space-3)`). Avec autant de crans proches, deux écrans voisins prennent des écarts différents pour le même usage : c'est « gaps are random » des captures.

## 2. Objectifs
- Une seule échelle : 0, 4, 8, 16, 24, 32, 48, 64.
- Trois rôles nommés : `sys.space.tight` (8), `sys.space.default` (16), `sys.space.section` (32) `[proposition : noms]`.
- Aucun écart hors échelle dans le kit, la maquette Syndeo et copro-ticket, et un contrôle qui l'empêche de revenir.
- La règle écrite dans `DESIGN.md` du kit et de Syndeo.

## 3. Hors périmètre (non-objectifs)
- Hauteurs des contrôles (36, 44, 52 px) et cibles tactiles de 44 px : ce sont des tailles, pas des écarts (§ 12).
- Tailles de police, rayons, épaisseurs de trait.
- Points de rupture (360, 768, 1024, 1280 px).

## 4. Utilisateurs et cas d'usage
**Utilisateur principal** : l'intégrateur d'une application (Syndeo, copro-ticket), et le designer ou impeccable qui conçoit ses écrans.

| Acteur | Cas d'usage | Résultat attendu |
|---|---|---|
| Intégrateur | espacer deux champs d'un même groupe | `space-tight` (8) |
| Intégrateur | espacer deux groupes | `space-default` (16) |
| Intégrateur | espacer deux sections | `space-section` (32) |
| Intégrateur ou designer | écrire `12px` ou `var(--lc-sys-space-3)` | le contrôle échoue et dit quel cran prendre |

## 5. Solution proposée
### 5.1 Vue d'ensemble
- `ref.space` ne garde que 0, 1 (4), 2 (8), 4 (16), 6 (24), 8 (32), 12 (48), 16 (64). Les numéros restent « × 4 px » : `space-12` vaut 48. Les crans `3`, `5` et `10` sont supprimés, sans alias.
- `sys.space.tight`, `.default` et `.section` renvoient à `sys.space.2`, `.4` et `.8`. Un thème peut les régler, comme les autres jetons `sys`.
- Les composants emploient d'abord un rôle quand l'écart en est un (groupe, entre groupes, section), sinon un cran de l'échelle.

### 5.2 Passage des anciens crans
Règle de passage, appliquée au cas par cas et vérifiée sur capture :
- **12** (`space-3`) : passe à 8 pour un écart à l'intérieur d'un même groupe (icône et texte, éléments d'une rangée serrée) ; à 16 pour l'intérieur d'un contrôle ou d'une carte, ou entre groupes.
- **20** (`space-5`) : passe à 16 en général ; à 24 pour l'intérieur d'une grande carte.
- **40** (`space-10`) : passe à 32, ou à 48 pour une marge de page.
- **Valeurs en dur** dans `gap`, `padding`, `margin` et `inset` : elles passent sur l'échelle, sauf 0 et 1 px (filets).

### 5.3 Interfaces
- Jetons publics : suppression de `--lc-sys-space-3`, `-5`, `-10` ; ajout de `--lc-sys-space-tight`, `-default`, `-section`.
- Contrôle :
  - pour le kit, un test statique `tools/qa/espacements.static.test.mjs` ;
  - pour les applications, une commande réutilisable fournie par le paquet de tokens, par exemple `lc-tokens spacing <dossier>` `[proposition]`. Elle refuse `--lc-sys-space-<n>` hors échelle et les longueurs en dur dans les propriétés d'écart, en dehors de 0 et 1 px.
- `lc-tokens check` refuse un thème qui règle un cran d'espacement hors de la grille de 4 px.

### 5.4 Interface utilisateur
Pas de nouvel écran ; tous les composants changent d'écarts. Captures avant et après des stories principales (formulaire, fil de messages, tableau, carte, coque) à 390 et 1280 px, regardées avant le commit.

## 6. Cas limites
- Un écart calculé, comme `calc()` avec une zone de sécurité (`env(safe-area-inset-*)`) ou une hauteur mesurée, reste permis si ses termes fixes sont sur l'échelle.
- Un décalage d'un demi-trait pour aligner un filet (1 px, 0,5 px) n'est pas un écart.
- Un thème qui règle `sys.space.*` hors de la grille de 4 px est refusé par `lc-tokens check`.

## 7. Sécurité, performance, observabilité
Sans objet (styles seulement).

## 8. Alternatives envisagées
| Option | Avantages | Inconvénients | Retenue ? |
|---|---|---|---|
| Règle dans le kit | tenue partout, composants compris | changement visible partout | oui (D1) |
| Syndeo seulement | rien à changer dans le kit | les composants gardent leurs 12 px | non |
| Le thème décide de rôles partout | le plus souple | environ 900 emplois à reprendre | non |

## 9. Plan de test
- Unitaires : tests tokens (échelle émise, rôles, refus d'un thème hors grille), test de la commande de contrôle sur des fichiers d'exemple.
- Acceptation : test statique sur tout `packages/angular` ; contrôle lancé sur la maquette Syndeo et copro-ticket.
- Bout en bout : suites navigateur rapides existantes (aucune ne doit casser) ; captures avant et après.

## 10. Critères d'acceptation
- [x] CA-1 : `ref.space` et `sys.space` n'émettent que 0, 4, 8, 16, 24, 32, 48, 64 px ; `--lc-sys-space-3`, `-5` et `-10` n'existent plus.
- [x] CA-2 : `--lc-sys-space-tight`, `-default` et `-section` valent 8, 16 et 32 px dans le thème par défaut. Un thème qui les règle change leur valeur.
- [x] CA-3 : aucun fichier de `packages/angular` n'emploie un cran supprimé ni une longueur en dur hors échelle dans `gap`, `row-gap`, `column-gap`, `padding*`, `margin*` et `inset*` (test statique).
- [x] CA-4 : la commande de contrôle (`lc-tokens spacing <dossier>`) sort en erreur sur un fichier qui contient `var(--lc-sys-space-3)` ou `gap: 12px` (`packages/tokens/lib/spacing.test.mjs`). Elle sort sans erreur sur la maquette Syndeo et sur copro-ticket, une fois corrigés. Prouvé le 2026-12-10 : « Grille d'espacement respectée » sur `syndeo/maquette/src` (149 fichiers, commit 447f86b), `copro-ticket/frontend/src` (180) et `frontend/projects` (43, branche `chore/grille-espacement`, 5346800).
- [x] CA-5 : `lc-tokens check` refuse un thème dont un `sys.space.*` n'est pas multiple de 4 px.
- [x] CA-6 : `DESIGN.md` du kit et de Syndeo écrivent la règle (échelle, trois rôles, passage des anciens crans, commande de contrôle) ; le tableau des espacements de Syndeo n'emploie plus que l'échelle.
- [ ] CA-7 : build, tests unitaires, tests tokens, tests statiques et suites navigateur rapides au vert ; captures avant et après regardées.

## 11. Découpage en tâches
- [x] T1 : tokens (échelle, rôles, refus dans `lc-tokens check`), commande de contrôle, test statique (M, CA-1, CA-2, CA-4, CA-5).
- [x] T2 : composants du kit passés sur l'échelle et les rôles, au cas par cas, avec captures (L, CA-3, CA-7).
- [x] T3 : `DESIGN.md` du kit (S, CA-6).
- [x] T4 : maquette Syndeo : écarts, tableau de `DESIGN.md`, contrôle lancé (M, CA-4, CA-6). Fait le 2026-12-10 (447f86b) : 116 écarts à 0, script `npm run espacements`, `.reply` passé en bloc pour que sa marge s'applique.
- [x] T5 : copro-ticket : écarts et contrôle lancé (M, CA-4). Fait le 2026-12-10, branche `chore/grille-espacement` : 111 écarts à 0 (application et administration), étape `spacing:check` dans `scripts/check.sh`, règle n° 17 de `DESIGN.md`.

## 12. Risques et questions ouvertes
- **Choix par défaut à confirmer** : les noms des rôles (`tight`, `default`, `section`) ; le nom de la commande de contrôle.
- **Question ouverte** : les hauteurs de contrôle (36, 44, 52 px) et les cibles de 44 px ne tombent pas sur la grille de 8 (capture « Check on the grid »). 44 px vient du minimum tactile. On les laisse hors de cette spec, la question sera posée à l'utilisateur à part.
- **Risque** : densité changée partout (12 → 8 ou 16). Les captures avant et après servent à le juger.

## 13. Relectures et écarts
| Date | Relecteur | Phase | Statut | Retenu / écarté |
|---|---|---|---|---|
| 2026-12-11 | `qa-engineer` | fin de lot (`c044e46`) | GO avec réserves | Build, unit (3308), tokens (420), statiques (178), suites navigateur rapides du lot au vert ; `lc-tokens spacing packages/angular` : « Grille d'espacement respectée » (431 fichiers). |
| 2026-12-11 | `code-reviewer` | fin de lot | APPROUVÉ | Retenu : deux commentaires qui citaient `space-3` corrigés (`table.component.ts`, `data-table.component.css`). Laissé : `40px` sans commentaire « taille, pas un écart » dans `stepper`, `empty-state`, `error-state`. |

**Écarts constatés** :
- CA-7 : non coché. La partie tests est tenue (ligne `qa-engineer` ci-dessus) ; les captures « avant » de T2 n'ont pas été revues à la fin du lot, seules les captures « après » de la maquette Syndeo (téléphone et grand écran, 2026-12-11) l'ont été.
- a599740 : les tailles (hauteurs, largeurs, hors écarts) gardent leurs valeurs d'origine, parfois hors grille ; la grille ne porte que les écarts (`gap`, `padding*`, `margin*`, `inset*`).

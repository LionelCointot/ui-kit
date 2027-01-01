# Spec : le sens des pages vient du geste, et leur contenu arrive en cascade

- **Statut** : réalisée sur `claude/mouvement` (2027-01-01), puis remplacée par `2027-01-mouvement-des-pages.md`, qui reprend le même sujet et le reste de l'audit ; le code livré est le sien. Gardée pour ses raisons et ses relectures
- **Amende** : `2026-12-mouvement-v2.md` (§5.4.3, sens calculé par le niveau d'adresse), `2026-12-cadre-telephone.md` (CT-CA-3), ADR 0011 inchangé

## 0. Fiche de cadrage
- **Demandes, dans les mots de l'utilisateur** (transmises par la conversation principale, 2027-01-01) :
  - « lorsqu'on va sur une copropriété, puis qu'on clique sur ses demandes, il y a une animation comme si on revenait en arrière »
  - « je remarque qu'il n'y a plus les belles animations d'arrivée, je sais plus comment on appelle ça, mais les tuiles arrivent 125 ms de décalage, etc. »
- **Causes** : le sens était déduit de la profondeur des adresses ; `pageEntry="once"` (proposé dans `f921b16f`, jamais validé, employé par l'application) coupait les cascades après la première page.
- **Décidé par la conversation principale** : un lien ou un bouton du contenu avance, toujours ; un retour recule, et lui seul ; menu et onglets changent de rubrique ; le retour mène à la page quittée ; la cascade rejoue à chaque arrivée, aux valeurs d'avant ; l'option « une fois » reste. **Proposé, à confirmer par l'utilisateur** : au retour, rien ne rejoue.
- **Taille** : fonctionnalité. **Angles** : architecture (contrat de `LcPageDirection`), écran (mouvement). Sécurité : fermé.

## 1. Règles
| Ce qu'on fait | Sens (`LcPageNav.direction`) | Mouvement | Contenu |
|---|---|---|---|
| Lien, bouton du contenu, « suivant » du navigateur | `forward` | la page s'empile | cascade |
| Retour : bouton du cadre, `[lcPageBack]` de `lc-page`, `LcPageNav.back()`, navigateur, glissement | `back` | la page se dépile (ou refait à l'envers le mouvement de côté qui y avait mené) | déjà là, avec son défilement |
| Entrée du menu, onglet (`lc-nav-list`, barre du bas, `role="tablist"`) | `side` | de côté selon l'ordre du menu ; fondu au téléphone ou si l'ordre est inconnu | cascade |

- **Retour montré** (`LcPageNav.canReturn`, téléphone) : sous-page, comme avant ; et, nouveau, rubrique ouverte par un lien du contenu d'une autre rubrique ; un filtre dans l'adresse (`?query`) n'y change rien. Une rubrique ouverte par le menu, ou après une connexion, n'en a pas.
- **Où il mène** : à la page quittée si elle est la page parente ou dans une autre rubrique ; sinon à la page parente, comme avant.
- **Cascade** : elle attend `page.cascade-delay` (250 ms : la page a fait environ 90 % du chemin), ou le fondu de 190 ms au téléphone. Une carte qui devient sa page : pareil. Les pas ne changent pas : cartes 60 ms (`sys.motion.stagger-cards`), lignes 40 ms, indicateurs 70 ms (`reveal.tilt-pace`) ; au-delà du neuvième, les éléments partent ensemble.
- **Au retour** : cartes, titre, jauges, compteurs et graphiques sont là d'emblée. Ce qu'une réponse apporte ensuite entre en fondu de 200 ms (un graphique, sans animation), jusqu'au premier clic dans la page. Le défilement est remis dès que la page est assez haute, jusqu'à 3 s ou jusqu'au premier geste ; il faut `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })`.

## 2. Critères
- [x] CA-1 : un lien ou un bouton du contenu avance, quelles que soient les adresses ; cas de la copropriété et son inverse.
- [x] CA-2 : un retour recule, et aucun enchaînement de liens et de menus ne recule.
- [x] CA-3 : le menu et les onglets passent de côté, dans l'ordre du menu ; en revenir le refait à l'envers.
- [x] CA-4 : une navigation après un retour coupe l'avance.
- [x] CA-5 : le retour mène à la page quittée et la nomme ; pas de retour vers une page hors du menu.
- [x] CA-6 : à chaque arrivée, les cartes entrent une à une, au pas du jeton.
- [x] CA-7 : la première part quand il reste au plus 15 % du chemin à la page ou à la carte qui grandit.
- [x] CA-8 : ce qu'une réponse apporte entre seul, les cartes déjà là ne rejouent pas.
- [x] CA-9 : au retour, rien ne rejoue et la page retrouve son défilement, même si son contenu arrive après.
- [x] CA-10 : un toucher pendant la cascade agit tout de suite ; en mouvement réduit, rien ne se déplace.
- [x] CA-11 : la page qui part garde son titre et ses jauges ; dépilée, elle n'est pas transparente.

Preuves : `page-nav.direction.acceptance.spec.ts`, `page-nav.acceptance.spec.ts`, `page-transitions.spec.ts` ; dans le navigateur, `tools/qa/page-transitions-browser.mjs`, scénarios `sens`, `sensDuGeste`, `arrivee`.

## 3. Écarts et suites
- **Contrat cassé** : `LcPageDirection` perd `same` et gagne `side` ; `LcPageChange` gagne `lateral`.
- **Un simple lien vers la page des cartes ne joue plus l'inverse** (« une carte devient sa page ») : c'est un lien, il avance. Pour revenir dans la carte : « ‹ », `LcPageNav.back()` ou `[lcPageBack]`.
- **Défauts trouvés en route** (CA-11) : la page qui part rejouait l'entrée de son titre et de ses jauges, donc les perdait ; au retour, elle était transparente et les deux textes se superposaient.
- **Juste après un rechargement**, le kit ne connaît pas l'historique d'avant : « précédent » et « suivant » du navigateur reculent tous les deux.
- **Non vérifié** : Safari, vrai téléphone (fluidité), droite à gauche.

## 4. Relectures
- 2027-01-01, `code-reviewer` (agent neuf) : CHANGEMENTS REQUIS. Un bloquant (un filtre dans l'adresse, ou un formulaire enregistré, montrait un retour de trop), trois recommandés (défilement d'un retour par un lien, clic du menu resté en mémoire, flèches d'une liste d'onglets), deux mineurs, et un défaut ancien (« suivant » reculait quand la même page était deux fois dans l'historique). Tous corrigés, avec leurs essais.

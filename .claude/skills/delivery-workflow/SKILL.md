---
name: delivery-workflow
description: Workflow de livraison orchestré par la session principale avec huit rôles (cadreur, architect, ui-ux-designer, security-reviewer, backend-developer, frontend-developer, qa-engineer, code-reviewer), appelés selon un tri de départ, du cadrage à la PR. À utiliser dès qu'une tâche modifie le repo (feature, correctif, refactoring, évolution d'API ou d'écran), quand l'utilisateur dit "implémente", "corrige", "livre", "développe", "fais la tâche Tn de la spec", ou demande qui fait quoi entre les rôles.
---

# Delivery Workflow

## Principes
- **Un seul document par fonctionnalité : la spec** (`docs/specs/`). Chaque spécialiste l'enrichit sous son angle avant le code, puis vérifie le résultat sous le même angle.
- **La session principale est l'auteur et l'orchestrateur** : elle cadre avec l'utilisateur, écrit la spec, découpe, délègue, intègre les rendus et tient les portes. Elle ne code pas elle-même, sauf retouche d'une ligne. Elle seule parle à l'utilisateur : toute question d'un rôle remonte par son rendu.
- **Un rôle (agent) apporte un regard indépendant ; un skill apporte un savoir-faire.** On crée un rôle quand il faut quelqu'un qui n'a pas participé à ce qu'il juge. Le savoir commun vit dans les skills.
- **Ce qui se vérifie par une commande ne se confie pas à une consigne** : `scripts/check.sh`, l'intégration continue et `CONSTRAINTS.md` portent la barre de qualité.
- **Vérification entièrement automatique** (décision de l'utilisateur du 2026-11-29 : « je veux aucun test manuel à part pour vérifier pendant le développement »). Chaque critère `CA-n` est prouvé par un test qui tourne dans le contrôle complet (`scripts/check.sh` ou équivalent). Aucun critère manuel, aucun avis d'agent ni essai sur appareil ne vaut preuve. Ce qui ne s'automatise pas (compréhension d'un écran, iPhone réel) se regarde **pendant le développement**, sur captures ou maquettes montrées à l'utilisateur, et n'est pas un critère. Une mesure ponctuelle d'un agent (script jetable, vidéo, capture) devient un test ou est abandonnée.
- **Ce qu'on teste** (décision de l'utilisateur du 2026-11-29 : « on teste trop finement […] il faut tester les API, le fonctionnement, la navigation, les droits, mais tester les px ça sert à rien ») : contrats d'API, règles et calculs, parcours et navigation, droits et cloisonnement, données. Pas de mesures au pixel, de valeurs de style, de durées ou de courbes d'animation : un composant de bibliothèque les prouve lui-même une fois, l'application vérifie seulement qu'elle l'utilise.
- **Quand lancer le contrôle complet** (décision de l'utilisateur du 2026-12-03 : « En fonction du sujet mais mais normalement on lance les tests complet uniquement a la fin de l'esemble des modification globaux  ca simplifie », puis « Cnest olutot une regle general des projets ») : pendant les modifications, on ne lance que les tests ciblés de ce qui change ; le contrôle complet (`scripts/check.sh`, `npm run qa` ou équivalent) et le verdict de `qa-engineer` se lancent une seule fois, à la fin de l'ensemble des modifications. Précision du 2026-12-03 (« un test de UI Kit, c'est lorsqu'on fait une refonte complète, pas à chaque composant […] il faudrait faire un test global uniquement tous les gros jalons », gros jalon = fin d'un lot ; puis « c'est le test unitaire qui prend plus de 15 minutes, pas les petits tests unitaires du composant qui sont quasi instantanés ») : une petite évolution (un composant, une retouche, une étape d'un lot) lance toujours les tests rapides des composants qu'elle touche, plus les suites déjà en échec ; la suite longue (contrôle complet, plus de 15 minutes) se lance à la fin du lot, une fois pour toutes ses évolutions. Puis (« C'est surtout lorsqu'on met dans main qu'on fait le test global, une revue, etc. Mais lorsqu'on fait plein de petites évolutions, on peut rester sur la même branche, l'une derrière l'autre, pour bien différencier les commits. Et à la toute fin, on met dans main avec toute la procédure lourde. ») : les évolutions d'un lot se suivent sur **une seule branche**, un commit chacune, avec seulement leurs tests rapides ; la procédure lourde (suite longue, verdict de `qa-engineer`, relecture de `code-reviewer`, contrôle de `cadreur`, PR) se fait **une fois, au passage sur main**. Précision (« c'est surtout la validation. On peut demander aux architectes, etc. Mais c'est vraiment la validation. On perd un temps fou […] on teste tout le système alors qu'on a modifié quelques petits trucs ») : ce qui ne se fait qu'au passage sur main, c'est la validation (suite longue, verdict de `qa-engineer`) ; les relectures de conception et de code restent appelées à chaque évolution quand le sujet le demande. Le niveau de contrôle se choisit selon le sujet. Une retouche demandée par l'utilisateur après un essai est un correctif (développeur, puis relecture), pas un nouveau tour de fonctionnalité.
- **Contrôles statiques rapides à chaque évolution** (leçon du lot « textes longs » du kit, 2026-12-12 : la suite complète, lancée en fin de lot, a trouvé trois défauts qu'un contrôle de moins d'une minute aurait vus le jour même) : en plus des tests rapides des composants touchés, chaque évolution lance les contrôles du dépôt qui n'ouvrent pas de navigateur et durent moins d'une minute (valeurs hors échelle, durées en dur, imports interdits ; dans le kit : suites `statique` et `outils`). Un contrôle plus long lié à ce qu'on touche (exemples de code des stories, par exemple) tourne dès que ce qu'il couvre change. `CLAUDE.md` nomme ces contrôles.
- **Seuils de performance** (même leçon : quatre décisions demandées une à une à l'utilisateur, pour un seuil écrit sans mesure et des mesures bruitées) :
  1. avant d'écrire un seuil, mesurer le plancher : ce que coûte la technique seule, sans notre code ;
  2. écrire le seuil en temps ressenti par l'utilisateur (« au plus 0,3 s de plus sur 2000 lignes ») ; un rapport à une référence ne vient qu'en complément ;
  3. tout contrôle de temps se juge d'office sur la médiane de 3 lancements, banc lancé seul sur la machine ;
  4. si un seuil ne tient pas, une seule question à l'utilisateur pour tous les contrôles de même nature, avec les chiffres de chaque lancement.
- **Où vit chaque chose** (décision de l'utilisateur du 2026-11-29 : « on fait la doc, puis le développement, ensuite la validation ») :
  1. la documentation (spec validée, maquettes, décisions, ADR, plan) va **directement sur main**, sans branche ni PR ;
  2. le développement se fait sur une branche partie de main, qui ne contient que le code et les tests du jalon ; les évolutions du lot s'y suivent, un commit chacune ;
  3. la validation (contrôle complet, relectures) se fait sur cette branche, une fois, avant le passage sur main ;
  4. la branche est fusionnée sur main une fois verte, puis supprimée ;
  5. en fin de jalon, les critères cochés, les écarts et le plan vont directement sur main.
- **Le travail mécanique passe par un script relu**, pas par un agent (déplacement de fichiers, renommage en masse).

## Rôles (`.claude/agents/`)

| Rôle | Fait | Ne fait pas |
|---|---|---|
| `cadreur` | gardien du besoin : compare la fiche de cadrage, puis la spec, puis le résultat à la demande mot pour mot | parler à l'utilisateur, rédiger, coder |
| `architect` | relit la conception puis le code : frontières, interfaces, données, extensibilité, simplicité | écrire la spec à la place de son auteur, coder |
| `ui-ux-designer` | triage UI, exploration (2 ou 3 directions), brief (`impeccable`), conformité des écrans | code métier, trancher entre les directions |
| `security-reviewer` | données, droits, cas d'abus : critères testables avant le code, revue du diff après | corriger le code, accepter un risque |
| `backend-developer` | code serveur (domaine, persistance, API, migrations) et **ses tests unitaires**, une tâche par appel | toucher au code navigateur, toucher aux tests d'acceptation, valider sa livraison |
| `frontend-developer` | code navigateur (écrans, composants, client d'API) et **ses tests unitaires**, une tâche par appel | toucher au code serveur, toucher aux tests d'acceptation, valider sa livraison |
| `qa-engineer` | plan de test, **tests d'acceptation (`CA-n`) et de bout en bout**, preuve de chaque critère, verdict GO / NO-GO | code de production, juger la qualité du code |
| `code-reviewer` | relecteur au regard neuf : juge le code livré — lisibilité, simplicité (contrôle de `ponytail`), conventions, périmètre, tests du développeur | prouver le comportement, corriger le code |

Modèle : **sonnet** par défaut ; **haiku** pour la recherche dans le code (agent intégré `Explore`) et le triage UI ; **opus** seulement sur accord de l'utilisateur, après un échec en sonnet sur une conception ou un bug difficile. Remonter d'un cran après un échec plutôt que relancer à l'identique.

## Jalons et périmètre (session principale, toujours)
Décision de l'utilisateur du 2026-11-29 (« mieux m'organiser sur la planification, les jalons et surtout ne pas se disperser ») :
- **Un seul jalon ouvert à la fois.** Les jalons, leur ordre et leur contenu sont dans le plan du projet (`docs/plan-global.md` ou équivalent). Toute demande y est rattachée au tri (phase 0) ; ce qui n'est pas dans le jalon ouvert attend.
- **Un défaut ou une idée trouvés en route** s'écrivent dans le plan (ou le fichier « reste à faire » du dépôt, nommé dans `CLAUDE.md`), sous un jalon, et ne se lancent pas. Les « non vérifié » d'un lot (navigateur, appareil réel, lecteur d'écran) y vont aussi, une fois, avec ce qui permettrait de les lever : une section « risques » de spec ne suffit pas, personne ne la relit. Exception : il bloque le jalon ouvert ; la session principale le dit alors à l'utilisateur avant de lancer quoi que ce soit.
- **Une tâche par agent, courte** (environ 30 minutes) : pas de « tout corriger puis deux passages complets » dans un même appel ; découper.
- **Un seul passage complet des tests à la fois** sur la machine (contrôle complet, suite navigateur, bout en bout). Les agents qui lancent de gros tests ne tournent pas en parallèle : la charge fausse les mesures et crée de faux échecs.
- **Point d'étape à la fin de chaque jalon**, en quelques lignes : ce qui est livré, ce qui a été reporté et où. Le plan est mis à jour dans la même passe.

## Phase 0 : tri (session principale, toujours)
Deux décisions, écrites dans la fiche de cadrage de la spec ou annoncées à l'utilisateur.

**La taille**

| Palier | Quand | Rôles appelés |
|---|---|---|
| Correctif | changement local et évident, aucun nouveau comportement visible, ni contrat d'API, ni données, ni architecture | le développeur du côté concerné, `backend-developer` ou `frontend-developer` (test qui échoue, puis correctif) → `code-reviewer` |
| Tâche | une tâche `Tn` d'une spec déjà validée | phases 3 et 4 |
| Fonctionnalité | besoin nouveau ou évolution non triviale | phases 1 à 5 |

Un changement de texte affiché ou d'ordre des informations n'est pas un correctif : il ouvre l'angle « écran ».

**Les angles** (un angle ouvert appelle son rôle en phase 2 puis en phase 4)

| Angle | S'ouvre quand | Rôle |
|---|---|---|
| Architecture | nouveau module, nouvelle dépendance ou interface, changement du modèle de données ou d'un contrat d'API, décision structurante | `architect` |
| Écran | la tâche change ce que l'utilisateur voit ou manipule (définition dans `frontend-guidelines`) | `ui-ux-designer` |
| Sécurité et données | entrée utilisateur, authentification, droits, fichiers, données personnelles, secrets, service extérieur, stockage | `security-reviewer` |

Dans le doute, l'angle est ouvert. Un angle fermé se justifie en une ligne dans la spec.

## Phases et portes

| # | Phase | Qui | Porte de sortie |
|---|---|---|---|
| 1 | Cadrage | session principale avec l'utilisateur, puis `cadreur` (mode cadrage) | fiche de cadrage confirmée par l'utilisateur ; s'il y a un écran : utilisateur principal confirmé dans `PRODUCT.md` |
| 2 | Conception | session principale (skill `spec-writer`, `adr`) ; relectures en parallèle du brouillon : `architect`, `security-reviewer`, `qa-engineer` (plan de test), `cadreur` (mode spec) ; écran : `ui-ux-designer` | constats intégrés ou tranchés ; **spec validée par l'utilisateur**, ADR acceptés |
| 3 | Réalisation | `qa-engineer` (tests d'acceptation de la tâche) et le développeur du côté concerné, `backend-developer` ou `frontend-developer` (code et tests unitaires), une tâche par appel, un commit par évolution, une branche pour le lot | `FAIT` avec la sortie des tests ciblés (contrôle complet en fin de lot) ; tests d'acceptation de la tâche écrits |
| 4 | Vérification | en parallèle sur le diff : `qa-engineer` (vérification), `code-reviewer`, et les rôles des angles ouverts | `GO` de la QA, `APPROUVÉ` du relecteur, aucun bloquant des angles ; écran : `CONFORME`, et l'utilisateur juge la compréhension sur les captures que la session principale lui montre |
| 5 | Livraison | `cadreur` (mode livraison, une fois par fonctionnalité), `code-reviewer` (audit de simplification, une fois par fonctionnalité), puis session principale | critères `CA-n` cochés dans la spec avec leur preuve, écarts écrits ; liste de ce que la fonctionnalité a rendu inutile, une preuve par recommandation (skill `simplification-audit`), soumise à l'utilisateur ; PR décrite (`pr-description`) ; commit et push selon l'accord de l'utilisateur |

### Phase 1 : cadrage
- Avant tout : à quel jalon la demande appartient-elle ? Hors du jalon ouvert, elle s'écrit dans le plan et le cadrage s'arrête là, sauf décision contraire de l'utilisateur.
- Besoin flou : **des questions par tours** (skill `grilling` : à chaque tour, toutes les questions qu'on peut déjà trancher, numérotées, chacune avec sa recommandation), fermées quand c'est possible, jusqu'à pouvoir écrire le besoin en trois phrases. Puis deux ou trois approches avec leurs compromis et une recommandation ; l'utilisateur choisit.
- La fiche de cadrage (section 0 de la spec) garde **les mots de l'utilisateur**, les objectifs, les non-objectifs, les décisions prises, la taille et les angles.
- `cadreur` reçoit ces mots tels quels. Ses questions sont posées à l'utilisateur avant de concevoir.

### Phase 2 : conception
- Nouvel écran, nouveau parcours ou refonte : exploration d'abord (voir « Écrans »), **direction choisie par l'utilisateur** avant d'écrire la spec.
- La session principale écrit le brouillon complet, puis lance les relecteurs **dans le même message** : ils sont indépendants. Chacun reçoit le brouillon et rend des constats et le texte à ajouter à sa section.
- **Qui relit** (règle de l'utilisateur, 2026-12-12) : un relecteur est toujours un agent neuf (nouvel appel, sans le contexte de l'écriture), jamais celui qui a écrit. Chaque partie est relue par au moins un rôle autre que celui qui l'a écrite ; un agent neuf du même rôle s'y ajoute pour garder l'angle. Après la discussion, chaque correction est faite par un agent, puis vérifiée par un autre que lui.
- **Discussion des constats, comme dans une équipe** (règle de l'utilisateur, 2026-12-12). Aucun constat n'est appliqué ni écarté sur le seul avis de son auteur ou de la session principale :
  1. La session principale transmet à chaque relecteur les constats des autres (`SendMessage`, pour qu'il garde son contexte). Chacun juge chaque constat : pertinent, pas pertinent (avec sa raison), ou à reprendre autrement (compromis proposé). Si la session principale n'est pas d'accord avec un constat, elle le dit dans la discussion, comme les autres.
  2. Un constat jugé pertinent par tous, ou un compromis accepté par tous, est appliqué. Deux tours au plus.
  3. Seul un **désaccord profond** qui reste après ces tours (sur le besoin, la sécurité, une règle d'architecture, un coût important) devient une question pour l'utilisateur, avec la position de chacun et la recommandation de la session principale. Jamais de décision silencieuse.
- La section « Relectures et écarts » de la spec garde la trace : qui a relu, son statut, ce qui a été retenu, le compromis trouvé, ce qui a été écarté et pourquoi, la question posée à l'utilisateur s'il y en a une.

### Phase 3 : réalisation
- Dès la spec validée, `qa-engineer` écrit les tests d'acceptation de la tâche à partir de la spec seule ; ils échouent tant que le code n'existe pas. En parallèle du développeur quand les deux ne touchent pas les mêmes fichiers.
- `backend-developer` ou `frontend-developer` reçoit une tâche, selon le côté touché, écrit le code et ses tests unitaires, et rend la sortie des tests ciblés (le contrôle complet en fin de lot).

### Phase 4 : vérification
- Tous les rôles concernés partent **dans le même message**, sur le même diff. La session principale fusionne : un seul bloquant suffit au NO-GO.
- Les constats passent par la même discussion qu'en conception (phase 2), le développeur du côté concerné y prenant part : un bloquant accepté par tous renvoie au développeur ; seul un désaccord profond remonte à l'utilisateur.
- La relecture du code produit est toujours faite par un regard neuf : `code-reviewer` relit un diff qu'il n'a pas écrit, `cadreur` compare le résultat à la spec. Personne ne relit sa propre production, et un développeur ne déclare pas sa livraison revue. La règle « Qui relit » de la phase 2 vaut aussi ici.
- Une étape n'est jamais sautée parce que la précédente est verte : la liste des rôles vient du tri, pas de l'humeur du moment.
- Lot en plusieurs passes : à la fin de chaque passe, `cadreur` compare aussi ce qu'elle a livré à la spec (mode livraison, court), pour trouver un oubli tant qu'il coûte peu ; le contrôle de fin de lot reste dû.

## Qui écrit quels tests

| Niveau | Auteur | Source | Règle |
|---|---|---|---|
| Unitaire (fonction, classe, composant isolé) | `backend-developer` / `frontend-developer` | le code qu'ils écrivent | toute logique nouvelle non triviale ; bug : le test qui échoue d'abord |
| Acceptation (`CA-n`, au niveau API, service ou composant) | `qa-engineer` | la spec seule | écrit avant ou pendant le code ; porte l'identifiant du critère |
| Bout en bout (parcours) | `qa-engineer` | la spec et le brief | parcours critiques seulement |
| Architecture (frontières, imports interdits) | `qa-engineer`, sur proposition de `architect` | ADR et règles de `CLAUDE.md` | échoue si une frontière est franchie |

Le développeur ne modifie jamais un test d'acceptation ou de bout en bout. Personne ne désactive ni n'assouplit un test.

## Contrat de passage de relais
**Entrée (fiche de tâche, ≤ 15 lignes)** : objectif ; mode du rôle ; spec et critères visés (`CA-n`) ; périmètre (fichiers et dossiers, hors périmètre) ; contraintes (ADR, conventions) ; rendu attendu ; pour `cadreur`, la demande de l'utilisateur mot pour mot. Le sous-agent part de zéro : pas d'historique de conversation.

Recopier dans chaque fiche d'un rôle qui écrit dans le dépôt : « Jamais `--amend`, `rebase`, `reset --hard` ni push ; les fichiers d'interface (`.css`, `.scss`, `.html`, composants, stories) se modifient avec Edit ou Write seulement. » Le hook `guard-bash.py` refuse aussi ces commandes ; il ne voit pas tout (une écriture par un script Python sur un chemin calculé lui échappe).

Recopier dans chaque fiche d'un rôle qui explore du code : « Si `graphify-out/graph.json` existe, lance `graphify query "<question>"` avant tout grep ou lecture de fichier ; ne lis ensuite que les lignes localisées. Sans graphe, grep et lecture directe. »

**Sortie (tout rôle)** : une ligne de statut, le détail défini dans l'agent, puis **Questions pour l'utilisateur** (ou « aucune »). Une preuve est une sortie réelle de commande, jamais « les tests passent ».

## Écrans : exploration et compréhension
- **Pourquoi** : un écran exact peut rester incompréhensible. Sans utilisateur confirmé et sans alternative, le designer conçoit pour un expert.
- **Exploration** : obligatoire pour un nouvel écran, un nouveau parcours ou une refonte ; inutile pour une retouche. Les directions diffèrent par leur structure. Maquettes HTML dans `docs/design/explorations/<AAAA-MM>-<slug>/` ; la session principale les montre à l'utilisateur et attend son choix.
- **Cadre visuel** : si le projet a le skill `ui-kit`, le designer et le développeur partent du catalogue du kit ; un composant générique manquant se demande au kit.
- **Fiches d'éléments** : avant de concevoir un écran, le designer lit les fiches des éléments en jeu (projet, puis skill `common-ui-rules`, puis kit) ; un choix de l'utilisateur n'est jamais remplacé par un rôle, il ne change que par son nouveau choix sur des rendus A et B (D734).
- **Compréhension** : c'est l'utilisateur qui juge si l'écran se comprend, sur les maquettes, Storybook ou captures (360 et 1280 px, une par étape) que la session principale lui montre. Ses remarques reviennent au brief (avant le code) ou au développeur (après).

## Boucles de retour
- **NO-GO, `CHANGEMENTS REQUIS`, non-conformité ou risque bloquant** → le développeur du côté concerné, `backend-developer` ou `frontend-developer`, reçoit les constats numérotés **tels quels**, ne corrige que ceux-là → les rôles qui avaient un bloquant revérifient. Après 3 allers-retours : arrêt et escalade à l'utilisateur.
- **Écart de spec** découvert par un rôle (`BLOQUÉ`) → la session principale amende la spec avec l'utilisateur.
- **`cadreur` rend `ÉCARTS`** → retour à la phase concernée ; un ajout non demandé se retire ou se fait valider par l'utilisateur.

## Contrôles de la session principale (légers)
- `git diff --stat` : seuls les fichiers du périmètre ont changé ; aucun test d'acceptation dans le rendu du développeur, aucun fichier de production dans celui de la QA.
- Les preuves citées correspondent au commit courant ; en cas de doute, relancer une seule commande, pas toute la QA.
- À la livraison : critères `CA-n` cochés dans la spec, section « Relectures et écarts » à jour, `CLAUDE.md` et le plan du projet mis à jour si les commandes ou l'avancement ont changé.

## Skills de méthode
- `systematic-debugging` : bug dont la cause n'est pas évidente (`backend-developer`, `frontend-developer`, `qa-engineer`).
- `verification-before-completion` : avant tout `FAIT`, `GO` ou annonce à l'utilisateur, la commande qui le prouve a été relancée et sa sortie lue.

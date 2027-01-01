# ui-kit

> Fichier lu à chaque session. Gardez-le court (< 100 lignes).

## Contexte
Bibliothèque de composants Angular et de design tokens, **générique**, réutilisée par tous les projets front (premier consommateur : le simulateur immobilier). Aucune logique ni aucun vocabulaire métier.

## Stack
- Langage / runtime : TypeScript (strict), Node.js ≥ 24.15 (Angular CLI 22 refuse les versions antérieures)
- Framework(s) : Angular 22 (standalone, signaux, zoneless), Angular CDK 22 ; Style Dictionary 5 (tokens DTCG) ; Apache ECharts 6 (point d'entrée `charts`, dépendance optionnelle) ; AG Grid Community 36 (`data-grid`, phase 5, optionnelle)
- Outillage : Storybook 10, Vitest, Playwright, ng-packagr, workspaces npm
- Base de données : aucune
- Déploiement : aucun pour l'instant : les paquets `@lionelcointot/ui-tokens` et `@lionelcointot/ui-angular` ne sont pas publiés, les applications recopient le kit voisin (`deps:refresh`) ; ni release-please, ni Storybook sur GitHub Pages (décisions du 2026-12-03)

## Commandes
- Tout installer / lancer Storybook (Node installé au besoin) : `installer.command` / `lancer.command` (macOS), `.cmd` (Windows), `bash installer.command` (Linux) ; équivalent : `bash scripts/dev/bootstrap.sh install|start`. Configuration : `dev.config.json`
- Installer : `npm ci`
- Lancer en dev : `npm run storybook`
- Tests : `npx ng test ui-angular --watch=false` (Vitest) ; tout (unitaires, statiques, navigateur) : `npm run qa` (`--failed`, `--changed` : `tools/qa/README.md`)
- Storybook statique : `npm run build-storybook` (sortie `dist/storybook`) ; contrôles des Playground : `node tools/qa/storybook-controls.mjs`. Règles des stories : `docs/storybook/CONVENTIONS.md`
- Build : `npm run build` (tokens puis bibliothèque)
- Catalogue des composants (livré dans le paquet) : `npm run catalogue:build` régénère `packages/angular/CATALOGUE.md` · `npm run catalogue:check` échoue s'il est périmé · tests `npm run catalogue:test`
- Tokens : `npm run tokens:build` · `npx lc-tokens check --theme <fichier.tokens.json>` · tests `npm test --workspace @lionelcointot/ui-tokens`
- Générer le client d'API depuis l'OpenAPI : N/A (bibliothèque sans back)

## Documentation
- Specs : `docs/specs/2026-11-socle-tokens-themes.md`, `2026-11-catalogue-composants.md`, `2026-11-graphiques.md`, `2026-11-theme-builder.md`, `2026-11-geographie-curseur-combobox.md`, `2026-11-composants-dashboard.md`, `2026-11-selecteur-de-date.md`, `2026-11-vitrine-storybook.md`, `2026-11-mouvement.md`, `2026-11-filtre-periode-tableau.md`, `2026-11-mouvement-ios.md`, `2026-11-messagerie.md`, `2026-11-fil-de-messages.md`, `2026-11-bande-a-panneaux-et-reperes.md`, `2026-12-sous-rubriques-du-menu.md`, `2026-12-cartes-repliables-dans-le-tableau.md`, `2026-12-effets-et-decor.md`, `2026-12-textes-longs-et-alignement.md`, `2026-12-calendrier-d-evenements.md`, `2026-12-zone-de-fichier-cliquable.md`, `2026-12-visionneuse-et-vignette.md`, `2026-12-listes-plus-calmes.md`, `2026-12-ligne-a-toucher.md`, `2027-01-zoom-qui-suit-les-doigts.md` (cadrage), `2027-01-mouvement-des-pages.md` (remplace `2027-01-sens-des-pages-et-arrivee.md`) (chacune se termine par ses écarts constatés à l'implémentation)
- ADR : `docs/adr/0001` (tokens) à `0007` (données géographiques françaises : `geo`, aucune donnée embarquée, vie privée et CSP dans `packages/angular/geo/README.md`) ; `0008` (champ de date : calendrier du kit sur pointeur fin, sélecteur du système sinon, jeton `LC_DATE_PICKER`) ; `0009` (cible navigateurs Baseline 2024, CDK par défaut, primitives natives admises sous conditions) ; `0010` (options groupées : objet `LcXxxSettings` dès 3 entrées d'une même fonction, `boolean | settings` si elle s'active ou se coupe ; restent à plat Signal Forms, API commune, identifiants, état, données, `loading`/`stale`, libellés) ; `0011` (système de mouvement) ; `0012` (état des composants de données : `undefined` = squelette, `null` ou vide = état vide, `loading`, `stale`, fonction `lcDataState`) ; `0015` (effets et décor des thèmes : matière par famille de surfaces, décor, replis au plein, refus d'un thème illisible ; `packages/tokens/README.md`) ; `0016` (textes longs : étiquettes coupées, zone `data-lc-truncate-zone`, `lcTruncate` ou `lcTruncateGroup`)
- Architecture transverse du produit : https://github.com/LionelCointot/finance-hub/blob/main/docs/architecture.md
- Direction visuelle : `DESIGN.md` (système visuel de référence des projets consommateurs) ; `PRODUCT.md` pas encore créé (`/impeccable init`)

## Workflow (spec d'abord, code ensuite : skill `delivery-workflow`)
La session principale cadre avec l'utilisateur, écrit la spec, orchestre et vérifie ; elle délègue aux agents et choisit le modèle selon la tâche (sonnet par défaut ; haiku : recherche, triage ; opus seulement sur accord de l'utilisateur). Le travail mécanique passe par un script relu, pas par un agent. Conseiller (outil `advisor`, règle de l'utilisateur, 2026-12-13) : la session principale l'appelle systématiquement avant de présenter une spécification, avant de poser une série de questions à l'utilisateur, et quand elle pense une tâche finie ; les agents n'y ont pas accès.
Mode **`ponytail`** (skill recopié dans `.claude/skills/ponytail/`) actif par défaut : niveau full pour la session principale, `backend-developer`, `frontend-developer`, `qa-engineer` et `ui-ux-designer` ; niveau ultra pour `cadreur` et `architect` ; contrôlé par `code-reviewer` ; jamais pour `security-reviewer`. En cas de conflit, ce fichier et `delivery-workflow` priment sur les skills tiers.
0. Tri : taille (correctif, tâche, fonctionnalité) et angles ouverts (architecture, écran, sécurité et données). Les angles décident des rôles appelés.
1. Cadrage : questions par tours (règle de l'utilisateur, 2026-12-19, skill `grilling`) : à chaque tour, toutes les questions qu'on peut déjà trancher, numérotées, chacune avec sa recommandation (un « oui » l'accepte) ; les faits sont cherchés par des agents, jamais demandés à l'utilisateur ; on s'arrête quand rien n'est plus supposé en silence. Fiche de cadrage en tête de la spec, avec la demande mot pour mot ; `cadreur` relève les ambiguïtés.
2. Conception : spec dans `docs/specs/` (skill `spec-writer`, critères `CA-n`), ADR dans `docs/adr/` (skill `adr`), relue en parallèle par `architect`, `security-reviewer`, `qa-engineer` (plan de test) et `cadreur` selon les angles. Relecteurs : toujours des agents neufs, jamais l'auteur, dont au moins un rôle autre que celui de l'auteur. Les constats sont discutés entre relecteurs (pertinent ou non, compromis, deux tours au plus) ; seul un désaccord profond remonte à l'utilisateur (`delivery-workflow`, phase 2). Écran : 2 ou 3 directions maquettées, **l'utilisateur choisit**, brief de `ui-ux-designer` ; l'utilisateur juge la compréhension sur les maquettes, Storybook ou captures. **Spec validée par l'utilisateur avant de coder.**
3. Réalisation : `qa-engineer` écrit les tests d'acceptation (`CA-n`) à partir de la spec ; le développeur du côté concerné, `backend-developer` ou `frontend-developer`, écrit le code et ses tests unitaires, une tâche par appel, un commit par évolution, toutes les évolutions d'un lot à la suite sur une même branche (`feat/...`, `fix/...`, `chore/...`).
4. Vérification, en parallèle : `qa-engineer` (GO / NO-GO avec preuves), `code-reviewer`, et les rôles des angles ouverts ; constats discutés de la même façon ; un bloquant renvoie au développeur.
5. Livraison : `cadreur` compare le résultat à la spec ; critères cochés et écarts écrits dans la spec ; pour une fonctionnalité, `code-reviewer` audite ce qu'elle a rendu inutile (skill `simplification-audit` : une preuve par recommandation, le plus petit changement qui garde le fonctionnement) ; PR décrite avec `pr-description`.
Correctif : le développeur du côté concerné (test qui échoue, puis correctif), puis `code-reviewer`. Barre de qualité : `CONSTRAINTS.md` et `scripts/check.sh` quand ils existent, sinon les commandes ci-dessus. La validation (suite longue de plus de 15 minutes, verdict de `qa-engineer`) se fait seulement au passage sur main, à la fin du lot, avec la PR. À chaque évolution : les tests rapides des composants touchés, les contrôles statiques rapides (`npm run qa -- --only statique,outils --no-build`), plus les suites qui étaient en échec, et un commit. Défauts et « non vérifié » trouvés en route : `docs/specs/2026-12-reste-a-faire-du-kit.md`. Les relectures (`architect`, `code-reviewer`…) restent appelées selon le sujet.

## Agents (`.claude/agents/`)
- Besoin et conception : `cadreur` (gardien du besoin), `architect` (relecteur d'architecture), `security-reviewer` (sécurité et données personnelles).
- Écrans : `ui-ux-designer` (`impeccable`).
- Réalisation et vérification : `backend-developer` et `frontend-developer` (code et tests unitaires, un côté chacun), `qa-engineer` (tests d'acceptation, verdict), `code-reviewer` (qualité du code, au regard neuf).
- Design : `impeccable-*` (lancés par la session principale à la demande du playbook impeccable).
- Tous en sonnet, identiques dans tous les dépôts : les modifier dans `project-template`, puis `scripts/sync-skills.sh`.

## Conventions
- Commits : Conventional Commits. Les tokens (noms et rôles), sélecteurs, entrées et sorties sont le **contrat public**. Phase de développement (décision du 2026-11-21) : aucune rétrocompatibilité, un changement de contrat casse franchement, sans alias déprécié, et les consommateurs (copro-ticket, finance-*) sont corrigés dans la même passe ; la règle SemVer (renommer = version majeure, alias déprécié pendant au moins une mineure) revient à la première mise en production d'un consommateur.
- Code et identifiants en anglais ; libellés via `LC_LABELS` (français par défaut, anglais fourni), jamais en dur.
- Préfixe `lc` : élément `lc-…`, attribut `lc…`, variable CSS `--lc-…`, type `Lc…`, classe `LcXxxComponent` / `LcXxxDirective` / `LcXxxService`.
- Sélecteur d'attribut sur les éléments natifs (`button[lcButton]`, `input[lcInput]`…), élément hôte pour les composites.
- Tokens à 3 couches : `--lc-ref-*` (thèmes uniquement), `--lc-sys-*` (rôles), `--lc-<composant>-*` (avec repli sur `sys`).
- API commune : `themeColor`, `fillMode`, `size`, `rounded`, `disabled` ; `input()`, `output()`, `model()` ; OnPush ; `host: {}`.
- Contrôles de formulaire : `FormValueControl<T>` (Signal Forms) ; `ControlValueAccessor` seulement à la demande.
- Comportement : CDK par défaut (Angular Aria non retenu) ; une primitive native (`dialog`) est admise pour un nouveau composant si elle est dans la cible navigateurs, avec test en navigateur réel (ADR 0009). Styles `.css` (pas de SCSS) ; les directives sur éléments natifs et les panneaux CDK sont stylés par la feuille globale `styles/ui-angular.css`. Étiquettes coupées par défaut (titres, pastilles, onglets, en-têtes, cellules), paragraphes à la ligne ; un tableau utilise `lcTruncateGroup`, une liste courte `lcTruncate` (ADR 0016).
- Structure : `packages/tokens` ; `packages/angular/src` (principal : cœur, bouton, icône, spinner, squelette) et `packages/angular/<forms|feedback|overlay|layout|navigation|data|charts|geo|calendar|theme-builder>/src/<composant>/` (`.component.ts`, `.component.css`, `.spec.ts`, `public-api.ts` par point d'entrée) ; config Storybook dans `.storybook/`, stories `*.stories.ts` à côté des composants.
- Gestion d'erreurs : avertissements console en développement seulement (`isDevMode()`), jamais d'exception visible pour un usage incorrect non bloquant.
- Édition des fichiers : les fichiers d'interface (`.css`, `.html`, composants, directives, stories) se modifient avec les outils Edit / Write seulement, car le hook impeccable ne contrôle que ces outils ; pour le reste (tests, scripts, docs, JSON, changements mécaniques en masse), `sed`, scripts et heredoc sont permis.

## À ne pas faire
- Ne pas écrire de couleur, taille ou durée en dur dans un composant ; ne pas utiliser `--lc-ref-*` hors des thèmes.
- Ne pas utiliser `innerHTML` (exception : SVG d'icônes enregistrés par le code ; info-bulles de graphiques échappées).
- Ne pas importer un point d'entrée secondaire depuis un autre (exceptions : `data` → `feedback`, et `data` → `overlay` pour l'info-bulle des entonnoirs et la feuille des filtres sur téléphone (`lc-sheet`) de `lc-data-table` ; `theme-builder` → `forms`, `navigation`, `feedback`, `data`, `layout`, `charts`, car il compose l'aperçu et l'éditeur de thème avec ces composants, et aucun autre point d'entrée ne l'importe ; `geo` → `forms`, car il compose `lc-combobox`, ADR 0007, et aucun autre point d'entrée n'importe `geo` ; `data` → `forms`, car le filtre de période de `lc-data-table` compose `lc-date-range-input`, et `forms` n'importe aucun autre point d'entrée).
- Aucune liste de régions, départements ou communes dans le code : `geo` lit les API officielles (tests : `fetch` simulé ou source factice, jamais le réseau).
- Ne pas ajouter de vocabulaire métier (finance, prêt…) ni de composant sans consommateur identifié.
- Ne pas concevoir un composant pour un usage : un composant décrit un comportement générique (appui long, emplacement de fichier…), ce qui dépend de l'application (durée, icône, libellé, couleur, icône seule ou mot) est un réglage (décision de l'utilisateur du 2026-12-03, `docs/specs/2026-12-reste-a-faire-du-kit.md` §1).
- Cible navigateurs : Baseline 2024, millésime fixe revu chaque année (ADR 0009) ; rien de postérieur sans repli écrit et testé (pas d'*anchor positioning*, pas de `popover` déclaratif) ; les statuts Baseline sont dans les fiches de `modern-web-guidance`.
- Limites connues : le contrôle de palette de `lc-tokens` ne vérifie que le contraste (pas la distinction pour daltoniens) ; `charts` pèse ~563 Kio minifiés (objectif 350 non tenu, ECharts 6) ; pas de `lc-dropdown-list` ni de phase 5 (hors `lc-combobox` et le calendrier de `lc-date-input` / `lc-date-range-input`) ; saisie de date par zones non essayée au lecteur d'écran, collage prouvé sous Chromium seulement ; titre des tableaux collant au défilement horizontal (`position: sticky` sur `<caption>`) prouvé sous Chromium seulement (sous WebKit, au pire le titre défile comme avant).
- Ne pas commiter de secrets ; ne pas ajouter de dépendance sans la justifier ; ne pas modifier du code hors périmètre.

## Skills (`.claude/skills/`)
- Processus : `delivery-workflow`, `project-init`, `spec-writer`, `adr`, `pr-description` ; `grill-me` (l'utilisateur le lance par `/grill-me` pour être interrogé sur un plan) et `grilling` (la méthode du cadrage) : Matt Pocock, MIT, recopiés tels quels, `PROVENANCE.md`
- Conception : `web-architecture`, `api-design`, `frontend-guidelines` ; `modern-web-guidance` (fiches du web moderne de Chrome, Edge, Firefox et MDN, copie locale figée lue sans `npx`, à consulter avant le HTML, le CSS et le JavaScript côté navigateur ; mise à jour par `scripts/update-tools.sh`) ; `glassmorphism` (pedronauck, MIT, recopié sans ses scripts, décision du 2026-12-08 : matière verre accessible, à lire avec la spec des effets et du décor, qui prime) ; `apple-hig-rules` (règles des Human Interface Guidelines d'Apple, téléphone et ordinateur, citées avec source et force ; les choix du `DESIGN.md` du projet priment)
- Code : `clean-code` ; conventions du projet : `angular-best-practices` (`dotnet-best-practices` retiré : pas de .NET ici) ; skills officiels recopiés tels quels : `angular-developer` (équipe Angular)
- Qualité : `review-checklist`, `security-checklist`, `test-strategy`, `simplification-audit` (audit de ce qu'on peut retirer ou simplifier, sur demande ou à la livraison)
- Méthode (superpowers, recopiés tels quels) : `systematic-debugging`, `verification-before-completion`
- Outils : `graphify` (graphe du code), `impeccable` (design front : `/impeccable init`, `shape`, `critique`, `audit`, `polish`) ; `ponytail` (mode développeur senior économe, actif par défaut)
- Global utile : `dataviz` (règles et validation de palette des graphiques)

## Outils
- **graphify** : graphe de connaissances du code dans `graphify-out/` (non versionné), reconstruit automatiquement après chaque commit par les hooks git. Installation sur un nouveau poste : `./scripts/setup.sh`.
- **graphify est obligatoire** (décision de l'utilisateur, 2026-11-21, pour réduire la consommation de tokens) : `graphify query` (ou `path`, `explain`) avant toute recherche ou lecture de code, pour la session principale et chaque agent ; chaque rapport d'agent cite ses requêtes ; `graphify update .` une fois tout au vert.
- **impeccable** : son hook vérifie chaque fichier UI modifié. Contexte design dans `DESIGN.md` ; `PRODUCT.md` n'existe pas encore ici.
- **MCP Angular officiel** (`.mcp.json`, `ng mcp --read-only`, décision du 2026-12-08) : bonnes pratiques de la version installée et recherche dans la documentation (réseau : `l1xwt2uj7f-dsn.algolia.net`, `angular.dev`), avec le skill `angular-developer`, avant d'écrire du code Angular.
- Mise à jour des deux outils : `./scripts/update-tools.sh`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- MANDATORY (user rule, 2026-11-21, goal: fewer tokens): when graphify-out/graph.json exists, run `graphify query "<question>"` (or `path` / `explain`) before ANY grep, search or source-file read for a codebase question, every time, for the main session and every subagent; put this rule in every subagent prompt that explores code, and every subagent report states the graphify queries it ran and what they located. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- Run `graphify update .` once the work is green (quality bar passed), not after every intermediate edit.
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

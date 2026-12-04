# Spec : Retrait des tests en double

- **Statut** : Livrée
- **Auteur** : session principale
- **Date** : 2026-12-04
- **ADR liés** : aucun

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Retirer les tests en double » (2026-12-04, en réponse à la proposition « retirer environ 55 tests en double »).
- **Besoin en trois phrases** : un audit de lecture du 2026-12-04 a classé chaque test du kit : à garder, à assouplir, à retirer. Les tests « à retirer » redisent ce qu'un autre test ou un autre contrôle prouve déjà, ou lisent le texte du code pour constater qu'un chantier est fini. On les retire, sans rien perdre de ce qui est prouvé.
- **Décisions prises pendant le cadrage** : le chiffre de 55 était une estimation de l'audit ; le nombre réel est celui des lignes qui passent la règle de la section 2 (session principale, 2026-12-04). Règle de l'utilisateur, rappelée : les tests garde-fous et de bonnes pratiques restent.
- **Taille** : Tâche.
- **Jalon** : outillage de test ; **laissé à un autre jalon** : assouplir les tests fragiles, le socle commun des bancs, les tests instables (non demandés).
- **Angles ouverts** :
  - [ ] Architecture : fermé, aucun code du produit touché.
  - [ ] Écran : fermé, aucun composant ni style touché.
  - [ ] Sécurité et données : fermé, mais aucun test de sécurité (script dans une icône, `innerHTML`, nettoyage de texte) n'est retiré.

## 1. Contexte et problème
Le kit compte environ 3 250 tests unitaires et 123 tests statiques. Une partie redit une preuve déjà faite ailleurs. Ces doublons cassent ensemble au moindre renommage et allongent chaque relecture.

## 2. Règle de retrait
Un test n'est retiré que si les quatre conditions sont réunies, vérifiées par lecture du code d'aujourd'hui :
1. Ce qu'il prouve reste prouvé par un test ou un contrôle nommé (fichier et ligne), lu et trouvé vert.
2. Il ne protège pas une règle écrite (règles du dépôt, accessibilité, sécurité, contrat public, libellés, jetons, imports entre points d'entrée).
3. Aucune garde ne fige son fichier, et aucune case cochée d'une spec ne le cite comme seule preuve.
4. Aucun identifiant de critère (`CA-…`) ne perd sa dernière preuve.
Dans le doute, le test reste, et la raison est écrite dans le tableau de la section 5.

## 3. Hors périmètre
- Assouplir ou réécrire un test. Modifier un banc en navigateur. Modifier le code du produit.
- Désactiver un test (`skip`) : on retire ou on garde.

## 4. Critères d'acceptation
- [x] CA-1 : chaque test retiré figure au tableau de la section 5 avec ce qui prouve encore le comportement (fichier et ligne).
- [x] CA-2 : chaque ligne « à retirer » de l'audit qui n'a pas été retirée figure au tableau avec la raison.
- [x] CA-3 : le nombre de tests unitaires et le nombre de tests statiques baissent exactement du nombre de tests retirés ; aucun test restant ne change de verdict.
- [x] CA-4 : `node tools/qa/criteres.mjs --check` est vert après régénération, et aucun identifiant `CA-…` n'a disparu de la liste.
- [x] CA-5 : une passe complète `node tools/qa/run.mjs --rebuild` verte, et l'application consommatrice verte sur clones neufs.

## 5. Tableau des retraits
Bilan : **16 tests retirés** (2 unitaires, 14 statiques) sur 56 lignes examinées ; les autres restent, avec leur raison. L'audit estimait 55 retraits : à la lecture du code, la plupart des tests proposés prouvaient une chose que rien d'autre ne prouve.

Mesures (2026-12-04) :
- Tests unitaires (`npx ng test ui-angular --watch=false`) : 3 253 passés avant, 3 251 après, 7 ignorés avant et après, 208 fichiers.
- Tests statiques (`node --test tools/qa/*.static.test.mjs`) : 123 avant, 109 après, aucun échec.
- `node tools/qa/criteres.mjs --check` : liste des critères inchangée. `npm test --workspace @lionelcointot/ui-tokens` : 210 sur 210. `npm run catalogue:check` et `scripts/check-tests-not-weakened.sh origin/main` : verts.

Les bancs en navigateur cités comme preuve ont été lus, puis confirmés par la passe complète (CA-5).

### 5.1 Tests unitaires
| Test (fichier, titre) | Décision | Ce qui prouve encore le comportement (fichier:ligne), ou raison de le garder |
|---|---|---|
| `src/lib/core/safe-text.spec.ts`, « même origine seulement » | GARDÉ | Test de sécurité (origine d'une image) : la fiche de cadrage dit qu'aucun test de sécurité n'est retiré, même en double de `safe-text.acceptance.spec.ts:17-22`. Retiré par le développeur, remis à la relecture. |
| `src/lib/core/safe-text.spec.ts`, « base facultative : blob et data:image acceptés, schémas exécutables refusés » | GARDÉ (assouplir, hors périmètre) | Audit : l'appel sans base n'est couvert nulle part ailleurs (l'acceptation passe toujours une base). |
| `src/lib/core/safe-text.spec.ts`, « retire contrôles C0/C1, marqueurs bidi et invisibles, garde \n et \t » | GARDÉ (assouplir, hors périmètre) | Audit : `\n`, `\t` conservés et `\r\n` vers `\n` ne sont pas couverts par l'acceptation. |
| `src/lib/core/safe-text.spec.ts`, « garde accents, emoji et HTML tels quels » | GARDÉ (assouplir, hors périmètre) | Audit : classé assouplir (ajouter `<b>` à la liste de l'acceptation, puis retirer). Le HTML n'est pas dans l'acceptation aujourd'hui. |
| `data/src/kpi-card/kpi-card.component.spec.ts`, « marque le chiffre pour le reflet pendant le rechargement, puis le retire » | RETIRÉ | `data/src/reloading.acceptance.spec.ts:32-46` (cas `lc-kpi-card` de `describe.each`, sélecteur `.lc-kpi-card__value`) : classe absente, puis présente en `stale` (et `lc-reloading` sur l'hôte), puis retirée. Prouve la même chose en plus complet. Spec reflet-rechargement CA-1 cite l'acceptation, pas ce test. |
| `layout/src/app-shell/app-shell.nav-sticky.spec.ts`, « observe l'en-tête quand l'entrée est vraie, et se libère quand elle repasse à faux » | GARDÉ | Rien d'autre ne prouve `observe(header)` ni `disconnect()` au passage à faux : le test voisin (ligne 47) appelle le callback à la main (il ne vérifie pas que l'observateur est branché sur l'en-tête) et ne regarde pas `disconnect`. `.acceptance` ne teste que la classe. |
| `layout/src/app-shell/app-shell.nav-sticky.spec.ts`, `it.each(['drawer','none'])` « pas d'observateur … ; il naît au passage sur le côté » | GARDÉ | Seul test qui prouve que l'observateur n'est créé ni en tiroir ni sans menu, et qu'il naît au passage sur le côté (`stickyNav` du composant). L'acceptation ne vérifie que la classe du `nav`, pas la création de l'observateur. |
| `layout/src/app-shell/app-shell.nav-sticky.spec.ts`, « se libère à la destruction » | GARDÉ (assouplir, hors périmètre) | Audit : aucun autre test ne couvre la libération à la destruction. |
| `layout/src/page-header/page-header.spec.ts`, « la feuille globale centre le titre » | RETIRÉ | `tools/qa/page-header-browser.mjs:213,219,256` : `titleAlign === 'center'` en style calculé à 390 et 767 px, et centrage mesuré à 390 px (CT-CA-5b, CT-CA-10). Le banc mesure l'écran, le test lisait le texte de la feuille. Banc vert aux trois passes du 2026-12-04, et à la passe de ce lot. Imports devenus inutiles retirés avec lui. |
| `feedback/src/badge/badge.component.spec.ts`, « un libellé long passe à la ligne : pas de points de suspension, texte entier visible » | GARDÉ | Le test voisin (ligne 150, `textContent` entier) prouve moins : le texte reste dans le DOM même avec `text-overflow: ellipsis` ou `white-space: nowrap`. Aucun banc navigateur ne teste le badge long. Garde contre un texte tronqué à l'écran. |
| `data/src/data-table/data-table.component.spec.ts`, « pastille : la valeur passe à la ligne au lieu d'être tronquée » | GARDÉ | Audit : le texte complet n'est testé nulle part ailleurs (les tests de pastilles ne lisent pas le style). Aucune couverture trouvée. |
| `message-thread.component.spec.ts`, ligne `marginInlineStart` (une assertion dans un test) | GARDÉ (assouplir, hors périmètre) | Retirer une assertion à l'intérieur d'un test n'est pas un retrait de test entier. |
| `page-back-gesture.spec.ts`, ligne `textContent` de « Retour » (une assertion dans un test) | GARDÉ (assouplir, hors périmètre) | Même raison : une assertion, pas un test entier. |

### 5.2 Tests statiques (et deux tests unitaires proposés par le même audit)
| Test (fichier, titre) | Décision | Ce qui prouve encore le comportement (fichier:ligne), ou raison de le garder |
|---|---|---|
| form-errors.static : CA-3 plus aucune secousse propre au composer, pas de `offsetWidth` | GARDÉ | Test d'absence. Un jeton de secousse propre dans `message-composer.tokens.json` ne serait vu par rien (le contrôle des jetons sans lecteur ne lit que `motion.tokens.json`). La case CA-3 de la spec dit « ni jeton ». |
| form-errors.static : CA-15 forms n'importe ni layout ni data ; directive exportée, `form[formRoot]` | GARDÉ | `entrypoint-imports.test.mjs` autorise `data` → `forms` (CLAUDE.md), donc il ne voit pas que les fichiers de `data` qui écoutent `LC_REVEAL_ERROR` n'importent pas `forms`. L'export de la directive et son sélecteur ne sont prouvés qu'ici. Pas un doublon exact. |
| form-errors.static : CA-15 card, disclosure, table écoutent `LC_REVEAL_ERROR` | RETIRÉ | `layout/src/card/card-reveal-error.acceptance.spec.ts:38`, `layout/src/disclosure/disclosure-reveal-error.acceptance.spec.ts:41` et `data/src/table/table-reveal-error.acceptance.spec.ts:50` envoient l'événement et vérifient l'ouverture : un écouteur absent les fait échouer. Le nom d'événement écrit en dur est interdit par le test CA-15 voisin (conservé). |
| form-errors.static : CA-15 le catalogue décrit lcShake | GARDÉ | Le texte de lcShake vient de `tools/catalogue-motion-v2.md`, écrit à la main : `catalogue:check` passe aussi si on l'y retire puis régénère. Seul ce test le voit. |
| form-errors.static : CA-16 story « On submit » | GARDÉ | Le banc `form-errors-browser.mjs` ouvre sa propre story QA, pas cette story. La spec (section tâches) dit « CA-16 en statique seulement » : dernière preuve de CA-16. |
| form-errors.static : CA-15 harnais existe et inscrit dans run.mjs | GARDÉ | `run.mjs` plante si le fichier manque, mais rien ne voit qu'on retire la ligne d'inscription du banc dans `run.mjs` (`run.test.mjs` ne le contrôle pas). |
| chart-motion.static : stories Animation (data-demo, Rejouer, bandeau, data-sample) | GARDÉ | `motion-fidelity.mjs:56` (d19) lit `data-demo`, « Rejouer » et `data-sample`, mais pas le bandeau `lc-story-motion-notice`, règle de `docs/storybook/CONVENTIONS.md:33`. |
| chart-motion.static : story QA des graphiques (titre `QA/`, `!autodocs`) | GARDÉ | Aucun banc n'ouvre cette story (recherche de `charts-motion` dans `tools/qa` : rien). Le titre `QA/` et l'exclusion de la doc ne sont vus que par ce test. |
| card-link.static : CA-8 story « Cartes cliquables » (export LinkedCards) | RETIRÉ | `card-link-browser.mjs:115` : « CA-8 la story layout-card--linked-cards existe, nommée « Cartes cliquables » » (lit `index.json`), et `:122` : au moins 3 cartes à lien et une sans lien. |
| list-editor-tile.static : CA-9 constante = 300 et entrée de liste blanche | RETIRÉ | `list-editor-remove-and-tile.spec.ts:172-186` : défaut 300, 500 réglé, `-1` et `NaN` reviennent à 300. `packages/tokens/lib/motion.static.test.mjs:189` (hors liste blanche) et `:196` (entrée périmée) échouent si la constante change de fichier ou perd son entrée. |
| list-editor-tile.static : CA-13 story « Removable », ligne du catalogue | GARDÉ | Le banc ouvre la story par son identifiant (`list-editor-tile-browser.mjs:32`) mais ne lit pas le nom `Removable` écrit dans la spec (CA-13). Test mixte : on ne retire pas la moitié. |
| motion-layers.static : délais des couches 100, 120, 400, 500, 800 ms | GARDÉ | `motion-final-browser.mjs:65-72` mesure 100, 120, 400 et 500 ms, mais la couche des points (800 ms, `layer-dots`) et `layer-window` ne sont mesurées nulle part ; `motion.v2.acceptance.test.mjs:77` ne liste pas ces jetons. |
| motion-layers.static : 26 px, échelle, durée de la variante card | GARDÉ | Mesuré en navigateur (`motion-final-browser.mjs:71`), mais la courbe `card-easing = {sys.easing.entrance}` n'est vérifiée que par ce test. |
| motion-layers.static : tilt-pace 70 ms, priorité de lcStagger | GARDÉ | `motion-final-browser.mjs:66-67` mesure 70 ms, mais la priorité `var(--lc-stagger-pace, var(--lc-reveal-pace, …))` n'est prouvée que par ce test (les specs jsdom ne calculent pas la cascade). |
| motion-reveal.static : plus de `[lcReveal]` ni de `--lc-reveal-*` dans ui-angular.css | GARDÉ | Test d'absence. `reveal-browser.mjs:128` verrait une animation en trop, mais pas la lecture d'un jeton `--lc-reveal-*` par la feuille. |
| motion-reveal.static : ui-angular.css importe motion.css | RETIRÉ | `ui-angular.css:13` est le seul import de `motion.css` (recherche dans `.storybook`, `angular.json`, `package.json`). Sans lui, `reveal-browser.mjs:126` (« CA-8 … joue l'animation d'entrée « lc-reveal-in » ») échoue. |
| motion-reveal.static : keyframes de l'entrée dans motion.css | RETIRÉ | Test voisin « aucun @keyframes hors lib/motion/, motion.css et la liste blanche » (`motion-reveal.static.test.mjs`, conservé) : un `lc-reveal-in` dans un composant n'est pas dans la liste blanche. Présence dans motion.css : `reveal-browser.mjs:126`. |
| motion-reveal.static : plus de `[attr.lcReveal]` ni `--lc-reveal-index` | GARDÉ | Test d'absence : un `[attr.lcReveal]` n'est pas une erreur de compilation et rien d'autre ne le voit. |
| motion-reveal.static : data-table importe LcRevealDirective | RETIRÉ | Le gabarit lie `[lcReveal]` et `[lcRevealIndex]` (`data-table.component.html:114`) : sans import, la compilation du gabarit échoue (`npm run build`). `data-table.component.spec.ts:866` : « cascade à l'ouverture : lcReveal sur les 8 premières lignes » (rangs posés par la directive, `reveal.directive.ts:54`). |
| motion-reveal.static : lcFlip sans règle FLIP dans motion.css | GARDÉ | Test d'absence. Le test voisin « aucun transform dans motion.css » ne voit pas une classe `.lc-flip` sans `transform` : la preuve restante est partielle. Retiré par le testeur, remis à la relecture (dans le doute, le test reste). |
| motion-reveal.static : data-table sans fadeOut, sans `animate.leave` sur `<tr>`, sans `tr.lc-leave` | GARDÉ | Test d'absence. La sortie des lignes de data-table n'est vue par aucun autre test : `table-cards-browser.mjs` et `flip-browser.mjs` ne la mesurent pas (`flip-browser` travaille sur une story QA). L'audit se trompait. |
| motion-reveal.static : le glissement des lignes passe par lcFlip (gabarit) | RETIRÉ | `data-table.component.spec.ts:938` : « tri : les lignes qui changent de place glissent (translateY…) » ; `:952` (filtre) et `:960` (mouvement réduit). Sans `[lcFlip]` et son import, ces tests échouent. |
| motion-reveal.static : toast animate.enter / animate.leave et jetons toast | RETIRÉ | `motion-fidelity.mjs:63` (d29, story `feedback-toast--animation`, entrée et sortie comparées au site, avec courbe `:363`) et `:86` (d60). Jetons toast lus : `motion-tokens-readers.static.test.mjs` (aucun jeton sans lecteur, conservé). |
| motion-reveal.static : d08 pas de `--lc-reveal-curve` dans data-table.css | RETIRÉ | `motion-fidelity.mjs:45` (d08) compare au site les animations des lignes, courbe comprise (`:363`) : une courbe surchargée est vue. |
| motion-reveal.static : d46 exactement 3 `transition:` dans switch.css | GARDÉ | `motion-fidelity.mjs:74` ne relève que `left` et `translate` (`props: '^(left\|translate)$'`) : une transition de `border-color` rajoutée ne serait pas vue. |
| motion-runtime.static : le runtime existe (test non vide) | RETIRÉ | Le test suivant appelle la même fonction `motionSources()`, qui échoue sous 5 fichiers (`motion-runtime.static.test.mjs:26`). |
| motion-runtime.static : les fichiers runtime existent | RETIRÉ | Les tests conservés lisent ou exigent chacun de ces fichiers : `:82` (motion-tokens, stagger, reduced-motion, detach-animated, indicator-rect), `:92` (animate.ts), `:98` (index.ts), `:101` (motion.types.ts). |
| motion-runtime.static : les fichiers de core/ ont disparu | GARDÉ | Un doublon oublié dans `lib/core/` compilerait sans erreur : seul ce test le voit. |
| motion-runtime.static : anciens chemins de core/ non exportés par public-api | RETIRÉ | Un export vers un fichier absent ne compile pas (`npm run build`) ; si le fichier revenait, le test conservé « les fichiers motion de core/ ont disparu » échoue. |
| cadre-menu.static : CA-7 règle `.lc-shell__nav--sticky` (sticky, align-self) | RETIRÉ | `cadre-menu-browser.mjs:168` : `position === 'sticky'` et haut du nav en haut de la fenêtre ; `:180-184` (navSticky vrai, étapes) ; `:58-62` (sans navSticky : static). Sans `align-self`, le menu ne reste pas en place et ces mesures échouent. |
| cadre-couleurs.static : CA-13 story « Themed header » | GARDÉ | Ni `cadre-couleurs-browser.mjs` ni `storybook-browser.mjs` ne nomment cette story (recherche de `Themed`, `themed-header`, `CA-13` : rien). Dernière preuve de CA-13. |
| nav-sub.static : CA-18d le README décrit entrées, types et classes | GARDÉ | La case CA-18d (spec sous-rubriques du menu, ligne 211) n'a que ce test pour le README ; `catalogue:check` ne lit pas le README. |
| restructure.static : CA-1 à CA-5 le kit ne contient plus aucun symbole retiré | GARDÉ | Les cases CA-1 à CA-5 de la spec disent « n'existe plus » et ce test est la seule preuve : une réintroduction d'un symbole ou d'un fichier compilerait. |
| restructure.static : CA-8 le front de l'application consommatrice n'utilise plus aucun symbole retiré | GARDÉ | La case cochée CA-8 de `docs/specs/2026-12-kit-restructure-j1f1.md:206` cite ce test (« ne trouve plus aucun usage »). La compilation de l'application ne voit pas un sélecteur ou une classe retirés restés dans un gabarit ou une feuille. Retiré par le testeur, remis à la relecture. |
| simplifications-j1g.static : CA-2 symboles non exportés (public-api et `.d.ts`) | GARDÉ | Contrat public (exports). La case CA-2 cite ce test comme preuve. Remarque : il lit `dist/` (dépend d'un build). |
| simplifications-j1g.static : CA-1 pas de toggle, close, overlayRef | GARDÉ | La case CA-1 dit « le test statique prouve » ; une déclaration oubliée compilerait. |
| simplifications-j1g.static : CA-4 déclarations CSS du dialogue non répétées | GARDÉ | La case CA-4 cite ce test ; la mesure des styles calculés n'a été faite qu'une fois (tâche T0), pas de contrôle récurrent. |
| simplifications-j1g.static : CA-5 pas de `provide: LC_DATE_PICKER` dans les stories | GARDÉ | La case CA-5 cite ce test comme seule preuve. |
| table-cards.static : CA-47 règles des cartes dans ui-angular.css (libellé masqué, contour d'erreur) | GARDÉ | Seul contrôle « aucune valeur en dur » (règle CLAUDE.md) et seuil `50rem` sur les blocs `@container lc-table` de la feuille globale : les deux autres tests ne lisent que `table.component.css` et `table-cards.css`. |
| table-cards.static : CA-47 la classe `lc-form-field__label` est définie par lc-form-field | RETIRÉ | `table-cards-browser.mjs:398` : « CA-8 en tableau : chaque .lc-form-field__label a une boîte d'au plus 1 px… » avec `r.n === 25` (échoue si la classe est renommée) ; `:402` pour les cartes. |
| table-sticky-footer.static : CA-10 story « Sticky footer » emploie 3 mots | GARDÉ | Le contenu est prouvé par `table-sticky-footer-browser.mjs:84-85` (CA-3, CA-4), mais le nom `Sticky footer` et l'identifiant CA-10 ne sont prouvés qu'ici (le banc ne porte que CA-10b). |
| stepper-unavailable.spec.ts : CA-5 story « Unavailable step » | GARDÉ | `stepper-unavailable-browser.mjs:34` ouvre la story par son identifiant (`navigation-stepper--unavailable-step`, venu du nom d'export) mais ne lit pas `name: 'Unavailable step'`, exigé par la case CA-5. |
| table.component.spec.ts : CA-D4 les deux boutons sont positionnés (`position:relative`, `min-block-size`) | GARDÉ | Le test voisin (zone de 44 px) ne lit que `position:absolute` du pseudo-élément, pas `position:relative` du bouton qui l'ancre, ni `min-block-size`. Aucun banc ne mesure la zone (recherche de `hit-size` et `lc-table__sort` : seulement des clics). |

## 6. Vérification (2026-12-04)
- **Passe complète** `node tools/qa/run.mjs --rebuild` sur `cd11fcc` : 51 suites, aucune en échec, 1 009 s. La suite `unit` y compte 208 fichiers, 3 251 tests passés, 7 ignorés.
- **Bancs cités comme preuve de remplacement**, lus verts dans les journaux de cette passe : `reveal` (CA-8, animation d'entrée), `cadre-menu` (CA-1b position static, CA-2a menu en place après 2 000 px de défilement, CA-6 position sticky), `table-cards` (CA-8, 25 libellés masqués), `card-link` (CA-8, story nommée), `page-header` (CT-CA-5b à 390 et 767 px, CT-CA-10 à 390 px : titre centré), `fidelite` (d08 et d29).
- **Application consommatrice** sur clones neufs, avec le kit à `6d96b36` : installation, build du kit, thème, build et tests verts (2 007 et 197 tests). Entre `6d96b36` et `cd11fcc` : deux commentaires de tests et deux lignes de spec, aucun code.
- **`code-reviewer`** : approuvé ; les 16 preuves de remplacement relues une à une ; trois remarques mineures (commentaires et une spec qui citaient des tests retirés), corrigées dans `cd11fcc`.
- **`qa-engineer`** : GO, sur les journaux et les contrôles rapides ; CA-3, CA-4 et CA-5 prouvés, CA-1 et CA-2 prouvés en partie (voir section 7).

## 7. Écarts et limites
- Trois retraits proposés ont été refusés à la relecture et les tests remis : `safe-text.spec.ts` « même origine seulement » (test de sécurité), `motion-reveal.static` « lcFlip sans règle FLIP » et `restructure.static` CA-8 (preuve restante partielle).
- Pour quatre retraits, la preuve restante est plus indirecte que le test retiré : elle mesure l'effet en navigateur au lieu de lire le texte du code (`form-errors` écouteurs, `toast`, `d08`, `cadre-menu`). Pour d08 et d29, le journal du banc de fidélité dit seulement « OK » ; la comparaison de la courbe se lit dans le code du banc (`tools/qa/motion-fidelity.mjs:363`), pas dans le journal.
- CA-2 : rapproché ligne à ligne par la session principale avec les trois fichiers de l'audit (4, 11 et 41 tests proposés au retrait), qui ne sont pas versionnés : chaque test proposé a sa ligne au tableau (13 et 43 lignes). Le testeur n'avait pas l'audit et a rendu CA-1 et CA-2 « prouvés en partie » ; CA-1 s'appuie sur la relecture des 16 preuves par `code-reviewer`.
- Non vérifié : Safari et WebKit, une autre machine. Les 25 lignes « assouplir » de l'audit restent à faire, sur demande.


# Spec : panneau ancré à contenu libre (`[lcPopover]`)

- **Statut** : Implémentée (pas encore vue par l'utilisateur)
- **Auteur** : session principale
- **Date** : 2026-12-27
- **ADR liés** : 0002 (comportement CDK), 0009 (Baseline 2024 : ni `popover` déclaratif ni *anchor positioning*), 0011 (mouvement), 0015 (matière)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Ca devrai etre une dropdownlist et pas une popup poru les notification. » puis « C'est pas une dropdown list mais c'est une liste comme dans l'icone de prfile ». Référence citée : le bouton « Notifications » de Talmo, déjà modèle du mouvement du kit (`2026-12-mouvement-v2.md`) ; on prend l'idée, jamais le code.
- **À garantir, tel que transmis** : « par exemple lc-popover et [lcPopoverTriggerFor], sur le même socle que lc-menu (extrais le commun, ne le recopie pas) : ancré sous le bouton, aligné à droite ou à gauche, reste dans l'écran ; sur téléphone, presque toute la largeur sous l'en-tête ; même mouvement, même ombre et même trait que lc-menu (en Relief : à plat, une seule ombre, un trait fin) ; pas de voile ; contenu libre (titre, action, liste de liens), hauteur bornée qui défile à l'intérieur ; accessible : dialogue non modal nommé, aria-expanded et aria-controls sur le bouton, focus à l'ouverture, Tab naturel, Échap et clic ailleurs ferment, focus rendu au bouton ; suivre un lien ferme ; mouvement réduit respecté ; rien de propre [à l'application], aucun réglage de plus. Une story qui montre une liste d'alertes en contenu projeté (pastille à icône, phrase, point sur les nouvelles, détail, heure), en clair et sombre, 360 et 1280 px. »
- **Précision de l'utilisateur** (2026-12-27, pendant la réalisation) : « Mais pourquoi tu veux fabriquer dans ui kit, noramelent c'est comme kendo tu peux passer un template ». Donc le kit n'apporte que le panneau ancré ; l'application lui passe son template ; la story passe un template simple, sans exemple d'alertes complet.
- **Ce qui manque** : `lc-menu` n'accepte que des éléments de menu ; `lc-toggletip` est une bulle d'aide ; `lc-sheet` et `lc-dialog` sont modaux, avec voile.
- **Décisions** : pas de question à l'utilisateur sauf vrai blocage, la forme la plus simple, notée ici. **Hypothèse de la session** : le code part sans validation préalable de cette spec par l'utilisateur ; il juge sur captures, avant tout passage sur main.
- **Taille** : fonctionnalité.
- **Angles** : [x] Architecture (contrat public, code commun extrait de `lc-menu`) ; [x] Écran (forme choisie par l'utilisateur sur une référence : pas d'exploration ; le contenu est à l'application) ; [ ] Sécurité et données : fermé, contenu projeté par l'application, ni HTML injecté ni donnée.

## 1. Hors périmètre
Flèche, position ou alignement réglables, ouverture au survol, liste, alerte ou en-tête tout faits, sorties d'ouverture et de fermeture, compteur sur le bouton, fermeture au changement d'adresse autre que le clic sur un lien, présentation en feuille sur téléphone. Limite : un contenu qui grandit après l'ouverture ne fait pas recalculer la position (la hauteur reste bornée). L'en-tête du contenu défile avec la liste. Après un défilement de la page à la molette, le panneau reste à l'écran même si le bouton en est sorti (placement repris de `lc-menu`).

## 2. Solution
### 2.1 Forme
Point d'entrée `navigation`, dossier `packages/angular/navigation/src/popover/`, à côté de `menu/` : le code commun reste interne au point d'entrée, sans rien ajouter au contrat public ni à la liste des imports admis.

```html
<button lcButton [lcPopover]="alerts" lcPopoverLabel="Alertes">Alertes</button>
<ng-template #alerts> …contenu de l'application… </ng-template>
```
Une seule classe publique, `LcPopoverDirective` (`[lcPopover]`), sur un `button` :
- `lcPopover: TemplateRef<unknown>` (obligatoire) : le contenu, créé à l'ouverture, détruit à la fermeture ;
- `lcPopoverLabel: string` (obligatoire) : nom accessible du panneau.

La méthode `close(restoreFocus)`, héritée du socle comme pour `lc-menu`, permet à l'application de fermer le panneau.

Le panneau lui-même est un petit composant interne, non exporté, qui rend le template. Écartés : une option de template sur `lc-menu` (son rôle `menu` n'admet que des éléments de menu) ou sur `lcToggletip` (sa région `status` lirait tout le contenu d'un coup, et il a une flèche).

### 2.2 Code commun
Une classe de base interne (abstraite, décorée `@Directive()`, sans entrée ni `host`, hors `public-api.ts`) porte ce que `LcMenuTriggerDirective` fait aujourd'hui : création du panneau CDK, positions, attache, réouverture pendant le fondu, `expanded`, identifiant du panneau, fermeture animée, retour du focus, destruction. `lc-menu` garde ses touches, son `aria-haspopup="menu"`, son fond transparent qui absorbe le clic. **Son comportement, son DOM et son contrat ne changent pas** ; ses tests existants passent sans modification.

### 2.3 Rendu
- Conteneur `lc-menu-overlay` et panneau `lc-menu-panel lc-popover-panel` : mouvement, sortie, mouvement réduit, matière, fond, trait, ombre, rayon, hauteur bornée (`70dvh`) et défilement viennent des règles du menu, comme les sous-rubriques de `lc-nav-list`. Aucune règle recopiée.
- Le panneau porte `data-lc-material="layer"`, comme le menu. Les jetons `popover.*` existants règlent `lc-toggletip`, pas ce panneau, qui suit `menu.*`.
- Différences avec le menu, dans la feuille globale : la largeur, 24 rem (`calc(var(--lc-sys-space-16) * 6)`, sans variable de thème) ; sous 768 px, le conteneur prend toute la largeur avec `padding-inline: var(--lc-sys-space-2)` et le panneau remplit le reste (`withViewportMargin` du CDK compte la marge deux fois d'un côté) ; les enfants ne rétrécissent pas (`flex-shrink: 0`), pour que ce soit le panneau qui défile ; l'anneau de focus du panneau est rentré.
- La marge intérieure reste celle du menu (4 px) : le template porte la sienne, le README le dit.
- Placement automatique, comme `lc-menu` : sous le bouton, bord de départ aligné, sinon bord de fin ; au-dessus si la place manque ; toujours dans l'écran. « Sous l'en-tête » s'entend sous le bouton.

### 2.4 Comportement
- Panneau : `role="dialog"`, `aria-label`, `tabindex="-1"`, pas d'`aria-modal`. Bouton : `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` quand il est ouvert.
- Ouverture au clic, Entrée ou Espace ; le focus va au panneau (son nom est lu, les flèches le font défiler). Second clic : ferme.
- **Tab** : parcourt le contenu. Le panneau est en fin de `body` : au Tab sur le dernier élément atteignable (`InteractivityChecker` du CDK, un groupe de radios comptant pour un), le panneau se ferme et rend le focus au bouton sans `preventDefault`, et le navigateur passe à l'élément suivant de la page. Maj + Tab depuis le premier élément ou le panneau : `preventDefault`, fermeture, focus au bouton. Écarté : insérer le panneau après le bouton (`inline`), car le contenu hériterait des styles de l'en-tête.
- **Échap** : ferme et rend le focus au bouton ; écouté par `keydownEvents()` de la surcouche, comme `lc-toggletip`, donc aussi quand l'élément qui avait le focus a disparu ; ignoré si `defaultPrevented` (l'Échap d'un menu ouvert dans le panneau ne ferme que lui).
- **Clic ailleurs** : ferme sans absorber le clic (aucun fond, la page reste utilisable) et rend le focus au bouton, sauf si le clic l'a donné à un autre élément. Ne comptent pas comme « ailleurs » : le bouton lui-même, et une surcouche ouverte après le panneau (menu, liste, calendrier, leur fond).
- **Clic sur un lien** `a[href]` du contenu : ferme et rend le focus au bouton ; la navigation suit son cours (`defaultPrevented` ne compte pas, `routerLink` le pose). Un clic qui ouvre ailleurs (Ctrl, Cmd, Maj, Alt, `target="_blank"`, `download`) ne ferme pas. Les autres boutons du contenu non plus. Lien d'ancre vers une cible de la même page : le navigateur place lui-même le focus à la cible, le bouton ne le garde pas.

## 3. Critères d'acceptation
- [x] **CA-1** Attributs du bouton et du panneau (§2.4), fermé puis ouvert ; `aria-controls` désigne le panneau.
- [x] **CA-2** Clic, Entrée, Espace ouvrent ; le focus est dans le panneau ; le second clic ferme.
- [x] **CA-3** Échap ferme et rend le focus au bouton, focus sur le panneau, sur un élément du contenu, ou sur la page parce que l'élément a disparu ; l'Échap d'un `lc-menu` du contenu ne ferme que ce menu.
- [x] **CA-4** Clic ailleurs : ferme, et le bouton visé dans la page reçoit le clic et garde le focus ; sur un fond non focalisable, le focus revient au bouton ; un clic dans le contenu, ou dans un `lc-menu` ouvert depuis le contenu, ne ferme pas ; aucun fond (`.cdk-overlay-backdrop`).
- [x] **CA-5** Tab et Maj + Tab du §2.4, contenu sans élément focalisable et groupe de radios en dernier compris.
- [x] **CA-6** Clic sur un lien : ferme, focus au bouton, navigation non empêchée ; clic sur un autre bouton, Ctrl + clic ou `target="_blank"` : reste ouvert.
- [x] **CA-7** Bouton à droite, à gauche, en bas de l'écran, 360 et 1280 px : panneau entier dans la fenêtre, sous le bouton (au-dessus s'il est en bas), un bord aligné sur le sien à 1280 px ; à 360 px, 8 px de chaque côté ; contenu long : il défile à l'intérieur, la page ne bouge pas.
- [x] **CA-8** Mêmes animations, ombre, trait, fond et rayon que `lc-menu`, en clair, sombre, Relief clair et sombre (comparaison des styles calculés des deux panneaux ouverts) ; mouvement réduit : aucune animation.
- [x] **CA-9** axe sans violation, panneau ouvert, clair et sombre.
- [x] **CA-10** `lc-menu` inchangé : tests existants non modifiés et verts ; une seule implémentation du socle (contrôlée en revue).
- [x] **CA-11** Réouverture pendant le fondu de fermeture : le panneau reste ; bouton détruit panneau ouvert : le panneau part.
- [x] **CA-12** Le contenu du template n'existe qu'ouvert, garde le contexte de l'application (liaisons, événements) et se met à jour panneau ouvert.

## 4. Preuves
Vitest (CA-1 à CA-6, CA-10 à CA-12), navigateur réel `tools/qa/popover-browser.mjs`, inscrit dans `run.mjs` (CA-2 à CA-9). Non automatisable : Safari, vrai téléphone, lecteur d'écran réel.

## 5. À mettre à jour avec le code
`public-api.ts` de `navigation`, stories `Navigation/Popover` (`Playground`, `Animation` ; template simple : un titre, un texte, deux liens), `CATALOGUE.md` et `criteres.json` (générés), README du paquet, fiche K-10 (quand prendre un menu, un panneau ancré, une bulle ou une feuille), `INNER` de `tools/qa/effets-decor.static.test.mjs`.

## 6. Relectures et écarts
- `architect` (2026-12-27) : place dans `navigation` et classe abstraite confirmées ; retenus : matière, marges sur téléphone, surcouche imbriquée, Tab, Échap, liens, enfants qui ne rétrécissent pas.
- `ui-ux-designer` : brief de la story `AlertList` ; retenus : anneau rentré, clic modifié, Échap après disparition de l'élément, marge du contenu dite au README.
- `cadreur` : retenus : focus rendu au clic ailleurs, ancrage couvert par un critère, aucune variable de largeur. Choix de la session : la fermeture en sortant par Tab, lecture de « Tab naturel ».
- Précision de l'utilisateur en cours de réalisation : une directive qui reçoit un template, à la place d'un composant à contenu projeté. Retirés : `lc-popover` public, `opened` et `closed`, story `AlertList` et son brief.
- Vérification (2026-12-27) : `qa-engineer` GO (un contrôle du script navigateur cliquait trop tôt, corrigé sans être affaibli) ; `code-reviewer` APPROUVÉ. Écarté : filtrer les éléments `inert` au Tab, sans cas connu.
- Écart au §5 : la matière est posée sur l'hôte du panneau, donc un test dédié à la place d'une entrée `INNER`. Le sélecteur est `button[lcPopover]`.
- Défaut trouvé, qui vient de `lc-menu` et n'est pas corrigé ici : Tab dans un `lc-menu` ouvert depuis le panneau laisse le focus à la page (`2026-12-reste-a-faire-du-kit.md`).
- **Non vérifié** : Safari (WebKit absent du poste), vrai téléphone, lecteur d'écran, suite complète (réservée au passage sur main).

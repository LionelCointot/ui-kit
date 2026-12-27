# K-12 · Tête de page        Classe : D    Statut : en vigueur ; retour de `lc-page` codé ; pied d'action du téléphone et icône avec mot manquent

**Rôle** : dire où on est, permettre de revenir, porter l'action principale.

**Composants du kit** : `lc-page` (`title` requis, `description`, `[lcPageBack]` (retour, à gauche du titre), `[lcPageActions]`, `[lcPageToolbar]` : `layout/src/page/page.component.ts:31-32`) ; ou barre de page `ng-template[lcPageHeader]` avec `lcPageHeaderTitle`, `lcPageHeaderSubtitle`, `lcPageHeaderActions` ; volet `lcPageAside`.

**Une seule façon**
- Titre de page 24 px (n° 18), un seul `h1`. L'état sous le titre (`lcPageHeaderSubtitle`).
- **Retour : un chevron seul** (`chevron-left`) à gauche du titre, sans mot (D736 q17), nom accessible « Retour à <parent> » ; pas de fil d'Ariane (NAV-05 non retenue, D738 q33).
- Marge de page 48 px sur grand écran (n° 12) ; **sur téléphone (seuil de K-18) 16 px en haut et sur les côtés, 32 px en bas** (16 / 16 / 32 : `space-4`, `space-4`, `space-8`) (R-113 retenue, D738 q38 ; le n° 12 ne vise que les 48 px du grand écran, le n° 83 « 24 / 16 » est annulé ; écart de code connu : le code donne 24 px en haut et en bas, `page.component.css:8`) ; rien ne défile à l'horizontale à 360 px ; largeur maximale 1 280 px, 40 rem pour un formulaire seul (D736 q3).
- **Pied d'action du téléphone** : **manque au kit** : zone collée en bas de l'écran, au-dessus de la barre du bas quand elle est visible (elle est cachée pendant un parcours de saisie : D735 q18, K-18), qui respecte la zone sûre (`env(safe-area-inset-bottom)`) et porte l'action principale `solid` pleine largeur (et le total, pour un pied collant) ; la page réserve la place.

**Selon l'endroit** ([C-02](../../.claude/skills/common-ui-rules/references/fiches/C-02-actions-selon-l-endroit.md), [C-08](../../.claude/skills/common-ui-rules/references/fiches/C-08-navigation.md))

| Endroit | Représentation |
|---|---|
| Grand écran | retour, titre, état ; les actions de page sont à droite : lesquelles et sous quelle forme, voir C-02 (n° 67, D737 E) |
| Téléphone | retour et titre en haut ; l'action principale est dans le pied d'action, en bas de l'écran, au-dessus de la barre du bas quand elle est visible ; la barre est cachée pendant un parcours de saisie (D735 q18, K-18) ; le reste des actions : voir C-02 |
| Ligne de tableau, carte de liste | sans objet |
| Dialogue, feuille | titre du dialogue (`lc-dialog`) ; pas de retour sauf feuille remplacée (n° 65) (à confirmer) |
| Formulaire | titre ; pied : « Annuler » à gauche, action principale à droite (proposé, à confirmer) |

**États** : titre trop long : coupé par « … » qui défile (n° 55) ; sur téléphone, au défilement, le titre remplace le contenu d'en-tête (proposé, à confirmer) ; chargement : titre affiché, contenu en squelette.

**Interdit** : « + » seul en haut sur téléphone ; mot sous le chevron de retour ; deux actions `solid` ; action de page posée dans le contenu.

**Source** : choix n° 12, 18, 55, 67 de l'utilisateur (2026-12-20) ; D586, D736 q3, q17 ; D737 E. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : titre = nom de la page ; retour = nom de la page parente.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-04** : Toutes les pages d'une même largeur d'écran commencent à la même marge : même marge de page en haut, sur les côtés et en bas, quelle que soit la page (liste ou fiche).
- **NAV-07** : Sous un en-tête collant, décaler les cibles d'ancre de sa hauteur (scroll-margin-top ou scroll-padding-top) : le lien ou scrollIntoView ne doit jamais placer la cible sous l'en-tête.
- **n° 12** (règles d'origine : ESP-06 ; ESP-05 est écrite à part dans cette fiche) : Marges de page : 48 px tout autour sur grand écran
- **ESP-05** : Sur téléphone, la marge de page de chaque côté est de 16 px (jeton d'espacement) ; le grand écran suit le n° 12. (D738 q38)
- **n° 18** : Taille du titre de la barre de page : Titre de barre de 24 px

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

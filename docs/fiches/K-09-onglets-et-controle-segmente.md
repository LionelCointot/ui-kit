# K-09 · Onglets et contrôle segmenté        Classe : D    Statut : en vigueur ; onglets du téléphone à coder

**Rôle** : passer d'une vue à une autre d'une même page.

**Composants du kit** : `lc-tabs` (`selected`, `activation`, `ariaLabel`, `swipe`) avec `lc-tab` (`id`, `label`, `disabled`, `icon`) et `lcTabContent` (`navigation/src/tabs/tabs.component.ts`) ; `lc-segmented-control` (`options`, `value`, `ariaLabel`, `size`, `fullWidth`, `disabled` : `forms/src/segmented-control/segmented-control.component.ts:76-85`).

**Une seule façon**
- L'onglet choisi s'écrit toujours dans l'adresse (`?onglet=`) ; deux niveaux d'onglets au plus (D735 q19).
- Le contrôle segmenté sert d'onglets seulement, jamais de filtre (D735 q19).
- Le trait de l'onglet actif glisse, le contenu change d'un coup (n° 38).
- Trop d'onglets sur grand écran : une seule rangée qui défile, bords estompés, jamais une seconde ligne (NAV-35).

**Selon l'endroit** ([C-08](../../.claude/skills/common-ui-rules/references/fiches/C-08-navigation.md))

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran | `lc-tabs` sous le titre (à confirmer) |
| Tête de page, téléphone | contrôle segmenté jusqu'à cinq onglets ; au-delà, une feuille du bas (n° 64) |
| Ligne de tableau, carte de liste | sans objet |
| Dialogue, feuille | `lc-tabs` seulement si le dialogue a plusieurs vues (à confirmer) |
| Formulaire | pas d'onglets : un parcours est un `lc-stepper` (à confirmer) |

**États** : survol · focus (anneau à l'intérieur, distinct du trait actif) · désactivé · sélectionné ; clavier : flèches, Début, Fin (NAV-36).

**Interdit** : `lc-tabs` sur téléphone ; segmenté qui filtre une liste ; trois niveaux d'onglets ; onglet absent de l'adresse.

**Source** : choix n° 38, 64 de l'utilisateur (2026-12-20) ; D735 q19 ; NAV-35, NAV-36. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : un ou deux mots, nom du contenu.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **NAV-35** : Quand il y a trop d'onglets, sur ordinateur : une seule rangée qui défile de côté, bords estompés, flèches ; jamais une seconde ligne. Sur téléphone, le choix n° 64 prime : contrôle segmenté jusqu'à cinq onglets, au-delà une feuille du bas.
- **NAV-36** : Clavier des onglets : flèches entre onglets, Début et Fin aux extrémités, Tab vers le groupe suivant ; l'anneau de focus n'a pas la couleur du trait de l'onglet actif.
- **n° 38** (règles d'origine : NAV-34 pour le trait ; NAV-38 remplacée par le choix n° 38 (le contenu change d'un coup)) : Changement d'onglet : Le trait glisse, le contenu change d'un coup

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

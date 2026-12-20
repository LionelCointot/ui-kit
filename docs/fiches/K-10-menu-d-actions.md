# K-10 · Menu d'actions ⋮        Classe : D    Statut : en vigueur

**Rôle** : ranger les actions d'un objet quand il y en a plusieurs.

**Composants du kit** : `lc-menu` (`ariaLabel`), `button[lcMenuTriggerFor]`, `button[lcMenuItem]` (`icon`, `destructive`), `lc-divider` (`navigation/src/menu/`).

**Une seule façon**
- Déclencheur : `lcButton` `flat` `neutral` `small`, `iconOnly`, icône `ellipsis-vertical`, nom accessible « Autres actions pour <objet> ».
- Une seule action : on l'affiche seule ; plusieurs, pour une ligne ou une carte : **seulement** le menu, jamais le menu et une action côte à côte (règle du kit rappelée par le n° 30 ; aucun choix daté ne la porte : proposé, à confirmer). Sur une page, le n° 30 dit : l'action courante visible, les rares derrière « Plus » (C-02).
- **À trancher** (D737 E) : quand la seule action d'une ligne est « Retirer », le n° 71 dit « ⋮ sur la ligne, Retirer dans le menu » ; D737 E, plus récent, dit « ligne de tableau : icône seule avec info-bulle ». Question posée à l'utilisateur ; **le n° 71 reste le choix en vigueur tant qu'elle n'est pas tranchée** (pas de réouverture silencieuse). Même question dans C-02 et C-03.
- **À trancher** (D737 E contre n° 97 et CTL-34) : place de « Supprimer » en tête d'une page de détail. D737 E range « Supprimer » parmi les actions de page visibles, en icône avec le mot dessous (Modifier, Supprimer, ⋮ « Plus ») ; le n° 97 et CTL-34 le mettent en dernier dans le menu, en rouge (`error`). Aucune source ne dit lequel l'emporte en tête de page. Même question dans C-02 et C-03 ; K-01 y renvoie.
- Items avec icône ; « Retirer » (réversible) et « Supprimer » (destructif) dans le menu ; « Supprimer » en dernier après un `lc-divider`, `destructive`, en rouge (`error`) (n° 97).
- Ouverture : fondu et saut à rebond (n° 27) ; Échap ferme un seul niveau ; une lettre saute à l'action (CTL-36).

**Selon l'endroit** ([C-02](../../.claude/skills/common-ui-rules/references/fiches/C-02-actions-selon-l-endroit.md))

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran et téléphone | ⋮ avec le mot « Plus » dessous, sans cadre (D737 E ; bouton à mot dessous : manque au kit, voir K-01) |
| Ligne de tableau | ⋮ en icône seule, info-bulle « Autres actions pour <objet> » |
| Carte de liste, téléphone | ⋮ seul ; une action unique garde son mot dans un petit bouton |
| Dialogue, feuille | pas de ⋮ ; les actions sont dans le pied (à confirmer) |
| Formulaire | pas de ⋮ (à confirmer) |

**États** : survol 8 % · focus · ouvert (`aria-expanded`) ; le menu se place dans la fenêtre, jamais coupé (CTL-33).

**Interdit** : « Supprimer » en haut du menu (CTL-34) ; menu et action côte à côte (proposé, à confirmer) ; menu à un seul item (proposé, à confirmer, sauf le cas « Retirer » ci-dessus, où le n° 71 est en vigueur).

**Source** : choix n° 27, 30, 71, 97 de l'utilisateur (2026-12-20) ; D737 E ; CTL-33, CTL-34, CTL-36. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : verbe à l'infinitif ; « Plus » sous l'icône en tête de page.

## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **CTL-33** : Un menu, une liste déroulante ou une info-bulle se mesure avant de s'ouvrir : sans place dessous, il s'ouvre dessus ; sans place à droite, à gauche ; toujours dans la fenêtre, jamais coupé.
- **CTL-34** : Dans un menu d'actions, grouper par intention avec des séparateurs ; « Supprimer » seul en dernier, en rouge (`error`).
- **CTL-35** : Un sous-menu a une zone d'intention entre le curseur et lui : il ne se ferme pas quand la souris traverse.
- **CTL-36** : Au clavier : flèches pour parcourir, une lettre saute à l'action, Échap ferme un seul niveau.
- **CTL-37** : Sur téléphone, un appui long sur une ligne ouvre les mêmes actions que son menu ⋮, dans une feuille du bas.
- **n° 27** (règles d'origine : CTL-41, dont « ouverture en moins de 150 ms » est remplacée par le n° 27) : Ouverture d'un menu ou d'une liste : Fondu 150 ms et saut avec rebond de 400 ms
- **n° 97** : « Supprimer » en rouge (`error`) dans un menu d'actions : « Supprimer » en rouge (`error`) dans le menu

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

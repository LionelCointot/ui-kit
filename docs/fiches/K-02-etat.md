# K-02 · État : point, pastille, icône et mot        Classe : D    Statut : en vigueur ; le point d'état manque au kit

**Rôle** : dire où en est un objet (une commande, un fichier, une tâche) sans que la couleur porte seule l'information.

**Composants du kit**
- **Point d'état** (petit point coloré suivi du mot, sans fond) : **manque au kit**. Il doit prendre un mot (obligatoire) et un rôle de couleur parmi `neutral`, `warning`, `error`, `info` (`info` = l'attente d'un tiers) ; pas de vert, pas de violet (D581, n° 50). En attendant : `lc-icon` du rôle (`LC_STATUS_ICONS`, `feedback/src/status-icons.ts:7-14`) et le mot.
- **Pastille** `lc-badge` avec `status` (`feedback/src/badge/badge.component.ts:31-38`) : seulement pour l'**échu** et le **retard** (n° 88). `status="error"`, `size="small"` : **20 à 22 px de haut, texte de 12 px** (n° 49, porté par C-06 ; la valeur écrite ici est celle du composant) ; le mot est obligatoire (avertissement en dev sans texte). **Toute ronde** : `--lc-sys-radius-full` (D736 q5, n° 88).
- « Expire bientôt » et tout délai qui approche : **texte avec icône**, sans pastille (D735 q6) ; rouge (`error`) seulement quand c'est échu.

**Quatre teintes, pas plus** : neutre, orange (`warning`), rouge (`error`), `info`. Le vert et le violet ne servent pas à un état (D581, 2026-12-20). Le n° 48 (« gris, orange, vert, rouge ») est remplacé sur ce point par D581 et par la recommandation acceptée par l'utilisateur (« on prendra tes recommandations », 2026-12-20) : le n° 48 perd le vert, `info` reste pour l'attente d'un tiers. Même état = même mot, même teinte, même icône : la liste des libellés d'état est celle de l'application, pas du kit.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran et téléphone | l'état de la fiche est sous le titre (`lcPageHeaderSubtitle`, D735 q22) : point d'état et mot |
| Ligne de tableau | colonne « État » : point d'état et mot ; pastille seulement pour échu et retard |
| Carte de liste, téléphone | titre à gauche, état à droite, même forme que dans le tableau (D727) |
| Dialogue, feuille | point d'état et mot en tête du contenu, si l'objet en a un (à confirmer) |
| Formulaire | pas d'état d'objet ; l'état d'un champ est K-03 |

**États du composant** : pas de survol ni de focus (un état n'est pas interactif) ; jamais animé (DESIGN.md « Don't » : `lc-badge [status]` change d'un coup).

**Interdit** : pastille pour un simple état ; couleur seule sans mot ; vert pour « bon » (le jeton `success` existe dans le thème, mais la règle ne l'emploie pas pour un état : D581 « plus de vert pour « en ordre », D736 q12 pour la réussite ; décisions de l'utilisateur consignées dans le projet Syndeo) ; violet ; fond coloré derrière le point ; coins à 4 px.

**Source** : n° 48 (remplacé, voir plus haut), n° 49, 50 et 88 ; D581 ; D735 q6 et q22 ; D736 q5 ; D727. Règle de couleur d'état : [C-06](../../.claude/skills/common-ui-rules/references/fiches/C-06-couleur-d-etat.md). Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : le mot vient du tableau des libellés d'état de l'application ; « Échu depuis … », « Avant le … » (R-40).


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **n° 50** (règles d'origine : DON-31 ; COU-03 remplacée par le choix n° 50 pour l'état dans une liste (point et mot, pas une icône)) : Marquer un état dans une liste : Petit point coloré et mot, sans fond
- **MSG-19** : Une pastille n'est jamais un aplat plein : fond clair de sa teinte, texte d'une nuance plus foncée, pour qu'un tableau entier reste calme. Code : `badge.component.css:120-122,147` (conteneur d'erreur et son texte) ; le « 12 % » du texte d'origine n'est pas vérifié, on écrit « fond clair de la teinte ». Voisines : « Interdit : fond coloré derrière le point » et n° 88.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

# K-01 · Bouton (`button[lcButton]`, `a[lcButton]`)        Classe : D    Statut : en vigueur (une partie du code reste à aligner)

**Rôle** : faire une action ou aller ailleurs. Une seule façon par intention : principale, secondaire, de ligne, icône seule, destructive.

**Composant du kit** : `LcButtonComponent` (`packages/angular/src/lib/button/button.component.ts:42-55`). Entrées : `themeColor`, `fillMode` (`solid` | `outline` | `flat`), `size`, `rounded`, `loading`, `iconOnly`, `fullWidth`, `pressed`.

| Intention | Réglage | Source |
|---|---|---|
| Action principale (une par zone) | `solid`, `themeColor="primary"`, `size="medium"` (44 px) | DESIGN.md « Boutons » ; D736 q7 |
| Secondaire visible (Annuler, Exporter, Ajouter sous une liste de saisie…) | `outline`, `themeColor="neutral"` : contour gris (`neutral`), un seul bleu (`primary`) à l'écran, celui de l'action principale (exception : le bouton-lien de K-14, D738 q23) | D736 q7, q8 |
| Action de ligne, tertiaire | `flat`, `themeColor="neutral"`, `size="small"` (zone cliquable gardée à 44 px) | DESIGN.md « Boutons » |
| Déclencheur d'une action destructive | `outline` ou `flat`, `neutral` ; jamais `error` | n° 97 ; R-86 |
| Confirmation d'une action destructive | `solid`, `themeColor="error"`, seulement dans le dialogue (D738 q16 ; le n° 97 vise l'item « Supprimer » d'un menu) | D738 q16 ; DESIGN.md « La règle du rouge » |
| Icône seule | `iconOnly` + `aria-label` obligatoire (verbe + objet) ; info-bulle du même texte : K-21 | DESIGN.md « Noms accessibles » |
| Icône avec le mot dessous, sans cadre (Modifier, ⋮ « Plus » en tête de page ; « Supprimer » n'en fait pas partie : dernier du menu « Plus », en rouge, D738 q18, voir K-10) | **manque au kit** : bouton `flat` `neutral` dont l'icône est au-dessus du libellé, cible de 44 px, même nom accessible que le texte visible | D737 E |
| Retirer, seule action d'une ligne | `flat`, `neutral`, `small`, `iconOnly`, icône `trash-2` : sur ordinateur elle apparaît au survol de la ligne et au focus clavier ; sur téléphone, petit bouton `trash-2` avec le mot « Retirer ». Nom accessible et info-bulle : action et objet. Même icône que « Supprimer » : le mot les distingue | D738 q19 ; K-10 |
| Étape d'un parcours : « Retour » et « Continuer » | « Retour » : `outline`, `neutral`, `chevron-left` avant, à gauche du pied de formulaire ; « Continuer » : `solid`, `primary`, `chevron-right` après, à droite de « Retour ». Fil d'étapes : K-19 | tableau « Actions et icônes » de DESIGN.md du kit (lignes « Étape précédente » et « Continuer ») ; aucun choix daté de l'utilisateur : **(à confirmer)** |

Plus de `size="large"` ni de `themeColor="warning"` (D736 q7). Les deux existent encore dans le type (`core/types.ts:2,4`).

**Selon l'endroit** : cette fiche ne porte que la forme du bouton (plein, 44 px, place réservée, pied d'action). Quel bouton à quel endroit (tête de page, ligne, carte, dialogue, formulaire) : [C-02 actions selon l'endroit](../../.claude/skills/common-ui-rules/references/fiches/C-02-actions-selon-l-endroit.md), seule porteuse du tableau (n° 67, D737 E). Retour de page : K-12 ; confirmation : K-04 ; menu ⋮ : K-10.

**Coins** : jeton de rayon du thème (champ et bouton), valeur choisie par le projet (exemple d'application : choix n° 1, décision de l'utilisateur consignée dans le projet Syndeo). Un rayon vient d'un jeton, jamais d'une valeur en dur. L'espace de 8 px entre un libellé et son champ est le n° 16 (K-03), pas le n° 1.

**États** : survol 8 % et appui 12 % de la couleur du texte ; focus : anneau de 2 px décalé de 2 px, au clavier seulement ; `loading` = `aria-busy`, clics ignorés, largeur conservée ; désactivé 38 % d'opacité, mais bouton **focalisable** avec `aria-disabled="true"` (`button.component.ts:70`) et la raison dans l'info-bulle (n° 74 ; info-bulle : K-21). Sur téléphone, où une info-bulle n'existe pas, la raison s'écrit près du bouton (proposé, à confirmer).

**Interdit** : deux `solid` dans la même zone ; `error` hors confirmation (exception : « Réessayer » d'une bulle de message en échec, ECR-62, D738 q21) ; un bouton icône sans nom accessible ; « + » seul en haut de page sur téléphone (C-02) ; un bouton grisé sans raison lisible.

**Source** : DESIGN.md du kit « Boutons », « Actions et icônes » ; info-bulle : K-21 ; D736 q7 et q8 ; D737 E ; n° 29, 67, 74, 97. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : verbe à l'infinitif, sans point, un seul verbe par action (voir [C-03](../../.claude/skills/common-ui-rules/references/fiches/C-03-vocabulaire-et-confirmation.md)).


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **ESP-03** : Dans un bouton ou une pastille, la marge de côté vaut 1,5 à 2 fois la marge du haut (les lignes de texte portent déjà de l'air).
- **FRM-25** : Le texte d'un bouton paraît bas : le centrer sur les capitales avec `text-box: trim-both cap alphabetic` là où c'est pris en charge, sinon le remonter d'environ 2 px.
- **CTL-03** : Dès l'appui, le bouton passe en « en cours » (une intention, une requête ; garde aussi dans le code et clé d'idempotence côté serveur) : largeur gardée, indicateur à la place du libellé, second clic ignoré, focus conservé, aria-busy. « Désactivé » et « en cours » sont deux états distincts.
- **CTL-04** : À la réussite, l'indicateur du bouton devient une coche un instant avant la suite ; à l'échec, le bouton revient à l'état initial et affiche la raison. Le bouton se réactive à la réponse réelle, jamais sur une minuterie.
- **CTL-05** : Chaque bouton d'un dialogue, croix de fermeture comprise, répond au survol (8 %) et à l'appui (12 %).
- **ACT-07** : Le rouge (`error`) est un budget : seulement pour la destruction ; un bouton « Se déconnecter » en rouge (`error`) banalise « Supprimer ».
- **MOB-01** : Au doigt, la zone d'appui fait 44 px de haut au moins (bouton, ligne, déclencheur), même si l'élément paraît plus petit. À la souris, la mise en page dense reste. Tester le pointeur (hover: hover, pointer: coarse), pas la largeur de l'écran ni le type d'appareil : une tablette avec souris garde le survol.
- **ACC-07** : Un bouton Copier annonce « Copié » dans une zone aria-live (role="status") : un changement d'icône seul est muet pour un lecteur d'écran.
- **ECR-57** : Le bouton « Copier » change son icône en coche à l'instant de la copie, pendant 2 s, puis la rend ; l'annonce vocale dit « Copié ».
- **ECR-58** : « Copier » écrit la valeur brute dans le presse-papiers, pas le texte mis en forme (retours à la ligne, caractères invisibles).
- **ECR-59** : Si l'API du presse-papiers échoue (origine non sécurisée), prévois un repli (sélectionner le texte) et un message : un bouton silencieux ment.
- **n° 69** (règles d'origine : ACT-05) : Supprimer en maintenant le bouton appuyé : Maintenir 300 ms pour retirer. Composant : `[lcLongPress]`. L'appui maintenu remplace la fenêtre de confirmation d'une suppression (D1186), pour un bouton visible, quand il n'y a rien à lire ni à saisir avant [proposé] ; [proposé] 1000 ms par défaut dans ce cas. Aspect d'une suppression (choix de l'utilisateur du 2026-12-27, sur rendus A et B) : bouton neutre au repos, icône `trash-2` devant le mot, anneau rouge (`--lc-long-press-color` à `error`) pendant l'appui ; le rouge plein est réservé à une opération dangereuse.
- **n° 99** : Cibles tactiles de la croix des messages et des jours du calendrier : 44 px partout

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

# K-05 · Toast et bandeau        Classe : D    Statut : en vigueur ; durées codées ; pile et couleur de réussite pas encore codées

**Rôle** : dire ce qui vient de se passer (toast) ou ce qui dure (bandeau), sans bloquer.

**Composants du kit** : `LcToastService.show({ kind, message, action?, durationMs? })` + `lc-toast-outlet` (`feedback/src/toast/toast.service.ts:5-11`) ; `kind` = `info` | `success` | `warning` | `error` ; `action: { label, run }` porte « Annuler » ; trois toasts au plus (MSG-04) ; l'erreur reste ; durée selon le texte sans `durationMs` (n° 51), [proposé] avec une action : 5 s au moins et pas de départ tant que la personne est au clavier. `lc-alert` (`kind`, `title`, `dismissible`, `live` ; `alert.component.ts:38-42`).

| Pour dire | Représentation | Source |
|---|---|---|
| « C'est fait » | toast de 4 s plus 1 s par 10 mots (n° 51), icône `circle-check` **grise** (`neutral`), pas de vert | MSG-01 ; D736 q12 |
| Action défaite possible | toast avec `action` « Annuler », **5 s** (n° 68) | n° 68 ; D735 q14 |
| Information sans urgence | `lc-alert` `info` | D735 q21 |
| État qui dure | `lc-alert` `warning` | (proposé, à confirmer : recommandation R-109, aucun choix de l'utilisateur) |
| Refus d'étape, échec dans un dialogue | `lc-alert` `error`, bandeau simple | D735 q22 |
| Erreur de chargement de page | K-13 | MSG-10 |
| Erreur de saisie | sous le champ (K-03) | n° 33 |
| Pas encore disponible | toast au clic, « Écran à venir » | D735 q16 |

**Durée et pile** (n° 51, 66 ; MSG-04) : une seule lecture, les durées sont celles du tableau ci-dessus et du n° 51 (réussite, action défaisable, avertissement ; l'erreur reste). Trois toasts au plus, le plus récent devant ; **sous 768 px, deux au plus** (2026-12-28) : une erreur, un succès ou une information s'affichent tout de suite, à côté du toast à action en cours ; sans action, le nouveau remplace le précédent, jamais une erreur ; quand une erreur et un toast à action tiennent les deux places, un succès est seulement annoncé. Seul un second toast à action attend la fin du premier, qui part alors à l'échéance même au clavier. L'annonce se fait quand le toast paraît.

**Jamais sur ce qu'on doit toucher** : la pile passe d'elle-même au-dessus de ce qui est ancré en bas (pied de `lc-sheet`, pied de `lc-dialog` en tiroir, `lc-message-composer`, barre d'onglets), clavier virtuel compris. Une action de page fixée par l'application se marque `data-lc-toast-anchor`. `--lc-toast-offset-block-end` et `--lc-toast-above-tabbar` restent respectés. Un tiroir du CDK couvrirait la pile : elle monte alors dans la couche supérieure du navigateur. Sous une feuille modale, seule une sortie de toasts placée dans la feuille se voit.

**Selon l'endroit** ([C-04](../../.claude/skills/common-ui-rules/references/fiches/C-04-quel-message-pour-quoi.md))

| Endroit | Représentation |
|---|---|
| Tête de page, grand écran et téléphone | bandeau `lc-alert` sous la tête, avant le contenu (à confirmer) |
| Ligne de tableau, carte de liste | l'effet d'une action de ligne s'annonce par un toast (à confirmer) |
| Dialogue, feuille | échec : `lc-alert` `error` dans le dialogue ; réussite : il se ferme, toast (à confirmer) |
| Formulaire | erreur sous le champ ; échec global : bandeau `error` en tête (à confirmer) |
| Place du toast (MSG-03) | une seule position pour tous les toasts : en bas à droite sur ordinateur ; sous 768 px (seuil du téléphone de K-18), en bas, sur toute la largeur, au-dessus de la barre du bas et de ce qui y est ancré ; jamais sur l'action principale (D738 q26 ; écart de code connu : le code coupe encore à 480 px, `toast-outlet.component.css:6-7,16-19`, `ui-angular.css:334`) ; un pied d'action collant se compense par `--lc-toast-offset-block-end` (variable lue par `toast-outlet.component.css:6`, absente des fichiers de jetons : **jeton à ajouter au thème**, liste unique dans `regles-hors-fiche.md`) |

**Texte et action** : le texte garde la place ; l'action passe dessous quand la ligne est trop étroite.

**Cibles** : bouton d'action et croix de 36 px à la souris, 44 px au doigt (`pointer: coarse`), sans toast plus haut.

**États** : minuterie arrêtée au survol et au focus ; refermable (MSG-07) ; glissement pour fermer : absent.

**Temps restant** (demande de l'utilisateur, 2026-12-27) : un trait au bas du toast, qui raccourcit jusqu'à son départ ; en pause avec la minuterie ; aucun sur une erreur, qui reste. [proposé] : de la couleur du liseré ; caché sous mouvement réduit.

**Interdit** : bandeau de succès ; vert pour une réussite ; toast pour une erreur de champ ; information indispensable dans un toast seul.

**Source** : MSG-01, MSG-03, MSG-04 ; n° 51, 66, 68 ; D735 q14, q16, q21, q22 ; D736 q12 ; D581. Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : phrase courte au passé (« Élément retiré » ; exemple générique) ; « Annuler ».


## Règles portées

Chaque règle est portée par cette fiche seule ; les autres fiches y renvoient. Identifiants : DESIGN.md du kit, « Règles d'interface détaillées » ; « n° » : choix de l'utilisateur du 2026-12-20, « Décisions du 2026-12-20 ».

- **MSG-03** : Une seule position pour tous les toasts : bas droite sur ordinateur, jamais sur le bouton principal. Dans le code : en bas à droite sur ordinateur, sous 768 px (seuil de K-18, D738 q26 ; le code est encore à 480 px) en bas sur toute la largeur, 16 px au-dessus de la barre du bas (le texte d'origine disait « bas centre » sur téléphone, et la question « en haut sur téléphone ? » reste sans choix de l'utilisateur). Voir le tableau « Selon l'endroit ».
- **MSG-04** : Trois toasts au plus empilés, le plus récent devant ; jamais plusieurs dialogues à la fois (la seconde moitié : K-04).
- **MSG-06** : Quand le même message arrive deux fois, mettre à jour le toast existant avec un compteur au lieu d'en empiler un second.
- **MSG-07** : Un toast est toujours refermable : bouton de fermeture, glissement sur téléphone, pause au survol ; sinon c'est un dialogue.
- **MSG-08** : Chaque type de toast a une icône et un liseré de couleur à gauche : une teinte de fond seule ne suffit pas. [réussite : coche grise (`neutral`), liseré neutre (`neutral`) : D736 q12]
- **ACC-06** : Un message d'état (alerte, chargement, total, copie réussie) est dans un conteneur role="status" : le lecteur d'écran l'annonce sans prendre le focus.
- **n° 51** (règles d'origine : MSG-02 ; ECR-28 pour la durée du toast seulement) : Combien de temps reste un toast : 4 s + 1 s par 10 mots, avertissement 7 s, l'erreur reste
- **n° 66** : Pile de messages éphémères : Pile : le plus récent devant

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

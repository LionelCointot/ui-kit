# K-14 · Lien        Classe : D    Statut : en vigueur ; aucun composant dédié

**Rôle** : aller vers un autre écran ou un autre site. Une action est un bouton, un lien est un `<a>`.

**Composant du kit** : aucun composant de lien de texte ; un bouton-lien est `a[lcButton]` (K-01).

**Une seule façon**
- **Titre d'une ligne qui ouvre l'élément** : texte normal, demi-gras, souligné au survol, cible de 44 px sur téléphone ; **un seul lien par ligne**, pas de bouton « Ouvrir » à côté (D736 q9).
- **Lien dans une phrase** : couleur `primary`, souligné (D736 q9).
- **Bouton-lien vers un écran** (**à trancher** : `flat` `primary` est un second bleu à l'écran, alors que D736 q7 dit « un seul bleu à l'écran, celui de l'action principale » ; D736 q9 ne parle que du titre de ligne et du lien de phrase ; la source du bouton-lien est le tableau « Actions et icônes » de DESIGN.md du kit) : `a[lcButton]` `flat` `primary`, `arrow-right` après, « Ouvrir <objet> » ou « Voir <destination> » ; `solid` seulement si c'est l'action de la carte.
- **Lien externe** : `a[lcButton]` `flat` `neutral`, `external-link` après, `target="_blank"`.
- « Voir le détail » seulement sans titre cliquable.

**Selon l'endroit**

| Endroit | Représentation |
|---|---|
| Tête de page | retour : K-12 ; pas d'autre lien |
| Ligne de tableau | le titre de la ligne est le lien ; l'icône d'action est un bouton |
| Carte de liste, téléphone | le titre de la carte est le lien (à confirmer) |
| Dialogue, formulaire | lien dans une phrase seulement (à confirmer) |

**États** : survol : souligné · focus : anneau.

**Interdit** : `div` cliquable ; lien sans souligné dans une phrase ; deux liens vers la même cible dans une ligne.

**Source** : D736 q9 ; DESIGN.md « Actions et icônes » (Aller vers, Lien externe). Les D-numéros sont des décisions de l'utilisateur, consignées dans le projet Syndeo.

**Image cible** : à produire.

**Textes** : verbe + objet.

## Règles portées

Aucune règle de la liste du kit ne vise cet élément seul ; ses règles viennent des fiches voisines et du skill commun.

**Changer cette fiche : seulement par un choix de l'utilisateur sur rendus A et B (D734).**

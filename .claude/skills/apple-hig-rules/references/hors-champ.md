# Ce qu'Apple ne dit pas

Ces points ont été cherchés dans les pages lues le 2026-12-10 et n'y figurent pas. **Il n'existe pas de « règle Apple » pour eux.** Ne pas en inventer une, ne pas citer Apple de mémoire, ne pas reprendre un ancien chiffre retiré des pages (par exemple l'ancienne fourchette « trois à cinq » pour les onglets).

## Que faire quand la question tombe ici

1. Le dire en clair : « Apple ne donne pas de règle sur ce point (pages lues le 2026-12-10) ».
2. S'appuyer sur une autre source, nommée comme telle : le `DESIGN.md` du projet, le skill `frontend-guidelines`, le skill `modern-web-guidance` s'il est présent, ou un texte lu à sa source (WCAG sur le site du W3C, par exemple). Jamais sous le nom d'Apple.
3. Si aucune source ne tranche : c'est un choix du projet, à proposer à l'utilisateur et à écrire dans `DESIGN.md`.

Les plus fréquents en conception web : **messages transitoires** (toasts, bandeaux), **durées et courbes d'animation**, **écran « aucun résultat »** d'une recherche, **marges et largeur de lecture chiffrées**, **contraste des éléments non textuels** (icônes, bordures, anneau de focus), **façon de marquer un champ obligatoire ou facultatif**.

## Liste par thème

| Thème | Ce qui manque |
|---|---|
| Navigation | Nombre maximal d'onglets sur iPhone (l'ancienne fourchette « trois à cinq » a disparu) ; libellé du bouton Retour égal au titre de l'écran précédent ; profondeur maximale de navigation ; règles des boutons Précédent et Suivant de la barre d'outils Mac ; page autonome « Navigation bars » (fondue dans Toolbars). |
| Recherche | Bouton « Annuler » du champ de recherche sur iPhone (seul le bouton d'effacement est décrit) ; délai avant de lancer la recherche pendant la frappe ; nombre de suggestions ou de résultats ; écran « aucun résultat ». |
| Mise en page | Marges en points pour iPhone ou Mac ; largeur de lecture chiffrée (en caractères ou en points) ; tableaux de tailles d'écran ; équivalence entre point Apple et pixel CSS ; taille chiffrée des cibles sur Mac tactile ; espacements et hauteurs de lignes de tableau sur Mac. |
| Typographie | Longueur de ligne ; équivalent de Dynamic Type sur Mac ; taille minimale de texte imposée par l'App Store. |
| Couleur | Seuil de contraste pour les éléments non textuels (icônes, bordures, anneau de focus) ; valeurs APCA ; valeurs des couleurs système et des fonds « base » et « elevated » (tableaux en images) ; nombre maximal de couleurs d'accent ; correspondance couleur et sens sur la page Color (seul Buttons dit que le bouton destructeur prend le rouge du système). |
| Matériaux | Nombre maximal de couches de verre (seulement « avoid […] layering ») ; recette de repli pour un verre fait main sous « Reduce Transparency » ; section sur la transparence dans la page Accessibility ; valeurs de flou, d'opacité ou de saturation (seul le voile de 35 % est chiffré) ; règle propre au Mac pour Liquid Glass. |
| Mouvement | Durées et courbes d'animation ; règles différentes pour iPhone et Mac ; fréquence de clignotement maximale. |
| Retours | Composant de message transitoire (toast, bandeau) ; nombre maximal de boutons d'une feuille d'actions sur iPhone ou Mac (le chiffre de quatre ne vaut que pour l'Apple Watch) ; fermeture d'une feuille par Échap ; place d'Annuler et de Terminé dans une feuille Mac ; fermeture d'une modale par clic sur le fond ; phrase explicite « pas d'infobulle sur iPhone » ; délai d'apparition d'une infobulle. |
| Saisie | Quel clavier pour quel champ (seule la liste des claviers existe) ; règle de remplissage automatique ; façon de signaler un champ obligatoire ou facultatif ; correction et majuscules automatiques ; comportement d'Entrée dans un champ multiligne ou un formulaire long. |
| Accessibilité | Contraste ou épaisseur de l'anneau de focus ; règle de rédaction des noms accessibles dans le HIG (casse, longueur) ; lien entre les réglages de texte d'iOS et les pages web dans Safari. |
| Chargement et erreurs | Page dédiée aux écrans vides ou aux erreurs ; durées (délai avant d'afficher un indicateur, délai d'expiration) ; le mot « skeleton » ; longueur maximale d'un message d'erreur en ligne. |
| Portée générale | Règles écrites pour les applications web ou pour Safari dans les HIG ; règle « must » de l'App Store sur ces sujets (les règles de l'App Store n'ont été fouillées que par mots-clés). |

## Ce qui s'en approche sans être une règle

- Verre fait main sous « Reduce Transparency » : Apple ne donne aucune recette de remplacement ; c'est le système qui rend son propre verre plus dépoli. Une page web qui imite le verre ne profite pas de cette correction. Seules règles disponibles : MAT-17 (tester) et MAT-01 (pas de verre dans le contenu).
- Chargement : Apple ne dit pas « skeleton » mais « placeholder text, graphics, or animations » (ETA-03).
- Toast : rien. Les règles voisines sont RET-57 (état près de ce qu'il décrit), RET-60 (pas de fermeture sur minuterie) et ACC-10 (bandeaux temporaires annoncés au lecteur d'écran) ; elles ne décrivent pas un composant.

# Fiches d'éléments du kit

Une fiche par élément du kit, une seule façon par rôle, avec le tableau « Selon l'endroit » (tête de page sur grand écran et sur téléphone, ligne de tableau, carte de liste sur téléphone, dialogue ou feuille, formulaire) et les règles qu'elle porte (« Règles portées »). Les règles valent pour tout projet qui consomme le kit. Une fiche ne change que par un choix de l'utilisateur sur rendus A et B (D734, décision de l'utilisateur consignée dans le projet Syndeo).

| Fiche | Règle en une phrase |
|---|---|
| [K-01 bouton](K-01-bouton.md) | principale pleine, secondaire en contour gris, ligne plate grise ; icône seule avec nom accessible |
| [K-02 état](K-02-etat.md) | quatre teintes sans vert, point et mot ; pastille ronde seulement pour l'échu et le retard |
| [K-03 champ](K-03-champ.md) | libellé au-dessus, erreur sous le champ, focus sur la première erreur |
| [K-04 dialogue et feuille](K-04-dialogue-et-feuille.md) | verbes en miroir pour confirmer, focus sur le bouton qui garde |
| [K-05 toast et bandeau](K-05-toast-et-bandeau.md) | réussite en toast gris, « Annuler » par action, information et erreur en bandeau |
| [K-06 tableau et liste](K-06-tableau-et-liste.md) | une seule hauteur de ligne, colonnes triables par défaut, cartes sur téléphone |
| [K-07 carte de contenu](K-07-carte-de-contenu.md) | cadre fin sans ombre, couleur du fond, titre de carte d'une seule taille |
| [K-08 section pliable](K-08-section-pliable.md) | encadrée, flèche à droite en quart de tour (manque au kit) |
| [K-09 onglets et contrôle segmenté](K-09-onglets-et-controle-segmente.md) | onglet dans l'adresse ; segmenté sur téléphone |
| [K-10 menu d'actions](K-10-menu-d-actions.md) | une action seule, plusieurs : le menu ⋮ seulement |
| [K-11 carte de chiffre](K-11-carte-de-chiffre.md) | neutre, tabulaire, au plus une carte pleine (à confirmer) |
| [K-12 tête de page](K-12-tete-de-page.md) | retour en chevron seul, action principale en bas sur téléphone (manque au kit) |
| [K-13 états de page](K-13-etats-de-page.md) | vide avec une action, squelette après un court délai, erreur avec « Réessayer » |
| [K-14 lien](K-14-lien.md) | titre de ligne = le lien ; lien de phrase souligné |
| [K-15 icône](K-15-icone.md) | taille selon le contexte, jamais seule sans nom |
| [K-16 libellé et valeur](K-16-libelle-et-valeur.md) | `lc-description-list`, en ligne ou empilé selon la largeur |
| [K-17 étiquette et marque](K-17-etiquette-et-marque.md) | étiquette de catégorie grise ; avatar photo puis initiales |
| [K-18 coque d'application](K-18-coque-d-application.md) | menu, en-tête, barre du bas ; barre d'icônes sur tablette |
| [K-19 étapes](K-19-etapes.md) | `lc-stepper` ; l'application tient l'étape, une seule forme de progression |
| [K-20 envoi de fichier](K-20-envoi-de-fichier.md) | `lc-file-upload` ; progression honnête, « Réessayer » sur la ligne, un fichier par ligne |
| [K-21 info-bulle](K-21-info-bulle.md) | `lcTooltip` ; un indice d'une phrase, absent au toucher, jeton de couleur à ajouter au thème |
| [K-22 calendrier d'événements](K-22-calendrier.md) | `lc-event-calendar` ; des tuiles au mois, barres sur ordinateur, points et traits en étroit, la liste du jour à l'application |
| [K-23 vignette et visionneuse](K-23-image-et-vignette.md) | `lc-thumbnail` avec une seule action sur le coin ; toucher ouvre `LcImageViewerService` en plein écran |

Légende : « (à confirmer) » et « (proposé, à confirmer) » = proposition, pas une décision de l'utilisateur ; à soumettre sur rendus A et B avant de coder (D734). « à trancher » = deux règles ou choix se contredisent, question à poser à l'utilisateur. Une couleur nommée dans une règle (rouge, orange, gris, bleu…) désigne le rôle de couleur du thème, c'est-à-dire le jeton (`error`, `warning`, `neutral`, `primary`…), jamais une valeur écrite en dur.

Hors fiche : [regles-hors-fiche.md](regles-hors-fiche.md) (règles transversales ou de composants sans fiche). Contrôle : `python3 docs/fiches/couverture.py` (aucune règle du kit ni aucun choix rangé dans le kit ne doit manquer).

Autres dossiers : règles d'écran communes dans le skill `common-ui-rules` (`.claude/skills/common-ui-rules/references/fiches/`, fiches C-01 à C-08) ; assemblages propres à une application dans le dépôt de l'application.

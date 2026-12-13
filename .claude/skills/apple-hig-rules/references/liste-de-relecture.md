# Liste de relecture

392 contrôles, un par règle, rangés par force (la plus forte présente dans la case), puis par thème. Chaque ligne renvoie à sa fiche par l'identifiant.
Aucune règle d'Apple n'est une obligation pour une application web : un écart à une règle ferme se signale comme écart aux lignes directrices d'Apple, pas comme une non-conformité légale.
Avant de signaler un écart, lire la section « Choix sur les règles d'Apple » du `DESIGN.md` du projet : un choix écrit là prime.

## Fermes (107)

Le verbe d'Apple ne laisse pas de choix (Always, Never, Don't, Must, Make sure, Ensure, Be sure, Only use, « only » restrictif, Refrain, essential, needs). Quand la case mêle deux forces, la règle est rangée ici et la force exacte est rappelée : seule la partie ferme l'est.

### Navigation (`navigation.md`)

- [ ] **NAV-02** La barre d'onglets reste visible, sauf sous une modale. Portée : Les deux.
- [ ] **NAV-06** Ne jamais cacher ni griser un onglet ; expliquer pourquoi il est vide. Portée : Les deux.
- [ ] **NAV-09** Titre utile à chaque écran, jamais le nom de l'application. Portée : Les deux.
- [ ] **NAV-12** Retour et Fermer avec les symboles standard, sans le mot. Portée : Les deux. Force : Ferme (pas de mot), conseil (symboles).
- [ ] **NAV-13** Une seule action principale, du côté droit. Portée : Les deux. Force : Ferme (« Only »).
- [ ] **NAV-26** Ordinateur : ne pas créer soi-même le menu de débordement. Portée : Ordinateur.
- [ ] **NAV-27** Téléphone : un menu « Plus » pour le reste. Portée : Téléphone. Force : Ferme (« only », barre principale), consigne (menu « Plus »).
- [ ] **NAV-28** Navigation visuellement séparée du contenu. Portée : Les deux.

### Mise en page et cibles (`mise-en-page-et-cibles.md`)

- [ ] **MEP-01** Respecter la zone sûre (encoche, barres du système). Portée : Les deux (surtout téléphone).
- [ ] **MEP-04** Mêmes fonctions quelle que soit la place. Portée : Les deux.
- [ ] **MEP-15** Zone de frappe d'un bouton : 44 x 44 points, pointeur compris. Portée : Les deux. Force : Ferme (« needs »), posée « as a general rule ».
- [ ] **MEP-17** Un état appuyé pour tout bouton personnalisé. Portée : Les deux.

### Typographie (`typographie.md`)

- [ ] **TYP-04** La hiérarchie reste lisible quand le texte grossit. Portée : Les deux.
- [ ] **TYP-06** Texte agrandissable, idéalement jusqu'à 200 %. Portée : Les deux. Force : Ferme (pouvoir agrandir), conseil (200 %).
- [ ] **TYP-07** La mise en page tient à toutes les tailles de texte. Portée : Téléphone.
- [ ] **TYP-12** Une police propre doit suivre les réglages comme celle du système. Portée : Les deux.
- [ ] **TYP-13** Ne pas embarquer les polices du système. Portée : Les deux.

### Couleur, contraste et mode sombre (`couleur-et-mode-sombre.md`)

- [ ] **COU-01** Contraste : jamais sous 4,5:1, 7:1 visé pour le petit texte. Portée : Les deux. Force : Ferme (4,5:1), conseil (7:1).
- [ ] **COU-03** Contraste insuffisant par défaut : offrir un jeu plus contrasté. Portée : Les deux.
- [ ] **COU-04** Vérifier le contraste en clair et en sombre. Portée : Les deux.
- [ ] **COU-05** Quatre versions de chaque couleur propre. Portée : Les deux.
- [ ] **COU-06** Jamais la couleur seule. Portée : Les deux.
- [ ] **COU-11** Couleur rare sur les commandes ; fond coloré pour la seule action principale. Portée : Les deux. Force : Consigne (rare), ferme (pas plusieurs fonds colorés).
- [ ] **COU-13** Lisible au repos, même si du contenu coloré passe dessous. Portée : Les deux.
- [ ] **COU-15** Réussi dans les deux apparences, y compris en bascule automatique. Portée : Les deux.
- [ ] **COU-17** Tester le mode sombre avec contraste accru et transparence réduite. Portée : Les deux.

### Matériaux et verre (Liquid Glass) (`materiaux-verre.md`)

- [ ] **MAT-01** Pas de verre dans le contenu. Portée : Les deux.
- [ ] **MAT-04** Pas de verre sur du verre. Portée : Les deux. Force : Ferme (« always »).
- [ ] **MAT-09** Verre très transparent seulement sur une image ou une vidéo. Portée : Les deux.
- [ ] **MAT-11** Ne jamais mélanger les deux variantes. Portée : Les deux. Force : Ferme (« never »).
- [ ] **MAT-17** Tester les éléments faits main avec les réglages d'accessibilité. Portée : Les deux.

### Mouvement (`mouvement.md`)

- [ ] **MOU-01** Pas de mouvement gratuit. Portée : Les deux.
- [ ] **MOU-02** Le mouvement n'est jamais le seul moyen de dire quelque chose. Portée : Les deux.
- [ ] **MOU-05** Ne pas faire attendre la fin d'une animation. Portée : Les deux. Force : Consigne, ferme nuancé par « As much as possible ».
- [ ] **MOU-07** Réglage « Reduce Motion » : réduire zooms, agrandissements et mouvements en périphérie. Portée : Les deux.

### Retours, alertes, modales et menus (`retours-alertes-modales.md`)

- [ ] **RET-04** Prévenir seulement d'une perte inattendue et définitive. Portée : Les deux. Force : Consigne, ferme (« don't warn »).
- [ ] **RET-08** Texte explicatif seulement s'il apporte quelque chose. Portée : Les deux. Force : Ferme (« only »), conseil (« Avoid »).
- [ ] **RET-10** Toujours « Annuler » pour annuler ; « OK » seulement pour informer. Portée : Les deux. Force : Ferme (« Cancel »), conseil (« OK »).
- [ ] **RET-11** Bouton par défaut à droite d'une rangée ou en haut d'une pile. Portée : Les deux. Force : Ferme (bouton par défaut).
- [ ] **RET-13** Annuler n'est jamais le bouton par défaut. Portée : Les deux.
- [ ] **RET-15** Jamais de rôle principal sur un bouton destructeur. Portée : Les deux.
- [ ] **RET-20** Ordinateur : symbole d'avertissement rare. Portée : Ordinateur. Force : Consigne, ferme.
- [ ] **RET-24** Modale seulement si elle apporte un vrai bénéfice. Portée : Les deux. Force : Ferme (« only »).
- [ ] **RET-27** Toujours une sortie évidente. Portée : Les deux, place différente.
- [ ] **RET-28** Demander avant de fermer si du travail serait perdu. Portée : Les deux.
- [ ] **RET-30** Jamais deux alertes à la fois. Portée : Les deux.
- [ ] **RET-31** Une seule feuille à la fois. Portée : Les deux. Force : Ferme (« only »).
- [ ] **RET-32** « Terminé » toujours avec « Annuler » (ou « Retour »). Portée : Les deux. Force : Ferme, conseil.
- [ ] **RET-37** Fenêtre contextuelle pour peu de contenu, flèche vers son origine. Portée : Les deux. Force : Consigne, ferme.
- [ ] **RET-38** Fermeture automatique : toujours enregistrer. Portée : Les deux.
- [ ] **RET-39** Jamais de fenêtres contextuelles en cascade. Portée : Les deux.
- [ ] **RET-45** Tout ce qui est au clic droit existe aussi à l'écran. Portée : Les deux.
- [ ] **RET-49** Infobulle : seulement la commande visée. Portée : Ordinateur. Force : Ferme (« only »).
- [ ] **RET-55** Ne pas écrire « cliquer » sur téléphone ni « toucher » sur ordinateur. Portée : Les deux.
- [ ] **RET-56** Tous les retours sont accessibles. Portée : Les deux.
- [ ] **RET-63** Une pastille ne porte jamais seule l'essentiel. Portée : Les deux.

### Saisie et clavier (`saisie-et-clavier.md`)

- [ ] **SAI-05** Ordre logique au passage d'un champ à l'autre. Portée : Les deux.
- [ ] **SAI-06** Champ masqué pour un mot de passe. Portée : Les deux.
- [ ] **SAI-07** Jamais de mot de passe prérempli. Portée : Les deux.
- [ ] **SAI-08** Ne pas demander ce qu'on peut connaître. Portée : Les deux.
- [ ] **SAI-12** Formats de nombres selon la langue. Portée : Les deux. Force : Consigne, ferme.
- [ ] **SAI-13** Valider au bon moment (e-mail en quittant le champ ; identifiant et mot de passe avant). Portée : Les deux. Force : Consigne (e-mail), ferme (identifiant et mot de passe).
- [ ] **SAI-15** Dire clairement ce qui est obligatoire. Portée : Les deux.
- [ ] **SAI-23** Respecter les raccourcis standard. Portée : Les deux. Force : Consigne, ferme nuancé par « In general ».
- [ ] **SAI-24** Raccourcis propres : seulement pour le plus fréquent. Portée : Les deux. Force : Ferme (« only »).
- [ ] **SAI-25** Commande d'abord, jamais Contrôle ; ordre d'affichage fixe. Portée : Ordinateur. Force : Conseil, ferme (ordre).

### Accessibilité (`accessibilite.md`)

- [ ] **ACC-01** Un nom pour chaque élément clé, tenu à jour. Portée : Les deux. Force : Consigne, ferme (à jour).
- [ ] **ACC-08** Ni type ni état dans le nom. Portée : Les deux.
- [ ] **ACC-18** Une autre voie que le geste. Portée : Les deux.
- [ ] **ACC-24** Ordinateur tactile : le toucher n'est jamais la seule voie. Portée : Ordinateur.

### Écrans vides, chargement et erreurs (`vides-chargement-erreurs.md`)

- [ ] **ETA-02** Écran vide : rien d'indispensable dedans. Portée : Les deux.
- [ ] **ETA-09** Ne pas passer d'un cercle à une barre. Portée : Les deux.
- [ ] **ETA-14** Téléphone : mise à jour automatique, pas seulement « tirer pour actualiser ». Portée : Téléphone. Force : Consigne, ferme.
- [ ] **ETA-16** Téléphone : écran de lancement presque identique au premier écran. Portée : Téléphone (sans objet sur Mac). Force : Consigne, ferme.
- [ ] **ETA-27** Les bons verbes selon l'appareil. Portée : Les deux.

### Commandes (`commandes.md`)

- [ ] **CMD-09** Les deux états se distinguent nettement, pas par la seule couleur. Portée : Les deux. Force : Ferme (états nets), conseil (« Avoid », couleur seule).
- [ ] **CMD-10** Téléphone : interrupteur seulement dans une ligne de liste ; ailleurs, bouton à bascule. Portée : Téléphone (section iOS, iPadOS). Force : Ferme (« only »), consigne (hors liste).
- [ ] **CMD-17** Un contrôle segmenté sert soit à choisir, soit à agir, jamais les deux. Portée : Les deux. Force : Consigne (« Keep »), ferme (« Don't »).
- [ ] **CMD-25** Triangle de dévoilement : un libellé qui dit ce qui s'affiche ou se cache. Portée : Les deux. Force : Consigne, ferme (« Make sure »).
- [ ] **CMD-31** Champ combiné : aucun élément de liste plus large que le champ. Portée : Ordinateur.

### Listes, tableaux, graphiques et fichiers (`listes-graphiques-fichiers.md`)

- [ ] **DON-04** En-têtes de colonnes : des noms courts, sans ponctuation finale. Portée : Les deux. Force : Consigne, ferme (« don't » : ponctuation finale).
- [ ] **DON-10** Téléphone : chevron pour entrer dans une ligne ; bouton d'information seulement pour informer. Portée : Téléphone et iPad. Force : Ferme (« only », bouton d'information), consigne (chevron).
- [ ] **DON-18** Largeur étroite : zone de tracé la plus large, étiquettes de l'axe vertical courtes. Portée : Les deux (largeur étroite). Force : Consigne (largeur), ferme (« ensure » : étiquettes courtes).
- [ ] **DON-19** Résumer en clair le message principal. Portée : Les deux. Force : Ferme (« essential »).
- [ ] **DON-20** Tout graphique accessible à tous. Portée : Les deux. Force : Ferme (« need »).
- [ ] **DON-21** Rien d'essentiel caché derrière une interaction. Portée : Les deux. Force : Consigne (interagir), ferme (« don't require »).
- [ ] **DON-24** Signaler un changement autrement que par l'animation. Portée : Les deux. Force : Consigne, ferme (« you need to »).
- [ ] **DON-26** Sans graphique sonore : décrire le type, les axes et les bornes. Portée : Les deux. Force : Ferme (« need »).
- [ ] **DON-27** Décider, selon le but, d'un nom accessible par marque ou par groupe de marques. Portée : Les deux. Force : Ferme (« you need to decide »), « often needs » décrit.
- [ ] **DON-34** Montrer si la destination accepte, seulement pendant le survol. Portée : Les deux. Force : Consigne, ferme (« only » : seulement pendant le survol).
- [ ] **DON-40** Ordinateur : signaler les modifications non enregistrées quand l'enregistrement automatique est coupé ; retirer la marque dès l'enregistrement. Portée : Ordinateur. Force : Ferme (« make sure », « be sure »).
- [ ] **DON-41** Extensions de fichier masquées par défaut, affichables, même choix partout. Portée : Les deux. Force : Consigne, ferme (« Be sure » : même choix partout).

### Principes de conception (`principes.md`)

- [ ] **PRI-03** Intentions claires dès le départ ; une raison à chaque demande d'autorisation ; dire ce qui est collecté et à quoi il sert. Portée : Les deux. Force : Ferme (« Make sure », intentions), consigne (raison, collecte).
- [ ] **PRI-04** Ne collecter que ce qui sert au fonctionnement. Portée : Les deux. Force : Ferme (« Only »).
- [ ] **PRI-07** Le plaisir ne gêne jamais la tâche. Portée : Les deux. Force : Ferme (« Don't »).

### Comptes, réglages, vie privée et notifications (`comptes-reglages-vie-privee.md`)

- [ ] **CPT-01** Un compte seulement si la fonction principale l'exige. Portée : Les deux. Force : Ferme (« only »).
- [ ] **CPT-04** Nommer la méthode de connexion, et seulement une méthode disponible ici. Portée : Les deux.
- [ ] **CPT-07** Qui permet de créer un compte permet de le supprimer, pas seulement de le désactiver. Portée : Les deux. Force : Ferme (« must »).
- [ ] **CPT-08** Suppression facile à lancer ; sinon un lien direct, jamais enfoui. Portée : Les deux. Force : Consigne, ferme (lien direct, pas enfoui).
- [ ] **CPT-10** Dire quand la suppression sera finie, et prévenir quand elle l'est. Portée : Les deux. Force : Consigne, ferme (« essential »).
- [ ] **CPT-11** Demander l'accès aux seules données utiles, par des demandes précises. Portée : Les deux. Force : Ferme (« only »), consigne (précises).
- [ ] **CPT-12** Demander une autorisation au moment du besoin. Portée : Les deux. Force : Ferme (« only »), conseil (« Ideally », à l'usage).
- [ ] **CPT-15** Écran avant la demande : un seul bouton, du type « Continuer » ou « Suivant », plutôt que « Autoriser ». Portée : Les deux. Force : Ferme (« only »), consigne (libellé).
- [ ] **CPT-16** Écran avant la demande : aucune autre action (sauf consentement légal), aucune sortie. Portée : Les deux. Force : Ferme (« Don't »).
- [ ] **CPT-24** Notification : une urgence honnête. Portée : Les deux. Force : Ferme (« essential »).
- [ ] **CPT-25** Pas de notification publicitaire sans accord explicite. Portée : Les deux. Force : Ferme (« Don't », « must »).
- [ ] **CPT-27** Les préférences de notification se changent dans l'application. Portée : Les deux. Force : Ferme (« Make sure », « must »).

## Consignes (193)

Impératif simple, « should » ou « it's important » : ce qu'Apple attend d'ordinaire. S'en écarter demande une raison.

### Navigation (`navigation.md`)

- [ ] **NAV-01** Les onglets servent à naviguer, jamais à agir. Portée : Les deux.
- [ ] **NAV-03** Peu d'onglets, sans chiffre fixé pour l'iPhone. Portée : Les deux.
- [ ] **NAV-07** Un libellé d'un mot sous chaque onglet. Portée : Les deux.
- [ ] **NAV-08** Pastille rouge seulement pour l'information critique. Portée : Les deux.
- [ ] **NAV-10** Titre court, moins de 15 caractères. Portée : Les deux. Force : Consigne (titre court), conseil (seuil de 15).
- [ ] **NAV-11** Grand titre qui se réduit au défilement. Portée : Téléphone.
- [ ] **NAV-14** Trois groupes d'actions au plus dans la barre. Portée : Les deux. Force : Consigne (peu de groupes), conseil (trois).
- [ ] **NAV-15** Grouper par fonction ; isoler navigation et actions critiques. Portée : Les deux.
- [ ] **NAV-16** Mêmes groupes, même place, sur tous les écrans. Portée : Les deux.
- [ ] **NAV-17** Ne pas coller un bouton texte et un bouton icône. Portée : Les deux.
- [ ] **NAV-21** Sélection toujours surlignée dans chaque colonne. Portée : Les deux.
- [ ] **NAV-23** Prévoir les largeurs intermédiaires. Portée : iPad (vaut pour toute fenêtre redimensionnable).
- [ ] **NAV-24** Ordinateur : plusieurs façons de rouvrir un volet masqué. Portée : Ordinateur.
- [ ] **NAV-25** Ordinateur : chaque bouton de la barre d'outils existe aussi ailleurs. Portée : Ordinateur.
- [ ] **NAV-29** Un nom lisible par le lecteur d'écran pour chaque icône. Portée : Les deux.

### Recherche (`recherche.md`)

- [ ] **REC-01** Recherche en bas s'il y a la place. Portée : Téléphone.
- [ ] **REC-02** En haut seulement si le bas est pris. Portée : Téléphone.
- [ ] **REC-03** Filtre d'une liste : au-dessus d'elle, collant au défilement. Portée : Téléphone. Force : Consigne (au-dessus), conseil (collant).
- [ ] **REC-04** Page de recherche pour explorer, bouton pour aller vite. Portée : Téléphone.
- [ ] **REC-05** Ordinateur : champ à droite de la barre du haut. Portée : Ordinateur.
- [ ] **REC-06** Ordinateur : en tête de la barre latérale pour filtrer le menu. Portée : Ordinateur.
- [ ] **REC-07** Rubrique dédiée quand la recherche sert à découvrir. Portée : iPad et Mac.
- [ ] **REC-09** Le texte indicatif dit ce qu'on peut chercher. Portée : Les deux.
- [ ] **REC-11** Proposer des suggestions. Portée : Les deux.
- [ ] **REC-12** Historique de recherche effaçable. Portée : Les deux.
- [ ] **REC-13** Résultats les plus pertinents en premier. Portée : Les deux.
- [ ] **REC-14** Portée large par défaut, à resserrer ensuite. Portée : Les deux.
- [ ] **REC-15** Toujours montrer où l'on cherche. Portée : Les deux.
- [ ] **REC-16** Pastilles de filtre avec suggestions. Portée : Les deux. Force : Consigne, conseil.
- [ ] **REC-18** Place principale si la recherche compte. Portée : Les deux.

### Mise en page et cibles (`mise-en-page-et-cibles.md`)

- [ ] **MEP-02** Une mise en page qui s'adapte avec constance. Portée : Les deux.
- [ ] **MEP-03** Décider selon la place, pas selon l'appareil. Portée : Téléphone et iPad.
- [ ] **MEP-06** Prévoir le texte agrandi dans la mise en page. Portée : Téléphone.
- [ ] **MEP-07** Tester aux tailles extrêmes. Portée : Les deux.
- [ ] **MEP-08** Le plus important en haut, au début. Portée : Les deux.
- [ ] **MEP-09** Montrer le détail seulement à la demande. Portée : Les deux.
- [ ] **MEP-10** Téléphone : commandes au milieu ou en bas. Portée : Téléphone.
- [ ] **MEP-11** Téléphone : peu de commandes visibles. Portée : Téléphone.
- [ ] **MEP-13** Ordinateur : plus de contenu, moins de niveaux, moins de modales. Portée : Ordinateur.
- [ ] **MEP-18** Distinguer le choix préféré par le style, pas par la taille. Portée : Les deux.
- [ ] **MEP-19** Un ou deux boutons mis en avant par vue. Portée : Les deux.
- [ ] **MEP-20** Ordinateur : marge cliquable autour d'un bouton image. Portée : Ordinateur.
- [ ] **MEP-21** Pas de trou entre les boutons d'une barre. Portée : iPad (utile par analogie au pointeur).
- [ ] **MEP-22** Ordinateur tactile : agrandir la zone de toucher, pas le dessin. Portée : Ordinateur (ajout du 28 octobre 2026).

### Typographie (`typographie.md`)

- [ ] **TYP-01** Suivre les tailles par défaut et minimales de chaque plateforme. Portée : Les deux, chiffres différents.
- [ ] **TYP-03** Peu de polices. Portée : Les deux.
- [ ] **TYP-08** Peu de texte coupé quand il grossit. Portée : Téléphone. Force : Consigne, conseil.
- [ ] **TYP-10** Les icônes utiles grossissent avec le texte. Portée : Téléphone.
- [ ] **TYP-11** L'ordre d'importance ne change pas avec la taille. Portée : Téléphone.

### Couleur, contraste et mode sombre (`couleur-et-mode-sombre.md`)

- [ ] **COU-07** Formes ou icônes en plus de la couleur. Portée : Les deux.
- [ ] **COU-16** Seulement des couleurs qui s'adaptent. Portée : Les deux. Force : Consigne, conseil.
- [ ] **COU-18** Couleurs de texte du système pour les libellés. Portée : Les deux.
- [ ] **COU-20** Assombrir un peu les images à fond blanc. Portée : Les deux. Force : Consigne, conseil.

### Matériaux et verre (Liquid Glass) (`materiaux-verre.md`)

- [ ] **MAT-02** Peu d'effets de verre, sur les éléments essentiels. Portée : Les deux.
- [ ] **MAT-03** Peu d'effets à l'écran en même temps. Portée : Les deux.
- [ ] **MAT-06** Pas de fond plein sous les barres : un effet de bord au défilement. Portée : Les deux.
- [ ] **MAT-07** Moins de fonds personnalisés dans les barres. Portée : Les deux.
- [ ] **MAT-08** Un seul effet de bord par vue. Portée : Les deux.
- [ ] **MAT-10** Verre opaque dès qu'il y a du texte. Portée : Les deux.
- [ ] **MAT-14** Lisibilité quand le contenu défile sous les barres. Portée : Les deux.
- [ ] **MAT-15** Choisir un matériau pour son sens, pas pour sa teinte. Portée : Les deux.
- [ ] **MAT-16** Teinter seulement les éléments principaux. Portée : Les deux.

### Mouvement (`mouvement.md`)

- [ ] **MOU-09** Prudence avec ce qui bouge vite ou clignote. Portée : Les deux.

### Retours, alertes, modales et menus (`retours-alertes-modales.md`)

- [ ] **RET-01** Peu d'alertes. Portée : Les deux.
- [ ] **RET-07** Ton direct et neutre. Portée : Les deux.
- [ ] **RET-12** Un bouton Annuler dès qu'une action détruit. Portée : Les deux.
- [ ] **RET-14** Style destructeur pour ce que la personne n'a pas choisi. Portée : Les deux.
- [ ] **RET-16** Fermer une alerte au clavier (Échap, Commande-point). Portée : Les deux.
- [ ] **RET-17** Téléphone : feuille d'actions, pas alerte, pour un choix voulu. Portée : Téléphone.
- [ ] **RET-19** Feuille d'actions : Annuler en bas, choix destructeurs en haut. Portée : Les deux.
- [ ] **RET-21** Ordinateur : points de suspension si le bouton ouvre une autre vue. Portée : Ordinateur.
- [ ] **RET-22** Bouton qui montre qu'il travaille. Portée : Téléphone (section iOS).
- [ ] **RET-23** Annuler plusieurs fois, en voyant le résultat. Portée : Les deux.
- [ ] **RET-29** Le titre de la modale nomme la tâche. Portée : Les deux.
- [ ] **RET-33** Téléphone : Annuler en haut à gauche, Terminé en haut à droite. Portée : Téléphone.
- [ ] **RET-34** Téléphone : fermer par glissement, avec confirmation si besoin. Portée : Téléphone.
- [ ] **RET-36** Ordinateur : la feuille ne bloque pas les autres fenêtres. Portée : Ordinateur.
- [ ] **RET-42** Menus : un verbe, et « … » si la suite demande une saisie. Portée : Les deux.
- [ ] **RET-44** Icônes de menu : toutes ou aucune dans un groupe. Portée : Les deux.
- [ ] **RET-47** Raccourcis affichés dans les menus principaux, pas au clic droit. Portée : Les deux.
- [ ] **RET-48** Téléphone : choix destructeurs en fin de menu, signalés. Portée : Téléphone.
- [ ] **RET-50** Infobulle : dire l'action, en commençant par un verbe. Portée : Ordinateur.
- [ ] **RET-52** Infobulle : 60 à 75 caractères au plus. Portée : Ordinateur. Force : Consigne (« Be brief »), conseil (« As much as possible », 60 à 75 caractères).
- [ ] **RET-54** Conseils d'usage : une ou deux phrases. Portée : Les deux.
- [ ] **RET-59** Dire pourquoi une commande est impossible. Portée : Les deux.
- [ ] **RET-60** Pas de fermeture automatique sur minuterie. Portée : Les deux. Force : Consigne, conseil.
- [ ] **RET-61** Nouveauté au premier plan : discrète. Portée : Les deux.
- [ ] **RET-62** Une erreur passe par une alerte, pas par une notification. Portée : Les deux.

### Saisie et clavier (`saisie-et-clavier.md`)

- [ ] **SAI-01** Libellé clair pour chaque champ ; texte indicatif pour le format. Portée : Les deux.
- [ ] **SAI-14** Valider dès la saisie. Portée : Les deux.
- [ ] **SAI-16** Téléphone : clavier adapté au contenu. Portée : Téléphone.
- [ ] **SAI-18** Téléphone : le clavier ne cache pas l'essentiel. Portée : Téléphone.
- [ ] **SAI-19** Téléphone : bouton d'effacement en fin de champ. Portée : Téléphone.
- [ ] **SAI-21** Le bouton le plus probable répond à Entrée. Portée : Les deux (clavier).
- [ ] **SAI-27** Ordinateur : annuler et rétablir au menu Édition, raccourcis standard. Portée : Ordinateur.

### Accessibilité (`accessibilite.md`)

- [ ] **ACC-02** Des noms précis plutôt que génériques. Portée : Les deux.
- [ ] **ACC-03** Images décoratives ignorées par le lecteur d'écran. Portée : Les deux.
- [ ] **ACC-04** Graphiques décrits et utilisables sans les voir. Portée : Les deux.
- [ ] **ACC-05** Titre unique par écran, intertitres justes. Portée : Les deux.
- [ ] **ACC-06** Déclarer les liens qui ne sont que visuels. Portée : Les deux.
- [ ] **ACC-07** Annoncer ce qui change à l'écran. Portée : Les deux.
- [ ] **ACC-10** Bandeaux temporaires annoncés sans déranger. Portée : Les deux.
- [ ] **ACC-11** La position de lecture ne saute pas au rafraîchissement. Portée : Les deux.
- [ ] **ACC-12** Dialogue : le lecteur d'écran y entre, le fond devient inaccessible. Portée : Les deux.
- [ ] **ACC-13** Tout faire au seul clavier. Portée : Les deux.
- [ ] **ACC-15** Garder l'effet de focus du système. Portée : iPad et Mac.
- [ ] **ACC-19** Gestes simples pour les actions fréquentes. Portée : Les deux.
- [ ] **ACC-20** Le raccourci par geste complète le bouton, sans le remplacer. Portée : Surtout téléphone.
- [ ] **ACC-22** Même expérience au doigt, au pointeur et au clavier. Portée : Les deux.
- [ ] **ACC-23** Ordinateur tactile : une commande visible au survol a une autre voie. Portée : Ordinateur (ajout du 28 octobre 2026).
- [ ] **ACC-26** Commande vocale : des noms justes. Portée : Les deux.
- [ ] **ACC-27** Actions simples et familières. Portée : Les deux.

### Écrans vides, chargement et erreurs (`vides-chargement-erreurs.md`)

- [ ] **ETA-01** Écran vide : dire la prochaine étape, avec un bouton. Portée : Les deux.
- [ ] **ETA-03** Montrer quelque chose au plus tôt. Portée : Les deux. Force : Consigne, conseil (le moyen).
- [ ] **ETA-04** Ne pas bloquer pendant le chargement. Portée : Les deux.
- [ ] **ETA-05** Dire que ça charge et combien de temps. Portée : Les deux.
- [ ] **ETA-07** Avancement honnête. Portée : Les deux.
- [ ] **ETA-08** Indicateur toujours en mouvement ; blocage expliqué. Portée : Les deux.
- [ ] **ETA-11** Indicateur toujours au même endroit. Portée : Les deux.
- [ ] **ETA-12** Bouton Annuler si l'arrêt est sans risque. Portée : Les deux.
- [ ] **ETA-15** Démarrer tout de suite. Portée : Les deux.
- [ ] **ETA-17** Reprendre où l'on s'était arrêté. Portée : Les deux.
- [ ] **ETA-18** Erreur près du problème, sans reproche, avec la correction. Portée : Les deux.
- [ ] **ETA-19** Erreur de champ juste à côté, qui explique. Portée : Les deux. Force : Consigne, conseil.
- [ ] **ETA-21** Ton adapté à la situation. Portée : Les deux.
- [ ] **ETA-22** Langage simple, sans jargon. Portée : Les deux.
- [ ] **ETA-24** Un lexique commun pour des mots constants. Portée : Les deux.
- [ ] **ETA-26** Fin de parcours clairement signalée. Portée : Les deux.
- [ ] **ETA-28** Lien direct vers un réglage. Portée : Les deux.
- [ ] **ETA-29** Accueil rapide et facultatif. Portée : Les deux.
- [ ] **ETA-31** Réglages remis à plus tard, valeurs par défaut raisonnables. Portée : Les deux.

### Commandes (`commandes.md`)

- [ ] **CMD-02** Valeurs prévisibles, dans un ordre logique. Portée : Les deux.
- [ ] **CMD-05** Téléphone : sélecteur de date compact quand la place manque. Portée : Téléphone (section iOS, iPadOS).
- [ ] **CMD-06** Ordinateur : sélecteur de date textuel ou calendrier selon l'usage. Portée : Ordinateur.
- [ ] **CMD-07** Interrupteur pour deux états opposés ; un autre composant pour une autre action. Portée : Les deux.
- [ ] **CMD-08** Dire clairement ce que l'interrupteur règle. Portée : Les deux.
- [ ] **CMD-11** Ordinateur : interrupteurs, cases et boutons radio dans le contenu, pas dans les barres. Portée : Ordinateur. Force : Consigne, conseil (« avoid », barres).
- [ ] **CMD-13** Ordinateur : hiérarchie de réglages en cases à cocher, case parente à l'état mixte. Portée : Ordinateur.
- [ ] **CMD-14** Ordinateur : boutons radio pour un choix exclusif, cases pour un choix multiple. Portée : Ordinateur. Force : Conseil (« Prefer »), consigne (cases).
- [ ] **CMD-16** Contrôle segmenté pour des choix proches qui touchent un objet, un état ou une vue. Portée : Les deux.
- [ ] **CMD-18** Peu de segments : environ cinq à sept en large, environ cinq sur téléphone. Portée : Les deux, chiffres différents. Force : Consigne (limiter), conseil (chiffres).
- [ ] **CMD-20** Segments nommés par des noms ; un libellé texte rend l'introduction inutile. Portée : Les deux.
- [ ] **CMD-21** Téléphone : contrôle segmenté pour des sous-vues proches, barre d'onglets pour des rubriques distinctes. Portée : Téléphone (section iOS, iPadOS). Force : Conseil, consigne (barre d'onglets).
- [ ] **CMD-22** Ordinateur : onglets, pas un contrôle segmenté, pour changer de vue dans la zone principale. Portée : Ordinateur. Force : Consigne, conseil (barre d'outils ou inspecteur).
- [ ] **CMD-23** Ordinateur : expliquer un contrôle segmenté à icônes, une infobulle par segment. Portée : Ordinateur. Force : Conseil, consigne (infobulle).
- [ ] **CMD-24** Dévoilement : cacher le détail jusqu'à ce qu'il serve, l'usuel reste visible. Portée : Les deux.
- [ ] **CMD-26** Bouton de dévoilement près du contenu qu'il montre. Portée : Les deux.
- [ ] **CMD-27** Un seul bouton de dévoilement par vue. Portée : Les deux. Force : Consigne (« no more than one », sans « only »).
- [ ] **CMD-28** Champ combiné : valeur par défaut parlante, prise dans la liste. Portée : Ordinateur.
- [ ] **CMD-29** Champ combiné : un libellé qui annonce le type de valeurs. Portée : Ordinateur.
- [ ] **CMD-30** Champ combiné : des choix pertinents, et la saisie libre. Portée : Ordinateur.
- [ ] **CMD-32** Champ à jetons : un menu contextuel sur chaque jeton. Portée : Ordinateur.

### Listes, tableaux, graphiques et fichiers (`listes-graphiques-fichiers.md`)

- [ ] **DON-01** Sélection d'une ligne : un retour visible, durable quand la liste sert à naviguer. Portée : Les deux.
- [ ] **DON-02** Texte de ligne court ; un long texte va dans une vue de détail. Portée : Les deux. Force : Consigne (texte court), conseil (vue de détail).
- [ ] **DON-05** Laisser réordonner une liste quand c'est utile. Portée : Les deux.
- [ ] **DON-06** Ordinateur : quand cela apporte de la valeur, trier en cliquant l'en-tête, second clic en sens inverse. Portée : Ordinateur.
- [ ] **DON-07** Ordinateur : colonnes redimensionnables. Portée : Ordinateur.
- [ ] **DON-09** Ordinateur : données hiérarchiques en arborescence dépliable. Portée : Ordinateur.
- [ ] **DON-12** Graphique simple, détail à la demande. Portée : Les deux.
- [ ] **DON-13** Types de graphiques courants ; apprendre à lire un type nouveau. Portée : Les deux. Force : Conseil (types courants), consigne (type nouveau).
- [ ] **DON-14** Titre, sous-titre et annotations, qui ne remplacent pas les noms accessibles. Portée : Les deux.
- [ ] **DON-15** Graphiques semblables cohérents ; même jeu de données, même type et mêmes couleurs. Portée : Les deux. Force : Conseil (cohérence), consigne (même jeu de données).
- [ ] **DON-16** Choisir la marque selon le message : barres pour comparer, lignes pour l'évolution. Portée : Les deux. Force : Consigne, conseil (« work well » : barres pour comparer).
- [ ] **DON-17** Bornes des axes selon le sens ; zéro en bas pour des barres. Portée : Les deux. Force : Consigne, conseil (« can work well » : zéro pour des barres).
- [ ] **DON-22** Marques trop petites : toute la zone de tracé comme cible. Portée : Les deux. Force : Consigne, conseil (le moyen).
- [ ] **DON-23** Graphique interactif parcourable au clavier, dans un ordre logique. Portée : Les deux.
- [ ] **DON-28** Noms accessibles : selon le but, valeur avec son contexte, formats sans ambiguïté, le sens et pas l'apparence. Portée : Les deux. Force : Consigne, conseil (« Avoid » : mots subjectifs).
- [ ] **DON-29** Étiquettes visibles des axes masquées aux aides techniques. Portée : Les deux.
- [ ] **DON-30** Une autre voie que le glisser-déposer. Portée : Les deux.
- [ ] **DON-31** Déplacer ou copier : le choix qui risque le moins de perdre des données. Portée : Les deux. Force : Consigne, conseil (« prefer »).
- [ ] **DON-33** Image de glissement dès environ trois points de mouvement, jusqu'au dépôt. Portée : Les deux. Force : Consigne, conseil (translucide).
- [ ] **DON-35** Dépôt refusé ou raté : un retour visuel. Portée : Les deux.
- [ ] **DON-36** Transfert long après un dépôt : progression et emplacement réservé. Portée : Les deux.
- [ ] **DON-37** Après un dépôt, le contenu reste sélectionné à l'arrivée. Portée : Les deux.
- [ ] **DON-39** Enregistrer tout seul, sans action de la personne. Portée : Les deux. Force : Consigne, conseil (« In general, avoid »).
- [ ] **DON-42** Un bouton Ajouter (+) pour créer, raccourcis ou pas. Portée : Les deux.

### Principes de conception (`principes.md`)

- [ ] **PRI-01** Pas de parcours imposé ; un parcours guidé se passe ou se quitte facilement. Portée : Les deux.
- [ ] **PRI-02** Se rattraper d'une erreur sans perdre ni temps ni travail. Portée : Les deux.
- [ ] **PRI-05** Un élément garde le même comportement et la même apparence partout. Portée : Les deux.
- [ ] **PRI-06** Contenu et commandes à des places constantes et prévisibles. Portée : Les deux.

### Comptes, réglages, vie privée et notifications (`comptes-reglages-vie-privee.md`)

- [ ] **CPT-02** Dire pourquoi un compte est demandé et ce qu'il apporte, sur l'écran de connexion. Portée : Les deux.
- [ ] **CPT-03** Retarder la connexion le plus possible. Portée : Les deux.
- [ ] **CPT-05** Pas seulement un mot de passe : clés d'accès, sinon double authentification. Portée : Les deux. Force : Conseil (clés d'accès), consigne (double authentification).
- [ ] **CPT-09** Suppression programmée : proposer aussi la suppression immédiate. Portée : Les deux. Force : Conseil (programmer), consigne (immédiate).
- [ ] **CPT-14** Le texte de la demande dit à quoi sert l'accès, en une phrase brève et active. Portée : Les deux. Force : Consigne, conseil (« Aim for », « avoid »).
- [ ] **CPT-17** Peu de réglages. Portée : Les deux.
- [ ] **CPT-18** Ouvrir les réglages comme on s'y attend (raccourci Commande-virgule). Portée : Les deux (clavier physique).
- [ ] **CPT-19** Respecter les réglages du système, sans les recopier. Portée : Les deux. Force : Consigne, conseil (« avoid »).
- [ ] **CPT-20** Zone de réglages : les réglages généraux, rarement changés. Portée : Les deux.
- [ ] **CPT-22** Ordinateur : barre des sections fixe, section active toujours signalée, titre qui suit. Portée : Ordinateur.
- [ ] **CPT-23** Ordinateur : rouvrir la dernière section vue. Portée : Ordinateur.
- [ ] **CPT-26** Demande d'accord : dire quels contenus, choix clair oui ou non. Portée : Les deux.
- [ ] **CPT-28** Suppression du compte : même parcours dans l'application et sur le site. Portée : Les deux. Force : Consigne, conseil (« avoid », version plus longue).

## Conseils (92)

Consider, Prefer, Avoid, Aim, Strive, Ideally, When possible, Where possible, As much as possible, In general : une préférence, jamais un défaut bloquant.

### Navigation (`navigation.md`)

- [ ] **NAV-04** Cinq onglets ou moins par défaut (seul chiffre restant). Portée : iPad.
- [ ] **NAV-05** Éviter l'onglet « Plus ». Portée : Téléphone.
- [ ] **NAV-18** Barre latérale : deux niveaux au plus, puis colonnes. Portée : Les deux.
- [ ] **NAV-19** Barre latérale visible par défaut. Portée : Les deux.
- [ ] **NAV-20** Rien d'essentiel en bas de la barre latérale. Portée : Ordinateur.
- [ ] **NAV-22** Pas de colonnes côte à côte sur un téléphone en portrait. Portée : Téléphone.
- [ ] **NAV-30** Pas d'action propre à un écran dans l'accessoire de la barre d'onglets. Portée : Téléphone.

### Recherche (`recherche.md`)

- [ ] **REC-08** Curseur placé d'office dans le champ, sauf avec un clavier virtuel seul. Portée : iPad et Mac.
- [ ] **REC-10** Chercher dès la frappe. Portée : Les deux.
- [ ] **REC-17** Un seul endroit pour tout chercher. Portée : Les deux.

### Mise en page et cibles (`mise-en-page-et-cibles.md`)

- [ ] **MEP-05** Barre d'onglets en petit, barre latérale en grand. Portée : Les deux.
- [ ] **MEP-12** Ordinateur : rien d'important en bas de la fenêtre. Portée : Ordinateur.
- [ ] **MEP-14** Taille des commandes : 44 points par défaut et 28 au minimum sur téléphone ; 28 par défaut et 20 au minimum sur ordinateur. Portée : Les deux, chiffres différents.
- [ ] **MEP-16** Espacement : environ 12 points autour d'un élément bordé, 24 autour d'un élément sans bordure. Portée : Les deux.

### Typographie (`typographie.md`)

- [ ] **TYP-02** Éviter les graisses fines. Portée : Les deux.
- [ ] **TYP-05** Pas d'interligne serré dès trois lignes. Portée : Les deux.
- [ ] **TYP-09** Aux grandes tailles : empiler et réduire les colonnes. Portée : Téléphone.

### Couleur, contraste et mode sombre (`couleur-et-mode-sombre.md`)

- [ ] **COU-02** Contraste selon la taille : 4,5:1 jusqu'à 17 points, 3:1 à partir de 18 points ou en gras. Portée : Les deux.
- [ ] **COU-08** Couleurs des graphiques réglables. Portée : Les deux.
- [ ] **COU-09** Une couleur, un seul sens. Portée : Les deux.
- [ ] **COU-10** Couleurs nommées par rôle, jamais par valeur. Portée : Les deux.
- [ ] **COU-12** Contenu coloré : barres en une seule couleur. Portée : Les deux.
- [ ] **COU-14** Pas de réglage clair ou sombre propre à l'application. Portée : Les deux.
- [ ] **COU-19** Fonds du système : plus clairs au premier plan en sombre. Portée : Téléphone.
- [ ] **COU-21** Penser aux autres cultures. Portée : Les deux.

### Matériaux et verre (Liquid Glass) (`materiaux-verre.md`)

- [ ] **MAT-05** Ne pas superposer ni entasser les éléments de verre. Portée : Les deux.
- [ ] **MAT-12** Voile sombre de 35 % sous un verre clair posé sur du clair. Portée : Les deux.
- [ ] **MAT-13** Pas de contenu sous le verre à l'ouverture. Portée : Les deux.

### Mouvement (`mouvement.md`)

- [ ] **MOU-03** Animations de retour brèves et précises. Portée : Les deux.
- [ ] **MOU-04** Pas d'animation sur les gestes fréquents. Portée : Les deux.
- [ ] **MOU-06** Mouvement cohérent avec le geste. Portée : Les deux.
- [ ] **MOU-08** Sous « Reduce Motion » : fondus au lieu de glissements, pas de flou animé. Portée : Les deux. Force : Conseil (« best practices »).
- [ ] **MOU-10** Pas de lecture automatique sans commandes. Portée : Les deux.

### Retours, alertes, modales et menus (`retours-alertes-modales.md`)

- [ ] **RET-02** Pas d'alerte pour simplement informer. Portée : Les deux.
- [ ] **RET-03** Pas de confirmation pour une action courante et annulable. Portée : Les deux.
- [ ] **RET-05** Pas d'alerte au démarrage. Portée : Les deux.
- [ ] **RET-06** Titre qui dit ce qui se passe, pas « Erreur », deux lignes au plus. Portée : Les deux.
- [ ] **RET-09** Boutons d'un ou deux mots, des verbes. Portée : Les deux.
- [ ] **RET-18** Téléphone : pas d'alerte qui défile. Portée : Téléphone.
- [ ] **RET-25** Tâche modale simple et courte. Portée : Les deux.
- [ ] **RET-26** Pas d'application dans l'application. Portée : Les deux.
- [ ] **RET-35** Parcours long : autre chose qu'une feuille. Portée : Les deux.
- [ ] **RET-40** Pas d'avertissement dans une fenêtre contextuelle. Portée : Les deux.
- [ ] **RET-41** Téléphone : pas de fenêtre contextuelle en largeur étroite. Portée : Téléphone.
- [ ] **RET-43** Sous-menus : un seul niveau, environ cinq entrées. Portée : Les deux.
- [ ] **RET-46** Menu contextuel : trois groupes au plus. Portée : Les deux.
- [ ] **RET-51** Infobulle : ne pas répéter le nom du bouton. Portée : Ordinateur.
- [ ] **RET-53** Infobulle pour lire un texte coupé. Portée : Ordinateur.
- [ ] **RET-57** L'état s'affiche près de ce qu'il décrit. Portée : Les deux.
- [ ] **RET-58** Confirmer la réussite seulement pour ce qui compte. Portée : Les deux.
- [ ] **RET-64** Pas de données personnelles dans une notification. Portée : Les deux.

### Saisie et clavier (`saisie-et-clavier.md`)

- [ ] **SAI-02** Libellé séparé, car le texte indicatif s'efface. Portée : Les deux.
- [ ] **SAI-03** Taille du champ selon le texte attendu. Portée : Les deux.
- [ ] **SAI-04** Champs empilés, de même largeur. Portée : Les deux.
- [ ] **SAI-09** Un choix plutôt qu'une saisie. Portée : Les deux.
- [ ] **SAI-10** Valeurs par défaut raisonnables. Portée : Les deux.
- [ ] **SAI-11** Accepter le collage et le glisser-déposer. Portée : Les deux.
- [ ] **SAI-17** Téléphone : touche Entrée qui dit ce qu'elle fait. Portée : Téléphone.
- [ ] **SAI-20** Ordinateur : champ et liste combinés. Portée : Ordinateur.
- [ ] **SAI-22** Pas de bouton par défaut pour forcer la lecture. Portée : Les deux.
- [ ] **SAI-26** Clavier français : prudence avec Option. Portée : Les deux.

### Accessibilité (`accessibilite.md`)

- [ ] **ACC-09** Pas de « Cliquez ici » ; un nom clair même répété. Portée : Les deux.
- [ ] **ACC-14** Accès complet au clavier quand c'est possible. Portée : Les deux.
- [ ] **ACC-16** Ne jamais déplacer le focus sans action de la personne. Portée : iPad et Mac.
- [ ] **ACC-17** Anneau sur les champs, ligne surlignée dans les listes. Portée : iPad et Mac.
- [ ] **ACC-21** Ne pas détourner les gestes connus. Portée : Les deux.
- [ ] **ACC-25** Survol : effets sobres. Portée : iPad (utile par analogie au pointeur).

### Écrans vides, chargement et erreurs (`vides-chargement-erreurs.md`)

- [ ] **ETA-06** Barre de progression chiffrée quand c'est possible. Portée : Les deux.
- [ ] **ETA-10** Pas de mots creux comme « Chargement ». Portée : Les deux.
- [ ] **ETA-13** Ordinateur : roue sans texte pour une tâche de fond. Portée : Ordinateur.
- [ ] **ETA-20** Pas de « nous » dans les erreurs. Portée : Les deux.
- [ ] **ETA-23** Définir les termes techniques. Portée : Les deux.
- [ ] **ETA-25** Des verbes sur les boutons, des liens explicites. Portée : Les deux.
- [ ] **ETA-30** Conseils en contexte plutôt qu'un long tutoriel. Portée : Les deux.

### Commandes (`commandes.md`)

- [ ] **CMD-01** Sélecteur pour une liste moyenne ou longue ; menu pour une liste courte ; liste ou tableau pour une très grande. Portée : Les deux.
- [ ] **CMD-03** Sélecteur affiché sur place, près du champ, sans changer de vue. Portée : Les deux.
- [ ] **CMD-04** Minutes : un pas plus large, qui divise 60. Portée : Les deux.
- [ ] **CMD-12** Ordinateur : interrupteur pour un réglage à mettre en avant ; ne pas remplacer une case par un interrupteur. Portée : Ordinateur. Force : Conseil (« Prefer » ; « In general », ne pas remplacer).
- [ ] **CMD-15** Ordinateur : au-delà d'environ cinq options, un menu plutôt que des boutons radio. Portée : Ordinateur.
- [ ] **CMD-19** Segments en texte ou en images, pas un mélange. Portée : Les deux.
- [ ] **CMD-33** Champ à jetons : d'autres façons de créer un jeton que la virgule. Portée : Ordinateur.
- [ ] **CMD-34** Champ à jetons : délai réglé avant les suggestions. Portée : Ordinateur.
- [ ] **CMD-35** Ordinateur : une case à cocher pour un réglage unique, activé ou non. Portée : Ordinateur.

### Listes, tableaux, graphiques et fichiers (`listes-graphiques-fichiers.md`)

- [ ] **DON-03** Texte coupé : garder ce qui distingue, au besoin points de suspension au milieu. Portée : Les deux.
- [ ] **DON-08** Ordinateur : lignes de couleur alternée dans un tableau large. Portée : Ordinateur.
- [ ] **DON-11** Pas de graphique quand il suffit de donner les données. Portée : Les deux.
- [ ] **DON-25** Pas la couleur seule pour distinguer les données ; par exemple formes ou motifs en plus. Portée : Les deux. Force : Conseil (« Avoid »).
- [ ] **DON-32** Pouvoir annuler un dépôt ; sinon demander confirmation. Portée : Les deux.
- [ ] **DON-38** Ordinateur : sélectionner et glisser d'un seul geste. Portée : Ordinateur. Force : Conseil (« As much as possible »).

### Comptes, réglages, vie privée et notifications (`comptes-reglages-vie-privee.md`)

- [ ] **CPT-06** Pas de système d'authentification maison. Portée : Les deux.
- [ ] **CPT-13** Pas de demande d'autorisation au lancement, sauf si l'application ne peut pas s'en passer. Portée : Les deux.
- [ ] **CPT-21** Les options d'une tâche dans l'écran qu'elles touchent. Portée : Les deux.

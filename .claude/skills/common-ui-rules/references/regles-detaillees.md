# Règles détaillées d'interface (annexe de `common-ui-rules`)

Règles tirées des vidéos de design d'interface relevées le 2026-12-19, qui ne contredisent aucun choix écrit, rangées le 2026-12-20. Elles valent pour tout écran d'application de gestion, quel que soit le projet. Le code entre gras (ESP-02…) renvoie à la règle d'origine (dépôt syndeo, `docs/documentation/notes/regles-ui-designmotionhq-2026-12-19/regles-triees.md`) ; la place de chacune des 468 règles est dans le même dossier, `rangement-2026-12-20.md`.

- Les règles des composants (bouton, champ, tableau, toast…) sont dans `../ui-kit/DESIGN.md`, section « Règles d'interface détaillées ».
- Ce qui reste du projet (état dans son code, choix propres) est dans son `DESIGN.md`.
- « **À trancher** » : la règle contredit un texte du kit ou du projet que l'utilisateur n'a pas encore départagé. Ne pas l'appliquer seul : montrer les deux rendus, l'utilisateur choisit.
- Le choix écrit du projet et les décisions du kit priment toujours (ordre de priorité de `SKILL.md`).

### ESP — Espacement, proximité et grille

- **ESP-16** Quand la place manque, retire un élément (ou range-le derrière « Plus ») avant de réduire les écarts de l'échelle d'espacement.
- **ESP-17** Une barre d'outils groupe ses boutons par fonction (navigation, actions, réglages), avec un écart plus grand entre groupes ; même chose pour les liens d'un menu latéral. Voir aussi : DESIGN.md kit, Actions et icônes, règle de placement n° 3 (non destructives d'abord, Supprimer à l'extrémité, séparé) ; couvre une partie seulement.
- **ESP-18** Séparer et grouper par l'espace plutôt que par des filets : 24 px d'écart valent mieux qu'un trait de 1 px entre deux blocs. Suit les choix n° 2, 5, 6 et 7 : l'espace groupe d'abord ; le cadre fin des cartes et les traits de lignes de tableau restent.
- **ESP-19** Un seul bord gauche principal par écran, 2 ou 3 au plus au total : compter les lignes verticales que tracent les bords du contenu.
- **ESP-20** Deux bords décalés de 4 px (ou moins) se lisent comme une erreur : les aligner exactement, ou les décaler de 16 px ou plus.
- **ESP-22** Chaque élément partage un bord avec au moins un autre : ce qui ne s'aligne sur rien a l'air posé là par hasard.
- **ESP-23** Sur une page de détail, partager 1/3 – 2/3 plutôt que 50/50 : le partage inégal dit quel côté compte.
- **ESP-24** Sur la grille de 12 colonnes, choisir le rapport selon le message : 4 + 8 hiérarchise, 6 + 6 met à égalité, 3 + 9 pousse d'un côté.

### FRM — Formes : bordures, ombres, rayons, icônes et équilibre

- **FRM-16** Une carte = un objet, un titre, une destination ; une section de formulaire n'est pas une carte (utiliser un titre de section).
- **FRM-18** Une carte cliquable l'est partout et ne porte qu'une action ; deux boutons dedans, c'est un panneau, pas une carte cliquable. Voir aussi : DESIGN.md kit, « Décisions du 2026-12-20 », n° 11 (carte à lien : monte de 4 px) ; common-ui-rules, n° 10 (tuile de rubrique : teinte de 8 %).
- **FRM-20** Les images d'une grille de cartes ont le même rapport (16:9 par défaut), recadrées, jamais étirées.

### TYP — Typographie et texte

- **TYP-02** Quatre ou cinq tailles de texte par écran ; jamais deux tailles à 1 px d'écart.
- **TYP-11** Texte courant aligné à gauche, jamais justifié.

### COU — Couleur, contraste, mode sombre et dégradés

- **COU-02** Une seule couleur d'accent, seulement là où il faut regarder (boutons, liens, chiffres clés), sur trois éléments au plus par écran ; le reste neutre. Voir aussi : DESIGN.md kit, Colors (règle du seul accent : moins de 10 % de l'écran) ; common-ui-rules, n° 23.
- **COU-20** Mode sombre : photos atténuées (environ 90 % de luminosité) ; illustrations en variante sombre, jamais filtrées.

### SYS — Système de design et jetons

- **SYS-01** Avant d'inventer une valeur, lire ce que le projet a déjà décidé : DESIGN.md, jetons, composant le plus réutilisé. Avant chaque développement, lancer le contrôle de version du kit. Voir aussi : syndeo/CLAUDE.md, Conventions (verifier-kit.mjs) ; common-ui-rules, « Vérifier dans le code » et « Ordre de priorité ».
- **SYS-02** Chaque valeur d'un écran vient d'un jeton, jamais tapée à la main. Une valeur hors système est soit une extension approuvée et écrite avec sa raison, soit signalée et remplacée par le jeton le plus proche. Voir aussi : syndeo/DESIGN.md, Do's and Don'ts (« Don't écrire de couleur, de taille, d'écart ou de durée en dur ») ; ui-kit/DESIGN.md, Don't (idem).
- **SYS-03** Une décision explicite par axe : texte, couleur, espace, finition. Pour la finition, choisir parmi bordure, ombre, plan à plat : ne pas cumuler les trois. Voir aussi : syndeo/DESIGN.md, Components « Cartes et tuiles » et Key Characteristics (cartes à plat, cadre fin, ombre seulement pour ce qui flotte) ; ui-kit/DESIGN.md, n° 2.

### PSY — Psychologie et honnêteté

- **PSY-01** On retient le meilleur moment et la fin d'un parcours : soigner la dernière étape (retour positif clair, lien vers la suite) ; une erreur à la fin efface tout le reste. Voir aussi : syndeo/DESIGN.md, Components « Messages » (dire ce qui s'est passé : « La demande est envoyée »).
- **PSY-02** Une tâche inachevée reste en tête de l'écran (« Reprendre », « 2 étapes sur 5 ») : seulement pour ce que la personne veut finir, jamais pour une corvée imposée.
- **PSY-03** On retient le premier et le dernier élément d'une suite : l'essentiel aux extrémités (premier et dernier lien du menu, début et fin d'une page), le secondaire au milieu.
- **PSY-07** Le refus se formule de façon neutre (« Annuler », « Non merci ») ; jamais de culpabilisation (« Non, je préfère perdre de l'argent »).
- **PSY-08** Le montant total à payer, frais compris, se voit dès le début : pas de frais ajoutés à la dernière étape.
- **PSY-09** Quitter est aussi simple qu'entrer : supprimer un compte ou résilier prend autant d'étapes que s'inscrire.
- **PSY-10** Un outil de travail ne cherche pas à retenir : pas de lecture automatique, de série de jours à préserver, de récompense aléatoire ni de défilement sans fin ; une liste a une fin et un nombre total. Voir aussi : syndeo/DESIGN.md, Do's and Don'ts (« Don't écrire de texte pour rien ») : l'esprit seulement.

### CTL — Boutons et contrôles

- **CTL-01** Un seul bouton plein (couleur d'accent) par écran ou par zone ; les autres actions en contour, à plat ou en lien texte, pour que l'œil sache où se poser. Voir aussi : syndeo/DESIGN.md, Components (« Une seule action principale par zone », l.129 et l.252) ; ui-kit/DESIGN.md, Boutons (« solid = action principale, une par zone »).
- **CTL-02** Ne pas désactiver le bouton d'envoi d'un formulaire invalide : au clic, signaler les champs qui bloquent et mettre le focus sur le premier. Un bouton désactivé pour une autre raison dit pourquoi. Voir aussi : common-ui-rules/SKILL.md, Actions (n° 81 et n° 74) ; syndeo/DESIGN.md, Choix sur les règles d'Apple n° 4.
- **CTL-06** Un interrupteur agit tout de suite, sans bouton « Enregistrer ». Une case à cocher ou un champ d'identité attend l'enregistrement. Ne jamais mélanger les deux dans un même groupe de réglages.
- **CTL-07** Boutons radio jusqu'à 5 options, toutes visibles ; au-delà, une liste déroulante.
- **CTL-08** Pour 2 à 4 options exclusives qui doivent rester visibles, utiliser un contrôle segmenté.
- **CTL-46** Dans une barre d'outils, garder les 3 à 5 outils servis chaque jour, comptés sur l'usage réel ; le reste derrière « Plus ». Voir aussi : syndeo/DESIGN.md, Coque (téléphone : « 3 rubriques et Plus », n° 93) ; vaut pour la barre d'onglets seulement; common-ui-rules/SKILL.md, n° 30 (rares actions derrière « Plus »).
- **CTL-49** Grouper les outils d'une barre par tâche : deux groupes courts se lisent plus vite qu'une longue rangée.
- **CTL-50** Offrir des raccourcis clavier aux experts (recherche, actions fréquentes), qui sautent le menu. Voir aussi : syndeo/DESIGN.md, Coque, Recherche (Ctrl K, n° 96, l.249).

### SAI — Formulaires et champs de saisie

- **SAI-01** Le libellé d'un champ reste visible hors du champ : le texte indicatif disparaît à la frappe et ne remplace pas la question. Seules exceptions : la recherche et la zone de message, dont le libellé reste en nom accessible. Voir aussi : syndeo/DESIGN.md, Champs (« libellé au-dessus à 8 px ») ; ui-kit/DESIGN.md, Champs (« libellé au-dessus »).
- **SAI-03** Donner à chaque champ le bon type, inputmode et autocomplete : courriel, téléphone, code reçu (autocomplete="one-time-code"). Codes, SIRET et codes postaux ne sont pas des quantités : inputmode="numeric", jamais type="number".
- **SAI-09** Ce qui se déduit d'une saisie s'affiche tout de suite (le code postal donne la commune ; l'IBAN donne la banque).
- **SAI-19** Le navigateur valide d'abord (retour immédiat, sans réseau) ; le serveur revalide tout : une entrée du client n'est jamais crue.
- **SAI-30** Au-delà d'une dizaine de champs, découper le formulaire en étapes ; trois champs se lisent sans effort.
- **SAI-31** Un formulaire en étapes montre sa progression d'une seule façon (barre, points numérotés ou libellés d'étapes) pour qu'on sente la fin proche.
- **SAI-32** Grouper les étapes par contexte (identité, adresse, paiement, récapitulatif), pas par nombre de champs.
- **SAI-33** Valider dans l'étape, sans désactiver « Continuer » : une faute de l'étape 1 ne surgit pas à l'étape 4 ; au clic, signaler les champs qui bloquent et mettre le focus sur le premier. Voir aussi : common-ui-rules/SKILL.md, Actions (n° 81) ; syndeo/DESIGN.md, Choix sur les règles d'Apple n° 4.
- **SAI-34** Chaque changement d'étape garde l'état : « Retour » et le rafraîchissement de la page ne perdent rien.

### MOB — Téléphone et toucher

- **MOB-02** Le survol révèle des extras, jamais l'action principale : ce qui n'existe qu'au survol n'existe pas au doigt. Mettre l'action dans la carte, un glissement ou une feuille. Voir aussi : common-ui-rules n° 75 (options secondaires au survol et au focus, visibles sur téléphone) ; ui-kit/DESIGN.md, Don't et tooltip (« ne porte jamais d'information indispensable »).
- **MOB-14** Sur téléphone, le tri devient un contrôle. Un appui sur une ligne la déplie sur place ou ouvre une feuille ; jamais une nouvelle page pour un simple coup d'œil. **À trancher** : Syndeo ouvre la fiche (page) à l'appui sur une demande ; non écrit comme règle, mais c'est le parcours de toutes les listes (syndeo/DESIGN.md, Retour « ‹ Demandes »).
- **MOB-16** Pour modifier en gardant la page en vue : une feuille. Pour un arrêt complet (supprimer le compte) : un dialogue avec voile. Voir aussi : ui-kit/DESIGN.md, n° 65 (feuilles) et « Confirmation selon l'impact ».

### NAV — Navigation, recherche et pagination

- **NAV-01** Sur téléphone, la navigation principale est une barre d'onglets en bas : 3 à 5 destinations, visible sur les écrans de rubrique, à portée du pouce. Voir aussi : /home/user/syndeo/DESIGN.md, section Layout, puce « Téléphone » (3 rubriques et « Plus », libellés à 12 px) ; écart de texte l.18 (« 5 entrées ») à corriger.
- **NAV-04** La palette de commandes complète la navigation, elle ne la remplace pas : tout ce qu'on atteint par la palette reste atteignable par le menu, car un nouvel utilisateur ignore qu'elle existe.
- **NAV-06** Au retour arrière ou au retour depuis une fiche, revenir sur la ligne quittée avec la position de défilement de chaque page de l'historique, pas en haut de la page.
- **NAV-08** Pas de défilement infini dans un outil de travail : il rend le pied de page inaccessible. Utiliser des pages numérotées ou un bouton « Afficher plus » (voir NAV-31).
- **NAV-09** Dans un champ de recherche, la loupe est à gauche, à l'intérieur du champ : la recherche se reconnaît à sa forme avant d'être lue.
- **NAV-20** Dans une recherche globale, classer les suggestions par usage (le plus utilisé d'abord) plutôt que par ordre alphabétique, avec un badge de catégorie sur chacune, et en montrer peu (3 à 10).
- **NAV-21** Zéro résultat n'est pas une impasse : proposer une sortie (effacer les filtres, une orthographe voisine, des recherches fréquentes ou une autre catégorie).
- **NAV-31** Choisir la forme de la liste longue : pages numérotées pour sauter, « Afficher plus » pour garder la main ; défilement infini seulement pour un vrai fil (messages), jamais dans un outil de travail.
- **NAV-33** Le numéro de page (et les filtres) s'écrit dans l'adresse : le lien se partage et survit au rafraîchissement. Voir aussi : /home/user/syndeo/DESIGN.md, puce « Périmètre » (le périmètre est dans l'adresse) : le numéro de page n'y est pas dit.
- **NAV-43** Garder d'une visite à l'autre les réglages d'affichage choisis par la personne (largeur d'un panneau, menu replié ou non), par utilisateur.

### ATT — Chargement, attente et interface optimiste

- **ATT-05** Interface optimiste (succès affiché tout de suite) seulement pour une action réversible, sans enjeu et qui n'échoue presque jamais (cocher, réordonner, renommer). Jamais pour un paiement, un vote, un envoi officiel ou une suppression définitive : ils ont un vrai état « en cours ».
- **ATT-08** Après la réponse du serveur, l'écran se redessine avec ce qu'il renvoie (identifiant créé, montant calculé), pas avec ce qu'il avait supposé.

### DON — Données : tableaux, graphiques, tableaux de bord, agenda, arborescence

- **DON-10** Les actions secondaires d'une ligne ou d'une carte sont dans un seul menu « ⋮ » (visible au survol ou au focus à la souris, toujours visible au doigt) : pas un crayon par ligne, pas un mur d'icônes. Voir aussi : common-ui-rules n° 71 et n° 30 ; ui-kit/DESIGN.md, tableau « Actions et icônes » (Autres actions : une seule action, ou le menu seul).
- **DON-14** Récent : temps relatif (« il y a 2 h », « il y a 3 mois »). Ancien : date absolue. **À trancher** : syndeo/DESIGN.md, Components « Tableaux et listes » : « Dates 12 mars 2027 » (date absolue) ; Syndeo écrit déjà « il y a N jours » dans la liste des demandes.
- **DON-23** Une courte note sur un pic (« jour de la clôture ») pour que personne n'ait à demander.
- **DON-24** Barres pour comparer, lignes pour l'évolution. Pas de camembert : la part d'un tout passe par une barre segmentée de six parts au plus, le reste dans « Autres ». Voir aussi : syndeo/DESIGN.md, Components « Graphiques » (au-delà de cinq séries, un tableau triable, n° 58).
- **DON-25** La couleur code une donnée : catégorielle pour des groupes, séquentielle pour une échelle, divergente pour ce qui est au-dessus et au-dessous d'un seuil. Voir aussi : syndeo/DESIGN.md, Components « Graphiques » (une série en accent, les autres en gris : n° 57).
- **DON-27** Choisir les proportions d'un graphique pour que les pentes restent proches de 45° : écrasé, la tendance disparaît ; étiré, elle s'emballe.
- **DON-30** Pas de texte de remplissage (« Bon retour, Jordan ») ni de variation sans période : « +12,5 % » s'écrit avec « sur 7 jours » ou « depuis lundi ». Voir aussi : syndeo/DESIGN.md, Do's and Don'ts (« Don't écrire de texte pour rien : ni salutation ... »).
- **DON-32** Chaque carte de synthèse dit ce qui a changé en dernier (quoi, où, quand) plutôt qu'un graphique décoratif.

### MSG — Messages : toasts, erreurs, pastilles et mots de l'interface

- **MSG-01** La gravité choisit la surface : toast pour une info passagère (disparaît seul, avec « Annuler » si l'action détruit) ; bandeau pour un état du service (reste jusqu'à la croix) ; dialogue pour une décision obligatoire (exige un choix) ; pastille pour ce qui attend (reste jusqu'à ce qu'on la lise).
- **MSG-05** Une erreur qui bloque ne va jamais dans un toast : elle reste près du champ en cause.
- **MSG-10** Chaque erreur a une sortie et la dit : réessayer, rafraîchir, contacter, ou « Cette adresse a déjà un compte. Se connecter ? » plutôt que « Saisie invalide ». Une impasse est la pire expérience.
- **MSG-11** Écrire comme une personne : dire ce qui se passe et ce qui va suivre (« Connexion perdue, reconnexion dans 5 s »). Jamais « Opération échouée », « Entrée invalide » ni « Une erreur est survenue ». Voir aussi : /home/user/syndeo/DESIGN.md, Messages et retours (« on dit ce qui s'est passé », choix Apple n° 7) : en partie, sans les formules interdites ni « ce qui va suivre ».
- **MSG-15** Le point « ça a changé » s'efface dès qu'on ouvre la vue : une pastille qui reste apprend à toutes les ignorer. Vaut pour le point « ça a changé » ; le nombre de ce qui reste à traiter ne s'efface pas (n° 47, 82).
- **MSG-16** Un compteur ne repasse jamais par zéro à l'écran pendant une mise à jour : garder l'ancienne valeur jusqu'à l'arrivée de la nouvelle (ce clignement passe pour un bogue).
- **MSG-21** Nommer l'état, pas l'action : « Payé », « En échec », jamais « Payer » ; un verbe sur une pastille ressemble à un bouton.

### ACT — Actions : annuler, danger, sélection, édition et glissement

- **ACT-02** Supprimer est un état, pas un événement : marquer « supprimé », garder dans une corbeille avec un délai pour annuler (14 ou 30 jours selon l'enjeu), puis effacer pour de bon.
- **ACT-08** Zone de danger en dernière position de la page, encadrée (bordure rouge) et titrée ; supprimer l'objet y exige de taper son nom, bouton inactif tant qu'il ne correspond pas. Friction voulue, réservée à l'irréversible. **À trancher** : /home/user/ui-kit/DESIGN.md, Colors, La règle du rouge : le rouge signale un échec ou le bouton de confirmation, jamais un cadre ; la bordure rouge d'une zone entière est un nouvel emploi. Voir aussi Confirmation selon l'impact (dialogue lc-dialog).
- **ACT-16** Pas d'écriture à chaque frappe : enregistrer après environ 800 ms de silence, la minuterie repartant à zéro à chaque frappe.
- **ACT-17** L'indicateur d'enregistrement est une machine à états (saisie, enregistrement, enregistré, hors ligne, erreur) et ne ment jamais : on le croit plus que la fonction.
- **ACT-19** Deux onglets ou deux personnes sur un même document : fusionner ou prévenir, jamais écraser en silence (« le dernier gagne » perd le travail de l'autre).
- **ACT-20** Fermeture avec du travail non enregistré : beforeunload demande confirmation. **À trancher** : /home/user/syndeo/DESIGN.md, section Espace du copropriétaire : « garde de sortie du dépôt (« Quitter sans envoyer ? ») » retirée de la maquette ; maquette/RACCOURCIS.md l.83.

### ECR — Écrans types

- **ECR-04** Sur un écran de création vide, propose 2 ou 3 points de départ (modèle, partir de zéro) plutôt qu'une page blanche.
- **ECR-05** Un état vide a une action principale : le bouton qui crée le premier élément (« Ajouter un/une <objet> »), jamais une liste blanche ni « Rafraîchir ». Il explique aussi à quoi sert l'écran. Voir aussi : ui-kit/DESIGN.md, tableau des actions, ligne « Ajouter » (:262), pour le bouton ; l'explication de l'écran n'est pas écrite.
- **ECR-06** Dessine quatre états vides distincts : premier usage, aucun résultat, erreur, tout filtré. Chacun a son texte et sa sortie (créer, effacer les filtres, réessayer).
- **ECR-07** Au premier lancement, pose une question au plus (par exemple la copropriété), puis ouvre l'application.
- **ECR-10** Dans un parcours en étapes, « Passer » est toujours au même endroit pour une étape facultative, et la liste se souvient de l'avancement au retour (reprise à la première étape non faite).
- **ECR-11** Demande une autorisation du navigateur (notifications, caméra) au moment où la fonction en a besoin, jamais au premier lancement.
- **ECR-12** Avant la fenêtre d'autorisation du navigateur, montre une carte qui dit le bénéfice concret (« un rappel chaque matin à 8 h ») : un refus dans la fenêtre est difficile à défaire.
- **ECR-13** Après un refus d'autorisation, le réglage reste visible mais désactivé, avec la raison et un lien vers les réglages du navigateur : jamais d'impasse. Voir aussi : ui-kit/DESIGN.md:316 « Désactivé = expliqué » et common-ui-rules n° 74, en partie (le lien vers les réglages n'y est pas).
- **ECR-15** Une page de réglages se groupe par tâche, pas en une liste de 40 ; les réglages avancés sont derrière un clic (volet repliable ou mode avancé).
- **ECR-16** Une page de réglages longue a une recherche qui trouve un réglage enfoui, surligne le mot trouvé et montre son chemin (groupe > réglage).
- **ECR-17** Un réglage modifié par rapport à sa valeur de base porte une marque (point ou barre) et un bouton « Rétablir » : on essaie sans risque quand l'annulation est à un clic. Voir aussi : ui-kit/DESIGN.md:272 (action « Rétablir », avec confirmation si elle efface plusieurs réglages), en partie.
- **ECR-18** Un écran de partage a deux sections séparées : les personnes invitées en haut, l'accès par lien en bas ; jamais mélangées.
- **ECR-20** Un lien ouvert à toute personne qui l'a passe la ligne en couleur d'avertissement et dit qui peut l'ouvrir. C'est une décision de sécurité : jamais discrète.
- **ECR-21** Les invitations en attente ont leur propre section, jamais mêlées aux membres : avatar en pointillés, mention « En attente », âge de l'invitation, date d'expiration (7 jours est courant) et bouton « Renvoyer ».
- **ECR-23** Quand le nombre de places est limité, affiche-le à côté du bouton « Inviter » (« 8 sur 10 ») : on voit la limite avant de l'atteindre.
- **ECR-24** Dans un choix de rôle, chaque rôle a une ligne qui dit ce qu'il permet (qui voit la comptabilité, qui peut supprimer).
- **ECR-26** Un message de réussite dit précisément ce qui s'est passé (« Appel de fonds envoyé à 42 copropriétaires, échéance le 12 octobre »), jamais un « Succès » vague.
- **ECR-27** Après une réussite, propose toujours l'action suivante (voir l'élément créé, en créer un autre) : une coche sans bouton est une impasse.
- **ECR-34** Un formulaire tient en une colonne, libellés au-dessus des champs. Deux champs côte à côte seulement s'ils forment une seule donnée (code postal et ville, jour et mois). Voir aussi : ui-kit/DESIGN.md, lc-form-field (libellé au-dessus), en partie.
- **ECR-41** Chaque opération dit à qui, combien, et porte un signe : moins (U+2212) pour une sortie, plus pour une entrée. Un remboursement ne ressemble jamais à un paiement. Voir aussi : syndeo/DESIGN.md:269 (signe moins U+2212, montants alignés à droite), en partie ; le plus et le remboursement ne sont pas écrits.
- **ECR-42** Avant l'envoi d'un paiement ou d'un virement, un écran récapitule à qui, combien et quand l'argent arrive : un mauvais nom se voit avant que l'argent parte.
- **ECR-43** Après l'envoi d'un paiement, l'opération passe de « en cours » à « effectuée » : on ne se demande jamais si l'argent est parti.

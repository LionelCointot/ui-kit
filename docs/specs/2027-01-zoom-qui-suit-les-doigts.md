# Spec : le zoom de l'agenda suit les doigts (`lc-event-calendar`)

- **Statut** : Réalisation du composant (2027-01-01), sur consigne de la conversation principale : l'utilisateur juge le prototype suffisant, sa remarque sur la fluidité valait « lors de l'implémentation en vrai ». Les choix marqués [proposé] restent à confirmer par lui, sur son iPhone.
- **Date** : 2027-01-01
- **Spec d'origine** : `2026-12-calendrier-d-evenements.md` (§5.7, le zoom). **Prototype** : `docs/mouvement-2026-12-31/prototype-pincement.html`

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (transmis par la conversation principale) : « je sais pas si tu as vu le motion en fonction du pinch, enfin du zoom qu'on fait avec le doigt ou du scroll. C'est pas d'un coup, il y a l'aspect un peu dynamique de la chose. Donc ça veut dire que lorsque j'écarte lentement, ça écarte lentement, etc. »
- **Après l'essai du premier prototype sur son iPhone** : « Tu pourras regarder comment optimiser pour que ce soit fluide comme iOS. Car quand je pinch, il y a quand même un peu cet effet laggy. Mais je sais pas trop si tu peux le résoudre bien en web. » Réponse : second prototype, §1 bis. Le choix A ou B n'est pas encore donné.
- **Référence** : une vidéo de 10 s du Calendrier de son iPhone. Privée : décrite ici, jamais versée au dépôt. Mesurée image par image par la conversation principale :
  1. vue mois, défilement continu ; deux doigts s'écartent : la hauteur des semaines grandit à chaque image, à la vitesse des doigts, d'environ 72 à 190 points ; la semaine sous les doigts reste en place, les voisines s'écartent et sortent de l'écran ;
  2. les doigts s'arrêtent, tout s'arrête, sans rebond ni reprise ; ils se resserrent, même chemin à l'envers ;
  3. pendant que la hauteur baisse, le contenu change au même rythme : titre dans une pastille, barre de couleur sans titre, point ; les séparations de mois réapparaissent ;
  4. au lâcher, la vue se pose sur l'état de repos le plus proche, en prolongeant la vitesse du geste ;
  5. toucher un jour : sa semaine monte en tête, les autres se fondent, la grille des heures se déplie depuis ce jour (environ 0,4 s). Existe déjà, à garder.
- **Besoin en trois phrases** : ce que montre l'agenda dépend à chaque instant de la position des doigts. Il s'arrête, repart et revient avec eux, puis se pose sur une vue nette quand on lâche. Clavier, boutons et mouvement réduit gardent leur place.
- **Aujourd'hui** : `watchPinch` n'agit qu'au lâcher, `WheelGesture` rend un seul pas passé un seuil, puis une animation de durée fixe se joue (`zoom-gesture.ts`, `view-zoom.ts`).
- **Attendu, précisé par la conversation principale** : deux doigts, pincement du pavé (`ctrlKey`) et molette suivent le même principe ; une molette à crans avance par pas adoucis et interruptibles ; au-delà de la plus grande hauteur, on passe dans la semaine puis le jour sous les doigts, en suivant aussi le geste ; un geste inverse en route revient sans saut ; bornes avec résistance ; aucun texte étiré ; 60 images par seconde sur un téléphone moyen ; aucune bibliothèque nouvelle.
- **Hors du sujet** : pincer pour agrandir les heures au jour ; vue année ; changer le glissement de côté, la création ou le déplacement d'un événement.
- **Taille** : fonctionnalité. **Angles** :
  - [x] Architecture : `density` devient un état que le composant change (déjà prévu, spec d'origine §5), une seule échelle remplace trois vues séparées pendant le geste ;
  - [x] Écran : le choix se fait sur le prototype ;
  - [ ] Sécurité et données : fermé. Rien n'est stocké, envoyé ni lu.

### Règles consultées
- **Apple** (`apple-hig-rules`) : mouvement cohérent avec le geste (MOU-06, conseil) ; ne pas faire attendre la fin d'une animation (MOU-05) ; « Reduce Motion », moins de zooms et d'agrandissements (MOU-07, ferme), fondus à la place (MOU-08) ; une autre voie que le geste (ACC-18, ferme ; ACC-20) ; même expérience au doigt, au pointeur et au clavier (ACC-22). Apple ne donne aucune durée.
- **Web** (`modern-web-guidance`) : préférer `transform` et `opacity` (`motion.md`) ; isoler la mise en page par `contain` (`interactions-in-complex-layouts.md`). Le premier prototype s'en écartait (la hauteur des semaines changeait vraiment) ; le second s'y tient, et CA-54 de la spec d'origine (« n'anime que `transform`, `translate` et `opacity` ») peut rester.

## 1. Ce que montre le prototype
- **Une seule valeur**, la position du zoom, proportionnelle au logarithme de l'écart des doigts : écart doublé, semaine deux fois plus haute jusqu'aux titres ; au-delà, l'image va un peu plus vite que les doigts, car la distance à parcourir est plus grande. Toute l'image s'en déduit. Cinq repos sur la même échelle : points (72 px), barres (117), titres (190), semaine (tout l'écran), jour.
- Le même événement est un point, puis une barre, puis un titre, puis un bloc à son heure : les formes se relaient en fondu, chacune à sa taille et à sa place (la barre est le haut de la future pastille).
- Au lâcher, et au toucher d'un jour : un ressort sans rebond (95 % du chemin en 0,4 s environ), qui part de la vitesse du geste et qu'un doigt posé, un seul suffit, arrête où il en est.
- Mouvement réduit : l'agenda passe d'un repos à l'autre pendant le geste, sous un fondu de 200 ms, sans trajet (`#reduit` à la fin de l'adresse pour l'essayer). Si le téléphone a ce réglage, la page le dit et propose d'essayer quand même.
- **Simplifié** : défilement imité (le composant gardera celui du navigateur) ; pas d'événement sur plusieurs jours ni « toute la journée », pas de « + 2 » ; une seule semaine à la fois au jour ; thème clair seulement. Au pavé tactile, l'inertie de deux doigts qui glissent continue de zoomer un instant après l'arrêt ; le pincement, non.
- **Pour l'essayer sur iPhone** : ouvrir une adresse web dans Safari ; depuis l'app Fichiers, la page ne s'anime pas (à confirmer).

## 1 bis. Le second prototype : rien ne se calcule ni ne se peint pendant le geste
- **Peint d'avance, puis seulement déplacé ou fondu.** Le fond des colonnes ne bouge pas ; une semaine est une séparation déjà peinte (l'interstice et ses coins), ses numéros, et trois calques : points, barres, titres. Grandir, c'est écarter les séparations. Aucun texte, aucun coin n'est mis à l'échelle ; seuls des aplats unis le sont.
- **Peu d'éléments** : 934 au lieu de 3 590. Environ 23 semaines sont préparées au repos, et non les seules visibles plus une : resserrer vite les doigts en découvre beaucoup, et une semaine préparée en route se peindrait pendant le geste. Elles sont réemployées.
- **Moins de retard** : le dernier point reçu est appliqué dans la même image, avec une image d'anticipation tirée de la vitesse, retirée dès que le geste ralentit ou s'arrête. `getCoalescedEvents` n'est pas employé : il rend des points plus anciens que le dernier, il ne réduit donc pas le retard.
- **Au lâcher** : tout le trajet est calculé d'un coup et confié au compositeur (Web Animations) ; un doigt posé le reprend en route sans saut.
- **Mesures cachées** : appui long sur le titre. Images par seconde, image la plus longue, retard estimé, et un bouton entre l'ancienne et la nouvelle façon (`#mesures` ou `#ancien` à la fin de l'adresse font de même).

### Ce que le web ne peut pas égaler (sources lues le 2027-01-01)
- **Pendant le geste, Safari sur iPhone dessine par défaut à environ 60 images par seconde, même sur un écran à 120 Hz.** WebKit, 17 décembre 2026 (webkit.org/blog/18684, Safari 27.3) : le fil principal de la page programme ses mises à jour « at 60Hz in Safari », alors que les animations accélérées « can […] update at 120Hz when warranted ». Le réglage de WebKit `PreferPageRenderingUpdatesNear60FPSEnabled` est actif par défaut (`UnifiedWebPreferences.yaml`) ; la demande de 120 Hz (bogue 173434) est toujours ouverte. L'utilisateur peut lever la limite dans Réglages, Apps, Safari, Avancé, Feature Flags ; une application ne le peut pas.
- **Conséquence** : sous les doigts, le Calendrier d'Apple montre deux fois plus d'images, et une page a toujours au moins une image de retard ; l'anticipation le masque en partie, elle ne le supprime pas. Au lâcher, la pose peut atteindre 120 Hz.
- Les notes de version d'Apple n'ont pas pu être lues ; les faits ci-dessus viennent de WebKit.

### Prix à payer, à reprendre dans le composant
- **Mémoire d'affichage** : environ 160 Mo de calques à l'échelle d'un iPhone (3x), contre 32 Mo avant (calcul sous Chromium). À surveiller sur un vrai téléphone ; les calques se préparent au premier doigt posé si c'est trop.
- Les ombres en relief des cellules seront peintes dans la séparation ; elles ne coûtent alors rien pendant le geste.
- La semaine visée a ses propres calques, qui doivent rester identiques à l'affichage au repos.

## 2. Choix pris pour le composant
1. **[proposé] Au-delà des titres, sur un calendrier étroit : le jour tout de suite (B)** ; sur un large : la semaine, puis le jour (A). Un seul réglage pour changer : l'entrée `zoomViews`, les niveaux que le geste traverse. Absente, elle vaut `views`, sans la semaine quand les mois se suivent.
2. **La molette seule zoome, sans touche** : demande expresse de l'utilisateur sur la maquette (spec d'origine, §0). La proposition de la conversation principale (Ctrl ou Cmd seulement) ne la remplace pas. Inchangé : ce qui peut défiler sous le pointeur défile d'abord ; Ctrl + molette et pincement du pavé zooment partout.
3. **Un niveau par geste sur un calendrier large, et au doigt hors des mois qui se suivent** (règle de la spec d'origine, §5.3 : « un niveau par geste, inertie comprise ») : le geste est suivi entre deux vues, puis se pose. Quand les mois se suivent, un seul geste parcourt tout, des points au jour.
4. **Un cran de souris** avance d'un niveau (mois qui se suivent : d'une densité), adouci ; le suivant repart de là où l'image en est.
5. **« Ou du scroll »** : compris comme la molette et le pavé. *À confirmer.*

## 2 bis. Conception
**Contrat public** : `density` devient un `model` (prévu par la spec d'origine, §5.6) ; `zoomViews?: readonly LcCalendarView[]`. Rien d'autre. `date`, `density` et `view` changent au lâcher, jamais pendant le geste.

**Hauteurs des rangées, mois qui se suivent** : points, barres et titres doivent aller du plus bas au plus haut, sinon écarter les doigts resserrerait les semaines. En points, six rangées se partagent la hauteur ; sur un grand téléphone elles dépassent les 76 px des barres. Barres : au moins 1,3 fois les points ; titres : au moins 1,7 fois. Les jetons `--lc-event-calendar-months-row-*`, s'ils sont donnés, l'emportent.

**Deux moteurs, une même règle** (`transform` et `opacity` seulement, sur des calques déjà peints) :
- `zoom-stage` (mois qui se suivent) : une image du calendrier posée par-dessus les vues, faite des mêmes gabarits et des mêmes styles qu'elles. Sa structure est préparée au repos, sans être peinte ; peinte quand le second doigt se pose ; retirée une fois la vraie vue en place dessous. Une semaine : deux moitiés du fond, sous des fenêtres qui se déplacent (coins et reliefs jamais étirés), les numéros, et une couche par rangée de points, barres et titres. Le jour visé : la vraie vue jour, découverte par une fenêtre qui part de la case.
- `view-zoom` (d'une vue à l'autre ailleurs) : le trajet existant, joué à la main. La vue suivante est rendue sous l'actuelle au début du geste ; les doigts donnent l'instant du trajet, le lâcher le termine.
- **Commun** (`zoom-follow`) : position, vitesse, image d'anticipation, bornes qui résistent, repos visé au lâcher, ressort sans rebond. Fonctions pures.

**Mouvement réduit** : rien ne bouge sous les doigts ; au lâcher, d'un repos à son voisin, sous le fondu de 200 ms. Écart avec le prototype, qui changeait pendant le geste : le même instant que partout ailleurs, et aucune vue retirée sous les doigts. **Clavier et boutons** : inchangés.
**Compteur d'images** : dans une story de mesure seulement (`QA/Calendar zoom`), jamais dans le produit.

## 3. Critères
- [x] CA-70 (N, toucher émulé) : mois qui se suivent, `zoomable` : pendant un pincement, la hauteur des semaines suit l'écart à chaque déplacement, et ne bouge plus quand les doigts s'arrêtent.
- [x] CA-71 (N) : le même écart rend la même image, à l'aller comme au retour ; la semaine sous les doigts y reste.
- [x] CA-72 (N) : au lâcher, la vue se pose sur un repos ; `density`, `view` et `date` n'ont changé qu'à cet instant, une fois ; la semaine visée est au même endroit avant et après la pose, à 1 px près.
- [x] CA-73 (N) : un seul geste va des points au jour visé, et du jour aux points ; `zoomViews` avec la semaine y fait passer par elle.
- [x] CA-74 (N) : deux doigts posés pendant la pose reprennent l'image où elle en est, sans saut.
- [x] CA-75 (N) : aux deux bouts, le geste résiste puis revient ; la page ne s'agrandit jamais.
- [x] CA-76 (N) : pendant un pincement, aucune mise en page et aucun repaint (trace), des points au jour, processeur ralenti six fois.
- [x] CA-77 (N) : calendrier large : la molette continue et le pincement du pavé suivent le mouvement entre deux vues ; revenir en arrière dans le même geste revient à la vue de départ sans rien émettre.
- [x] CA-78 (N) : mouvement réduit : aucun état intermédiaire, au plus un fondu de 200 ms.
- [x] CA-79 : hauteurs des rangées : points < barres < titres, quelle que soit la hauteur du calendrier.
- [x] CA-80 (N) : après un geste, rien de l'image ne reste ; le focus, le défilement et le toucher d'un jour marchent comme avant.
- CA-49 à CA-54 restent vrais, sauf CA-52 : le seuil de 1,25 est remplacé par le repos le plus proche, vitesse comprise.

## 3 bis. Écarts et limites du composant (2027-01-01)
- **Vérifié** sous Chromium seul : suites `event-calendar-zoom` et `event-calendar`, trace comprise. **Non vérifié** : Safari, vrai iPhone, droite à gauche à l'écran, rotation pendant le geste, lecteur d'écran.
- **Premier contact** : 10 à 24 ms (poste de test). Au toucher, l'image du prochain pincement se prépare 250 ms après le dernier changement, mise en page mais pas peinte (`content-visibility`) ; sans ce mot du navigateur, elle se bâtit au contact (55 à 85 ms).
- **Mémoire d'affichage** : environ 125 Mo de calques à 3x, pendant le geste seulement.
- **Densité « barres »** : aucune barre ne se dessinait et « + n » sortait de la case ; corrigé, la rangée passe de 4,75 à 5,25 rem au moins.
- **Un cran de souris entre deux vues** joue le trajet d'avant ; un second cran avant la fin le termine d'un coup.
- **Par la semaine au téléphone** (`zoomViews` avec la semaine) : les noms des jours de la grille n'apparaissent qu'à la pose, et la vue glisse un peu, son en-tête ayant deux lignes.
- **Calendrier large** : la vue voisine se prépare au premier mouvement (une image longue), et le trajet n'a pas de trace de performance comme celui du téléphone.

## 4. Vérifié sur le prototype
Sous Chromium, doigts simulés, à 390 px : chacun des critères ci-dessus, dans les deux variantes. Trace de performance d'un pincement de 90 déplacements, processeur ralenti six fois, pendant qu'une autre suite de tests tournait sur la machine :

| | Ancienne façon | Nouvelle façon |
|---|---|---|
| Mises en page pendant le pincement | 90 | **0** |
| Repaints pendant le pincement | 579 | **0** |
| Mises en page / repaints à la pose | 20 à 25 / 117 à 146 | **0 / 0** |
| Images par seconde | 56 à 57 | 60 |
| Retard moyen derrière les doigts (sans ralentissement) | 28 ms | 14 ms |
| Dépassement quand les doigts s'arrêtent net | 0 | 1 % au plus, puis 0 |

**Non vérifié** : Safari, un vrai iPhone (fluidité, sensation, zoom de la page retenu), le pincement du pavé sous Safari, le lecteur d'écran. C'est l'objet de l'essai.

## 5. Relectures
- 2027-01-01, `cadreur` (agent neuf) : ÉCARTS, 11 constats, tous repris : corrigés dans le prototype (arrêt à un seul doigt, réglage du téléphone signalé, semaines voisines en fondu, toucher annulé, changement de variante) ou précisés ici.
- 2027-01-01, second prototype : pas de relecture par un agent ; comparé à l'ancienne façon image par image par son auteur (titres rayés par les barres, encoches entre colonnes : corrigés).
- 2027-01-01, composant, `code-reviewer` (agent neuf) : CHANGEMENTS REQUIS, 2 bloquants et 4 fragilités, tous corrigés avec leur essai pour les bloquants ; les essais jugés trop faibles sont renforcés, l'un d'eux a trouvé un défaut de plus. `FlowZoom` n'a pas d'essai unitaire, la suite navigateur le couvre. Les corrections n'ont pas été relues à leur tour ; pas de relecture d'écran par `ui-ux-designer` (quota).

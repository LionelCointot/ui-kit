# Spec : le zoom de l'agenda suit les doigts (`lc-event-calendar`)

- **Statut** : Cadrage. Prototype à essayer ; aucun code du composant avant l'accord de l'utilisateur.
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

## 2. Ce qui reste à choisir
Le choix 1 se fait sur le prototype. Les recommandations 2 et 3 n'y sont pas montrées.
1. **Au-delà des titres, la semaine ou le jour ?** Les deux sont dans le prototype, un bouton passe de l'une à l'autre.
   - **A. La semaine, puis le jour** : deux étapes, comme dans l'attendu de la conversation principale (l'utilisateur, lui, n'a parlé ni de semaine ni de jour). À 390 px, sept colonnes de 49 px coupent presque tous les titres.
   - **B. Le jour tout de suite** : la semaine monte en tête et le jour se déplie, comme sur la vidéo quand on touche un jour, et comme le prévoyait la spec d'origine au téléphone (points, barres, titres, jour).
   - *Recommandation* : B au téléphone, A sur ordinateur, où la semaine se lit.
2. **La molette, à la semaine et au jour** : dans le prototype elle zoome toujours. *Recommandation* : garder la règle actuelle du composant (elle fait d'abord défiler les heures et ne change de vue qu'au bout de la grille ; le pincement du pavé zoome partout).
3. **Sur ordinateur, le mois** ne se suit pas en continu aujourd'hui. *Recommandation* : la hauteur des semaines du mois affiché grandit de la même façon, sans passer aux mois qui se suivent.
4. **« Ou du scroll »** : compris comme la molette et le pavé, qui zooment eux aussi en suivant le mouvement. *À confirmer* : l'utilisateur pouvait parler de l'élan du défilement.

## 3. Critères envisagés (à écrire après le choix)
L'état suit le geste à chaque déplacement ; il ne bouge plus quand les doigts s'arrêtent ; il refait le même chemin à l'envers ; il se pose sur un repos ; un nouveau geste le prend en route sans saut ; les bornes résistent ; un cran de molette vaut un repos ; en mouvement réduit, aucun état intermédiaire ; la page ne s'agrandit jamais ; clavier et boutons inchangés. Pas de mesure au pixel.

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

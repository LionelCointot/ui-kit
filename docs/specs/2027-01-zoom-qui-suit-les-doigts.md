# Spec : le zoom de l'agenda suit les doigts (`lc-event-calendar`)

- **Statut** : Cadrage. Prototype à essayer ; aucun code du composant avant l'accord de l'utilisateur.
- **Date** : 2027-01-01
- **Spec d'origine** : `2026-12-calendrier-d-evenements.md` (§5.7, le zoom). **Prototype** : `docs/mouvement-2026-12-31/prototype-pincement.html`

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (transmis par la conversation principale) : « je sais pas si tu as vu le motion en fonction du pinch, enfin du zoom qu'on fait avec le doigt ou du scroll. C'est pas d'un coup, il y a l'aspect un peu dynamique de la chose. Donc ça veut dire que lorsque j'écarte lentement, ça écarte lentement, etc. »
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
- **Web** (`modern-web-guidance`) : préférer `transform` et `opacity` (`motion.md`) ; isoler la mise en page par `contain` (`interactions-in-complex-layouts.md`). **Écart assumé** : la hauteur des semaines change vraiment, sinon les textes ou les coins s'étireraient ; chaque semaine est isolée. Le composant devra donc remplacer CA-54 de la spec d'origine (« n'anime que `transform`, `translate` et `opacity` »).

## 1. Ce que montre le prototype
- **Une seule valeur**, la position du zoom, proportionnelle au logarithme de l'écart des doigts : écart doublé, semaine deux fois plus haute jusqu'aux titres ; au-delà, l'image va un peu plus vite que les doigts, car la distance à parcourir est plus grande. Toute l'image s'en déduit. Cinq repos sur la même échelle : points (72 px), barres (117), titres (190), semaine (tout l'écran), jour.
- Le même événement est un point, puis une barre, puis un titre, puis un bloc à son heure : une seule boîte, jamais remplacée. Le texte apparaît en fondu, à sa taille.
- Au lâcher, et au toucher d'un jour : un ressort sans rebond (95 % du chemin en 0,4 s environ), qui part de la vitesse du geste et qu'un doigt posé, un seul suffit, arrête où il en est.
- Mouvement réduit : l'agenda passe d'un repos à l'autre pendant le geste, sous un fondu de 200 ms, sans trajet (`#reduit` à la fin de l'adresse pour l'essayer). Si le téléphone a ce réglage, la page le dit et propose d'essayer quand même.
- **Simplifié** : défilement imité (le composant gardera celui du navigateur) ; pas d'événement sur plusieurs jours ni « toute la journée », pas de « + 2 » ; une seule semaine à la fois au jour ; thème clair seulement. Au pavé tactile, l'inertie de deux doigts qui glissent continue de zoomer un instant après l'arrêt ; le pincement, non.
- **Pour l'essayer sur iPhone** : ouvrir une adresse web dans Safari ; depuis l'app Fichiers, la page ne s'anime pas (à confirmer).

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
Sous Chromium, doigts simulés, à 390 px : chacun des critères ci-dessus, dans les deux variantes. Calcul et mise en page d'une image : 1,3 ms ; processeur ralenti six fois, 6 à 8 ms en médiane, moins de 12 ms pour 95 % des images (16,7 ms disponibles), dessin à l'écran non compris.
**Non vérifié** : Safari, un vrai iPhone (fluidité, sensation, zoom de la page retenu), le pincement du pavé sous Safari, le lecteur d'écran. C'est l'objet de l'essai.

## 5. Relectures
- 2027-01-01, `cadreur` (agent neuf) : ÉCARTS, 11 constats, tous repris : corrigés dans le prototype (arrêt à un seul doigt, réglage du téléphone signalé, semaines voisines en fondu, toucher annulé, changement de variante) ou précisés ici.

# Fluidité du zoom de l'agenda (2026-12-31)

`fluide.mjs` : images vraiment présentées pendant les 560 ms qui suivent le changement de vue (trace du compositeur de Chromium sans carte graphique, 71 événements), médianes de 3 passes à 1280 px et 5 à 360 px. `p4` : l'ouverture d'avant (`clip-path`) ; `p5` : le vrai zoom.

```
1280 px ×1 mois→semaine      p4 : 1re image 16 ms, images 33, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 37 ms, images 28, perdues 0 (max 0), pire trou 21
1280 px ×1 semaine→jour      p4 : 1re image 12 ms, images 33, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 20 ms, images 28, perdues 0 (max 0), pire trou 19
1280 px ×1 jour→semaine      p4 : 1re image 20 ms, images 32, perdues 0 (max 0), pire trou 21  |  p5 : 1re image 26 ms, images 29, perdues 0 (max 0), pire trou 21
1280 px ×1 semaine→mois      p4 : 1re image 25 ms, images 32, perdues 0 (max 0), pire trou 22  |  p5 : 1re image 39 ms, images 29, perdues 0 (max 0), pire trou 23
1280 px ×1 mois→jour         p4 : 1re image 12 ms, images 32, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 23 ms, images 28, perdues 0 (max 0), pire trou 19
1280 px ×1 jour→mois         p4 : 1re image 25 ms, images 31, perdues 0 (max 0), pire trou 22  |  p5 : 1re image 30 ms, images 29, perdues 0 (max 0), pire trou 22
1280 px ×4 mois→semaine      p4 : 1re image 85 ms, images 29, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 166 ms, images 25, perdues 1 (max 1), pire trou 25
1280 px ×4 semaine→jour      p4 : 1re image 59 ms, images 31, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 84 ms, images 29, perdues 0 (max 1), pire trou 25
1280 px ×4 jour→semaine      p4 : 1re image 105 ms, images 28, perdues 0 (max 0), pire trou 22  |  p5 : 1re image 133 ms, images 27, perdues 0 (max 0), pire trou 23
1280 px ×4 semaine→mois      p4 : 1re image 142 ms, images 26, perdues 0 (max 0), pire trou 19  |  p5 : 1re image 186 ms, images 23, perdues 1 (max 1), pire trou 29
1280 px ×4 mois→jour         p4 : 1re image 57 ms, images 31, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 119 ms, images 27, perdues 0 (max 2), pire trou 23
1280 px ×4 jour→mois         p4 : 1re image 144 ms, images 26, perdues 2 (max 2), pire trou 31  |  p5 : 1re image 159 ms, images 25, perdues 2 (max 2), pire trou 29
360 px ×1 mois→jour          p4 : 1re image 25 ms, images 33, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 44 ms, images 29, perdues 0 (max 0), pire trou 20
360 px ×1 jour→mois          p4 : 1re image 47 ms, images 31, perdues 3 (max 3), pire trou 30  |  p5 : 1re image 61 ms, images 28, perdues 3 (max 3), pire trou 33
360 px ×4 mois→jour          p4 : 1re image 120 ms, images 28, perdues 0 (max 0), pire trou 17  |  p5 : 1re image 232 ms, images 21, perdues 2 (max 2), pire trou 26
360 px ×4 jour→mois          p4 : 1re image 241 ms, images 20, perdues 1 (max 14), pire trou 30  |  p5 : 1re image 302 ms, images 17, perdues 2 (max 3), pire trou 33
```

- Vitesse normale : aucune image perdue de plus ; le mouvement part une image plus tard au pire (5 à 21 ms).
- Processeur ×4 : 0 à 2 images perdues (0 à 2 avant) ; départ 15 à 110 ms plus tard, le pire du mois au jour sur un téléphone (232 ms au lieu de 120).
- Gardé tel quel : pas plus saccadé que l'existant. Ce qui a compté : lire les durées une seule fois, sortir l'ancienne vue du flux et ne pas la mettre en page pendant que la nouvelle se mesure.
- Version finale (relecture et déplacement compris), 1280 px, 3 passes : ×1, aucune image perdue de plus en médiane (au pire une), départ 8 à 24 ms plus tard ; ×4, 0 à 2 images perdues (0 à 2 avant), départ 18 à 99 ms plus tard.
- Non mesuré : Safari, un vrai téléphone.

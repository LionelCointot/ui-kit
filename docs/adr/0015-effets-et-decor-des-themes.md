# ADR-0015 : Effets et décor des thèmes

- **Statut** : Acceptée
- **Date** : 2026-12-08 (amendée le même jour après relectures et décisions 19 à 24)
- **Spec** : `docs/specs/2026-12-effets-et-decor.md`

## Contexte
Un thème du kit ne règle que des valeurs (ADR-0001, ADR-0006). Un consommateur (Syndeo) veut un thème « verre » : surfaces transparentes et floutées, fond décoré, dégradés, reflets de bord. `DESIGN.md` interdit aujourd'hui le flou d'arrière-plan, et le contrôle de contraste ignore les couleurs transparentes. `backdrop-filter` est dans la cible Baseline 2024 (ADR-0009 ; `web-features` 3.49.0 : 16 sept. 2024) ; `prefers-reduced-transparency` ne l'est pas. Le cadre n'a pas une seule couleur (en-tête `surface-raised`, menu et barres `surface`).

## Options considérées
1. **Couleurs `sys.color.surface*` transparentes, flou posé par l'application.** Rien à changer dans le kit ; mais champs, pastilles et panneaux deviennent transparents, aucun repli, aucun contrôle.
2. **Matière par famille de surfaces (cadre, contenus, couches), décor de fond, une règle CSS partagée, repli calculé.** Générique et neutre par défaut ; nouveau contrat de tokens.
3. **Un token de matière par composant.** Très fin, mais des dizaines de tokens et aucune cohérence garantie.
4. **Feuille de style libre par thème.** Liberté totale, sans contrôle de contraste ni garde-fou d'injection.

## Décision
Option 2.
- Groupes `sys.material.<chrome|content|layer>`, `sys.material.action` et `sys.decor` ; valeurs par défaut sans effet. Le cadre a deux teintes (`header-fill`, `bar-fill`) pour garder les couleurs actuelles. Ces tokens portent un marqueur « émis seulement si le thème les règle » : un thème sans matière n'émet aucune variable de matière ni de décor (les composants lisent la teinte avec repli sur leur couleur `sys` d'aujourd'hui, ce qui garde les redéfinitions locales) ; un thème qui règle une teinte la reporte, par le cœur, sur les tokens de composant de la famille.
- Un seul token `backdrop` par famille, grammaire fermée `none | blur(Npx) [saturate(S)] [brightness(B)]`, défaut `none` (même `blur(0)` crée un contexte d'empilement).
- Type `gradient` stocké en chaîne (écart avec le DTCG, où `gradient` est un tableau d'arrêts), grammaire fermée, espaces simples ; bornes numériques dans le schéma (opacité des teintes de famille au moins 15 %, le contraste décide du reste), appliquées au build et à l'exécution, sous une forme qui fait partie du contrat du schéma : nombre pour une couleur (`min: 0.15`, l'alpha), objet par fonction pour un `backdrop` (`min: {blur, saturate, brightness}`, `max: {…}`), et tout token `backdrop` porte `min` et `max` ; `isSafeCssValue` aux deux.
- **Images et textures reportées** à un second lot (aucun consommateur dans ce lot ; adresses dans une feuille à traiter à part).
- Une règle partagée dans `ui-angular.css`, sur des listes `:is()` de classes d'hôte (attribut `data-lc-material` pour les éléments intérieurs), qui ne pose que `backdrop-filter` et `background-image` : teintes et ombres restent aux composants. Pas de flou imbriqué ; `forced-colors` retire tout effet.
- Repli au plein, calculé par une seule fonction (teinte composée sur `sys.color.background`), émis par le cœur **dans le sélecteur du thème** et seulement pour les familles transparentes : `prefers-reduced-transparency: reduce` (amélioration progressive hors Baseline), `prefers-contrast: more`, navigateur sans `backdrop-filter`, impression, et attribut `data-lc-surfaces="solid"` posé par l'application (Safari et Firefox n'ont pas `prefers-reduced-transparency`). En contraste élevé Windows, fonds `Canvas` explicites et bordure.
- Contraste : alpha et arrêts composés sur des échantillons **dérivés** du fond et du décor (non déclarés) ; texte, non textuel, pire cas des surfaces qui flottent sur du texte, empilement. Un thème en échec est refusé au build **et à l'exécution** : `registerThemes` gagne un contrôle qu'il n'avait pas, importé normalement (environ 1,5 Ko compressé ; le chargement à la demande a été écarté : il rendait l'appel asynchrone, avec courses entre appels et échec de chargement), reste synchrone et renvoie les thèmes refusés avec leurs issues. Avec un fond de page transparent (permis), le contrôle du verre ne s'applique pas : limite documentée.
- Décisions de l'utilisateur qui touchent celle-ci (spec, décisions 19 à 24) :
  - 19 : la ligne cochée d'un tableau est marquée dans tous les thèmes (surcouche et filet de 2 px), seul changement visible des thèmes existants.
  - 20 : en-tête et pied du tiroir et du dialogue sans fond plein, ils prennent la teinte de la couche.
  - 21 : copro-ticket adapte son repère de première cellule, dans la même passe que le kit.
  - 22 : le titre d'un tableau reste plein sous un thème verre.
  - 23 : français seulement pour l'instant, l'écriture de droite à gauche n'est pas testée.
  - 24 : sous une matière, tout le corps d'un tableau est plein (repli `-solid` des contenus) ; conteneur et carte restent en verre.
- `DESIGN.md` : plat par défaut ; matière permise à un thème qui la déclare et passe le contrôle.

## Conséquences
- Positives : un thème verre s'écrit sans toucher aux composants ; les thèmes existants ne changent pas ; la lisibilité est contrôlée au build et à l'exécution.
- Négatives / dette : contrat de tokens élargi ; contrôle de contraste plus coûteux, et présent côté navigateur dès qu'une application enregistre un thème à l'exécution (taille mesurée) ; `registerThemes` change de signature ; `preview()` ne montre pas la matière ; un thème à l'exécution jusqu'ici accepté avec avertissement peut être refusé (aucun consommateur concerné, vérifié) ; `prefers-reduced-transparency` absent de Firefox et Safari ; surcharges locales des applications ni contrôlées ni repliées.
- À surveiller : coût du flou sur téléphone ancien ; demande d'édition de ces tokens dans le Theme builder ; second lot images et textures.

# ADR-0015 : Effets et décor des thèmes

- **Statut** : Proposée
- **Date** : 2026-12-08
- **Spec** : `docs/specs/2026-12-effets-et-decor.md`

## Contexte
Un thème du kit ne règle que des valeurs (ADR-0001, ADR-0006). Un consommateur (Syndeo) veut un thème « verre » : surfaces transparentes et floutées, fond décoré, textures, dégradés, reflets de bord. `DESIGN.md` interdit aujourd'hui le flou d'arrière-plan, le contrôle de contraste ignore les couleurs transparentes, et la validation des thèmes refuse `url(`. `backdrop-filter` est dans la cible Baseline 2024 (ADR-0009 ; `web-features` 3.49.0 : 16 sept. 2024) ; `prefers-reduced-transparency` ne l'est pas.

## Options considérées
1. **Couleurs `sys.color.surface*` transparentes, flou posé par l'application.** Rien à changer dans le kit ; mais champs, pastilles et panneaux deviennent transparents, aucun repli, aucun contrôle.
2. **Matière par famille de surfaces (cadre, contenus, couches), décor de fond, une règle CSS partagée, repli calculé.** Générique et neutre par défaut ; nouveau contrat de tokens.
3. **Un token de matière par composant.** Très fin, mais des dizaines de tokens et aucune cohérence garantie.
4. **Feuille de style libre par thème.** Liberté totale, sans contrôle de contraste ni garde-fou d'injection.

## Décision
Option 2.
- Groupes `sys.material.<chrome|content|layer>` et `sys.decor`, token `button.primary-fill-image` ; valeurs par défaut sans effet.
- Types `gradient` (grammaire fermée) et `image` (`asset(<nom>)` seulement) ; une adresse d'image vient du code de l'application (`provideLcThemeAssets`) ou du fichier de thème compilé (`$assets`), jamais d'un thème enregistré à l'exécution.
- Une seule règle partagée sur `[data-lc-material]` ; les composants ne font que porter l'attribut et lire leur couleur de fond.
- Repli au plein, calculé (couleur composée sur `sys.color.background`) : navigateur sans `backdrop-filter`, `prefers-reduced-transparency: reduce` (amélioration progressive hors Baseline, repli écrit : le verre reste et le contraste est garanti par le contrôle), impression ; `forced-colors` retire tout effet.
- Le contrôle de contraste compose l'alpha et les arrêts de dégradé sur des échantillons de fond déclarés par le thème.
- `DESIGN.md` : plat par défaut ; le flou est permis à un thème qui le déclare et passe le contrôle.

## Conséquences
- Positives : un thème verre s'écrit sans toucher aux composants ; les thèmes existants ne changent pas ; la lisibilité est contrôlée au build.
- Négatives / dette : contrat de tokens élargi ; texture non mesurable (plafonnée) ; flou affaibli dans une surface déjà floutée ; `prefers-reduced-transparency` absent de Firefox et Safari.
- À surveiller : coût du flou sur téléphone ancien ; demande d'édition de ces tokens dans le Theme builder.

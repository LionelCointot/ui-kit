# Points non vérifiés

Ces points apparaissent dans la recherche d'origine ou dans la colonne « Web », mais ne viennent pas d'une page Apple lue le 2026-12-10. Ils sont à vérifier avant d'entrer dans une règle. Ne pas les présenter comme des faits Apple.

## Liste

| Point | Pourquoi il n'est pas vérifié |
|---|---|
| Toute la colonne « Web » et les correspondances HTML et CSS (`env(safe-area-inset-*)`, `prefers-reduced-motion`, `inputmode`, `enterkeyhint`, `autocomplete`, `aria-live`, `<dialog>`, `:focus-visible`…) | Avis de la recherche d'origine : Apple ne parle pas du web dans les pages lues. |
| Numéros des critères WCAG (1.4.1, 1.4.3, 1.4.4, 1.4.10, 2.1.1, 2.2.1, 2.4.4, 2.4.11, 2.5.1, 2.5.3, 2.5.5, 2.5.7, 2.5.8) | Cités de mémoire ou d'après une fiche locale de bonnes pratiques web (source secondaire, non Apple) ; le site du W3C n'a pas été lu. C'est pourquoi les fiches de règles ne donnent pas de critère WCAG voisin. |
| WCAG qui n'accorderait 3:1 au texte gras qu'à partir de 14 points | Souvenir lors de la recherche, non vérifié ; le tableau d'Apple donne 3:1 au gras, toutes tailles (COU-02). |
| 1 point Apple ≈ 1 pixel CSS sur iPhone ; taille par défaut de 16 px dans les navigateurs | Connaissance générale, aucune page Apple lue ne le dit. |
| Prise en charge par Safari de `prefers-color-scheme` (12.1), `prefers-reduced-motion` (10.1), `prefers-contrast` (14.1), `backdrop-filter` sans préfixe (18) ; `prefers-reduced-transparency` non pris en charge par Safari | Lu le 2026-12-10, mais dans les données de compatibilité de MDN ([mdn/browser-compat-data](https://github.com/mdn/browser-compat-data)), source secondaire, pas Apple. |
| Tous les navigateurs d'iPhone utilisent le moteur de Safari | Fait connu, non lu ce jour. |
| `viewport-fit=cover` et `env(safe-area-inset-*)` documentés par Apple ; mot-clé `-apple-system-body` qui suivrait le réglage de taille de texte d'iOS | Le billet WebKit qui les décrit n'a pas pu être lu (site webkit.org bloqué pendant la recherche). |
| Réglage de Safari sur Mac qui limite la touche Tab aux champs (« Press Tab to highlight each item on a webpage ») | Non lu sur une page Apple. |
| Prise en charge du mot-clé CSS `AccentColor` | Non vérifiée. |
| Commande-point dans les navigateurs | Hors du champ des HIG, non vérifié. |
| Redirection de l'ancienne page HTML « Navigation bars » | Seule sa variante JSON a été testée (erreur 404). |
| Pages non lues | « Supporting VoiceOver in your app » et « Support Full Keyboard Access in your iOS app » (variante JSON en erreur 404) ; une éventuelle page HIG sur les formulaires (non cherchée) ; la page « Right to left » ; les sessions WWDC25 « Build a SwiftUI app with the new design » et « Build a UIKit app with the new design » ; les règles de l'App Store, fouillées par mots-clés seulement. |
| Portée du bouton avec indicateur d'activité (RET-22, statut « à vérifier ») | Une note de recherche le range dans la section iOS de Buttons, une autre l'applique aux deux plateformes. |
| Texte exact des citations | Seules les notes de recherche sur la navigation et la recherche, et sur la couleur, les matériaux et le mouvement, disent avoir comparé chaque citation au texte source par un script ; les autres ont été recopiées à la main. Le statut de chaque règle dit ce qui a été contrôlé : pour 88 règles, la citation est retrouvée telle quelle dans les notes comparées par script ; pour 191, elle ne l'est pas (notes recopiées à la main, ou citation coupée autrement par […]) et reste à revérifier mot pour mot ; 1 règle est « à vérifier ». Certaines citations sont coupées par […] pour retirer un tiret long d'Apple. |
| Classement ferme, consigne ou conseil | Fait à la lecture, à partir du verbe d'Apple, avec la grille de `SKILL.md` ; les notes de recherche utilisaient cinq grilles différentes, d'où quelques écarts possibles avec elles. |
| Dates de dernière mise à jour des pages | Relevées dans le journal de chaque page lors de la recherche ; « non relevée » quand aucune note ne la donne (Designing for iOS, Inclusion) ; « pas de journal affiché » pour Action sheets, Popovers, Feedback, Undo and redo. |

## Règle d'usage

- Une transposition web (balise, propriété CSS, attribut) se présente comme un avis, jamais comme ce qu'Apple demande.
- Un critère WCAG se cite seulement après l'avoir lu à sa source ; sinon, ne pas donner de numéro.
- Une règle au statut « à vérifier » se cite avec ce statut.

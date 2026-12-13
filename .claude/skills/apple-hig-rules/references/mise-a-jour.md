# Mettre les règles à jour

Les règles ont été lues le 2026-12-10. Les 16 pages ajoutées le 2026-12-13 (fiches CMD, DON, PRI et CPT) ont été lues ce jour-là par leur variante JSON, et chaque citation de ces fiches a été comparée par script au texte de la page. Apple modifie ses pages sans prévenir : une règle peut changer, disparaître (comme le nombre d'onglets « trois à cinq ») ou arriver (comme le Mac à écran tactile, le 28 octobre 2026). Ce fichier dit comment relire.

## Comment lire une page

- Les pages HIG sont rendues en JavaScript. Les lire par leur **variante JSON officielle**, servie par Apple, qui contient le même texte que la page :
  `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json`
  où `<page>` est la fin de l'adresse publique (colonne « Variante JSON » ci-dessous). Citer ensuite l'**adresse publique** de la page, jamais l'adresse JSON.
- Documentation développeur hors HIG : même principe, par exemple `https://developer.apple.com/tutorials/data/documentation/technologyoverviews/adopting-liquid-glass.json` pour « Adopting Liquid Glass ».
- Sessions WWDC : lire la transcription sur la page de la vidéo.
- La page « Navigation bars » n'existe plus (variante JSON en erreur 404) : son contenu a été fondu dans Toolbars le 9 juin 2025, d'après le journal de cette page.
- Le journal des changements (« Change log ») d'une page donne la date de la dernière modification qu'Apple y a notée. Il ne suit pas toujours les changements de la page : Drag and drop décrit déjà le glisser-déposer « interact directly with a touch display » sur Mac (le Mac tactile date du 28 octobre 2026 ailleurs dans ce skill), alors que son journal s'arrête au 24 octobre 2023. Les dates sont notées telles que lues. Certaines pages n'affichent pas de journal.

## Étapes d'une relecture

1. Pour chaque page du tableau, lire la variante JSON et comparer la date du journal à celle du tableau.
2. Page inchangée : mettre à jour la date de lecture dans les fiches, rien d'autre.
3. Page modifiée : relire chacune de ses règles (identifiants dans la dernière colonne). Chercher chaque citation mot pour mot dans le texte du JSON. Apple emploie l'apostrophe typographique ; une fiche peut avoir l'apostrophe droite : ramener les deux à la même avant de comparer, et ne rien changer d'autre.
4. Citation retrouvée dans le JSON : passer le statut à « lu ; citation comparée par script à la page d'Apple le <date> ». Citation changée : recopier le nouveau texte, revoir la force d'après le verbe (grille de `SKILL.md`). Citation disparue : garder la règle, statut « retirée par Apple, constaté le <date> », et ne pas la citer comme règle en vigueur.
5. Nouvelle règle utile : l'ajouter à la fin de sa fiche avec le numéro suivant. **Un identifiant ne change jamais et ne se réutilise pas** : les projets le citent.
6. Relire aussi les points de `hors-champ.md`, `non-verifie.md` et `contradictions.md` touchés par les pages modifiées.
7. Mettre à jour `liste-de-relecture.md` et le tableau ci-dessous.

## Fréquence (proposition, pas une règle d'Apple)

Les journaux relevés montrent des modifications en juin (9 juin 2025, 8 juin 2026, après la conférence WWDC), en septembre (9 septembre 2025, 9 septembre 2026), en octobre (28 octobre 2026), en décembre (16 décembre 2025) et en mars (7 mars 2025, 24 mars 2026). D'où la proposition :
- une relecture complète après la WWDC de juin et une autre en septembre ;
- un coup d'œil aux journaux des pages chaque trimestre ;
- une relecture des règles concernées avant qu'un projet n'écrive un choix qui s'appuie sur elles.

## Pages lues et dernière mise à jour connue

Dates relevées dans le journal de chaque page le 2026-12-10, et le 2026-12-13 pour les 16 pages des fiches CMD, DON, PRI et CPT (Charting data, Charts, Combo boxes, Design principles, Disclosure controls, Drag and drop, File management, Lists and tables, Managing accounts, Managing notifications, Pickers, Privacy, Segmented controls, Settings, Toggles, Token fields). La page Color a aussi été relue le 2026-12-13 pour la citation de COU-06 (journal inchangé, 16 décembre 2025). « Non relevée » : la recherche ne l'a pas notée.

| Page | Dernière mise à jour | Variante JSON (`<page>`) | Règles |
|---|---|---|---|
| [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | 9 juin 2025 | `accessibility` | MEP-14, MEP-16, TYP-06, COU-02, COU-03, COU-04, COU-07, COU-08, MOU-07, MOU-08, MOU-09, MOU-10, RET-60, ACC-13, ACC-18, ACC-19, ACC-26, ACC-27 |
| [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets) | pas de journal affiché sur la page | `action-sheets` | RET-19 |
| [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) | sans objet (hors HIG) | hors HIG, voir « Comment lire une page » | NAV-28, NAV-29, MAT-05, MAT-07, MAT-14, MAT-17 |
| [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) | 2 février 2024 | `alerts` | RET-01, RET-02, RET-03, RET-05, RET-06, RET-07, RET-08, RET-09, RET-10, RET-11, RET-12, RET-13, RET-14, RET-16, RET-17, RET-18, RET-20, SAI-22 |
| [App Store Connect, critères VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria) | sans objet (hors HIG) | hors HIG, voir « Comment lire une page » | ACC-08, ACC-09, ACC-10, ACC-11, ACC-12 |
| [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) | sans objet (hors HIG) | hors HIG, voir « Comment lire une page » | MAT-03 |
| [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | 16 décembre 2025 | `buttons` | MEP-15, MEP-17, MEP-18, MEP-19, MEP-20, RET-15, RET-21, RET-22, SAI-21 |
| [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data) | 23 septembre 2022 (création de la page) | `charting-data` | DON-11, DON-12, DON-13, DON-14, DON-15 |
| [Charts](https://developer.apple.com/design/human-interface-guidelines/charts) | 23 septembre 2022 (création de la page) | `charts` | DON-16, DON-17, DON-18, DON-19, DON-20, DON-21, DON-22, DON-23, DON-24, DON-25, DON-26, DON-27, DON-28, DON-29 |
| [Color](https://developer.apple.com/design/human-interface-guidelines/color) | 16 décembre 2025 | `color` | COU-05, COU-06, COU-09, COU-10, COU-11, COU-12, COU-13, COU-21 |
| [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes) | pas de journal affiché sur la page | `combo-boxes` | CMD-28, CMD-29, CMD-30, CMD-31 |
| [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus) | 5 décembre 2023 | `context-menus` | RET-45, RET-46, RET-47, RET-48 |
| [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) | 6 août 2024 | `dark-mode` | COU-01, COU-14, COU-15, COU-16, COU-17, COU-18, COU-19, COU-20 |
| [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles) | 8 juin 2026 (« Reintroduced design principles ») | `design-principles` | PRI-01, PRI-02, PRI-03, PRI-04, PRI-05, PRI-06, PRI-07 |
| [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios) | non relevée | `designing-for-ios` | MEP-10, MEP-11 |
| [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos) | 28 octobre 2026 | `designing-for-macos` | MEP-13, MEP-22 |
| [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls) | pas de journal affiché sur la page | `disclosure-controls` | CMD-24, CMD-25, CMD-26, CMD-27 |
| [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop) | 24 octobre 2023 | `drag-and-drop` | DON-30, DON-31, DON-32, DON-33, DON-34, DON-35, DON-36, DON-37, DON-38 |
| [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data) | 21 juin 2023 | `entering-data` | SAI-07, SAI-08, SAI-09, SAI-10, SAI-11, SAI-14, SAI-15 |
| [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) | pas de journal affiché sur la page | `feedback` | RET-04, RET-56, RET-57, RET-58, RET-59 |
| [File management](https://developer.apple.com/design/human-interface-guidelines/file-management) | 10 juin 2024 | `file-management` | DON-39, DON-40, DON-41, DON-42 |
| [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection) | 24 octobre 2023 | `focus-and-selection` | ACC-15, ACC-16, ACC-17 |
| [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) | 28 octobre 2026 | `gestures` | MEP-22, ACC-20, ACC-21, ACC-24 |
| [Inclusion](https://developer.apple.com/design/human-interface-guidelines/inclusion) | non relevée | `inclusion` | ETA-23 |
| [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards) | 9 juin 2025 | `keyboards` | SAI-23, SAI-24, SAI-25, SAI-26, ACC-14 |
| [Launching](https://developer.apple.com/design/human-interface-guidelines/launching) | 10 juin 2024 | `launching` | ETA-15, ETA-16, ETA-17 |
| [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | 9 septembre 2026 | `layout` | MEP-01, MEP-02, MEP-03, MEP-04, MEP-05, MEP-06, MEP-07, MEP-08, MEP-09, MEP-12, MAT-06 |
| [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | 21 juin 2023 | `lists-and-tables` | DON-01, DON-02, DON-03, DON-04, DON-05, DON-06, DON-07, DON-08, DON-09, DON-10 |
| [Loading](https://developer.apple.com/design/human-interface-guidelines/loading) | 9 juin 2025 | `loading` | ETA-03, ETA-04, ETA-05 |
| [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts) | pas de journal affiché sur la page | `managing-accounts` | CPT-01, CPT-02, CPT-03, CPT-04, CPT-05 (même phrase que Privacy), CPT-07, CPT-08, CPT-09, CPT-10, CPT-28 |
| [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications) | pas de journal affiché sur la page | `managing-notifications` | CPT-24, CPT-25, CPT-26, CPT-27 |
| [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | 9 septembre 2025 | `materials` | MAT-01, MAT-02, MAT-09, MAT-10, MAT-12, MAT-15 |
| [Menus](https://developer.apple.com/design/human-interface-guidelines/menus) | 8 juin 2026 | `menus` | RET-42, RET-43, RET-44 |
| [Modality](https://developer.apple.com/design/human-interface-guidelines/modality) | 5 décembre 2023 | `modality` | RET-24, RET-25, RET-26, RET-27, RET-28, RET-29, RET-30 |
| [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) | 9 septembre 2025 | `motion` | MOU-01, MOU-02, MOU-03, MOU-04, MOU-05, MOU-06 |
| [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications) | 24 octobre 2023 | `notifications` | RET-61, RET-62, RET-63, RET-64 |
| [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help) | 5 décembre 2023 | `offering-help` | RET-49, RET-50, RET-51, RET-52, RET-54, RET-55 |
| [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) | 10 juin 2024 | `onboarding` | ETA-29, ETA-30, ETA-31 |
| [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers) | 5 juin 2023 | `pickers` | CMD-01, CMD-02, CMD-03, CMD-04, CMD-05, CMD-06 |
| [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices) | 28 octobre 2026 | `pointing-devices` | MEP-21, ACC-22, ACC-23, ACC-25 |
| [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) | pas de journal affiché sur la page | `popovers` | RET-37, RET-38, RET-39, RET-40, RET-41 |
| [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) | 21 juin 2023 | `privacy` | CPT-05, CPT-06, CPT-11, CPT-12, CPT-13, CPT-14, CPT-15, CPT-16 |
| [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) | 12 septembre 2023 | `progress-indicators` | ETA-06, ETA-07, ETA-08, ETA-09, ETA-10, ETA-11, ETA-12, ETA-13, ETA-14 |
| [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) | 8 juin 2026 | `search-fields` | REC-01, REC-02, REC-03, REC-04, REC-05, REC-06, REC-07, REC-08, REC-09, REC-10, REC-13, REC-14, REC-16 |
| [Searching](https://developer.apple.com/design/human-interface-guidelines/searching) | 8 juin 2026 | `searching` | REC-11, REC-12, REC-15, REC-17, REC-18 |
| [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) | 21 juin 2023 | `segmented-controls` | CMD-16, CMD-17, CMD-18, CMD-19, CMD-20, CMD-21, CMD-22, CMD-23 |
| [Settings](https://developer.apple.com/design/human-interface-guidelines/settings) | 10 juin 2024 | `settings` | CPT-17, CPT-18, CPT-19, CPT-20, CPT-21, CPT-22, CPT-23 |
| [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) | 24 mars 2026 | `sheets` | RET-31, RET-32, RET-33, RET-34, RET-35, RET-36 |
| [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) | 8 juin 2026 | `sidebars` | NAV-18, NAV-19, NAV-20 |
| [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) | 9 juin 2025 | `split-views` | NAV-21, NAV-22, NAV-23, NAV-24 |
| [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) | 8 juin 2026 | `tab-bars` | NAV-01, NAV-02, NAV-03, NAV-04, NAV-05, NAV-06, NAV-07, NAV-08 |
| [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields) | 5 juin 2023 | `text-fields` | RET-53, SAI-02, SAI-03, SAI-04, SAI-05, SAI-06, SAI-12, SAI-13, SAI-19, SAI-20 |
| [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) | 29 mars 2024 | `toggles` | CMD-07, CMD-08, CMD-09, CMD-10, CMD-11, CMD-12, CMD-13, CMD-14, CMD-15, CMD-35 |
| [Token fields](https://developer.apple.com/design/human-interface-guidelines/token-fields) | pas de journal affiché sur la page | `token-fields` | CMD-32, CMD-33, CMD-34 |
| [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) | 16 décembre 2025 | `toolbars` | NAV-09, NAV-10, NAV-11, NAV-12, NAV-13, NAV-14, NAV-15, NAV-16, NAV-17, NAV-25, NAV-26, NAV-27 |
| [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) | 16 décembre 2025 | `typography` | TYP-01, TYP-02, TYP-03, TYP-04, TYP-05, TYP-07, TYP-08, TYP-09, TYP-10, TYP-11, TYP-12, TYP-13 |
| [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo) | pas de journal affiché sur la page | `undo-and-redo` | RET-23, SAI-27 |
| [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) | 9 juin 2025 | `virtual-keyboards` | SAI-16, SAI-17, SAI-18 |
| [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover) | 7 mars 2025 (création de la page) | `voiceover` | ACC-01, ACC-02, ACC-03, ACC-04, ACC-05, ACC-06, ACC-07 |
| [Writing](https://developer.apple.com/design/human-interface-guidelines/writing) | 16 décembre 2025 | `writing` | SAI-01, ETA-01, ETA-02, ETA-18, ETA-19, ETA-20, ETA-21, ETA-22, ETA-24, ETA-25, ETA-26, ETA-27, ETA-28 |
| [WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/) | sans objet (hors HIG) | hors HIG, voir « Comment lire une page » | MAT-04, MAT-11, MAT-13, MAT-16 |
| [WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/) | sans objet (hors HIG) | hors HIG, voir « Comment lire une page » | NAV-30, MAT-08 |

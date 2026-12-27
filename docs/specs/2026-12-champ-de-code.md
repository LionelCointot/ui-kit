# Spec : champ de code à cases, générique (`lc-code-input`)

- **Statut** : Implémentée (pas encore vue par l'utilisateur)
- **Auteur** : session principale
- **Date** : 2026-12-26
- **ADR liés** : 0002 (sélecteurs), 0009 (Baseline 2024), 0010 (réglages)

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** (2026-12-26) : « Pour le code a 6 choffre ( surement une MAJ ui kit mais pas sur) mais avoir 6 rectangle non? Ca serait purement visuel mais deriere l'input c'est juste le code ainsi le copier coller marcherai »
- **À garantir, tel que transmis avec la demande** : « coller « 123456 », et aussi « 123 456 » ou « 123-456 » (les séparateurs sont retirés, seuls les chiffres restent) ; copier ; tout sélectionner ; effacer ; corriger un chiffre au milieu ; la case active se voit au focus, l'erreur se voit sur l'ensemble, thèmes clair et sombre, style Relief compris ; le remplissage automatique du téléphone et des gestionnaires de mots de passe ; un seul champ nommé pour un lecteur d'écran, les rectangles lui sont cachés ; il se place dans lc-form-field et marche avec les formulaires à signaux ; tient en 360 px de large ; pas de texte d'aide ; le nombre de cases est un paramètre, 6 au départ ; rien d'autre de plus. » Forme laissée au choix avec l'architecte : « la forme qui change le moins cet usage est la meilleure ».
- **Précision de l'utilisateur** (2026-12-26, pendant la réalisation) : « Ben c'est plutot un composant generique non? Qui en faite represente une case = une lettre ou un chiffre, et c'est configurable sur le composant, les restriction ( fonction lambda de validagion? ) ». Transmise avec trois réglages, et rien d'autre : le nombre de cases ; une fonction qui reçoit un signe et rend le signe à garder, ou rien ; la taille des groupes, facultative.
- **Besoin en trois phrases** : un code se saisit dans des cases, une par signe. Derrière, il n'y a qu'un vrai champ natif, donc coller, copier, tout sélectionner et le remplissage automatique marchent. Le nombre de cases, les signes admis et les groupes se règlent ; dire si le code est juste reste au formulaire.
- **Trois usages** : (U1) 6 chiffres ; (U2) 16 signes par groupes de 4, alphabet `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, minuscules acceptées, tapé d'une lettre par une personne âgée ; (U3) 15 signes par groupes de 5, même alphabet.
- **Décisions** : mandat transmis avec la demande : pas de question à l'utilisateur sauf vrai blocage, la forme la plus simple, notée ici. **Hypothèse de la session** : le code part sans validation préalable de cette spec par l'utilisateur ; il reçoit des captures à la livraison, avant tout passage sur main.
- **Taille** : fonctionnalité.
- **Angles** : [x] Architecture (nouveau composant, contrat public) ; [x] Écran (forme décrite par l'utilisateur : pas d'exploration de directions) ; [ ] Sécurité et données : fermé, une saisie de plus sans stockage, réseau, journal ni HTML injecté.

## 1. Contexte
Aujourd'hui un code se saisit dans un `input[lcInput]` ordinaire. Règles du kit : SAI-25 (coller remplit toutes les cases), SAI-26, SAI-27 (une seule valeur, pas un champ par case) de `docs/fiches/K-03-champ.md`.

## 2. Hors périmètre
Message pour un signe refusé, validation du code entier, texte d'aide, envoi automatique, compte à rebours, secousse (SAI-28, SAI-29), réglage du clavier, entrées `size`, `fillMode`, `rounded`. `ariaLabel` : le champ vit dans `lc-form-field`, qui le nomme (`labelHidden` si le libellé ne se voit pas) ; la JSDoc le dit.

## 3. Solution
### 3.1 Forme
Composant `lc-code-input` (`packages/angular/forms/src/code-input/`), sur le modèle de `lc-password-input` : `FormValueControl<string>`, `LcFormFieldControl` (`labelable`), un `<input>` natif interne, `focus()`. Une directive sur l'`input` est écartée : elle ne peut pas créer les cases.

```html
<lc-form-field label="Code à six chiffres" labelHidden required>
  <lc-code-input [formField]="f.code" />
</lc-form-field>
<lc-code-input [formField]="f.letterCode" [length]="16" [groupSize]="4" [mapChar]="keepCodeChar" />
```
Entrées :
- `length` : nombre de cases, 6 par défaut ;
- `mapChar: (char: string) => string | null | undefined` (type exporté `LcCodeCharMap`) : reçoit un signe, rend le signe à garder (« a » → « A ») ou rien s'il est refusé ; par défaut, les chiffres `0-9`. Un résultat de plusieurs signes est réduit au premier. Elle est pure et idempotente (`mapChar(mapChar(c)) === mapChar(c)`) : elle est rappliquée à la valeur déjà filtrée ;
- `groupSize` : taille des groupes, facultative ;
- le contrat des formulaires : `value`, `disabled`, `readonly`, `invalid`, `touched`, `required`, `errors`, sortie `touch`.

`type="text"`, `autocapitalize="none"`, `autocorrect="off"`, `spellcheck="false"`. Fonction par défaut : `inputmode="numeric"` et `autocomplete="one-time-code"` ; fonction fournie : `inputmode="text"` et `autocomplete="off"` (un gestionnaire n'y pose pas un code à six chiffres). Pas de `maxlength` (il couperait « 123 456 » au collage). La valeur est le code, sans séparateur.

### 3.2 Rendu
- Les cases sont des `span` dans un bloc `aria-hidden="true"`, un conteneur par groupe (un seul sans `groupSize`). Le bloc passe à la ligne entre deux groupes, jamais dans un groupe. **Chaque case affiche son signe** : un champ natif ne va pas à la ligne, son texte ne peut donc pas s'aligner sur des groupes.
- L'`input` couvre tout le bloc, transparent (texte, fond, curseur et surlignage) mais présent : il garde le focus, le menu Coller, la copie et le remplissage automatique. Rempli par le navigateur, sa teinte ne se voit pas. Police de 16 px au moins (SAI-02).
- Case : `control.height.md` de côté, signe en `font.size.lg` ; elle ne rétrécit que si son groupe ne tient pas dans la largeur. Mêmes variables `--lc-input-*` et relief que `.lc-input` (Relief compris).
- Case active au focus : celle de `selectionStart`, bornée à la dernière ; elle porte l'anneau de focus du kit. Cases sélectionnées (tout sélectionner, Maj + flèches) : teintées. Erreur : bordure et anneau d'erreur sur toutes les cases. Désactivé et lecture seule : comme `.lc-input`. `forced-colors` : bordures `CanvasText`, anneau et sélection `Highlight`.
- Clic ou toucher : sur une case remplie, son signe est sélectionné (le suivant tapé le remplace) ; ailleurs, le curseur va à la fin du code ; double clic : tout est sélectionné. La sélection se pose sur `click` (case trouvée par les coordonnées), sans `preventDefault` sur l'appui, qui casserait le focus et le menu Coller au toucher. Limite : sélectionner en glissant la souris n'est pas offert.
- Sens d'écriture : toujours de gauche à droite.

### 3.3 Saisie (événement `input`)
1. Passer chaque signe par `mapChar` ; les refusés disparaissent sans message. Une saisie qui n'apporte que des signes refusés rend l'ancienne valeur et l'ancienne sélection (un « O » tapé sur une case sélectionnée ne l'efface pas).
2. Au-delà de `length` : si l'insertion apporte à elle seule au moins `length` signes (collage ou remplissage d'un code entier), elle remplace tout par ses `length` premiers signes ; sinon les signes en trop sont retirés juste après le curseur, puis à la fin : « 123456 », « 23 » sélectionnés, coller « 7890 » → « 178906 ».
   L'insertion va de `début` au curseur (positions comptées en signes admis) : `début = min(début de la dernière sélection connue, préfixe commun avec l'ancienne valeur, ancienne.length − signes après le curseur)`. La sélection connue est celle qui sert déjà à la case active. Cas à tester : « 123456 », dernière case cliquée, coller « 654321 » → « 654321 » ; « 113456 », curseur 1, taper « 1 » → « 113456 », curseur 2.
3. N'écrire dans l'`input` que si le texte change ; le curseur reste juste après les signes insérés. Pendant une composition (`isComposing`, claviers Android), l'`input` n'est pas réécrit ; il l'est à `compositionend`.
4. La valeur venue du modèle est affichée filtrée par `mapChar` et coupée à `length` ; le modèle n'est pas réécrit.
5. Une valeur écrite par le modèle pendant le focus (formulaire qui vide un code refusé) met à jour la case active et la sélection.

Limites connues : Ctrl+Z n'annule pas un collage que le composant a nettoyé (« 123-456 ») ; un texte collé qui contient d'autres signes admis avant le code donne un mauvais code.

## 4. Critères d'acceptation
- [x] **CA-1** Un seul `input` ; `length` cases (6 par défaut) dans un bloc `aria-hidden` ; attributs du §3.1 selon que `mapChar` est fournie ou non ; pas de `maxlength`.
- [x] **CA-2** U1 : coller « 123456 », « 123 456 » ou « 123-456 » donne « 123456 », champ vide, partiel ou plein, curseur n'importe où. U2 : coller « abcd-efgh-jkmn-pqrs » avec tirets (`-`, `–`, insécable `‑`) et espaces (insécable, fine, tabulation) donne « ABCDEFGHJKMNPQRS ».
- [x] **CA-3** Copier rend le code sans séparateur ; tout sélectionner se voit, puis effacer vide le champ.
- [x] **CA-4** Code plein : clic sur la 3e case puis « 9 » donne « 129456 », la 4e case devient active ; curseur au milieu sans sélection, un signe tapé remplace le suivant ; Retour arrière au milieu puis un signe corrige aussi ; un signe de trop à la fin et un signe refusé, tapé avec ou sans sélection, sont ignorés.
- [x] **CA-5** `mapChar` : « a » devient « A » à la frappe comme au collage ; « 0 », « O », « 1 », « I », « L » refusés en U2, sans message.
- [x] **CA-6** Au focus, une seule case active (la dernière si le code est plein et le curseur à la fin) ; aucune sans focus ; vidé par le modèle pendant le focus, la première.
- [x] **CA-7** Dans `lc-form-field` avec Signal Forms : libellé relié par `for`, `aria-required`, `aria-describedby`, `aria-invalid` et erreur sur toutes les cases après sortie du champ, `touch`, `disabled`, `readonly` ; la valeur du modèle va et vient ; un lecteur d'écran voit un seul champ nommé.
- [x] **CA-8** 360 px de large, U1, U2 et U3 : rien ne dépasse ; les groupes passent à la ligne, aucun n'est coupé ; cases de U2 et U3 d'au moins 40 px. Conteneur de 280 px : rien ne dépasse. À 1280 px, U2 tient sur une ligne quand le conteneur le permet, avec un espace visible entre les groupes.
- [x] **CA-9** Clair, sombre, Relief clair et sombre : cases, case active, sélection et erreur visibles ; axe sans violation.
- [x] **CA-10** Remplissage automatique (valeur posée d'un bloc puis `input`) : le modèle suit.

## 5. Preuves
Unitaires et acceptation Vitest (CA-1, 2, 4, 5, 6, 7, 10) ; navigateur réel `tools/qa/code-input-browser.mjs`, inscrit dans `run.mjs` (CA-2 à CA-6, CA-8, CA-9). Non automatisable : Safari sur iPhone et vrai téléphone (code proposé par le clavier, menu Coller, composition d'un vrai clavier Android), lecteur d'écran réel, icône qu'un gestionnaire de mots de passe place au bord droit du champ.

## 6. À mettre à jour avec le code
`public-api.ts` du point d'entrée, story `Forms/Code input` (`Playground`, `States`, `LetterCode` pour U2, `BackupCode` pour U3), `CATALOGUE.md` (généré), README du paquet s'il liste les contrôles, fiche K-03, liste des critères `tools/qa/criteres.json`.

## 7. Relectures et écarts
- `architect` (2026-12-26) : composant confirmé contre directive (ADR 0002), `length` sans conflit avec Signal Forms. Retenus : police à chasse fixe, cadre qui ne rogne que l'`input`, hôte à largeur imposée, curseur invisible en fin de code plein, « premiers chiffres », valeur du modèle filtrée, `focus()`.
- `cadreur` (2026-12-26) : demande recopiée en entier, hypothèse sur la validation dite comme telle, `readonly` couvert, icône de gestionnaire notée « non automatisable ».
- Précision de l'utilisateur en cours de réalisation : composant générique (`mapChar`, `groupSize`). Conséquence : les signes sont dessinés dans les cases et non plus par le texte natif de l'`input` ; les remarques sur la police et le cadre rognant sont sans objet.
- Discussion avec `architect` : pas d'`ariaLabel`, accepté ; calcul de l'insertion accepté, borné par la sélection connue après un contre-exemple (code collé sur une case sélectionnée qui commence par le même signe).
- Seconde relecture d'`architect` : retenus : fonction idempotente, signe refusé sur une sélection, sélection sur `click`, composition. Écarté : traiter `paste` avec `preventDefault` ; la borne « sélection connue » règle déjà son contre-exemple (« 123456 », case 3, coller « 345678 ») et garde l'annulation native.
- Vérification, 1er tour : `qa-engineer` NO-GO (case active périmée après une écriture du modèle), `code-reviewer` changements requis. Retenus : resynchronisation, règle « n'écraser que ce qui dépasse » (règle aussi le glisser-déposer), suppression pendant une composition, SAI-26 portée. Limite notée : annulation après un collage nettoyé. En `forced-colors`, l'erreur ne se voit que par le message, comme pour `lcInput`.
- 2e tour : `qa-engineer` GO, `code-reviewer` APPROUVÉ. Dernière retouche après le GO : le curseur lu est la fin de la sélection (code déposé à la souris), avec son test ; suites relancées.
- **Non vérifié** : Safari (WebKit absent du poste), vrai iPhone ou Android, remplissage automatique réel, lecteur d'écran, suite complète (réservée au passage sur main), tests de rendu `vitest --project storybook` (navigateur de cette version absent du poste).
- Ajout (2026-12-27) : entrée `fullWidth` (`false`), cases à parts égales sur la largeur du champ. Groupes égaux : grille, autant de groupes par ligne qu'il en tient. Groupes inégaux (8 par 3) : partage simple, les cases peuvent différer d'une ligne à l'autre.

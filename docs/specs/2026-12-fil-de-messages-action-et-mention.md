# Spec : action et texte court sous un message (`lc-message-thread`)

- **Statut** : Implémentée (pas encore vue par l'utilisateur)
- **Auteur** : session principale
- **Date** : 2026-12-26
- **Spec d'origine** : `2026-11-fil-de-messages.md`

## 0. Fiche de cadrage
- **Demande, telle que transmise** (2026-12-26) : besoin de « « vu », « non lu » et « corriger son message pendant 15 minutes » » ; « Ajouter le strict nécessaire : une action facultative sur un message (libellé donné par l'application, une sortie avec l'identifiant du message), un court texte facultatif sous un message (« Vu »), un repère facultatif « Nouveaux messages » entre deux messages si le fil n'en a pas déjà un. Sans ces valeurs, l'affichage actuel ne change pas du tout. Rien de propre au métier dans le kit. »
- **Besoin** : l'application signale qu'un message est vu, montre où commencent les messages non lus, et offre un geste sur un message (par exemple le corriger pendant un temps qu'elle décide).
- **Décisions** : mandat de réalisation directe, la forme la plus simple, notée ici.
- **Taille** : fonctionnalité courte.
- **Angles** : [x] Architecture (contrat public) ; [x] Écran (ajout discret, pas d'exploration) ; [ ] Sécurité : fermé, textes interpolés et nettoyés (`lcStripUnsafeChars`) comme les autres champs.

## 1. Solution
- **Texte court** : `LcThreadMessage.caption?: string`, affiché sous la bulle, dans la couleur des heures (`meta-color`).
- **Action** : `LcThreadMessage.actionLabel`, déjà là pour un repère, vaut aussi pour un message : un bouton sous la bulle, sur la même ligne que `caption`, de l'apparence de l'action d'un repère. Un clic émet la nouvelle sortie `messageAction` avec le message (son `id` compris), comme `systemAction`. Le bouton est décrit par le texte de la bulle (`aria-describedby`, `id` généré par `lcUniqueId`, posé sur la bulle seulement quand elle a une action), pour distinguer plusieurs boutons de même libellé.
- **« Nouveaux messages »** : le fil l'a déjà : un repère `{ kind: 'system', text: 'Nouveaux messages' }` placé par l'application entre deux messages. Avec `sentAt: ''` il s'affiche déjà sans heure ; seul changement : cette date vide n'avertit plus en console sur un repère. Aucun champ nouveau. L'application lui donne un `id` stable ; sans date, il précède le séparateur de jour si le premier message non lu ouvre un jour.
- `caption` ou `actionLabel` vide après nettoyage : aucun élément. `caption` sur un repère : ignoré, avec l'avertissement habituel en développement.
- Sans `caption` ni `actionLabel`, le DOM est identique à celui d'aujourd'hui.
- La durée (15 minutes) reste à l'application : elle retire `actionLabel`.

- Limite : si l'application retire `actionLabel` pendant que le bouton a le focus, le navigateur rend le focus à la page.

## 2. Hors périmètre
Édition du message dans le fil, plusieurs actions, icône ou menu, calcul de « vu » ou de « non lu », défilement vers le repère.

## 3. Critères d'acceptation
- [x] **CA-1** `caption` s'affiche sous la bulle du message, du côté de l'auteur ; vide ou absent : aucun élément.
- [x] **CA-2** `actionLabel` sur un message : un `button type="button"` portant ce libellé, décrit par la bulle ; un clic émet `messageAction` une fois avec ce message, pas `systemAction` ; plus d'avertissement en console pour ce champ.
- [x] **CA-3** `actionLabel` sur un repère : inchangé (`systemAction`, pas `messageAction`).
- [x] **CA-4** Sans ces valeurs, le DOM du fil est inchangé.
- [x] **CA-5** Repère `sentAt: ''` : pastille « Nouveaux messages » entre les deux messages, sans heure ni avertissement ; un message ordinaire à date invalide avertit toujours.
- [x] **CA-6** `caption` et `actionLabel` nettoyés des caractères de contrôle et bidi.
- [x] **CA-7** `caption` ajouté ou `actionLabel` retiré après coup : le message ne rejoue pas son entrée, un fil collé en bas y reste.
- [x] **CA-8** 360 px, clair, sombre et Relief : rien ne dépasse, axe sans violation.

## 4. Preuves
Vitest (CA-1 à CA-6), suite navigateur `message-thread-browser.mjs` (CA-7, CA-8). Non automatisable : Safari sur iPhone, lecteur d'écran réel.

## 5. À mettre à jour avec le code
Commentaires de `message-thread.model.ts` et de `systemAction`, README du fil, stories `Feedback/Message thread`, `CATALOGUE.md` (généré), `criteres.json`.

## 6. Relectures et écarts
- `architect` (2026-12-26) : contrat jugé sain ; retenus : `id` généré, champs vides, commentaires du modèle, place du repère et du séparateur de jour, limite du focus.
- `cadreur` (2026-12-26) : mots du besoin cités, effet réel de `sentAt: ''` corrigé.
- Vérification (2026-12-26) : `qa-engineer` GO ; `code-reviewer` approuvé avec deux réserves mineures, traitées (instantané du DOM d'avant versionné, préfixe d'`id`). Constat discuté puis ramené à une limite : si un `caption` apparaît dans la même mise à jour qu'un nouveau message, sa bulle peut chevaucher celle du dessus le temps du glissement.
- Précision de réalisation : un libellé fait d'espaces compte comme vide, aussi sur un repère. Chez les autres auteurs, un `caption` plus large que les bulles élargit le groupe, comme un long en-tête.
- Écart corrigé (2026-12-27) : l'avatar s'alignait sur le bas de la ligne sous la dernière bulle (`caption`, action) ; il est remonté de sa hauteur (calculée par le composant), sans changement du DOM.
- **Non vérifié** : Safari et Firefox (absents du poste), vrai téléphone, lecteur d'écran, suite complète (réservée au passage sur main).

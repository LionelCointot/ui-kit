# Spec : Retrait des tests en double

- **Statut** : En cours
- **Auteur** : session principale
- **Date** : 2026-12-04
- **ADR liés** : aucun

## 0. Fiche de cadrage
- **Demande, dans les mots de l'utilisateur** : « Retirer les tests en double » (2026-12-04, en réponse à la proposition « retirer environ 55 tests en double »).
- **Besoin en trois phrases** : un audit de lecture du 2026-12-04 a classé chaque test du kit : à garder, à assouplir, à retirer. Les tests « à retirer » redisent ce qu'un autre test ou un autre contrôle prouve déjà, ou lisent le texte du code pour constater qu'un chantier est fini. On les retire, sans rien perdre de ce qui est prouvé.
- **Décisions prises pendant le cadrage** : le chiffre de 55 était une estimation de l'audit ; le nombre réel est celui des lignes qui passent la règle de la section 2 (session principale, 2026-12-04). Règle de l'utilisateur, rappelée : les tests garde-fous et de bonnes pratiques restent.
- **Taille** : Tâche.
- **Jalon** : outillage de test ; **laissé à un autre jalon** : assouplir les tests fragiles, le socle commun des bancs, les tests instables (non demandés).
- **Angles ouverts** :
  - [ ] Architecture : fermé, aucun code du produit touché.
  - [ ] Écran : fermé, aucun composant ni style touché.
  - [ ] Sécurité et données : fermé, mais aucun test de sécurité (script dans une icône, `innerHTML`, nettoyage de texte) n'est retiré.

## 1. Contexte et problème
Le kit compte environ 3 250 tests unitaires et 123 tests statiques. Une partie redit une preuve déjà faite ailleurs. Ces doublons cassent ensemble au moindre renommage et allongent chaque relecture.

## 2. Règle de retrait
Un test n'est retiré que si les quatre conditions sont réunies, vérifiées par lecture du code d'aujourd'hui :
1. Ce qu'il prouve reste prouvé par un test ou un contrôle nommé (fichier et ligne), lu et trouvé vert.
2. Il ne protège pas une règle écrite (règles du dépôt, accessibilité, sécurité, contrat public, libellés, jetons, imports entre points d'entrée).
3. Aucune garde ne fige son fichier, et aucune case cochée d'une spec ne le cite comme seule preuve.
4. Aucun identifiant de critère (`CA-…`) ne perd sa dernière preuve.
Dans le doute, le test reste, et la raison est écrite dans le tableau de la section 5.

## 3. Hors périmètre
- Assouplir ou réécrire un test. Modifier un banc en navigateur. Modifier le code du produit.
- Désactiver un test (`skip`) : on retire ou on garde.

## 4. Critères d'acceptation
- [ ] CA-1 : chaque test retiré figure au tableau de la section 5 avec ce qui prouve encore le comportement (fichier et ligne).
- [ ] CA-2 : chaque ligne « à retirer » de l'audit qui n'a pas été retirée figure au tableau avec la raison.
- [ ] CA-3 : le nombre de tests unitaires et le nombre de tests statiques baissent exactement du nombre de tests retirés ; aucun test restant ne change de verdict.
- [ ] CA-4 : `node tools/qa/criteres.mjs --check` est vert après régénération, et aucun identifiant `CA-…` n'a disparu de la liste.
- [ ] CA-5 : une passe complète `node tools/qa/run.mjs --rebuild` verte, et l'application consommatrice verte sur clones neufs.

## 5. Tableau des retraits
À remplir à la réalisation.

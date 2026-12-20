#!/usr/bin/env bash
# Échoue si le diff par rapport à la branche de base désactive, isole ou ignore un test.
# Usage : scripts/check-tests-not-weakened.sh [base [tête]]   (base par défaut : origin/main, sinon main, origin/HEAD, master ;
#   sans tête, on compare l'arbre de travail ; avec une tête, on compare base...tête, ce que le hook pre-push pousse)
# Lit les lignes ajoutées, dans les fichiers de test seulement. Une exception voulue se note dans CONSTRAINTS.md
# et se marque sur la ligne par le commentaire « test-weakening-allowed ».
set -uo pipefail
# Codes de sortie : 0 rien trouvé (ou contrôle impossible faute de base : signalé sur stderr), 1 test affaibli trouvé,
# 3 erreur interne (git a échoué). Seul 1 doit bloquer un push.
top="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "check-tests-not-weakened : pas dans un dépôt git : le contrôle n'a PAS eu lieu." >&2; exit 3; }
cd "$top" || exit 3

# Base : celle demandée, sinon origin/main ; à défaut main, origin/HEAD, master, origin/master.
base=""
for cand in "${1:-}" origin/main main origin/HEAD master origin/master; do
  [ -n "$cand" ] || continue
  if git rev-parse --verify --quiet "$cand^{commit}" >/dev/null; then base="$cand"; break; fi
done
if [ -n "$base" ] && [ -n "${1:-}" ] && [ "$base" != "$1" ]; then
  echo "check-tests-not-weakened : base '$1' introuvable, repli sur '$base'." >&2
fi
if [ -z "$base" ]; then
  echo "check-tests-not-weakened : ABANDON, aucune branche de base trouvée (essayé : ${1:+$1 }origin/main main origin/HEAD master origin/master) : rien n'a été contrôlé." >&2
  exit 0
fi
head="${2:-}"
merge_base="$(git merge-base "$base" "${head:-HEAD}" 2>/dev/null || echo "$base")"

# Motifs (ERE portable, sans \b : BSD grep n'en a pas) : Vitest / Jest / Playwright (skip, only, fixme, todo, .each),
# appels nus xit / fit..., xUnit / NUnit / MSTest (Skip =, [... Ignore], [... Explicit]), test C# hors compilation.
# Un appel nu précédé d'un point ou d'un identifiant n'en est pas un (repo.fit(data)).
w='[^[:alnum:]_]'
pattern="\.(skip|only|fixme|todo)(\.each)? *\(|(^|[^.[:alnum:]_\$])(xit|xdescribe|xtest|fit|fdescribe) *\(|Skip *=|\[([^]]*, *)?(Ignore|Explicit)($w|\$)|#if +(false|! *true)($w|\$)"

# Fichiers de test : motifs de noms à toute profondeur, et dossiers de tests à la racine ou plus bas.
diff_out="$(git diff "$merge_base" ${head:+"$head"} --unified=0 -- \
    '*.spec.ts' '*.test.ts' '*.spec.tsx' '*.test.tsx' '*.spec.mts' '*.test.mts' '*.spec.js' '*.test.js' \
    '*.spec.jsx' '*.test.jsx' '*.spec.mjs' '*.test.mjs' '*.test.cjs' '*.cy.ts' '*.cy.tsx' '*.cy.js' \
    '*.e2e-spec.ts' '*.e2e.ts' '*Tests.cs' '*Test.cs' \
    ':(glob,icase)**/e2e/**' ':(glob,icase)**/*tests/**' ':(glob,icase)**/__tests__/**' ':(glob,icase)**/test/**' ':(glob,icase)**/spec/**')" \
  || { echo "check-tests-not-weakened : git diff a échoué (base : $base) : le contrôle n'a PAS eu lieu." >&2; exit 3; }

# grep sort 1 quand rien ne correspond (normal) ; tout code supérieur à 1 est une vraie erreur (motif refusé, grep absent...).
res="$(printf '%s\n' "$diff_out" | grep -E '^\+' | grep -Ev '^\+\+\+ ' | grep -Ev 'test-weakening-allowed' | grep -E "$pattern"; printf 'PIPE:%s' "${PIPESTATUS[*]}")"
codes="${res##*PIPE:}"; found="${res%PIPE:*}"
for code in $codes; do
  [ "$code" -le 1 ] || { echo "check-tests-not-weakened : grep a échoué (code $code) : le contrôle n'a PAS eu lieu." >&2; exit 3; }
done

if [ -n "$found" ]; then
  echo "Tests désactivés, isolés ou ignorés dans le diff (base : $base) :" >&2
  echo "$found" >&2
  exit 1
fi
echo "Aucun test désactivé ni isolé dans le diff (base : $base)."

#!/usr/bin/env bash
# Branche, dans CE clone, un hook git pre-push qui lance scripts/check-tests-not-weakened.sh avant chaque push.
# Idempotent. N'écrase jamais un pre-push qui n'est pas le sien (il le signale et s'arrête).
# Ne bloque pas un dépôt sans tests, ni sans branche de base, ni sans le script : le hook se tait dans ces cas.
# Sauter une fois : git push --no-verify
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
hook="$(git rev-parse --git-path hooks/pre-push)"
marker="# check-tests-not-weakened (installé par scripts/install-pre-push-hook.sh)"

if [ -e "$hook" ] && ! grep -qF "$marker" "$hook"; then
  echo "  ! $hook existe déjà et n'est pas géré par ce script : ajoutez-y 'scripts/check-tests-not-weakened.sh' à la main." >&2
  exit 0
fi
mkdir -p "$(dirname "$hook")"
cat > "$hook" <<'HOOK'
#!/usr/bin/env bash
# check-tests-not-weakened (installé par scripts/install-pre-push-hook.sh)
# version: v3
# Seul le code 1 du contrôle (test affaibli trouvé) bloque le push ; une erreur interne laisse passer, avec un message.
# Examine ce qui est poussé (stdin : réf locale, sha local, réf distante, sha distant), pas seulement HEAD.
top="$(git rev-parse --show-toplevel)"
check="$top/scripts/check-tests-not-weakened.sh"
[ -f "$check" ] || exit 0   # absent : silencieux ; présent mais non exécutable : lancé par bash
zero=0000000000000000000000000000000000000000
status=0; lines=0
while read -r _ local_sha _ remote_sha; do
  lines=1
  [ -n "${local_sha:-}" ] && [ "$local_sha" != "$zero" ] || continue   # suppression de branche : rien à contrôler
  base=""
  if [ "$remote_sha" != "$zero" ] && git cat-file -e "$remote_sha^{commit}" 2>/dev/null; then base="$remote_sha"; fi
  # Branche déjà connue du distant : on contrôle les commits poussés ; sinon, la différence avec main.
  bash "$check" "$base" "$local_sha"; rc=$?
  if [ $rc -eq 1 ]; then status=1
  elif [ $rc -ne 0 ]; then echo "check-tests-not-weakened : contrôle en erreur (code $rc), push autorisé" >&2; fi
done
if [ $lines -eq 0 ]; then   # stdin vide (hook lancé à la main)
  bash "$check"; rc=$?
  if [ $rc -eq 1 ]; then status=1
  elif [ $rc -ne 0 ]; then echo "check-tests-not-weakened : contrôle en erreur (code $rc), push autorisé" >&2; fi
fi
exit $status
HOOK
chmod +x "$hook"
echo "Hook pre-push installé : $hook"

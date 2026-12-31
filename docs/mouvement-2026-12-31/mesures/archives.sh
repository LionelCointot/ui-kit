#!/bin/sh
# archives.sh <dossier de sortie> : construit le kit du commit courant et en fait les deux archives npm, avec KIT-COMMIT. Node 24, `npm ci` déjà fait.
set -e
out="$(mkdir -p "$1" && cd "$1" && pwd)"
cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain -- packages)" ] || { echo "packages/ n'est pas validé : l'archive ne dirait pas son commit" >&2; exit 1; }
npm run build >/dev/null
(cd dist/ui-angular && npm pack --silent --pack-destination "$out")
npm pack --silent --workspace @lionelcointot/ui-tokens --pack-destination "$out"
git rev-parse HEAD > "$out/KIT-COMMIT"

#!/bin/sh
# sb.sh <dépôt> <sortie> : jetons puis Storybook.
cd "$1" && npm run tokens:build >/dev/null 2>&1; nice npx ng run ui-angular:build-storybook --output-dir="$2" > "$2.log" 2>&1 || tail -30 "$2.log"
grep -c 'qa-bench--calendar"' "$2/index.json"

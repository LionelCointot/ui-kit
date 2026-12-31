#!/bin/sh
# commit.sh "<message>" fichiers… : ajoute ces fichiers seuls et valide, avec l'attribution.
cd /tmp/claude-0/s/365288688242/scratchpad/kit-mouvement; m="$1"; shift
for f in "$@"; do git add -- "$f"; done
git commit -q -m "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_011nLZSAQpLsGy2LoZfhPyCX" && git log --oneline --stat -1 | tail -30

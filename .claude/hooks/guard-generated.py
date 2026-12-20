#!/usr/bin/env python3
"""Hook PreToolUse (Edit|Write|MultiEdit) : refuse l'écriture directe d'un fichier généré.

La liste des chemins protégés est dans generated-files.json (même dossier). Le message de
refus donne la commande qui régénère le fichier. Les commandes de génération passent par
Bash et ne sont pas concernées. Sortie 2 = refusé (le message va à l'agent) ; toute autre
erreur laisse passer. Lancer avec `python3 -I`.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def main() -> int:
    try:
        data = json.load(sys.stdin)
        file_path = data.get("tool_input", {}).get("file_path") or ""
        with open(os.path.join(HERE, "generated-files.json"), encoding="utf-8") as f:
            entries = json.load(f)["protected"]
    except Exception:
        return 0
    if not file_path:
        return 0
    root = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or os.path.join(HERE, "..", ".."))
    base = data.get("cwd") or root
    target = os.path.realpath(file_path if os.path.isabs(file_path) else os.path.join(base, file_path))
    rel = os.path.relpath(target, root).replace(os.sep, "/")
    for e in entries:
        p = e["path"]
        hit = rel.startswith(p) if p.endswith("/") else rel == p
        if hit:
            print(
                f"Refusé par guard-generated.py : `{p}` est un fichier généré, ne le modifiez pas "
                f"à la main. Régénérez-le avec : {e['command']} ({e['note']})",
                file=sys.stderr,
            )
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Hook PreToolUse (Bash) : refuse les commandes qui réécrivent l'historique git
et l'écriture par script dans les fichiers d'interface.

Pourquoi : des agents ont réécrit des commits déjà poussés (--amend) et modifié des
fichiers d'interface par sed ou Python, ce qui échappe au contrôle du hook impeccable
(il ne voit que les outils Edit et Write). Décision de l'utilisateur du 2026-12-12.

Heuristique : une écriture par un script sur un chemin calculé lui échappe.
Sortie 2 = commande refusée, le message va à l'agent. Toute autre erreur laisse passer.
"""
import json
import re
import sys

UI = r"[^\s\"'|;&<>()]+\.(?:css|scss|html|component\.ts|directive\.ts|stories\.ts)\b"

GIT_RULES = [
    (r"\bgit\b[^|;&]*\bcommit\b[^|;&]*--amend\b",
     "`git commit --amend` réécrit un commit : faites un nouveau commit."),
    (r"\bgit\b[^|;&]*\brebase\b",
     "`git rebase` réécrit l'historique : interdit ici (fusionnez ou demandez à la session principale)."),
    (r"\bgit\b[^|;&]*\breset\b[^|;&]*--hard\b",
     "`git reset --hard` efface du travail : interdit ici."),
    (r"\bgit\b[^|;&]*\bpush\b[^|;&]*(?:--force(?!-with-lease)\b|\s-f\b)",
     "`git push --force` écrase la branche distante : interdit ici."),
]

UI_RULES = [
    (r"\b(?:sed|perl)\s+(?:-[a-zA-Z]*i[a-zA-Z]*|--in-place)\b[^|;&]*" + UI,
     "Fichier d'interface modifié par sed ou perl : utilisez l'outil Edit (le hook impeccable ne contrôle que Edit et Write)."),
    (r"(?:>>?|\btee\b(?:\s+-a)?)\s*[\"']?" + UI,
     "Fichier d'interface écrit par redirection : utilisez l'outil Write ou Edit."),
    (r"\bopen\(\s*[\"']" + UI + r"[\"']\s*,\s*[\"'][wa]",
     "Fichier d'interface écrit par un script : utilisez l'outil Write ou Edit."),
]


def main() -> int:
    try:
        data = json.load(sys.stdin)
        command = data.get("tool_input", {}).get("command", "")
    except Exception:
        return 0
    # Les règles git ignorent le texte cité (message de commit, heredoc) : « --amend » ou
    # « rebase » dans un message ne sont pas des commandes.
    bare = re.sub(r"<<-?\s*['\"]?(\w+)['\"]?.*?^\s*\1\s*$", " ", command, flags=re.S | re.M)
    bare = re.sub(r"\"(?:[^\"\\]|\\.)*\"|'[^']*'", "''", bare, flags=re.S)
    checks = [(bare, r) for r in GIT_RULES] + [(command, r) for r in UI_RULES]
    for text, (pattern, message) in checks:
        if re.search(pattern, text):
            print(f"Refusé par guard-bash.py : {message}", file=sys.stderr)
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())

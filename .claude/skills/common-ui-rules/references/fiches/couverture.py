#!/usr/bin/env python3
"""Liste les règles du skill (104 identifiants + 28 choix n° rangés « commun ») qui ne sont dans aucune fiche C ni dans regles-hors-fiche.md. Attendu : 0 manquant."""
import re, glob, os
d = os.path.dirname(os.path.abspath(__file__))
regles = open(os.path.join(d, '..', 'regles-detaillees.md'), encoding='utf-8').read()
ids = re.findall(r'^- \*\*([A-Z]{3}-\d{2})\*\*', regles, re.M)
CHOIX = [3,7,10,23,29,30,37,46,47,48,49,54,56,57,58,64,67,68,70,71,72,74,75,76,77,79,81,88]
texte = ''
for f in sorted(glob.glob(os.path.join(d, '*.md'))):
    if os.path.basename(f) != 'LISEZ-MOI.md':
        t = open(f, encoding='utf-8').read()
        texte += t if os.path.basename(f) == 'regles-hors-fiche.md' else (t[t.find('## Règles portées'):] if '## Règles portées' in t else '')
manq = [i for i in ids if not re.search(r'\*\*' + i + r'\*\*', texte)]
manq += ['n° %d' % n for n in CHOIX if not re.search(r'\*\*n° %d\*\*' % n, texte)]
print('règles du skill :', len(ids), '| choix rangés commun :', len(CHOIX), '| manquants :', len(manq), manq)
raise SystemExit(1 if manq else 0)

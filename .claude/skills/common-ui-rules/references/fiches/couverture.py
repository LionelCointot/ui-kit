#!/usr/bin/env python3
"""Liste les règles du skill (104 identifiants + 26 sous un choix + 28 choix n° rangés « commun ») qui ne sont dans aucune fiche C ni dans regles-hors-fiche.md. Attendu : 0 manquant."""
import re, glob, os
d = os.path.dirname(os.path.abspath(__file__))
regles = open(os.path.join(d, '..', 'regles-detaillees.md'), encoding='utf-8').read()
ids = re.findall(r'^- \*\*([A-Z]{3}-\d{2})\*\*', regles, re.M)
EXTRA = 'ACT-01 ACT-18 ATT-07 COU-01 CTL-47 CTL-48 DON-15 DON-20 DON-21 DON-22 ECR-01 ECR-03 ECR-19 ECR-25 FRM-01 FRM-13 MOB-05 MSG-14 MSG-17 MSG-18 MSG-22 COU-03 ECR-28 MVT-02 NAV-10 NAV-37'.split()  # rangées sous un choix n°, hors des 104
CHOIX = [3,7,10,23,29,30,37,46,47,48,49,54,56,57,58,64,67,68,70,71,72,74,75,76,77,79,81,88]
texte = ''
for f in sorted(glob.glob(os.path.join(d, '*.md'))):
    if os.path.basename(f) != 'LISEZ-MOI.md':
        t = open(f, encoding='utf-8').read()
        texte += t if os.path.basename(f) == 'regles-hors-fiche.md' else (t[t.find('## Règles portées'):] if '## Règles portées' in t else '')
manq = [i for i in ids + EXTRA if not re.search(r'\*\*' + i + r'\*\*', texte)]
manq += ['n° %d' % n for n in CHOIX if not re.search(r'\*\*n° %d\*\*' % n, texte)]
print('règles du skill :', len(ids), '+', len(EXTRA), 'rangées sous un choix |', '| choix rangés commun :', len(CHOIX), '| manquants :', len(manq), manq)
raise SystemExit(1 if manq else 0)

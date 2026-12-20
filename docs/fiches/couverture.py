#!/usr/bin/env python3
"""Vérifie que chaque règle du kit et chaque choix rangé dans le kit est dans une fiche K (« Règles portées ») ou dans regles-hors-fiche.md.
Sortie : manquants, doublons, identifiants inconnus. Code de sortie 1 s'il en reste."""
import re, glob, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
kit = open(os.path.join(ICI, '..', '..', 'DESIGN.md'), encoding='utf-8').read()
sec = kit[kit.index("## Règles d'interface détaillées"):kit.index('## Vérifier la cohérence')]
regles = set(re.findall(r'\*\*([A-Z]{3}-\d{2})\*\*', sec))
# choix du 2026-12-20 rangés dans le kit : liste figée (colonne « Écrit dans » = kit de choix-2026-12-20.md, dépôt Syndeo)
CHOIX = set(map(str, [2,4,5,6,8,9,11,12,13,14,15,16,17,18,19,20,21,22,24,25,26,27,28,31,32,33,34,35,36,38,39,40,41,42,43,44,45,49,50,51,52,53,55,60,61,63,65,66,69,73,78,80,82,86,87,95,96,97,98,99,100,101]))
# règles retrouvées après le rangement, écrites seulement dans les fiches K et regles-hors-fiche.md (lot du 2026-12-20, K18)
PERDUES = {'COU-07','COU-08','COU-18','CTL-44','CTL-45','MVT-10','DON-28','MSG-03','MSG-04','MSG-19'}
voulus = regles | PERDUES | {f'n° {n}' for n in CHOIX}
vus, ou = {}, {}
for p in sorted(glob.glob(os.path.join(ICI, 'K-*.md')) + [os.path.join(ICI, 'regles-hors-fiche.md')]):
    nom = os.path.basename(p)
    t = open(p, encoding='utf-8').read()
    if nom.startswith('K-'):
        if '## Règles portées' not in t: print('section absente :', nom); sys.exit(1)
        t = t[t.index('## Règles portées'):]
    for m in re.finditer(r'(?m)^(?:- |\| )\*\*((?:[A-Z]{3}-\d{2})|n° \d+)\*\*', t):
        ou.setdefault(m.group(1), []).append(nom)
manque = sorted(voulus - set(ou)); doubles = {k: v for k, v in ou.items() if len(v) > 1}; inconnus = sorted(set(ou) - voulus)
print(f'règles du kit : {len(regles)} ; choix rangés dans le kit : {len(CHOIX)} ; trouvés : {len(set(ou) & voulus)}')
print('manquants :', manque or 'aucun'); print('en double :', doubles or 'aucun'); print('inconnus :', inconnus or 'aucun')
sys.exit(1 if manque or doubles or inconnus else 0)

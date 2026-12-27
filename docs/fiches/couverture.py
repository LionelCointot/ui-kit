#!/usr/bin/env python3
"""Vérifie que chaque règle du kit et chaque choix rangé dans le kit est dans une fiche K (« Règles portées ») ou dans regles-hors-fiche.md.
Sortie : manquants, doublons, identifiants inconnus. Code de sortie 1 s'il en reste."""
import re, glob, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
kit = open(os.path.join(ICI, '..', '..', 'DESIGN.md'), encoding='utf-8').read()
sec = kit[kit.index("## Règles d'interface détaillées"):kit.index('## Vérifier la cohérence')]
regles = set(re.findall(r'\*\*([A-Z]{3}-\d{2})\*\*', sec))
# choix du 2026-12-20 rangés dans le kit : liste figée (colonne « Écrit dans » = kit de choix-2026-12-20.md, dépôt Syndeo)
CHOIX = set(map(str, [2,4,5,6,8,9,11,12,13,14,15,16,17,18,19,20,21,22,24,25,26,27,28,31,32,33,34,35,36,38,39,40,41,42,43,44,45,50,51,52,53,55,60,61,63,65,66,69,73,78,80,82,86,87,95,96,97,98,99,100,101]))
# règles retrouvées après le rangement, écrites seulement dans les fiches K et regles-hors-fiche.md (lot du 2026-12-20, K18)
PERDUES = {'COU-07','COU-08','COU-18','CTL-44','CTL-45','MVT-10','DON-28','MSG-03','MSG-04','MSG-19'}
# 55 règles d'origine rangées d'abord « sous un choix n° X » : chacune doit être citée par son identifiant (D734)
CITEES = 'ACT-05 ACT-24 ATT-01 ATT-02 ATT-03 COU-03 COU-04 COU-05 COU-11 COU-12 COU-17 COU-19 CTL-11 CTL-12 CTL-26 CTL-41 CTL-42 DON-02 DON-03 DON-09 DON-11 DON-31 DON-43 ECR-28 ECR-52 ECR-60 ECR-72 ESP-01 ESP-05 ESP-06 ESP-08 ESP-09 ESP-14 FRM-02 FRM-05 FRM-06 FRM-07 FRM-08 FRM-17 FRM-22 MOB-20 MSG-02 MVT-03 MVT-04 MVT-06 NAV-14 NAV-34 NAV-38 SAI-05 SAI-07 SAI-13 SAI-17 SAI-35 TYP-01 TYP-04'.split()
voulus = regles | set(CITEES) & {'COU-05','ESP-05','MVT-06'} | PERDUES | {f'n° {n}' for n in CHOIX}
FICHES = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ICI, 'K-*.md')))
print(f'fiches K : {len(FICHES)} (K-19-etapes.md, K-20-envoi-de-fichier.md, K-21-info-bulle.md, K-22-calendrier.md et K-23-image-et-vignette.md attendues)')
if any(f not in FICHES for f in ('K-19-etapes.md', 'K-20-envoi-de-fichier.md', 'K-21-info-bulle.md', 'K-22-calendrier.md', 'K-23-image-et-vignette.md')): print('fiche absente'); sys.exit(1)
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
texte = ''.join(open(p, encoding='utf-8').read() for p in glob.glob(os.path.join(ICI, 'K-*.md')) + [os.path.join(ICI, 'regles-hors-fiche.md')])
sans = [i for i in CITEES if not re.search(r'(?<![A-Z0-9-])' + i + r'(?!\d)', texte)]
print('règles d\'origine sans identifiant cité :', sans or 'aucune')
sys.exit(1 if sans or manque or doubles or inconnus else 0)

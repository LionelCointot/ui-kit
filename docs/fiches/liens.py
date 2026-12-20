#!/usr/bin/env python3
"""Vérifie les liens relatifs des fiches ; les cibles C-xx (skill commun) pas encore écrites sont listées à part."""
import re, glob, os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); cassés = []; à_venir = []
for p in sorted(glob.glob(ICI + '/*.md')):
    for cible in re.findall(r'\]\(([^)#]+\.md)\)', open(p, encoding='utf-8').read()):
        if cible.startswith('http'): continue
        chemin = os.path.normpath(os.path.join(ICI, cible))
        if not os.path.exists(chemin):
            (à_venir if '/references/fiches/C-' in chemin or '/maquettes/fiches/S-' in chemin else cassés).append((os.path.basename(p), cible))
print('liens cassés :', cassés or 'aucun'); print('cibles C/S pas encore écrites :', sorted({c for _, c in à_venir}) or 'aucune')
sys.exit(1 if cassés else 0)

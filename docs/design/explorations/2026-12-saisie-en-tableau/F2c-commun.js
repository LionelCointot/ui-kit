/* Exemple commun aux trois directions F2c (valeurs d'exemple, aucun vrai fichier). Nécessite commun.js (fonction ic). */
const F = (nom, taille, date) => ({ nom, taille, date });
const LISTE = [
  { id: 'justif', nom: 'Justificatif de domicile', limite: 1, fichiers: [F('justificatif-domicile.pdf', '240 Ko', '12/11/2026')] },
  { id: 'identite', nom: 'Pièce d’identité', limite: 1, fichiers: [] },
  { id: 'serie1', nom: 'Photos, première série', limite: 3, fichiers: [] },
  { id: 'serie2', nom: 'Photos, deuxième série', limite: 3, fichiers: [F('vue-1.jpg', '1,8 Mo', '02/12/2026'), F('vue-2.jpg', '2,1 Mo', '02/12/2026')] },
  { id: 'serie3', nom: 'Photos, troisième série', limite: 3, fichiers: [F('detail-1.jpg', '900 Ko', '01/12/2026'), F('detail-2.jpg', '1,2 Mo', '01/12/2026'), F('detail-3.jpg', '1,4 Mo', '01/12/2026')] },
  { id: 'releves', nom: 'Relevés de compteur', limite: 3, fichiers: [F('releve-nov.pdf', '320 Ko', '30/11/2026'), F('releve-dec.pdf', '310 Ko', '03/12/2026')], refus: 'Fichier refusé : scan-releve.docx n’est pas un PDF, JPG ou PNG.' },
];
const fourni = (d) => d.fichiers.length > 0;
const plein = (d) => d.fichiers.length >= d.limite;
const libres = (d) => d.limite - d.fichiers.length;
const pastille = (d) => fourni(d)
  ? `<span class="badge badge-ok">${ic('ok', 'petit')}Fourni</span>`
  : `<span class="badge badge-manque">${ic('manque', 'petit')}Manquant</span>`;
// Texte du kit (labels.ts:700 `fileUploadLimitReached`).
const texteLimite = (d) => `Maximum atteint : ${d.limite} ${d.limite === 1 ? 'fichier' : 'fichiers'}. Vous ne pouvez plus en ajouter.`;
const invite = (d) => !fourni(d) ? (d.limite === 1 ? 'Déposez le fichier ici' : 'Déposez les fichiers ici')
  : d.limite === 1 ? 'Déposez pour remplacer'
  : plein(d) ? ''
  : `Déposez pour ajouter (${libres(d)} place${libres(d) > 1 ? 's' : ''} libre${libres(d) > 1 ? 's' : ''})`;
const glisseSpan = (d) => (invite(d) ? `<span class="f-glisse" aria-hidden="true">${ic('deposer', 'petit')}${invite(d)}</span>` : '');
// Nom accessible comme le kit (labels.ts:701 `fileUploadRemove`) : « Retirer <fichier> ».
const retirerFichier = (f, d) => `<button type="button" class="btn btn-plat btn-danger btn-icone" title="Retirer ce fichier">${ic('corbeille')}<span class="cache">Retirer ${f.nom} : ${d.nom}</span></button>`;
const refusHtml = (d) => (d.refus ? `<p class="erreur" role="alert">${ic('alerte', 'petit')}<span>${d.refus}</span></p>` : '');

// Ligne à un seul fichier : strictement F2b (même gabarit, mêmes classes).
function ligneSimple(d) {
  const f = d.fichiers[0];
  const glisse = glisseSpan(d);
  const fic = fourni(d)
    ? `<span class="fichier">${ic('fichier', 'petit')}<span class="f-nom">${f.nom}</span><span class="f-det">${f.taille} · ${f.date}</span>${glisse}</span>`
    : `<span class="fichier vide">Aucun fichier${glisse}</span>`;
  const act = fourni(d)
    ? `<button type="button" class="btn btn-plat btn-i" title="Remplacer le fichier">${ic('deposer')}<span class="lbl">Remplacer</span><span class="cache"> : ${d.nom}</span></button><button type="button" class="btn btn-plat btn-danger btn-icone" title="Retirer le fichier">${ic('corbeille')}<span class="cache">Retirer : ${d.nom}</span></button>`
    : `<button type="button" class="btn btn-contour btn-i" title="Déposer un fichier">${ic('deposer')}<span class="lbl">Déposer</span><span class="cache"> : ${d.nom}</span></button>`;
  return `<li class="doc" data-id="${d.id}">${pastille(d)}<span class="d-nom">${d.nom}</span>${fic}<div class="d-act">${act}</div>${refusHtml(d)}</li>`;
}

// Monte la liste, le compte et le glisser (vrai glisser sans lecture de fichier ; ?etat=glisser force deux lignes pour les captures).
function monter(ligneFn) {
  document.getElementById('liste').innerHTML = LISTE.map((d) => (d.limite === 1 ? ligneSimple(d) : ligneFn(d))).join('');
  document.getElementById('compte').textContent = `${LISTE.filter(fourni).length} sur ${LISTE.length} fournis`;
  const lignes = [...document.querySelectorAll('.doc')];
  lignes.forEach((li) => {
    let n = 0;
    const d = LISTE.find((x) => x.id === li.dataset.id);
    // Limite atteinte : rien ne se signale (le kit met dropEffect à « none »).
    li.addEventListener('dragenter', (e) => { e.preventDefault(); n++; if (!plein(d) || d.limite === 1) li.classList.add('is-glisse'); });
    li.addEventListener('dragover', (e) => e.preventDefault());
    li.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; li.classList.remove('is-glisse'); } });
    li.addEventListener('drop', (e) => { e.preventDefault(); n = 0; li.classList.remove('is-glisse'); });
  });
  if (new URLSearchParams(location.search).get('etat') === 'glisser') {
    ['justif', 'serie2'].forEach((id) => document.querySelector(`[data-id="${id}"]`).classList.add('is-glisse'));
  }
}

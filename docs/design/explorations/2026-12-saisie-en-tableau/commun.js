/* Données d'exemple et gabarits des maquettes (aucune donnée réelle). */
const ic = (n, c = '') => `<span class="ic ic-${n} ${c}" aria-hidden="true"></span>`;
const opts = (liste, v) => liste.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('');

/* ---- Sujet T : lignes d'un tableau de saisie ---- */
const TYPES = ['Fourniture', 'Matériel', 'Service'];
const UNITES = ['Pièce', 'Lot', 'Mètre'];
const LIGNES = [
  { n: '1', type: 'Fourniture', ref: 'CB-2041', des: 'Câble réseau 5 m', unite: 'Pièce', qte: '200' },
  { n: '2', type: 'Matériel', ref: 'MT-1180', des: 'Support d’écran', unite: 'Pièce', qte: '150' },
  { n: '3', type: 'Fourniture', ref: '', des: 'Ruban adhésif', unite: 'Lot', qte: '300', erreur: 'Indiquez une référence.' },
  { n: '4', type: 'Service', ref: 'SV-0007', des: 'Pose sur site', unite: 'Lot', qte: '100' },
  { n: '5', type: 'Matériel', ref: 'MT-2203', des: 'Chargeur 65 W', unite: 'Pièce', qte: '200' },
];

function ligne(l, i, { resume, ouvert }) {
  const k = i + 1;
  const err = l.erreur;
  const cellResume = resume
    ? `<td class="resume"><button type="button" class="resume-btn" aria-expanded="${ouvert}">
        <span class="r-n">${k}</span>
        <span class="r-txt"><strong>${l.des}</strong><span>${err ? `${ic('alerte', 'petit')}<span>Référence à indiquer</span>` : `${l.type} · ${l.ref} · ${l.qte} ${l.unite.toLowerCase()}${l.qte > 1 ? 's' : ''}`}</span></span>
        ${err ? `<span class="badge badge-erreur">À corriger</span>` : ''}${ic('chev-d', 'chev')}
      </button></td>`
    : '';
  return `<tr${ouvert ? ' data-ouvert' : ''}>${cellResume}
    <td class="c-n"><label class="lib" for="n${k}">N°</label><input class="lc-input" id="n${k}" inputmode="numeric" value="${l.n}"></td>
    <td class="c-type"><label class="lib" for="t${k}">Type</label><select class="lc-select" id="t${k}">${opts(TYPES, l.type)}</select></td>
    <td class="c-ref"><label class="lib" for="r${k}">Référence</label><input class="lc-input${err ? ' lc-input--invalid' : ''}" id="r${k}" value="${l.ref}"${err ? ` aria-invalid="true" aria-describedby="e${k}"` : ''}>${err ? `<p class="erreur" id="e${k}">${ic('alerte', 'petit')}<span>${err}</span></p>` : ''}</td>
    <td class="c-des"><label class="lib" for="d${k}">Désignation</label><input class="lc-input" id="d${k}" value="${l.des}"></td>
    <td class="c-unite"><label class="lib" for="u${k}">Unité</label><select class="lc-select" id="u${k}">${opts(UNITES, l.unite)}</select></td>
    <td class="c-qte"><label class="lib" for="q${k}">Quantité</label><input class="lc-input" id="q${k}" inputmode="numeric" value="${l.qte}"></td>
    <td class="c-act"><button type="button" class="btn btn-plat btn-danger btn-icone">${ic('corbeille')}<span class="cache">Retirer la ligne ${k}</span></button></td>
  </tr>`;
}

function monterTableau(cible, { resume = false, ouvertes = [] } = {}) {
  cible.innerHTML = `<div class="tbl"><div class="tbl-in"><table>
    <caption class="sr">Articles à livrer</caption>
    <thead><tr><th class="c-n">N°</th><th class="c-type">Type</th><th class="c-ref">Référence</th><th>Désignation</th><th class="c-unite">Unité</th><th class="c-qte">Quantité</th><th class="c-act"><span class="sr">Retirer</span></th></tr></thead>
    <tbody>${LIGNES.map((l, i) => ligne(l, i, { resume, ouvert: !resume || ouvertes.includes(i + 1) })).join('')}</tbody>
    <tfoot><tr><td colspan="7"><p class="pied" role="status">${ic('alerte')}<span>Total 950 sur 1 000 : il manque 50</span></p></td></tr></tfoot>
  </table></div></div>
  <div class="actions"><button type="button" class="btn btn-contour">${ic('plus')}Ajouter une ligne</button></div>`;
  cible.querySelectorAll('.resume-btn').forEach((b) =>
    b.addEventListener('click', () => {
      const tr = b.closest('tr');
      const o = tr.toggleAttribute('data-ouvert');
      b.setAttribute('aria-expanded', o);
    }),
  );
}

/* ---- Sujet F : documents attendus ---- */
const DOCS = [
  { nom: 'Justificatif de domicile', etat: 'fourni', fichier: 'justificatif-domicile.pdf', taille: '240 Ko', date: '12/11/2026' },
  { nom: 'Contrat signé', etat: 'fourni', fichier: 'contrat-2026.pdf', taille: '1,2 Mo', date: '03/11/2026' },
  { nom: 'Attestation d’assurance', etat: 'fourni', fichier: 'attestation-assurance.pdf', taille: '310 Ko', date: '28/10/2026' },
  { nom: 'Pièce d’identité', etat: 'manquant' },
  { nom: 'Procuration', etat: 'manquant' },
  { nom: 'Devis signé', etat: 'manquant', refus: 'Fichier refusé : 14 Mo, la limite est de 10 Mo. Choisissez un fichier plus léger.' },
];
const badge = (d) =>
  d.etat === 'fourni'
    ? `<span class="badge badge-ok">${ic('ok', 'petit')}Fourni</span>`
    : `<span class="badge badge-manque">${ic('manque', 'petit')}Manquant</span>`;
const meta = (d) =>
  d.etat === 'fourni'
    ? `<span class="fichier">${ic('fichier', 'petit')}<span class="f-nom">${d.fichier}</span><span class="f-det">${d.taille} · ${d.date}</span></span>`
    : `<span class="fichier vide">Aucun fichier</span>`;
const refus = (d) => (d.refus ? `<p class="erreur">${ic('alerte', 'petit')}<span>${d.refus}</span></p>` : '');
const compte = () => `${DOCS.filter((d) => d.etat === 'fourni').length} sur ${DOCS.length} fournis`;

/* ---- Sujet C : cartes cliquables ---- */
const GROUPES = [
  { titre: 'Documents', cartes: [
    { ic: 'trombone', titre: 'Justificatifs', texte: 'Pièces à joindre à un dossier.', n: 4 },
    { ic: 'contrat', titre: 'Contrats', texte: 'Contrats en cours et signés.', n: 12 },
    { ic: 'bouclier', titre: 'Attestations', texte: 'Attestations à télécharger.' } ] },
  { titre: 'Réglages', cartes: [
    { ic: 'profil', titre: 'Profil', texte: 'Vos coordonnées et votre mot de passe.' },
    { ic: 'cloche', titre: 'Notifications', texte: 'Choisir ce que vous recevez.', n: 2 },
    { ic: 'ecran', titre: 'Affichage', texte: 'Thème clair ou sombre, taille du texte.' } ] },
];
const carte = (c, { chevron = false, cls = '' } = {}) =>
  `<a class="carte ${cls}" href="#">
    <span class="ico">${ic(c.ic, 'grand')}</span>
    <span class="corps"><h3>${c.titre}</h3><p>${c.texte}</p></span>
    <span class="droite">${c.n ? `<span class="compteur">${c.n}<span class="cache"> éléments</span></span>` : ''}${chevron ? ic('chev-r', 'chev') : ''}</span>
  </a>`;
const grille = (opt) =>
  GROUPES.map((g) => `<section class="groupe"><h2>${g.titre}</h2><div class="grille">${g.cartes.map((c) => carte(c, opt)).join('')}</div></section>`).join('');

// Données, tuile et commandes de démonstration communes (valeurs d'exemple : la 5e tuile et tous les chiffres sont inventés).
const TUILES = [
  { label: 'À qualifier', valeur: 6 },
  { label: 'Clôtures auto. sous 3 j', valeur: 2 },
  { label: 'Non lues', valeur: 9 },
  { label: 'Sans réponse au-delà du délai cible', valeur: 4 },
  { label: 'À relancer cette semaine', valeur: 3 },
];
const $ = (s) => document.querySelector(s);
const mouvementReduit = () => document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let glisse = false; // vrai juste après un glisser : le clic qui suit n'ouvre pas la tuile

function tuile(t, i) {
  const a = document.createElement('a');
  a.className = 'kpi ' + (i === 0 ? 'focal' : 'hz');
  a.href = '#file';
  a.innerHTML = `<span class="label"></span><span class="valeur"></span><span class="sign" aria-hidden="true">›</span>`;
  a.querySelector('.label').textContent = t.label;
  a.querySelector('.valeur').textContent = t.valeur;
  a.addEventListener('click', (e) => {
    e.preventDefault();
    if (glisse) return;
    $('#etat').textContent = `Ouvre la file filtrée « ${t.label} » (${t.valeur})`;
  });
  return a;
}

// Tuiles 1 et 2 ; la 3e à plat s'il y en a 3 ou moins. Renvoie les tuiles de la pile (3e et suivantes) ou null.
function base(acts, ts) {
  const lim = ts.length > 3 ? 2 : 3;
  ts.slice(0, lim).forEach((t, i) => acts.append(tuile(t, i)));
  return ts.length > 3 ? ts.slice(2) : null;
}

// Glisser vertical : appelle onSwipe(+1 vers le haut, -1 vers le bas).
// Au doigt, comme la molette : la pile prend le geste seulement si `peut(dir)` (il reste une carte dans ce sens) ; sinon la page défile.
function swipe(el, onSwipe, peut = () => true) {
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return; // le doigt passe par les évènements tactiles ci-dessous
    const y0 = e.clientY;
    addEventListener('pointerup', (u) => {
      const dy = y0 - u.clientY;
      if (Math.abs(dy) > 28) { glisse = true; setTimeout(() => (glisse = false)); onSwipe(Math.sign(dy)); }
    }, { once: true });
  });
  let y0 = 0, x0 = 0, pris = null;
  el.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; pris = null; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    const dy = y0 - e.touches[0].clientY, dx = x0 - e.touches[0].clientX;
    if (pris === null && Math.abs(dy) > 8) pris = Math.abs(dy) > Math.abs(dx) && peut(Math.sign(dy));
    if (pris) e.preventDefault(); // la pile tourne : la page ne défile pas
  }, { passive: false });
  el.addEventListener('touchend', (e) => {
    const dy = y0 - e.changedTouches[0].clientY;
    if (pris && Math.abs(dy) > 28) { glisse = true; setTimeout(() => (glisse = false)); onSwipe(Math.sign(dy)); }
    pris = null;
  });
}

function demarrer(rendre) {
  const etat = { n: 5, large: true };
  const acts = $('#acts');
  const cadre = $('#cadre');
  const maj = () => { cadre.classList.toggle('mobile', !etat.large); acts.replaceChildren(); acts.className = 'acts'; rendre(acts, TUILES.slice(0, etat.n)); };
  const c = $('#controles');
  c.innerHTML = `<fieldset><legend>Nombre de tuiles</legend>${[2, 3, 4, 5].map((n) => `<label><input type="radio" name="n" value="${n}"${n === 5 ? ' checked' : ''}>${n}</label>`).join('')}</fieldset>
    <fieldset><legend>Largeur</legend><label><input type="radio" name="l" value="1" checked>1280 px</label><label><input type="radio" name="l" value="0">360 px</label></fieldset>
    <label><input type="checkbox" id="rm">Simuler le mouvement réduit</label>`;
  c.addEventListener('change', (e) => {
    if (e.target.name === 'n') etat.n = +e.target.value;
    if (e.target.name === 'l') etat.large = e.target.value === '1';
    if (e.target.id === 'rm') document.documentElement.classList.toggle('rm', e.target.checked);
    maj();
  });
  maj();
}

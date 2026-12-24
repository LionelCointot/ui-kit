// Ce qu'une surface montre vraiment, couches d'appui comprises (`.lc-press-layers`, feuille globale) : sous un thème en relief, l'ombre et la face d'un bouton, d'une carte à
// lien, d'une carte de choix ou d'une pastille de filtre sont sur `::before` (sorti) ou `::after` (creux), pas sur l'élément. À passer à `page.addInitScript`.
export const PAINTED = () => {
  const CLEAR = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px';
  /** `{ shadow, image }` de l'élément `e`, ombres transparentes retirées ; la couche qui se voit le plus, s'il en a. */
  window.painted = (e) => {
    const own = getComputedStyle(e);
    const holder = e.querySelector(':scope > .lc-press-layers') ?? e;
    const layers = holder !== e || e.matches('.lc-card--linked, .lc-kpi-card--linked, .lc-data-table__chip, .lc-avatar') ? ['::before', '::after'].map((p) => getComputedStyle(holder, p)).filter((s) => s.content === '""') : [];
    const shown = layers.length === 2 ? layers.reduce((a, b) => (Number(b.opacity) > Number(a.opacity) ? b : a)) : null;
    const shadow = [own.boxShadow, shown?.boxShadow ?? 'none'].filter((value) => value !== 'none').join(', ').split(/, (?=rgb|color|oklab)/).filter((part) => part !== CLEAR);
    return { shadow: [...new Set(shadow)].join(', ') || 'none', image: shown && shown.backgroundImage !== 'none' ? shown.backgroundImage : own.backgroundImage };
  };
};

// Variante « en-tête coloré » des thèmes Relief d'exemple : eux n'ont plus de plaque (`shell.header-fade`, spec 2026-12-theme-relief-surfaces, § 17), mais un thème peut toujours en colorer une.
// Les suites qui contrôlent la plaque colorée et son relief posent ces jetons à la place de ceux de l'en-tête d'exemple.
const HEADER = {
  clair: {
    'header-background': {"$value": "#34506a", "$type": "color"},
    'header-color': {"$value": "#ffffff", "$type": "color"},
    'header-accent': {"$value": "#dae3eb", "$type": "color"},
    'header-on-accent': {"$value": "#26394a", "$type": "color"},
    'header-plate-shadow': {"$value": "inset 1px 1px 0 rgba(138, 169, 198, 0.6), 6px 6px 14px rgba(150, 147, 142, 0.55), -4px -4px 12px rgba(255, 255, 249, 0.8)", "$type": "shadow"},
    'header-fill-image': {"$value": "linear-gradient(135deg, #3b5771, #34506a 23%)", "$type": "gradient"},
    'header-relief-raised': {"$value": "inset 1px 1px 0 rgba(155, 185, 216, 0.6), 3px 4px 8px rgba(2, 28, 51, 0.95), -3px -3px 7px rgba(93, 123, 151, 0.6)", "$type": "shadow"},
    'header-relief-face': {"$value": "linear-gradient(135deg, rgba(155, 185, 216, 0.24), rgba(155, 185, 216, 0.07))", "$type": "gradient"},
    'header-relief-pressed': {"$value": "inset 3px 3px 7px rgba(0, 23, 46, 0.9), inset -2px -2px 5px rgba(76, 106, 133, 0.55)", "$type": "shadow"},
    'header-field-background': {"$value": "#244059", "$type": "color"},
    'header-field-border': {"$value": "rgba(0, 0, 0, 0)", "$type": "color"},
  },
  sombre: {
    'header-background': {"$value": "#293f55", "$type": "color"},
    'header-color': {"$value": "#ffffff", "$type": "color"},
    'header-accent': {"$value": "#9db9d4", "$type": "color"},
    'header-on-accent': {"$value": "#10202e", "$type": "color"},
    'header-plate-shadow': {"$value": "inset 1px 1px 0 rgba(124, 149, 174, 0.6), 6px 6px 14px rgba(1, 3, 5, 0.55), -4px -4px 12px rgba(55, 60, 65, 0.3)", "$type": "shadow"},
    'header-fill-image': {"$value": "linear-gradient(135deg, #2f465c, #293f55 23%)", "$type": "gradient"},
    'header-relief-raised': {"$value": "inset 1px 1px 0 rgba(140, 166, 192, 0.6), 3px 4px 8px rgba(0, 14, 32, 0.95), -3px -3px 7px rgba(81, 104, 128, 0.6)", "$type": "shadow"},
    'header-relief-face': {"$value": "linear-gradient(135deg, rgba(140, 166, 192, 0.24), rgba(140, 166, 192, 0.07))", "$type": "gradient"},
    'header-relief-pressed': {"$value": "inset 3px 3px 7px rgba(0, 9, 28, 0.9), inset -2px -2px 5px rgba(65, 87, 111, 0.55)", "$type": "shadow"},
    'header-field-background': {"$value": "#1a2f45", "$type": "color"},
    'header-field-border': {"$value": "rgba(0, 0, 0, 0)", "$type": "color"},
  },
};

/** @param {{ shell: Record<string, unknown> }} source fichier de thème DTCG lu, @param {'clair' | 'sombre'} mode */
export function withColouredHeader(source, mode) {
  const shell = Object.fromEntries(Object.entries(source.shell).filter(([name]) => !name.startsWith('header-')));
  return { ...source, shell: { ...shell, ...HEADER[mode] } };
}

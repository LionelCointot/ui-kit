import type { LcNavEntry } from '@lionelcointot/ui-angular';
import { pathOf } from '../page-transitions/page-nav.direction';

/** Nombre maximal d'onglets (« Plus » s'y ajoute). */
export const LC_TABBAR_MAX_TABS = 4;

/** Rubriques `primary` à adresse, sans doublon d'adresse (une même rubrique affichée deux fois), dans l'ordre de l'écran. @internal */
export function lcPrimaryEntries(items: readonly LcNavEntry[]): LcNavEntry[] {
  const seen = new Set<string>();
  return items.filter((item) => item.primary && item.url && !seen.has(item.url) && !!seen.add(item.url));
}

/** Onglets de la barre : les {@link LC_TABBAR_MAX_TABS} premières rubriques principales. @internal */
export const lcTabbarTabs = (items: readonly LcNavEntry[]): LcNavEntry[] => lcPrimaryEntries(items).slice(0, LC_TABBAR_MAX_TABS);

/**
 * Index de l'onglet de la page `current` : le plus spécifique dont le chemin est celui de la page ou l'un de ses parents (`/credit` pour `/credit/nouveau`) ;
 * la racine `/` ne correspond qu'à elle-même. -1 si aucun : « Plus » est alors l'onglet actif. Requête et fragment ignorés.
 * `[active]` de `a[lcNavItem]` (porté par le registre) l'emporte : un onglet à `true` est l'actif, un onglet à `false` n'est jamais choisi par l'URL.
 * Limite : `active` à `true` sur une entrée non `primary` n'a pas d'onglet à marquer ; l'URL décide alors dans la barre, alors que le menu marque cette entrée.
 * shortcut: `exact` de `a[lcNavItem]` n'est pas lu ; si un consommateur en a besoin, ajouter `exact?: boolean` à `LcNavEntry` (navigation-registry.ts), le renseigner dans `a[lcNavItem]` et le lire ici.
 * @internal
 */
export function lcActiveTab(tabs: readonly LcNavEntry[], current: string): number {
  const chosen = tabs.findIndex((tab) => tab.active);
  if (chosen !== -1) return chosen;
  const path = pathOf(current).replace(/\/$/, '') || '/';
  let best = -1;
  let bestLength = -1;
  tabs.forEach((tab, index) => {
    if (tab.active === false) return;
    const section = pathOf(tab.url).replace(/\/$/, '') || '/';
    const matches = section === '/' ? path === '/' : path === section || path.startsWith(section + '/');
    if (matches && section.length > bestLength) [best, bestLength] = [index, section.length];
  });
  return best;
}

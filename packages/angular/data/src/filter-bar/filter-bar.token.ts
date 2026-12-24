import { InjectionToken } from '@angular/core';

/** Interne (non exporté) : `lc-data-table` posé par `lc-filter-bar` affiche ses filtres sans `<table>`. */
export const LC_FILTER_BAR = new InjectionToken<boolean>('LC_FILTER_BAR');

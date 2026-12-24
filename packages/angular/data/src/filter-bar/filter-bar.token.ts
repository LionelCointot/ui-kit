import { InjectionToken, Signal } from '@angular/core';
import type { LcFilterCount } from '../data-table/data-table-model';

/** Interne (non exporté) : `lc-data-table` posé par `lc-filter-bar` affiche ses filtres sans `<table>`. */
export const LC_FILTER_BAR = new InjectionToken<{ readonly count: Signal<LcFilterCount | 'auto' | null | undefined> }>('LC_FILTER_BAR');

// Chaque objet visible reçoit son relief ou son creux par une variable de thème, avec un repli (sans thème en relief : aucun rendu changé).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = (file) => readFileSync(new URL(`../../packages/angular/${file}`, import.meta.url), 'utf8');

// feuille : variables lues (préfixe `--lc-` omis)
const PARTS = {
  'feedback/src/badge/badge.component.css': ['badge-face', 'badge-shadow'],
  'navigation/src/nav-list/nav-item.component.css': ['nav-item-badge-shadow', 'nav-item-badge-face'],
  'forms/src/list-editor/list-editor.component.css': ['list-editor-badge-shadow'],
  'forms/src/file-slot/file-slot.component.css': ['file-slot-status-shadow', 'file-slot-row-shadow'],
  'data/src/kpi-card/kpi-card.component.css': ['kpi-card-delta-shadow', 'kpi-card-delta-face'],
  'src/lib/avatar/avatar.component.css': ['avatar-shadow', 'avatar-face'],
  'src/lib/thumbnail/thumbnail.component.css': ['thumbnail-preview-shadow', 'thumbnail-preview-pressed-shadow'],
  'feedback/src/message-thread/message-thread.component.css': ['message-thread-bubble-shadow-mine', 'message-thread-bubble-shadow-other', 'message-thread-bubble-face-mine', 'message-thread-bubble-face-other', 'message-thread-day-shadow', 'message-thread-thumb-shadow', 'message-thread-thumb-pressed-shadow'],
  'forms/src/message-composer/message-composer.component.css': ['message-composer-thumb-shadow', 'message-composer-remove-shadow'],
  'navigation/src/stepper/stepper.component.css': ['stepper-bar-shadow', 'stepper-track-shadow', 'stepper-fill-shadow', 'stepper-toggle-pressed-shadow'],
  'data/src/timeline-bar/timeline-bar.component.css': ['timeline-bar-track-shadow', 'timeline-bar-segment-shadow'],
  'navigation/src/tabs/tabs.component.css': ['tabs-tab-selected-shadow', 'tabs-indicator-shadow'],
  'feedback/src/alert/alert.component.css': ['alert-shadow', 'alert-face', 'alert-close-pressed-shadow'],
  'forms/src/file-upload/file-upload.component.css': ['file-upload-zone-shadow', 'file-upload-row-shadow'],
  'data/src/activity-feed/activity-item.component.css': ['activity-item-dot-shadow', 'activity-item-dot-face'],
  'calendar/src/event-calendar/event-shared.css': ['event-calendar-event-shadow', 'event-calendar-more-shadow', 'event-calendar-selected-shadow', 'event-calendar-today-shadow'],
  'calendar/src/event-calendar/hours-view.component.css': ['event-calendar-today-column-shadow'],
  'charts/src/base/chart-frame.component.css': ['chart-swatch-shadow', 'chart-legend-pressed-shadow', 'chart-data-toggle-pressed-shadow'],
  'src/lib/theme-toggle/theme-toggle.component.css': ['theme-toggle-item-shadow', 'theme-toggle-item-pressed-shadow'],
  'navigation/src/nav-list/nav-list.component.css': ['nav-list-back-pressed-shadow'],
  'navigation/src/nav-list/nav-arrow.component.css': ['nav-arrow-pressed-shadow'],
  'navigation/src/nav-group/nav-group.component.css': ['nav-group-toggle-pressed-shadow'],
  'layout/src/card/card-header.component.css': ['card-header-toggle-pressed-shadow'],
  'layout/src/disclosure/disclosure.component.css': ['disclosure-summary-pressed-shadow'],
};

test('chaque partie lit sa variable de relief avec un repli', () => {
  for (const [file, names] of Object.entries(PARTS)) {
    const sheet = css(file);
    for (const name of names) assert.ok(sheet.includes(`var(--lc-${name}, `), `${file} : --lc-${name} non lue avec repli`);
  }
});

test('pastilles : fond, texte, bord, ombre et face réglables pour chaque variante', () => {
  const sheet = css('feedback/src/badge/badge.component.css');
  const colours = ['neutral', 'primary', 'secondary', 'success', 'warning', 'error', 'highlight'];
  for (const fill of ['flat', 'solid', 'outline']) {
    for (const colour of colours) {
      const name = `--lc-badge-${fill}-${colour}`;
      for (const part of ['background', 'color', 'border-color']) assert.ok(sheet.includes(`var(${name}-${part}, `), `${name}-${part}`);
      for (const part of ['shadow', 'face']) assert.ok(sheet.includes(`var(${name}-${part})`), `${name}-${part}`);
    }
  }
  for (const status of ['neutral', 'success', 'error', 'warning', 'highlight', 'info']) {
    const name = `--lc-badge-status-${status}`;
    for (const part of ['bg', 'fg', 'border-color']) assert.ok(sheet.includes(`var(${name}-${part}, `), `${name}-${part}`);
    for (const part of ['shadow', 'face']) assert.ok(sheet.includes(`var(${name}-${part})`), `${name}-${part}`);
  }
  // Les variables privées lues sans repli (`shadow`, `face` de variante) ont le leur au point d'usage.
  assert.match(sheet, /box-shadow: var\(--_shadow, var\(--lc-badge-shadow, var\(--lc-sys-relief-control-raised, none\)\)\)/);
  assert.match(sheet, /background-image: var\(--_face, var\(--lc-badge-face, none\)\)/);
});

import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, input } from '@angular/core';
import { LcIconComponent } from '@lionelcointot/ui-angular';
import type { LcCalendarEventContext } from './calendar-event.directive';

/** Contenu d'un bouton d'événement, barre ou bloc : icône, puis gabarit de l'application ou texte par défaut. */
@Component({
  selector: 'lc-calendar-event-content',
  imports: [NgTemplateOutlet, LcIconComponent],
  template: `
    @if (icon(); as icon) {
      <lc-icon [name]="icon" />
    }
    @if (custom(); as custom) {
      <span class="text lc-truncate"><ng-container *ngTemplateOutlet="custom; context: context()" /></span>
    } @else if (context().place === 'bar') {
      <span class="text lc-truncate">
        @if (time(); as time) {
          <span class="time">{{ time }}</span>
        }
        {{ context().$implicit.title }}
      </span>
    } @else {
      <!-- Les espaces en fin de texte gardent le texte visible identique au début du nom (commande vocale). -->
      <span class="title lc-truncate">{{ context().$implicit.title }}&ngsp;</span>
      @if (!brief()) {
        @if (hours(); as hours) {
          <span class="hours lc-truncate">{{ hours }}&ngsp;</span>
        }
        @if (context().$implicit.detail ?? context().$implicit.description; as detail) {
          <span class="description lc-truncate">{{ detail }}</span>
        }
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }

    .text,
    .title,
    .description,
    .hours {
      min-inline-size: 0;
      max-inline-size: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .time,
    .hours {
      font-variant-numeric: tabular-nums;
    }

    /* Le titre est coupé en dernier : lui seul garde sa hauteur. */
    .title {
      flex: none;
      font-weight: var(--lc-sys-font-weight-semibold);
    }

  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LcCalendarEventContentComponent {
  readonly context = input.required<LcCalendarEventContext>();
  readonly custom = input<TemplateRef<LcCalendarEventContext>>();
  readonly icon = input<string>();
  /** Barre : heure de début devant le titre. */
  readonly time = input<string | null>(null);
  /** Bloc : heures, s'il dure plus d'une heure. */
  readonly hours = input<string | null>(null);
  /** Bloc court : le titre seul. */
  readonly brief = input(false);
}

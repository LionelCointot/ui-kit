import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { LC_LABELS } from '../core/labels';
import { isSafePreviewUrl, lcStripUnsafeChars } from '../core/safe-text';
import { LcIconComponent } from '../icon/icon.component';
import { LcTruncateDirective } from '../truncate/truncate.directive';

/**
 * Thumbnail of a file: the preview edge to edge (icon without an admitted `src` or when it fails), an optional action on its top end corner
 * (`[lcThumbnailAction]`, a `button lcButton iconOnly` named by the application), the name under it, then free content (author, state, error).
 *
 * @example <lc-thumbnail name="plan.png" src="/files/plan.png" openable (open)="show()"><button lcThumbnailAction lcButton iconOnly type="button" aria-label="Retirer plan.png"><lc-icon name="x" /></button></lc-thumbnail>
 */
@Component({
  selector: 'lc-thumbnail',
  imports: [LcIconComponent, LcTruncateDirective],
  template: `
    <div class="lc-thumbnail__media">
      @if (openable()) {
        <button type="button" class="lc-thumbnail__preview" [attr.aria-label]="labels.thumbnailOpen(cleanName())" (click)="open.emit()">
          @if (preview(); as url) {
            <img class="lc-thumbnail__image" [src]="url" alt="" (error)="failed.set(url)" />
          } @else {
            <lc-icon class="lc-thumbnail__icon" [name]="icon()" />
          }
        </button>
      } @else {
        <div class="lc-thumbnail__preview">
          @if (preview(); as url) {
            <img class="lc-thumbnail__image" [src]="url" [alt]="showName() ? '' : cleanName()" (error)="failed.set(url)" />
          } @else {
            <lc-icon class="lc-thumbnail__icon" [name]="icon()" [label]="showName() ? undefined : cleanName()" />
          }
        </div>
      }
      <div class="lc-thumbnail__action"><ng-content select="[lcThumbnailAction]" /></div>
    </div>
    @if (showName()) {
      <span class="lc-thumbnail__name" lcTruncate>{{ cleanName() }}</span>
    }
    <ng-content />
  `,
  styleUrl: './thumbnail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lc-thumbnail' },
})
export class LcThumbnailComponent {
  protected readonly labels = inject(LC_LABELS);

  /** File name; shown under the preview with `showName`, and part of the accessible names. */
  readonly name = input.required<string>();
  /** Preview address (`blob:`, `data:image/` or same origin); anything else shows the icon and is never requested. */
  readonly src = input<string>();
  /** Icon shown without a preview. */
  readonly icon = input('file-text');
  readonly showName = input(false, { transform: booleanAttribute });
  /** The preview becomes an "Open {name}" button emitting `open`. */
  readonly openable = input(false, { transform: booleanAttribute });
  readonly open = output<void>();

  /** Adresse en échec : une autre adresse est de nouveau essayée. */
  protected readonly failed = signal<string | undefined>(undefined);
  protected readonly cleanName = computed(() => lcStripUnsafeChars(this.name()));
  protected readonly preview = computed(() => {
    const src = this.src();
    return src && src !== this.failed() && isSafePreviewUrl(src) ? src : undefined;
  });
}

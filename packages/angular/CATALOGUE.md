# Catalogue des composants

Paquet `@lionelcointot/ui-angular` version 0.1.0. Fichier généré par `npm run catalogue:build` : ne pas modifier à la main.
Entrées : `input()` et `model()` (liaison `[x]`, et `[(x)]` pour `model`) ; sorties : `output()`.

## `@lionelcointot/ui-angular`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcCountUp]` | LcCountUpDirective | directive | lcCountUp (requis), lcCountUpFormat | – |
| `[lcDraw]` | LcDrawDirective | directive | lcDraw (requis) | – |
| `[lcFill]` | LcFillDirective | directive | lcFill (requis), lcFillAxis, lcFillIndex | – |
| `[lcFlash]` | LcFlashDirective | directive | lcFlash | – |
| `[lcFlip]` | LcFlipDirective | directive | lcFlip | – |
| `[lcReveal]` | LcRevealDirective | directive | lcReveal, lcRevealIndex | – |
| `[lcSplitText]` | LcSplitTextDirective | directive | lcSplitText (requis) | – |
| `[lcStagger]` | LcStaggerDirective | directive | lcStagger | – |
| `[lcTruncate]` | LcTruncateDirective | directive | lcTruncate | – |
| `[lcTruncateGroup]` | LcTruncateGroupDirective | directive | – | – |
| `button[lcButton], a[lcButton]` | LcButtonComponent | composant | themeColor, fillMode, size, rounded, loading, iconOnly, fullWidth, pressed | – |
| `lc-avatar` | LcAvatarComponent | composant | name (requis), src, size, colorSeed, label | – |
| `lc-button-group` | LcButtonGroupComponent | composant | ariaLabel (requis), attached | – |
| `lc-icon` | LcIconComponent | composant | name (requis), size, label | – |
| `lc-skeleton` | LcSkeletonComponent | composant | shape, lines, width, height | – |
| `lc-spinner` | LcSpinnerComponent | composant | size, label | – |
| `lc-theme-toggle` | LcThemeToggleComponent | composant | size, fillMode, labelled | – |
| `lc-thumbnail` | LcThumbnailComponent | composant | name (requis), src, icon, showName, openable | open |
| `lcDate` | LcDatePipe | pipe | – | – |
| `lcMoney` | LcMoneyPipe | pipe | – | – |
| `lcMonths` | LcMonthsPipe | pipe | – | – |
| `lcNumber` | LcNumberPipe | pipe | – | – |
| `lcPercent` | LcPercentPipe | pipe | – | – |

## `@lionelcointot/ui-angular/calendar`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `lc-event-calendar` | LcEventCalendarComponent | composant | events, date (model), view (model), dayStart, dayEnd, ariaLabel (requis), loading, stale, maxPerDay, currentId, header | daySelect, eventSelect, rangeChange |
| `ng-template[lcCalendarEvent]` | LcCalendarEventDirective | directive | – | – |

## `@lionelcointot/ui-angular/charts`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `lc-area-chart` | LcAreaChartComponent | composant | title (requis), titleHidden, description, height, loading, stale, emptyMessage, dataTable, showDataTable (model), data (requis), yAxis, markers, annotations, stacked, directLabels | pointSelect |
| `lc-bar-chart` | LcBarChartComponent | composant | title (requis), titleHidden, description, height, loading, stale, emptyMessage, dataTable, showDataTable (model), data (requis), yAxis, orientation, stacked, totals | pointSelect |
| `lc-chart` | LcChartComponent | composant | options (requis), ariaLabel (requis), table, title, description, height, loading, stale, emptyMessage, dataTable, showDataTable (model) | pointSelect |
| `lc-line-chart` | LcLineChartComponent | composant | title (requis), titleHidden, description, height, loading, stale, emptyMessage, dataTable, showDataTable (model), data (requis), yAxis, markers, annotations, showPoints, directLabels | pointSelect |
| `lc-segmented-bar` | LcSegmentedBarComponent | composant | title (requis), titleHidden, description, height, loading, stale, emptyMessage, dataTable, showDataTable (model), parts (requis), format, variant, total, palette, legendPosition, legendValues | pointSelect |
| `lc-sparkline` | LcSparklineComponent | composant | values (requis), ariaLabel (requis), height, showEndPoint, loading, stale | – |

## `@lionelcointot/ui-angular/data`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `a[lcKpiCardLink]` | LcKpiCardLinkDirective | directive | – | – |
| `lc-data-table` | LcDataTableComponent | composant | source (requis), columns (requis), trackBy (requis), caption (requis), captionHidden, query (model), chips, emptyMessage | – |
| `lc-description-list` | LcDescriptionListComponent | composant | items (requis), loading, stale, emptyMessage, layout | itemAction |
| `lc-filter-bar` | LcFilterBarComponent | composant | source (requis), columns (requis), query (model), count | – |
| `lc-kpi-card` | LcKpiCardComponent | composant | label (requis), value, format, valueText, delta, hint, loading, stale, themeColor, fillMode, layout, visualFill | – |
| `lc-table` | LcTableComponent | composant | data (requis), loading, stale, columns (requis), trackBy (requis), caption (requis), captionHidden, groupBy, footer, sort (model), sortMode, stickyHeader, stickyFooter, density, emptyMessage, selectable, selection (model), cards, showCollapseAll, collapsedRows (model), rowClass | groupToggled |
| `lc-timeline-bar` | LcTimelineBarComponent | composant | segments, lanes, axisEnd, reference, axisLabel, label (requis), description (requis), startLabel, endLabel, minLabelShare, emptyMessage, stale, loading, ticks | – |
| `lc-tree-table` | LcTreeTableComponent | composant | data (requis), loading, stale, children (requis), columns (requis), trackBy (requis), caption (requis), captionHidden, sort (model), expanded (model), expandAllInitially, filter, stickyHeader, density, emptyMessage | rowToggled |
| `li[lcActivityItem]` | LcActivityItemComponent | composant | heading (requis), icon, date, dateTime | – |
| `ng-template[lcCardSummary]` | LcCardSummaryDirective | directive | – | – |
| `ng-template[lcCardTitle]` | LcCardTitleDirective | directive | – | – |
| `ng-template[lcCell]` | LcCellDirective | directive | lcCell (requis) | – |
| `ng-template[lcCell][lcCardAction]` | LcCardActionDirective | directive | – | – |
| `ng-template[lcDescriptionValue]` | LcDescriptionValueDirective | directive | lcDescriptionValue (requis) | – |
| `ng-template[lcTableFooter]` | LcTableFooterDirective | directive | – | – |
| `ol[lcActivityFeed]` | LcActivityFeedComponent | composant | density | – |

## `@lionelcointot/ui-angular/feedback`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcErrorDetails]` | LcErrorDetailsDirective | directive | – | – |
| `lc-alert` | LcAlertComponent | composant | kind, title, dismissible, live | dismissed |
| `lc-badge` | LcBadgeComponent | composant | themeColor, fillMode, size, status, icon | – |
| `lc-empty-state` | LcEmptyStateComponent | composant | icon, title (requis), description | – |
| `lc-error-state` | LcErrorStateComponent | composant | title (requis), description, retryLabel | retry |
| `lc-message-thread` | LcMessageThreadComponent | composant | messages (requis), loading, stale, emptyMessage, showAvatars, pageSize, floatingComposer, ariaLabel | attachmentOpen, systemAction, messageAction |
| `lc-progress-bar` | LcProgressBarComponent | composant | value, label | – |
| `lc-toast-outlet` | LcToastOutletComponent | composant | – | – |

## `@lionelcointot/ui-angular/forms`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcHighlight]` | LcHighlightComponent | composant | lcHighlight (requis), lcHighlightTerm | – |
| `[lcPrefix]` | LcPrefixDirective | directive | – | – |
| `[lcSuffix]` | LcSuffixDirective | directive | – | – |
| `button[lcSwitch]` | LcSwitchComponent | composant | checked (model), disabled, id, extraDescribedBy | touch |
| `form[formRoot]` | LcFormErrorsDirective | directive | – | – |
| `input[lcInput], textarea[lcInput]` | LcInputDirective | directive | id, size, invalid, touched, errors, autoResize | – |
| `input[type=checkbox][lcCheckbox]` | LcCheckboxDirective | directive | id, indeterminate, invalid, touched, errors | – |
| `input[type=radio][lcRadio]` | LcRadioDirective | directive | – | – |
| `lc-choice-card` | LcChoiceCardComponent | composant | title (requis), description, icon, layout | – |
| `lc-code-input` | LcCodeInputComponent | composant | value (model), length, mapChar, groupSize, fullWidth, disabled, readonly, invalid, touched, required, errors | touch |
| `lc-combobox` | LcComboboxComponent | composant | value (model), options, search, customValue, displayWith (requis), trackBy (requis), searchSettings, extraDescribedBy, clearable, placeholder, inputId, ariaLabel, size, fillMode, rounded, disabled, readonly, invalid, touched, required, errors | selectionChange, searchFailed, touch |
| `lc-date-input` | LcDateInputComponent | composant | value (model), min, max, disabled, readonly, invalid, touched, required, errors, size, fillMode, rounded, inputId, ariaLabel | touch |
| `lc-date-range-input` | LcDateRangeInputComponent | composant | value (model), min, max, presets, disabled, readonly, invalid, touched, required, errors, size, fillMode, rounded, inputId, ariaLabel | touch |
| `lc-file-slot` | LcFileSlotComponent | composant | label (requis), files, maxFiles, accept, rejectionMessage, disabled, iconOnly | filesAdded, rejected, remove, manage |
| `lc-file-upload` | LcFileUploadComponent | composant | items, accept, multiple, maxFiles, disabled, showSize, chooseIcon, chooseText, errorPlaceholderIcon, fullWidthMobile, removeLabelVisible, ariaLabel, id | filesAdded, rejected, remove, retry |
| `lc-form-field` | LcFormFieldComponent | composant | label (requis), hint, hintPlacement, errors, required, state, layout, labelHidden | – |
| `lc-icon-picker` | LcIconPickerComponent | composant | value (model), families, ariaLabel, disabled, id | touch |
| `lc-list-editor` | LcListEditorComponent | composant | items, savedItems, minActive, removable, touchDragDelay, withIcons, maxLength, isDuplicate, addLabel, addButtonLabel, addError, emptyText, listLabel, disabled, busy, ariaLabel, id | add, rename, move, toggle, iconRequest, remove |
| `lc-message-composer` | LcMessageComposerComponent | composant | value (model), disabled, readonly, invalid, touched, required, errors, maxLength, placeholder, inputId, ariaLabel, sending, minRows, maxRows, compact, enterSends, sendIcon, sendLabel, attachments, items | send, sendBlocked, filesAdded, rejected, remove, retry, touch |
| `lc-number-input` | LcNumberInputComponent | composant | value (model), disabled, readonly, invalid, touched, required, errors, min, max, size, fillMode, rounded, placeholder, inputId, ariaLabel, format, decimals, step, unit, showStepper | touch |
| `lc-password-input` | LcPasswordInputComponent | composant | value (model), disabled, readonly, invalid, touched, required, errors, size, fillMode, rounded, autocomplete, placeholder, inputId, ariaLabel | touch |
| `lc-radio-group` | LcRadioGroupComponent | composant | legend (requis), orientation | – |
| `lc-segmented-control` | LcSegmentedControlComponent | composant | options (requis), value (model), ariaLabel, extraDescribedBy, size, fullWidth, disabled, id, indicatorProgress, controlled | valueRequest, touch |
| `lc-slider` | LcSliderComponent | composant | value (model), min, max, step, unit, decimals, showValue, marks, valueText, inputId, ariaLabel, size, themeColor, disabled, readonly, invalid, touched, required, errors | committed, touch |
| `ng-template[lcComboboxOption]` | LcComboboxOptionDirective | directive | lcComboboxOptionOf | – |
| `select[lcSelect]` | LcSelectDirective | directive | id, size, invalid, touched, errors | – |

## `@lionelcointot/ui-angular/geo`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `lc-address-input` | LcAddressInputComponent | composant | placeholder, inputId, ariaLabel, size, fillMode, rounded, disabled, readonly, invalid, touched, required, errors, value (model), kind, postalCode, cityCode, debounceMs | selectionChange, touch |
| `lc-code-select` | LcCodeSelectComponent | composant | placeholder, inputId, ariaLabel, size, fillMode, rounded, disabled, readonly, invalid, touched, required, errors, value (model), level (requis), regionCode | selectionChange, touch |
| `lc-commune-input` | LcCommuneInputComponent | composant | placeholder, inputId, ariaLabel, size, fillMode, rounded, disabled, readonly, invalid, touched, required, errors, value (model), departmentCode, debounceMs | selectionChange, touch |

## `@lionelcointot/ui-angular/layout`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcCardStackItem]` | LcCardStackItemDirective | directive | – | – |
| `[lcDisclosureGroup]` | LcDisclosureGroupDirective | directive | exclusive | – |
| `[lcPageHeaderActions]` | LcPageHeaderActionsDirective | directive | – | – |
| `[lcPageHeaderSubtitle]` | LcPageHeaderSubtitleDirective | directive | – | – |
| `[lcPageHeaderTitle]` | LcPageHeaderTitleDirective | directive | lcPageHeaderTitle | – |
| `a[lcCardLink]` | LcCardLinkDirective | directive | – | – |
| `lc-app-shell` | LcAppShellComponent | composant | navMode, navOpen (model), navCollapsed (model), navLabel, navSticky | – |
| `lc-card` | LcCardComponent | composant | elevation, padding, collapsible, expanded (model) | – |
| `lc-card-header` | LcCardHeaderComponent | composant | title (requis), subtitle, headingLevel | – |
| `lc-card-stack` | LcCardStackComponent | composant | rows, ariaLabel, position (model) | – |
| `lc-disclosure` | LcDisclosureComponent | composant | expanded (model), headingLevel, disabled, lazy, bordered | – |
| `lc-divider` | LcDividerComponent | composant | orientation | – |
| `lc-grid` | LcGridComponent | composant | columns, gap | – |
| `lc-grid-item` | LcGridItemComponent | composant | span | – |
| `lc-page` | LcPageComponent | composant | title (requis), description | – |
| `lc-shell-search` | LcShellSearchComponent | composant | collapse, open (model) | – |
| `lc-stack` | LcStackComponent | composant | direction, gap, align, justify, wrap | – |
| `ng-template[lcDisclosureContent]` | LcDisclosureContentDirective | directive | – | – |
| `ng-template[lcPageAside]` | LcPageAsideDirective | directive | lcPageAside (alias de label) | – |
| `ng-template[lcPageHeader]` | LcPageHeaderDirective | directive | – | – |

## `@lionelcointot/ui-angular/navigation`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcMenuTriggerFor]` | LcMenuTriggerDirective | directive | lcMenuTriggerFor (requis) | – |
| `[lcSwipePanel]` | LcSwipePanelDirective | directive | – | – |
| `a[lcNavItem], button[lcNavItem]` | LcNavItemComponent | composant | icon, badge, primary, tabLabel, active, ariaCurrentWhenActive, routerLinkActiveOptions, routerLink, queryParams, fragment, subItems | – |
| `button[lcMenuItem]` | LcMenuItemComponent | composant | icon, destructive | – |
| `button[lcPopover]` | LcPopoverDirective | directive | lcPopover (requis), lcPopoverLabel (requis) | – |
| `lc-menu` | LcMenuComponent | composant | ariaLabel | opened, closed |
| `lc-nav-group` | LcNavGroupComponent | composant | label (requis), collapsible, expanded (model) | – |
| `lc-nav-list` | LcNavListComponent | composant | collapsed, subNav, subItemTemplate | – |
| `lc-stepper` | LcStepperComponent | composant | steps (requis), ariaLabel (requis), compact, linear, orientation, variant | stepSelect, directionChange |
| `lc-swipe-panels` | LcSwipePanelsComponent | composant | activeIndex (model), layout, chain | – |
| `lc-tab` | LcTabComponent | composant | id (requis), label (requis), disabled, icon | – |
| `lc-tabs` | LcTabsComponent | composant | selected (model), activation, ariaLabel, swipe | selectionChange |
| `ng-template[lcStepAction]` | LcStepActionDirective | directive | – | – |
| `ng-template[lcTabContent]` | LcTabContentDirective | directive | – | – |

## `@lionelcointot/ui-angular/overlay`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `[lcDialogInitialFocus]` | LcDialogInitialFocusDirective | directive | – | – |
| `[lcToggletip]` | LcToggletipDirective | directive | lcToggletip (requis), lcToggletipPosition | – |
| `[lcTooltip]` | LcTooltipDirective | directive | lcTooltip (requis), lcTooltipPosition | – |
| `button[lcButton][lcLongPress]` | LcLongPressDirective | directive | – | lcLongPress |
| `lc-dialog` | LcDialogComponent | composant | title (requis), hideClose | – |
| `lc-sheet` | LcSheetComponent | composant | open (model), title (requis), closeLabel, closeText, fullHeight | closed |
| `lc-toggletip` | LcToggletipComponent | composant | – | – |
| `lc-tooltip-panel` | LcTooltipPanelComponent | composant | – | – |

## `@lionelcointot/ui-angular/theme-builder`

| Sélecteur | Classe | Genre | Entrées | Sorties |
|---|---|---|---|---|
| `lc-theme-builder` | LcThemeBuilderComponent | composant | theme (model) | – |
| `lc-theme-contrast-report` | LcThemeContrastReportComponent | composant | resolved (requis), ariaLabel | – |
| `lc-theme-editor` | LcThemeEditorComponent | composant | theme (requis, model), mode | – |
| `lc-theme-preview` | LcThemePreviewComponent | composant | – | – |

## Tokens de mouvement

Rôles (`--lc-sys-*`, valeurs du thème par défaut) :

- durées : `--lc-sys-duration-fast` 150ms · `--lc-sys-duration-exit` 200ms · `--lc-sys-duration-normal` 250ms · `--lc-sys-duration-enter` 450ms · `--lc-sys-duration-move` 500ms · `--lc-sys-duration-long` 600ms · `--lc-sys-duration-view` 700ms · `--lc-sys-duration-title` 850ms · `--lc-sys-duration-draw` 1100ms · `--lc-sys-duration-fill` 950ms
- courbes : `--lc-sys-easing-standard` cubic-bezier(0.2, 0, 0, 1) · `--lc-sys-easing-emphasized` cubic-bezier(0.3, 0, 0, 1) · `--lc-sys-easing-entrance` cubic-bezier(0.16, 1, 0.3, 1) · `--lc-sys-easing-fill` cubic-bezier(0.16, 1, 0.3, 1) · `--lc-sys-easing-out` cubic-bezier(0.215, 0.61, 0.355, 1) · `--lc-sys-easing-pop` cubic-bezier(0.34, 1.7, 0.64, 1) · `--lc-sys-easing-pop-strong` cubic-bezier(0.34, 2, 0.64, 1) · `--lc-sys-easing-title` cubic-bezier(0.22, 1, 0.36, 1) · `--lc-sys-easing-draw` cubic-bezier(0.455, 0.03, 0.515, 0.955) · `--lc-sys-easing-inout` cubic-bezier(0.645, 0.045, 0.355, 1) · `--lc-sys-easing-exit` cubic-bezier(0.42, 0, 1, 1) · `--lc-sys-easing-stack` cubic-bezier(0.32, 0.72, 0, 1)
- distances, décalages, plafond, échelles et angles : `--lc-sys-motion-offset-sm` 8px · `--lc-sys-motion-offset-md` 16px · `--lc-sys-motion-offset-lg` 26px · `--lc-sys-motion-offset-xl` 40px · `--lc-sys-motion-stagger-fine` 12ms · `--lc-sys-motion-stagger-normal` 40ms · `--lc-sys-motion-stagger-cards` 60ms · `--lc-sys-motion-stagger-chars` 22ms · `--lc-sys-motion-stagger-cap` 8 · `--lc-sys-motion-scale-pop` 0.94 · `--lc-sys-motion-scale-enter` 0.95 · `--lc-sys-motion-rotate-tilt` 2.5deg · `--lc-sys-motion-rotate-char` 6deg · `--lc-sys-motion-reloading-trace-opacity` 0.5 · `--lc-sys-motion-shimmer-color` #256abf · `--lc-sys-motion-shimmer-color-primary` #ffdf6e · `--lc-sys-motion-shimmer-color-secondary` #ffdf6e · `--lc-sys-motion-shimmer-color-success` #ffdf6e · `--lc-sys-motion-shimmer-color-warning` #3b1c8c · `--lc-sys-motion-shimmer-color-error` #fffbe6 · `--lc-sys-motion-shimmer-color-highlight` #ffe98f · `--lc-sys-motion-shimmer-color-neutral` #ffdf6e · `--lc-sys-motion-shimmer-color-primary-container` #1c5cab · `--lc-sys-motion-shimmer-edge` 0.7 · `--lc-sys-motion-shimmer-angle` 102deg · `--lc-sys-motion-shimmer-width` 0.4 · `--lc-sys-motion-shimmer-duration` 1200ms · `--lc-sys-motion-shimmer-pause` 0.25
- défilement d'un texte coupé (mode, pixels par seconde, pause) : `--lc-sys-text-scroll-mode` back-and-forth · `--lc-sys-text-scroll-speed` 40 · `--lc-sys-text-scroll-pause` 1500ms

Jetons composant (`--lc-<groupe>-<nom>` ; `→` renvoie au rôle ou au jeton dont la valeur est reprise) :

- `button` : `press-scale` 0.97 · `press-duration` 100ms · `spinner-duration` → spinner-duration
- `press` : `in-duration` 100ms · `out-duration` 250ms · `easing` → sys-easing-out
- `message-thread` : `enter-duration` 550ms · `enter-fade-duration` → sys-duration-normal · `enter-stagger` → sys-motion-stagger-normal · `enter-easing` linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.108 26%, 1.104, 1.088 30.6%, 1.03 37.7%, 1.008 41.4%, 0.993 45.8%, 0.988 50%, 0.993 59.8%, 1.002 75.4%, 1) · `enter-scale` 0.6
- `reveal` : `duration` 550ms · `easing` → sys-easing-out · `tilt-duration` → sys-duration-title · `tilt-pace` 70ms · `card-duration` 800ms · `card-easing` → sys-easing-entrance · `card-scale` 0.985
- `tabs` : `indicator-front-duration` 380ms · `indicator-front-easing` → sys-easing-title · `indicator-back-duration` 400ms · `indicator-back-easing` → sys-easing-inout · `indicator-back-delay` 80ms
- `nav-item` : `indicator-front-duration` 380ms · `indicator-front-easing` → sys-easing-title · `indicator-back-duration` 400ms · `indicator-back-easing` → sys-easing-inout · `indicator-back-delay` 80ms
- `segmented-control` : `indicator-front-duration` 300ms · `indicator-front-easing` → sys-easing-out · `indicator-back-duration` 410ms · `indicator-back-easing` → sys-easing-inout · `indicator-back-delay` 75ms
- `tabbar` : `enter-duration` → sys-duration-view · `enter-delay` 200ms · `enter-easing` → sys-easing-entrance · `enter-offset` 90px · `height` 66px · `label-size` 0.6875rem · `indicator-front-duration` → segmented-control-indicator-front-duration · `indicator-front-easing` → segmented-control-indicator-front-easing · `indicator-back-duration` → segmented-control-indicator-back-duration · `indicator-back-easing` → segmented-control-indicator-back-easing · `indicator-back-delay` → segmented-control-indicator-back-delay
- `overlay` : `enter-duration` → sys-duration-normal · `exit-duration` → sys-duration-fast · `easing` → sys-easing-standard
- `chip` : `enter-duration` → sys-duration-fast
- `list` : `move-duration` 420ms · `move-easing` → sys-easing-draw
- `slide` : `enter-duration` → sys-duration-move · `exit-duration` → sys-duration-normal
- `page` : `exit-duration` 190ms · `exit-offset` → sys-motion-offset-md · `enter-duration` → sys-duration-view · `enter-easing` → sys-easing-entrance · `enter-offset` → sys-motion-offset-lg · `stack-duration` → sys-duration-move · `stack-easing` → sys-easing-stack · `stack-recede` 30% · `layer-kpi` 100ms · `layer-cards` 120ms · `layer-rows` 400ms · `layer-gauges` → sys-duration-move · `layer-dots` 800ms · `layer-window` 1500ms · `stack-dim` 0.12
- `sheet` : `radius` → sys-radius-lg · `top-radius` → sys-radius-2xl · `max-height` 92dvh · `enter-duration` 550ms · `enter-easing` → sys-easing-entrance · `exit-duration` 300ms · `exit-easing` → sys-easing-exit · `spring-duration` → sys-duration-move · `spring-easing` cubic-bezier(0.34, 1.56, 0.64, 1) · `backdrop-enter-duration` 300ms · `backdrop-enter-easing` cubic-bezier(0, 0, 0.58, 1) · `card-width` 35rem · `card-max-height` 80dvh
- `dialog` : `enter-scale` 0.86 · `enter-duration` → sys-duration-move · `enter-easing` → sys-easing-pop · `exit-scale` 0.94 · `exit-duration` → sys-duration-exit · `exit-easing` → sys-easing-exit
- `drawer` : `enter-duration` → sys-duration-long · `enter-easing` → sys-easing-entrance · `exit-duration` 320ms · `exit-easing` → sys-easing-exit · `backdrop-enter-duration` 300ms · `backdrop-exit-duration` → sys-duration-exit · `content-offset` 14px · `content-duration` → sys-duration-move · `content-delay` 120ms · `content-stagger` → sys-motion-stagger-normal
- `popover` : `enter-duration` → sys-duration-enter · `enter-easing` → sys-easing-pop · `enter-scale` → sys-motion-scale-enter · `enter-offset` -3.7px · `exit-duration` → sys-duration-fast
- `menu` : `enter-duration` 400ms · `enter-easing` → sys-easing-pop · `enter-scale` 0.92 · `enter-offset` -6px · `exit-duration` → sys-duration-fast
- `toast` : `enter-duration` → sys-duration-move · `enter-easing` → sys-easing-pop · `enter-offset` 30px · `enter-scale` 0.94 · `exit-duration` → sys-duration-normal · `exit-offset` → sys-motion-offset-md · `exit-easing` cubic-bezier(0.55, 0.085, 0.68, 0.53) · `tabbar-gap` → sys-motion-offset-md
- `switch` : `duration` 465ms · `easing` → sys-easing-pop · `track-duration` → sys-duration-exit
- `checkbox` : `enter-duration` 280ms · `enter-easing` → sys-easing-pop · `enter-scale` 0.5 · `fade-duration` → sys-duration-fast
- `steps` : `bar-duration` 800ms · `bar-stagger` 117ms · `dot-duration` → sys-duration-long · `dot-easing` → sys-easing-pop-strong · `dot-scale` 0.6 · `dot-delay` → sys-motion-stagger-normal
- `count-up` : `duration` 1200ms
- `flash` : `duration` → sys-duration-fill · `easing` → sys-easing-title
- `title` : `letter-duration` → sys-duration-title · `letter-easing` → sys-easing-title · `letter-offset` 115% · `letter-rotate` → sys-motion-rotate-char · `letter-stagger` → sys-motion-stagger-chars · `line-duration` → sys-duration-view · `line-easing` → sys-easing-inout · `line-delay` 320ms
- `live` : `duration` 2000ms · `opacity-from` 0.1 · `opacity-to` 0.45
- `lift` : `offset` -4px · `duration` → sys-duration-enter · `leave-duration` → sys-duration-move · `easing` → sys-easing-out · `surface-mix` 8% · `shadow` → sys-shadow-3
- `calendar` : `duration` → overlay-enter-duration · `easing` → overlay-easing · `slide-offset` 18px · `slide-duration` → sys-duration-enter · `slide-opacity` 0.14 · `row-stagger` 30ms
- `chart` : `sparkline-duration` 1300ms · `update-duration` → sys-duration-view · `update-stagger` 20ms
- `topbar` : `enter-offset` 10px · `enter-duration` → sys-duration-move · `enter-stagger` 30ms · `enter-delay` 80ms
- `shell-search` : `open-duration` 420ms · `open-easing` cubic-bezier(0.3, 1.25, 0.45, 1) · `cross-scale` 0.6
- `disclosure` : `enter-duration` 300ms · `exit-duration` 100ms · `offset` -5px · `chevron-duration` → disclosure-enter-duration
- `theme-toggle` : `duration` → sys-duration-enter · `easing` cubic-bezier(0.65, 0, 0.35, 1)
- `spinner` : `duration` 700ms · `pulse-duration` 1500ms
- `progress-bar` : `indeterminate-duration` 1500ms
- `file-upload` : `indeterminate-duration` → progress-bar-indeterminate-duration
- `shake` : `duration` → sys-duration-normal · `distance` → sys-space-1
- `message-composer` : `indeterminate-duration` → progress-bar-indeterminate-duration
- `table` : `filter-spinner-duration` → spinner-duration · `refill-delay` 200ms
- `long-press` : `duration` 1000ms
- `skeleton` : `duration` 1500ms
- `shell` : `nav-duration` 350ms
- `page-header` : `title-scroll-mode` → sys-text-scroll-mode · `title-scroll-speed` → sys-text-scroll-speed · `title-scroll-pause` → sys-text-scroll-pause
- `truncate` : `mode` loop · `speed` → sys-text-scroll-speed · `pause` → sys-text-scroll-pause · `trigger` auto

## Jetons de composant réglables par un thème

Un fichier de thème (`*.tokens.json`) les pose par composant, `{ "<composant>": { "<jeton>": { "$value": …, "$type": … } } }` ; la variable CSS émise est `--lc-<composant>-<jeton>`. Le défaut est le repli lu par la feuille du composant : un thème qui ne les règle pas ne change rien.

| Composant | Jeton | Type | Défaut | Rôle |
|---|---|---|---|---|
| `card` | `radius` | dimension | sys.radius.xl | Coins de la carte. |
| `kpi-card` | `radius` | dimension | sys.radius.xl | Coins de la carte de chiffres clés. |
| `table` | `radius` | dimension | sys.radius.md | Coins du tableau. |
| `choice-card` | `radius` | dimension | sys.radius.md | Coins de la carte de choix. |
| `dialog` | `radius` | dimension | sys.radius.lg | Coins de la boîte de dialogue. |
| `menu` | `radius` | dimension | sys.radius.md | Coins du panneau de menu ; ceux des éléments en découlent (rayon − bord − marge). |
| `message-thread` | `radius` | dimension | sys.radius.lg | Coins du cadre du fil de messages. |
| `message-thread` | `bubble-radius` | dimension | sys.radius.lg × 1,5 | Coins des bulles. |
| `message-thread` | `bubble-radius-tail` | dimension | rayon des bulles | Coin « queue » de la dernière bulle d'un groupe, côté de l'auteur. |
| `message-composer` | `radius` | dimension | sys.radius.lg | Coins de la boîte de saisie, bornés à la moitié de sa hauteur sur une ligne (9999px : pilule). |
| `tabbar` | `radius` | dimension | sys.radius.lg | Coins de la barre d'onglets du téléphone ; la pastille active le suit (rayon − bord − marge). |
| `message-thread` | `background` | color | sys.material.content.fill, sinon transparent | Fond du journal. |
| `message-thread` | `backdrop` | backdrop | sys.material.content.backdrop, sinon aucun | Flou derrière le journal. |
| `message-thread` | `border-width` | dimension | 0 | Épaisseur de la bordure du cadre. |
| `message-thread` | `border-color` | color | sys.color.border | Couleur de la bordure du cadre et du filet du pied. |
| `message-thread` | `foot-border-width` | dimension | sys.border.width.thin | Épaisseur du filet qui sépare le pied du journal. |
| `message-thread` | `layers` | gradient | sys.material.content.layers, sinon aucun | Liseré et décor de matière du journal. |
| `message-thread` | `foot-background` | color | sys.material.chrome.bar-fill, sinon sys.color.surface | Fond du pied (`floatingComposer`) ; transparent avec `none` et 0 : la boîte flotte seule. |
| `message-thread` | `foot-padding` | dimension | sys.space.tight | Marge intérieure du pied. |
| `message-thread` | `foot-offset` | dimension | message-thread.thread-padding (sys.space.4) | Écart entre le pied et le bas du fil, zone sûre non comprise ; la réserve du journal le suit. |
| `message-thread` | `foot-backdrop` | backdrop | sys.material.chrome.backdrop, sinon aucun | Flou derrière le pied. |
| `message-thread` | `foot-layers` | gradient | sys.material.chrome.layers, sinon aucun | Liseré et décor de matière du pied. |
| `message-composer` | `border-color` | color | sys.color.border-strong | Bord de la boîte de saisie. |
| `message-composer` | `shadow` | shadow | aucune | Ombre de la boîte de saisie. |
| `message-composer` | `backdrop` | backdrop | aucun | Flou de la boîte de saisie (sans panneau, c'est lui qui lui rend le flou). |
| `tabbar` | `offset` | dimension | sys.space.default | Écart entre la barre d'onglets du téléphone et le bas de l'écran, zone sûre non comprise. |
| `tabbar` | `active-background` | color | sys.color.primary | Fond de la pastille de l'onglet choisi. |
| `tabbar` | `active-color` | color | sys.color.on-primary | Texte et icône de l'onglet choisi, sur ce fond. |
| `tabbar` | `indicator-shadow` | shadow | aucune | Ombre de la pastille de l'onglet choisi (onglet creusé). |
| `badge` | `shadow` | shadow | aucune | Ombre des pastilles. |
| `icon` | `light` | color | aucun | Reflet des icônes, en haut à gauche ; avec `icon.shade` seulement. |
| `icon` | `shade` | color | aucune | Ombre des icônes, en bas à droite ; avec `icon.light` seulement. |
| `icon` | `solid-light` | color | icon.light | Reflet d'une icône posée sur un fond plein ou teinté (bouton plein, segment choisi, avatar, étiquette, en-tête coloré) ; translucide, il suit la couleur du fond. |
| `icon` | `solid-shade` | color | icon.shade | Ombre d'une icône posée sur un fond plein ou teinté ; translucide, comme le reflet. |
| `icon` | `stroke-width` | dimension | trait écrit dans l'icône | Trait des icônes, en px pour un dessin de 24 ; affiné sous 24 px (2.5px donne 2,2 à 16 px). |
| `table` | `shadow` | shadow | aucune | Ombre du cadre des tableaux et de la barre de filtres. |
| `table` | `line-color` | color | sys.color.border | Contour du cadre des tableaux et de la barre de filtres ; la couleur du tableau l'efface. |
| `table` | `header-background` | color | sys.color.surface-sunken | Fond des en-têtes de tableau. |
| `nav-item` | `indicator-shadow` | shadow | aucune | Ombre de la rubrique choisie, dessinée dans sa zone visible. |
| `nav-item` | `badge-background` | color | sys.color.secondary-container | Fond du compteur d'une rubrique du menu ; son texte reste sys.color.on-secondary-container. |
| `nav-item` | `indicator-bar` | color | transparent | Barre d'accent droite de la rubrique choisie, dans le menu et dans la barre d'onglets du téléphone. |
| `segmented-control` | `pill-shadow` | dropShadow | 0 1px 2px rgba(11, 11, 11, 0.1) | Ombre de la pastille (un seul `drop-shadow`). |
| `segmented-control` | `pill-bg` | color | sys.color.surface-raised | Fond de la pastille. |
| `segmented-control` | `pill-fg` | color | sys.color.on-surface | Texte du segment choisi. |
| `segmented-control` | `selected-outline` | color | transparent | Contour du segment choisi, à poser quand la pastille se voit mal. |
| `input` | `shadow` | shadow | sys.relief.pressed, sinon aucune | Creux propre aux champs (texte, zone de texte, liste, combobox, nombre, date, mot de passe), quand il doit différer des autres creux. Pas dans l'en-tête coloré (`shell.header-relief-pressed`). |
| `input` | `background` | color | sys.color.surface-raised | Fond des champs ; il s'arrête au bord intérieur, sans dépasser sous un trait transparent. |
| `message-composer` | `background` | color | sys.color.surface-raised | Fond de la boîte de saisie. |
| `select` | `shadow` | shadow | input.shadow, sinon sys.relief.pressed, sinon aucune | Ombre de la liste déroulante au repos, creuse comme un champ ; la valeur de `sys.relief.raised` la fait sortir. |
| `toggletip` | `shadow` | shadow | sys.shadow.2 | Ombre de la bulle d'aide ouverte, quand ce qui flotte n'a pas la même ombre qu'une carte posée. |
| `sheet` | `shadow` | shadow | sys.shadow.3 | Ombre de la fenêtre centrée de `lc-sheet` (dès 768 px), posée sur un fond assombri comme un dialogue. |
| `data-table` | `chip-background` | color | sys.color.secondary-container | Fond des pastilles de filtre. |
| `data-table` | `funnel-shadow` | shadow | sys.relief.raised, sinon aucune | Ombre d'un entonnoir au repos ; `none` le laisse à plat, appuyé, ouvert et actif restent enfoncés. |
| `kpi-card` | `solid-shadow` | shadow | sys.relief.solid-raised, sinon l'ombre de la carte | Ombre d'une carte de chiffres clés pleine (plus ample que celle d'un bouton). |
| `data-table` | `card-shadow` | shadow | aucune | Ombre des lignes en cartes (sous 768 px). |
| `data-table` | `card-gap` | dimension | 0 | Écart et retrait des lignes en cartes. |
| `data-table` | `card-radius` | dimension | 0 | Coins des lignes en cartes. |
| `data-table` | `card-line-color` | color | sys.color.border | Filet en haut de chaque ligne en carte. |
| `data-table` | `card-background` | color | transparent | Fond des lignes en cartes ; à régler quand le cadre n'a plus le sien. |
| `data-table` | `card-frame-shadow` | shadow | table.shadow | Ombre du cadre autour des cartes (sous 768 px) ; `none` pour ne pas mettre un relief dans un relief. |
| `data-table` | `card-frame-background` | color | fond du tableau | Fond de ce cadre. |
| `data-table` | `card-frame-line-color` | color | table.line-color | Contour de ce cadre. |
| `combobox` | `option-active-ring` | color | transparent | Anneau de l'option active. |
| `shell` | `gap` | dimension | 0 | Écart du cadre : au-dessus de 0, l'en-tête, le menu, le tiroir, le volet et la barre d'onglets sont des plaques détachées des bords, sans filet. Sur téléphone, en haut et en bas, il ne dépasse pas `tabbar.offset`. |
| `shell` | `plate-radius` | dimension | sys.radius.md + sys.space.tight | Coins des plaques (concentriques avec les boutons). |
| `shell` | `plate-shadow` | shadow | aucune (barre d'onglets : sys.shadow.3) | Ombre des plaques, arête claire comprise ; le tiroir, une couche au-dessus de la page, garde sys.shadow.4 et prend le trait sys.material.layer.edge-border. |
| `shell` | `header-plate-shadow` | shadow | shell.plate-shadow | Ombre de la plaque de l'en-tête, quand son arête suit une autre couleur. |
| `shell` | `header-fill-image` | gradient | sys.material.chrome.layers, sinon aucun | Dégradé de la plaque de l'en-tête. |
| `shell` | `header-fade` | dimension | 0 | Voile sous l'en-tête, au-delà de son bord : au-dessus de 0, l'en-tête et la barre qui le remplace au téléphone n'ont plus de plaque, leurs boutons flottent en pastilles sur le fond de la page, où le contenu s'efface. Un thème qui hérite d'un en-tête coloré doit redéclarer ces couleurs (`shell.header-color`, `-background`, `-field-*`) aux valeurs de la page. |
| `shell` | `nav-width` | dimension | 16rem | Largeur du menu latéral ; le tiroir y ajoute deux fois l'écart du cadre. |
| `shell` | `nav-collapsed-width` | dimension | 4.5rem | Largeur du menu réduit aux icônes. |
| `shell` | `header-background` | color | sys.color.surface | Fond de l'en-tête (et de la barre de page). |
| `shell` | `header-color` | color | aucune (déclenche la portée de couleurs de l'en-tête) | Texte et icônes opaques de l'en-tête ; sa présence active la portée locale. |
| `shell` | `header-accent` | color | accent de la page | Fond du bouton plein de l'en-tête. |
| `shell` | `header-on-accent` | color | texte sur l'accent de la page | Texte sur cet accent. |
| `shell` | `header-relief-pressed` | shadow | à plat sous `shell.header-color`, sinon sys.relief.pressed | Enfoncement des champs et des boutons appuyés de l'en-tête, adapté à son fond. |
| `shell` | `header-relief-raised` | shadow | à plat sous `shell.header-color`, sinon sys.relief.raised | Sortie des boutons de l'en-tête (ombre, lumière et arête tirées de son fond) ; le régler fait aussi sortir ses boutons plats. |
| `shell` | `header-relief-face` | gradient | aucune sous `shell.header-color`, sinon sys.relief.face | Face bombée de ces boutons, translucide pour laisser voir la teinte du survol. |
| `shell` | `header-field-background` | color | shell.header-background | Fond opaque des champs de l'en-tête (creusé : plus sombre que lui). |
| `shell` | `header-field-border` | color | mélange de shell.header-background et de shell.header-color | Contour des champs de l'en-tête ; transparent, le creux suffit. Il revient sous contraste élevé, couleurs forcées et impression. |
| `shell` | `page-bar-background` | color | shell.header-background | Fond de la barre de page sur ordinateur (transparence admise). |
| `shell` | `page-bar-color` | color | shell.header-color | Texte opaque de la barre de page sur ordinateur. |
| `badge` | `face` | gradient | aucune | Face bombée de toutes les pastilles. |
| `nav-item` | `badge-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre du compteur d'une rubrique du menu. |
| `nav-item` | `badge-face` | gradient | aucune | Face du compteur d'une rubrique du menu. |
| `list-editor` | `badge-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille d'une ligne de liste à éditer. |
| `file-slot` | `status-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille d'état d'un fichier attendu. |
| `file-slot` | `row-shadow` | shadow | sys.relief.control-raised | Relief de la ligne d'un fichier attendu. |
| `kpi-card` | `delta-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la variation d'une carte de chiffres clés. |
| `kpi-card` | `delta-face` | gradient | aucune | Face de cette variation. |
| `avatar` | `shadow` | shadow | sys.relief.control-raised | Relief de l'avatar. |
| `avatar` | `face` | gradient | aucune | Face bombée de l'avatar (sans photo). |
| `thumbnail` | `preview-shadow` | shadow | sys.relief.control-raised | Relief de la vignette. |
| `thumbnail` | `preview-pressed-shadow` | shadow | sys.relief.control-pressed | Vignette cliquable appuyée. |
| `message-thread` | `bubble-shadow-mine` | shadow | sys.relief.control-raised | Relief de ses propres bulles. |
| `message-thread` | `bubble-shadow-other` | shadow | sys.relief.control-raised | Relief des bulles des autres. |
| `message-thread` | `bubble-face-mine` | gradient | aucune | Face de ses propres bulles. |
| `message-thread` | `bubble-face-other` | gradient | aucune | Face des bulles des autres. |
| `message-thread` | `day-shadow` | shadow | sys.relief.control-raised | Relief du séparateur de jour. |
| `message-thread` | `thumb-shadow` | shadow | sys.relief.control-raised | Relief d'une pièce jointe du fil. |
| `message-thread` | `thumb-pressed-shadow` | shadow | sys.relief.control-pressed | Pièce jointe appuyée. |
| `message-composer` | `thumb-shadow` | shadow | sys.relief.control-raised | Relief d'une pièce jointe en préparation. |
| `message-composer` | `remove-shadow` | shadow | sys.relief.control-raised | Relief de la croix de retrait, sous son anneau. |
| `stepper` | `bar-shadow` | shadow | sys.relief.control-pressed | Creux de la barre de progression des étapes. |
| `stepper` | `track-shadow` | shadow | sys.relief.control-pressed | Creux de la piste qui relie les pastilles. |
| `stepper` | `fill-shadow` | shadow | sys.relief.control-raised | Relief de la partie parcourue. |
| `stepper` | `toggle-pressed-shadow` | shadow | sys.relief.control-pressed | Bouton de la liste des étapes appuyé. |
| `timeline-bar` | `track-shadow` | shadow | sys.relief.control-pressed | Creux de la piste. |
| `timeline-bar` | `segment-shadow` | shadow | sys.relief.control-raised | Relief d'un segment. |
| `tabs` | `tab-selected-shadow` | shadow | sys.relief.control-pressed | Creux de l'onglet choisi. |
| `tabs` | `indicator-shadow` | shadow | sys.relief.control-raised | Relief du trait de l'onglet choisi. |
| `alert` | `shadow` | shadow | sys.relief.control-raised | Relief d'une alerte. |
| `alert` | `face` | gradient | aucune | Face d'une alerte. |
| `alert` | `close-pressed-shadow` | shadow | sys.relief.control-pressed | Croix d'une alerte appuyée. |
| `file-upload` | `zone-shadow` | shadow | sys.relief.pressed | Creux de la zone de dépôt (768 px et plus). |
| `file-upload` | `row-shadow` | shadow | sys.relief.control-raised | Relief de la ligne d'un fichier envoyé. |
| `activity-item` | `dot-shadow` | shadow | sys.relief.control-raised | Relief du point d'activité. |
| `activity-item` | `dot-face` | gradient | aucune | Face de ce point. |
| `event-calendar` | `event-shadow` | shadow | sys.relief.control-raised | Relief d'un événement. |
| `event-calendar` | `more-shadow` | shadow | sys.relief.control-raised | Relief de « +n ». |
| `event-calendar` | `selected-shadow` | shadow | sys.relief.control-pressed | Creux du numéro du jour choisi. |
| `event-calendar` | `today-shadow` | shadow | sys.relief.control-raised | Relief du numéro du jour même. |
| `event-calendar` | `today-column-shadow` | shadow | sys.relief.control-pressed | Creux de la colonne d'aujourd'hui (grille d'heures). |
| `chart` | `swatch-shadow` | shadow | sys.relief.control-raised | Relief des pastilles de légende. |
| `chart` | `legend-pressed-shadow` | shadow | sys.relief.control-pressed | Entrée de légende appuyée. |
| `chart` | `data-toggle-pressed-shadow` | shadow | sys.relief.control-pressed | Bouton des données appuyé. |
| `theme-toggle` | `item-shadow` | shadow | aucune | Ombre de la bascule de thème au repos. |
| `theme-toggle` | `item-pressed-shadow` | shadow | sys.relief.control-pressed | Bascule de thème appuyée. |
| `nav-list` | `back-pressed-shadow` | shadow | sys.relief.control-pressed | Retour et entrée de sous-menu appuyés. |
| `nav-arrow` | `pressed-shadow` | shadow | sys.relief.control-pressed | Chevron d'une rubrique appuyé. |
| `nav-group` | `toggle-pressed-shadow` | shadow | sys.relief.control-pressed | Titre d'un groupe du menu appuyé. |
| `card-header` | `toggle-pressed-shadow` | shadow | sys.relief.control-pressed | Bouton de repli d'une carte appuyé. |
| `disclosure` | `summary-pressed-shadow` | shadow | sys.relief.control-pressed | Résumé d'un volet appuyé. |
| `badge` | `flat-neutral-background` | color | couleur du rôle | Fond de la pastille `flat-neutral`. |
| `badge` | `flat-neutral-color` | color | couleur du rôle | Texte de la pastille `flat-neutral`. |
| `badge` | `flat-neutral-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-neutral`. |
| `badge` | `flat-neutral-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-neutral`. |
| `badge` | `flat-neutral-face` | gradient | badge.face | Face de la pastille `flat-neutral`. |
| `badge` | `flat-primary-background` | color | couleur du rôle | Fond de la pastille `flat-primary`. |
| `badge` | `flat-primary-color` | color | couleur du rôle | Texte de la pastille `flat-primary`. |
| `badge` | `flat-primary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-primary`. |
| `badge` | `flat-primary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-primary`. |
| `badge` | `flat-primary-face` | gradient | badge.face | Face de la pastille `flat-primary`. |
| `badge` | `flat-secondary-background` | color | couleur du rôle | Fond de la pastille `flat-secondary`. |
| `badge` | `flat-secondary-color` | color | couleur du rôle | Texte de la pastille `flat-secondary`. |
| `badge` | `flat-secondary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-secondary`. |
| `badge` | `flat-secondary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-secondary`. |
| `badge` | `flat-secondary-face` | gradient | badge.face | Face de la pastille `flat-secondary`. |
| `badge` | `flat-success-background` | color | couleur du rôle | Fond de la pastille `flat-success`. |
| `badge` | `flat-success-color` | color | couleur du rôle | Texte de la pastille `flat-success`. |
| `badge` | `flat-success-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-success`. |
| `badge` | `flat-success-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-success`. |
| `badge` | `flat-success-face` | gradient | badge.face | Face de la pastille `flat-success`. |
| `badge` | `flat-warning-background` | color | couleur du rôle | Fond de la pastille `flat-warning`. |
| `badge` | `flat-warning-color` | color | couleur du rôle | Texte de la pastille `flat-warning`. |
| `badge` | `flat-warning-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-warning`. |
| `badge` | `flat-warning-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-warning`. |
| `badge` | `flat-warning-face` | gradient | badge.face | Face de la pastille `flat-warning`. |
| `badge` | `flat-error-background` | color | couleur du rôle | Fond de la pastille `flat-error`. |
| `badge` | `flat-error-color` | color | couleur du rôle | Texte de la pastille `flat-error`. |
| `badge` | `flat-error-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-error`. |
| `badge` | `flat-error-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-error`. |
| `badge` | `flat-error-face` | gradient | badge.face | Face de la pastille `flat-error`. |
| `badge` | `flat-highlight-background` | color | couleur du rôle | Fond de la pastille `flat-highlight`. |
| `badge` | `flat-highlight-color` | color | couleur du rôle | Texte de la pastille `flat-highlight`. |
| `badge` | `flat-highlight-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `flat-highlight`. |
| `badge` | `flat-highlight-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `flat-highlight`. |
| `badge` | `flat-highlight-face` | gradient | badge.face | Face de la pastille `flat-highlight`. |
| `badge` | `solid-neutral-background` | color | couleur du rôle | Fond de la pastille `solid-neutral`. |
| `badge` | `solid-neutral-color` | color | couleur du rôle | Texte de la pastille `solid-neutral`. |
| `badge` | `solid-neutral-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-neutral`. |
| `badge` | `solid-neutral-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-neutral`. |
| `badge` | `solid-neutral-face` | gradient | badge.face | Face de la pastille `solid-neutral`. |
| `badge` | `solid-primary-background` | color | couleur du rôle | Fond de la pastille `solid-primary`. |
| `badge` | `solid-primary-color` | color | couleur du rôle | Texte de la pastille `solid-primary`. |
| `badge` | `solid-primary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-primary`. |
| `badge` | `solid-primary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-primary`. |
| `badge` | `solid-primary-face` | gradient | badge.face | Face de la pastille `solid-primary`. |
| `badge` | `solid-secondary-background` | color | couleur du rôle | Fond de la pastille `solid-secondary`. |
| `badge` | `solid-secondary-color` | color | couleur du rôle | Texte de la pastille `solid-secondary`. |
| `badge` | `solid-secondary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-secondary`. |
| `badge` | `solid-secondary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-secondary`. |
| `badge` | `solid-secondary-face` | gradient | badge.face | Face de la pastille `solid-secondary`. |
| `badge` | `solid-success-background` | color | couleur du rôle | Fond de la pastille `solid-success`. |
| `badge` | `solid-success-color` | color | couleur du rôle | Texte de la pastille `solid-success`. |
| `badge` | `solid-success-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-success`. |
| `badge` | `solid-success-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-success`. |
| `badge` | `solid-success-face` | gradient | badge.face | Face de la pastille `solid-success`. |
| `badge` | `solid-warning-background` | color | couleur du rôle | Fond de la pastille `solid-warning`. |
| `badge` | `solid-warning-color` | color | couleur du rôle | Texte de la pastille `solid-warning`. |
| `badge` | `solid-warning-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-warning`. |
| `badge` | `solid-warning-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-warning`. |
| `badge` | `solid-warning-face` | gradient | badge.face | Face de la pastille `solid-warning`. |
| `badge` | `solid-error-background` | color | couleur du rôle | Fond de la pastille `solid-error`. |
| `badge` | `solid-error-color` | color | couleur du rôle | Texte de la pastille `solid-error`. |
| `badge` | `solid-error-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-error`. |
| `badge` | `solid-error-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-error`. |
| `badge` | `solid-error-face` | gradient | badge.face | Face de la pastille `solid-error`. |
| `badge` | `solid-highlight-background` | color | couleur du rôle | Fond de la pastille `solid-highlight`. |
| `badge` | `solid-highlight-color` | color | couleur du rôle | Texte de la pastille `solid-highlight`. |
| `badge` | `solid-highlight-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `solid-highlight`. |
| `badge` | `solid-highlight-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `solid-highlight`. |
| `badge` | `solid-highlight-face` | gradient | badge.face | Face de la pastille `solid-highlight`. |
| `badge` | `outline-neutral-background` | color | couleur du rôle | Fond de la pastille `outline-neutral`. |
| `badge` | `outline-neutral-color` | color | couleur du rôle | Texte de la pastille `outline-neutral`. |
| `badge` | `outline-neutral-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-neutral`. |
| `badge` | `outline-neutral-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-neutral`. |
| `badge` | `outline-neutral-face` | gradient | badge.face | Face de la pastille `outline-neutral`. |
| `badge` | `outline-primary-background` | color | couleur du rôle | Fond de la pastille `outline-primary`. |
| `badge` | `outline-primary-color` | color | couleur du rôle | Texte de la pastille `outline-primary`. |
| `badge` | `outline-primary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-primary`. |
| `badge` | `outline-primary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-primary`. |
| `badge` | `outline-primary-face` | gradient | badge.face | Face de la pastille `outline-primary`. |
| `badge` | `outline-secondary-background` | color | couleur du rôle | Fond de la pastille `outline-secondary`. |
| `badge` | `outline-secondary-color` | color | couleur du rôle | Texte de la pastille `outline-secondary`. |
| `badge` | `outline-secondary-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-secondary`. |
| `badge` | `outline-secondary-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-secondary`. |
| `badge` | `outline-secondary-face` | gradient | badge.face | Face de la pastille `outline-secondary`. |
| `badge` | `outline-success-background` | color | couleur du rôle | Fond de la pastille `outline-success`. |
| `badge` | `outline-success-color` | color | couleur du rôle | Texte de la pastille `outline-success`. |
| `badge` | `outline-success-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-success`. |
| `badge` | `outline-success-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-success`. |
| `badge` | `outline-success-face` | gradient | badge.face | Face de la pastille `outline-success`. |
| `badge` | `outline-warning-background` | color | couleur du rôle | Fond de la pastille `outline-warning`. |
| `badge` | `outline-warning-color` | color | couleur du rôle | Texte de la pastille `outline-warning`. |
| `badge` | `outline-warning-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-warning`. |
| `badge` | `outline-warning-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-warning`. |
| `badge` | `outline-warning-face` | gradient | badge.face | Face de la pastille `outline-warning`. |
| `badge` | `outline-error-background` | color | couleur du rôle | Fond de la pastille `outline-error`. |
| `badge` | `outline-error-color` | color | couleur du rôle | Texte de la pastille `outline-error`. |
| `badge` | `outline-error-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-error`. |
| `badge` | `outline-error-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-error`. |
| `badge` | `outline-error-face` | gradient | badge.face | Face de la pastille `outline-error`. |
| `badge` | `outline-highlight-background` | color | couleur du rôle | Fond de la pastille `outline-highlight`. |
| `badge` | `outline-highlight-color` | color | couleur du rôle | Texte de la pastille `outline-highlight`. |
| `badge` | `outline-highlight-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `outline-highlight`. |
| `badge` | `outline-highlight-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `outline-highlight`. |
| `badge` | `outline-highlight-face` | gradient | badge.face | Face de la pastille `outline-highlight`. |
| `badge` | `status-neutral-bg` | color | couleur du rôle | Fond de la pastille `status-neutral`. |
| `badge` | `status-neutral-fg` | color | couleur du rôle | Texte de la pastille `status-neutral`. |
| `badge` | `status-neutral-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-neutral`. |
| `badge` | `status-neutral-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-neutral`. |
| `badge` | `status-neutral-face` | gradient | badge.face | Face de la pastille `status-neutral`. |
| `badge` | `status-success-bg` | color | couleur du rôle | Fond de la pastille `status-success`. |
| `badge` | `status-success-fg` | color | couleur du rôle | Texte de la pastille `status-success`. |
| `badge` | `status-success-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-success`. |
| `badge` | `status-success-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-success`. |
| `badge` | `status-success-face` | gradient | badge.face | Face de la pastille `status-success`. |
| `badge` | `status-error-bg` | color | couleur du rôle | Fond de la pastille `status-error`. |
| `badge` | `status-error-fg` | color | couleur du rôle | Texte de la pastille `status-error`. |
| `badge` | `status-error-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-error`. |
| `badge` | `status-error-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-error`. |
| `badge` | `status-error-face` | gradient | badge.face | Face de la pastille `status-error`. |
| `badge` | `status-warning-bg` | color | couleur du rôle | Fond de la pastille `status-warning`. |
| `badge` | `status-warning-fg` | color | couleur du rôle | Texte de la pastille `status-warning`. |
| `badge` | `status-warning-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-warning`. |
| `badge` | `status-warning-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-warning`. |
| `badge` | `status-warning-face` | gradient | badge.face | Face de la pastille `status-warning`. |
| `badge` | `status-highlight-bg` | color | couleur du rôle | Fond de la pastille `status-highlight`. |
| `badge` | `status-highlight-fg` | color | couleur du rôle | Texte de la pastille `status-highlight`. |
| `badge` | `status-highlight-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-highlight`. |
| `badge` | `status-highlight-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-highlight`. |
| `badge` | `status-highlight-face` | gradient | badge.face | Face de la pastille `status-highlight`. |
| `badge` | `status-info-bg` | color | couleur du rôle | Fond de la pastille `status-info`. |
| `badge` | `status-info-fg` | color | couleur du rôle | Texte de la pastille `status-info`. |
| `badge` | `status-info-border-color` | color | couleur du rôle ou aucun | Bord de la pastille `status-info`. |
| `badge` | `status-info-shadow` | shadow | badge.shadow, sinon sys.relief.control-raised | Ombre de la pastille `status-info`. |
| `badge` | `status-info-face` | gradient | badge.face | Face de la pastille `status-info`. |

Jeton système voisin : `sys.safe-area.overlap` (part de la zone sûre du bas que la barre d'onglets et le pied flottant du fil peuvent recouvrir, défaut 0px ; `--lc-sys-safe-bottom` en est dérivé une fois pour tous).

## Tokens de mouvement supprimés, renommés ou revalorisés (mouvement v2)

Supprimés (aucun alias : les consommateurs passent aux nouveaux noms) :
- `--lc-sys-motion-offset` (8 px) : remplacé par `--lc-sys-motion-offset-{sm|md|lg|xl}` (8 / 16 / 26 / 40 px), `-sm` reprend l'ancienne valeur.
- `--lc-sys-motion-stagger` (80 ms) : remplacé par `--lc-sys-motion-stagger-{fine|normal|cards|chars}` (12 / 40 / 60 / 22 ms) et `--lc-sys-motion-stagger-cap` (8 rangs).
- `--lc-ref-motion-stagger` : remplacé par `--lc-ref-motion-stagger-*` et `--lc-ref-motion-offset-*`, mêmes suffixes que les rôles.
- `--lc-reveal-offset`, `--lc-reveal-stagger` (groupe `reveal` des jetons composant) : plus lus par personne, `lcReveal` lit `--lc-sys-motion-offset-sm` et `--lc-sys-motion-stagger-normal` ; `--lc-reveal-offset` n'est plus un jeton mais le délai de départ posé par l'hôte (0 par défaut). `--lc-reveal-duration`, `--lc-reveal-easing` (550 ms, `--lc-sys-easing-out`, variantes de base) et `--lc-reveal-tilt-duration` (850 ms, courbe `pop`, variante `tilt`) sont les jetons propres de `lcReveal`, séparés de `--lc-sys-duration-enter` (popover, calendrier, bascule de thème).
- `--lc-collapse-duration` : la section dépliable de `lc-data-table` suit `lc-disclosure` (`--lc-disclosure-enter-duration`, `--lc-disclosure-exit-duration`, `--lc-disclosure-chevron-duration`, `--lc-disclosure-offset`).
- `--lc-sys-easing-soft` (et `--lc-ref-easing-soft`) : plus lu depuis l'alignement des cascades sur le site (`out`).
- `--lc-overlay-offset` (le décalage d'ouverture est joué par les keyframes de chaque composant), `--lc-sheet-top-gap` (feuille à la hauteur de son contenu) et `--lc-dialog-sheet-radius` (la feuille porte son propre rayon, `--lc-sheet-top-radius`) : sans lecteur.

Renommés :
- `--lc-tabs-indicator-duration`, `--lc-nav-item-indicator-duration`, `--lc-segmented-control-indicator-duration` : `--lc-<composant>-indicator-front-duration` (bord avant).
- `--lc-tabs-indicator-easing`, `--lc-nav-item-indicator-easing`, `--lc-segmented-control-indicator-easing` : `--lc-<composant>-indicator-front-easing` (bord avant) ; le bord arrière a ses propres jetons `-indicator-back-duration`, `-indicator-back-easing` et `-indicator-back-delay`.

Règle de signe des décalages (`*-offset`) :
- Valeur positive, sans signe : le CSS applique le sens voulu (`translateY(calc(-1 * …))`, départ du bas, du haut ou du côté). C'est le cas de `--lc-sys-motion-offset-*`, `--lc-page-exit-offset`, `--lc-page-enter-offset`, `--lc-toast-enter-offset`, `--lc-tabbar-enter-offset`, `--lc-topbar-enter-offset`, `--lc-calendar-slide-offset` (le sens du mois s'ajoute) et `--lc-title-letter-offset` (part de la hauteur de la lettre).
- Valeur signée, appliquée telle quelle : `--lc-popover-enter-offset` (−3,7 px), `--lc-lift-offset` (−4 px) et `--lc-disclosure-offset` (−5 px).

Même nom, autre valeur :
- `--lc-sys-duration-fast` 100 → 150 ms, `-normal` 200 → 250 ms, `-slow` 300 → 350 ms, `-long` 350 → 600 ms ; tout composant qui lit directement ces rôles change avec eux.
- `--lc-sys-duration-draw` 900 → 1100 ms (tracé `lcDraw`) ; nouveau rôle `--lc-sys-duration-fill` (950 ms) pour `lcFill`, qui lisait `-draw` ; nouveau jeton `--lc-count-up-duration` (1200 ms) pour `lcCountUp`, qui lisait `-draw`.
- `--lc-dialog-enter-scale` 0,96 → 0,86 (Talmo) ; `--lc-list-move-duration` 500 → 420 ms (littéral, plus un rôle) ; `--lc-list-move-easing` : `easing-standard` → `easing-draw`.
- `--lc-button-press-duration` : 100 ms littéral, découplé de `duration-fast` ; `--lc-shell-nav-duration` : 350 ms littéral, découplé de `duration-long`.

Valeurs qui changent par héritage des rôles (le nom du jeton composant ne bouge pas) :
- `--lc-message-thread-enter-stagger` 80 → 40 ms (`stagger-normal`) et `--lc-message-thread-enter-fade-duration` 200 → 250 ms (`duration-normal`).
- `--lc-slide-exit-duration` 200 → 250 ms (`duration-normal`).
- `--lc-overlay-enter-duration` 200 → 250 ms (`duration-normal`), `--lc-overlay-exit-duration` 100 → 150 ms (`duration-fast`), `--lc-chip-enter-duration` 100 → 150 ms.
- Spinner 900 → 700 ms (`--lc-spinner-duration`), y compris le spinner du bouton (`--lc-button-spinner-duration`) et celui du filtre de colonne (`--lc-table-filter-spinner-duration`), qui suivent le spinner. Squelette, bandes indéterminées (`--lc-progress-bar-indeterminate-duration`, reprise par `file-upload` et `message-composer`), appui du bouton et largeur de la barre latérale gardent leur valeur actuelle.

## Erreur de formulaire à la validation

- `lcShake(element)` (principal) et la classe `lc-shake` : secousse horizontale commune (`--lc-shake-duration`, `--lc-shake-distance`), aucune animation sous `prefers-reduced-motion: reduce` ; rejouable, retirée à la fin. `lc-message-composer` l'emploie pour un fichier refusé.
- `LcFormErrorsDirective` (`form[formRoot]`, point d'entrée `forms`) : à un envoi refusé (après validateurs asynchrones et erreurs du serveur), ouvre ce qui est replié, donne le focus au premier champ en erreur visible, le centre dans la vue et le secoue. Rien à la sortie d'un champ. `lcRevealFirstError(racine, { injector })` (principal) fait la même chose sans `<form>`.
- Contrat avec les conteneurs : l'événement DOM `LC_REVEAL_ERROR` (`'lc-reveal-error'`, détail `LcRevealErrorDetail` : `primary`, `opened`) part de chaque champ `aria-invalid="true"` ; `lc-card` (`collapsible`), `lc-disclosure` (en accordéon, seulement pour la première erreur) et `lc-table` (présentation `cards`) s'ouvrent, mettent `opened` à vrai et ne coupent pas la propagation.

## Couleurs de l'en-tête de `lc-app-shell` (propriétés CSS données par le thème)

Jetons `shell.header-*` du fichier de thème de l'application, émis par `lc-tokens build` ; le kit ne leur donne pas de valeur, sauf au fond. Détail : JSDoc de `lc-app-shell`, ADR 0014.
- `--lc-shell-header-background` : fond de l'en-tête et de la barre de page.
- `--lc-shell-header-color` : texte et icônes ; sa présence active la portée de couleurs locale de l'en-tête et de la barre de page (surfaces, texte, filets, anneau de focus déduits du fond et du texte) ; sans elle, rien ne change ; sans effet en contrastes forcés.
- `--lc-shell-header-accent` : fond du bouton plein de l'en-tête (défaut : l'accent de la page).
- `--lc-shell-header-on-accent` : texte sur cet accent (défaut : celui de la page).

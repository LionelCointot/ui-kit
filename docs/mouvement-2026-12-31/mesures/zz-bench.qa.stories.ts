import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LcIconComponent } from '@lionelcointot/ui-angular';
import { LcCellDirective, LcTableComponent } from '@lionelcointot/ui-angular/data';
import { LcEventCalendarComponent, type LcCalendarView } from '@lionelcointot/ui-angular/calendar';

const NAMES = ['house', 'user', 'bell', 'check', 'mail'];
@Component({
  selector: 'bench-icons',
  imports: [LcTableComponent, LcCellDirective, LcIconComponent],
  template: `<lc-table caption="Lignes" [columns]="columns" [data]="rows()" [trackBy]="key"><ng-template lcCell="icon" let-row><lc-icon [name]="row.icon" /><lc-icon [name]="row.icon" /><lc-icon name="trash-2" /></ng-template></lc-table>`,
})
class BenchIcons {
  key = (row: { name: string }) => row.name;
  columns = [{ id: 'name', header: 'Nom', sortable: true }, { id: 'icon', header: 'Icône' }];
  rows = signal<{ name: string; icon: string }[]>([]);
  constructor() {
    (window as any).bench = this;
  }
  fill(n: number) {
    this.rows.set(Array.from({ length: n }, (_, i) => ({ name: 'Ligne ' + i, icon: NAMES[i % 5] })));
  }
}
const T = ['Visite du parking', 'Relevé des compteurs', 'Conseil syndical', 'Contrôle ascenseur', 'Visite du toit'];
const C = ['primary', 'success', 'secondary', 'warning', 'highlight'] as const;
const EVENTS: any[] = Array.from({ length: 70 }, (_, i) => {
  const d = String(1 + ((i * 7) % 31)).padStart(2, '0');
  const h = 8 + ((i * 3) % 9);
  return { id: 'b' + i, title: T[i % 5], start: `2026-12-${d}T${String(h).padStart(2, '0')}:00`, end: `2026-12-${d}T${String(h + 1).padStart(2, '0')}:30`, themeColor: C[i % 5], description: 'Les Tilleuls' };
});
EVENTS.push({ id: 'long', title: 'Travaux', start: '2026-12-15', end: '2026-12-17', themeColor: 'highlight' });
@Component({
  selector: 'bench-calendar',
  imports: [LcEventCalendarComponent],
  template: `<div style="block-size:640px;display:flex;flex-direction:column"><lc-event-calendar style="flex:1" ariaLabel="Agenda" [events]="events()" [(date)]="date" [(view)]="view" zoomable creatable movable continuous
    [views]="views" (daySelect)="view.set('day')" (eventMove)="move($event)" /></div>`,
})
class BenchCalendar {
  events = signal<any[]>(EVENTS);
  date = signal('2026-12-16');
  view = signal<LcCalendarView>('month');
  refuse = false;
  views: LcCalendarView[] = innerWidth < 640 ? ['month', 'day'] : ['month', 'week', 'day'];
  constructor() {
    (window as any).bench = this;
  }
  move(m: any) {
    if (!this.refuse) this.events.update((all) => all.map((e) => (e.id === m.event.id ? { ...e, start: m.start, end: m.end } : e)));
  }
}
const meta: Meta = { title: 'QA/Bench', tags: ['!autodocs'], decorators: [moduleMetadata({ imports: [BenchIcons, BenchCalendar] })] };
export default meta;
export const Icons: StoryObj = { render: () => ({ template: '<bench-icons />' }) };
export const Calendar: StoryObj = { render: () => ({ template: '<bench-calendar />' }) };

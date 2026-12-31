import { lcIsValidIsoDate } from '@lionelcointot/ui-angular';
import { ISO_DATE, LOCAL_DATE, lastDayOfMonth } from './date-math';

/** Saisie par zones (jour, mois, année ; heure et minutes pour un champ de date et heure) : fonctions pures, sans Angular. Années traitées : 1000 à 9999. */
type DateZone = 'day' | 'month' | 'year';
type TimeZone = 'hour' | 'minute';
export type Zone = DateZone | TimeZone;

/** Chiffres de chaque zone : `''` ou absente, vide ; 1 ou 2 chiffres, année de 1 à 4 (complète à 4). Une date seule n'a ni heure ni minutes. */
export type Zones = Readonly<Record<DateZone, string> & Partial<Record<TimeZone, string>>>;

/** Résultat d'une action : nouvelles zones, zone active, et jour ramené s'il y en a eu un (pour l'annonce). */
export interface MaskChange {
  readonly zones: Zones;
  readonly zone: Zone;
  readonly clamped?: { readonly day: number; readonly month: number };
}

export const EMPTY_ZONES: Zones = { day: '', month: '', year: '' };

/** Zones de l'heure, toujours sur 24 heures et après la date. */
export const TIME_ZONES: readonly Zone[] = ['hour', 'minute'];

const SIZE: Record<Zone, number> = { day: 2, month: 2, year: 4, hour: 2, minute: 2 };

const digitsOf = (zones: Zones, zone: Zone): string => zones[zone] ?? '';
const isTime = (zone: Zone): boolean => TIME_ZONES.includes(zone);

/** Plus petite et plus grande valeur de chaque zone. */
const LIMITS: Record<Zone, readonly [number, number]> = { day: [1, 31], month: [1, 12], year: [1000, 9999], hour: [0, 23], minute: [0, 59] };
const limitsOf = (zones: Zones, zone: Zone): readonly [number, number] => (zone === 'day' ? [1, maxDay(zones)] : LIMITS[zone]);

/** Ordre des zones selon la locale (« jj/mm/aaaa » en fr-FR, « mm/jj/aaaa » en en-US). */
export function zoneOrder(locale: string): Zone[] {
  const order = new Intl.DateTimeFormat(locale)
    .formatToParts(new Date(2026, 10, 12))
    .map((part) => part.type)
    .filter((type): type is DateZone => type === 'day' || type === 'month' || type === 'year');
  return order.length === 3 ? order : ['day', 'month', 'year'];
}

const isComplete = (zones: Zones, zone: Zone): boolean => digitsOf(zones, zone).length === SIZE[zone];

/** Dernier jour du mois affiché ; mois ou année inconnus : le plus large possible (31, ou 29 en février). */
export function maxDay(zones: Zones): number {
  if (!isComplete(zones, 'month')) return 31;
  const year = isComplete(zones, 'year') ? zones.year : '2000';
  return lastDayOfMonth(`${year}-${zones.month}-01`);
}

/** Chiffres d'une zone qui montre une valeur possible : un jour ou un mois en attente (« 2 » affiché « 02 ») compte, un « 0 » seul non (sauf pour l'heure et les minutes : « 00 »). */
function effective(zones: Zones, zone: Zone): string | null {
  const digits = digitsOf(zones, zone);
  if (digits.length === SIZE[zone]) return digits;
  return zone !== 'year' && digits.length === 1 && (digits !== '0' || isTime(zone)) ? `0${digits}` : null;
}

/** Date ISO quand les trois zones montrent une valeur possible, sinon `null`. */
export function toIso(zones: Zones): string | null {
  const [day, month, year] = [effective(zones, 'day'), effective(zones, 'month'), effective(zones, 'year')];
  return day && month && year ? `${year}-${month}-${day}` : null;
}

export function fromIso(iso: string | null): Zones {
  const match = iso && lcIsValidIsoDate(iso) ? ISO_DATE.exec(iso) : null;
  return match ? { day: match[3], month: match[2], year: match[1] } : EMPTY_ZONES;
}

const ISO_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;

/** Date et heure locales `AAAA-MM-JJTHH:mm`, sans fuseau, d'un jour qui existe. */
export function isIsoDateTime(value: string): boolean {
  const match = ISO_DATE_TIME.exec(value);
  return !!match && lcIsValidIsoDate(match[1]);
}

/** `HH:mm` quand l'heure et les minutes montrent une valeur, sinon `null`. */
export function timeOf(zones: Zones): string | null {
  const [hour, minute] = [effective(zones, 'hour'), effective(zones, 'minute')];
  return hour && minute ? `${hour}:${minute}` : null;
}

/** Heure et minutes manquantes mises à 00 ; ce qui est connu reste. */
export const withMidnight = (zones: Zones): Zones => ({ ...zones, hour: effective(zones, 'hour') ?? '00', minute: effective(zones, 'minute') ?? '00' });

/** `AAAA-MM-JJTHH:mm` quand les cinq zones montrent une valeur possible, sinon `null`. */
export function toIsoDateTime(zones: Zones): string | null {
  const [date, time] = [toIso(zones), timeOf(zones)];
  return date && time ? `${date}T${time}` : null;
}

export function fromIsoDateTime(value: string | null): Zones {
  if (!value || !isIsoDateTime(value)) return EMPTY_ZONES;
  return { ...fromIso(value.slice(0, 10)), hour: value.slice(11, 13), minute: value.slice(14) };
}

export const isEmpty = (zones: Zones): boolean => !zones.day && !zones.month && !zones.year && !zones.hour && !zones.minute;

/** Zone voisine (`delta` -1 ou 1), sans boucle aux extrémités. */
export function neighbor(order: readonly Zone[], zone: Zone, delta: number): Zone {
  return order[Math.min(order.length - 1, Math.max(0, order.indexOf(zone) + delta))];
}

/** Quitter une zone : un chiffre de jour ou de mois en attente devient « 0n », un « 0 » seul est effacé (heure, minutes : « 00 »). */
export function settle(zones: Zones, zone: Zone): Zones {
  const digits = digitsOf(zones, zone);
  if (zone === 'year' || digits.length !== 1) return zones;
  return { ...zones, [zone]: digits === '0' && !isTime(zone) ? '' : `0${digits}` };
}

/** Ramène le jour au dernier jour du mois affiché quand le mois ou l'année le rend impossible. */
function clampDay(zones: Zones): { day: number; month: number } | null {
  const max = maxDay(zones);
  if (!isComplete(zones, 'day') || !isComplete(zones, 'month') || Number(zones.day) <= max) return null;
  return { day: max, month: Number(zones.month) };
}

function withClamp(zones: Zones, zone: Zone): MaskChange {
  const clamped = clampDay(zones);
  return clamped
    ? { zones: { ...zones, day: String(clamped.day).padStart(2, '0') }, zone, clamped }
    : { zones, zone };
}

/** Zone suivante à remplir : la première incomplète après `zone`, sinon la voisine. */
function advance(zones: Zones, order: readonly Zone[], zone: Zone): Zone {
  return order.slice(order.indexOf(zone) + 1).find((next) => !isComplete(zones, next)) ?? neighbor(order, zone, 1);
}

/** Frappe d'un chiffre dans la zone active ; un chiffre refusé rend les zones inchangées (même référence). */
export function typeDigit(zones: Zones, zone: Zone, digit: string, order: readonly Zone[]): MaskChange {
  const current = isComplete(zones, zone) ? '' : digitsOf(zones, zone);
  const [low, high] = limitsOf(zones, zone);
  const next = current + digit;
  const ignored: MaskChange = { zones, zone };
  let accepted: string;
  if (zone === 'year') {
    if (next.startsWith('0')) return ignored;
    accepted = next;
  } else if (next.length === 1) {
    // Aucun second chiffre ne donnerait une valeur possible (jour : 4 à 9, ou 3 quand le mois a au plus 29 jours ; mois : 2 à 9 ; heure : 3 à 9 ; minutes : 6 à 9) : la zone se complète seule.
    const alone = Number(next) * 10 > high;
    accepted = alone ? `0${next}` : next;
  } else {
    const value = Number(next);
    if (value < low || value > high) {
      // Second chiffre impossible : ignoré, et la zone se complète avec son premier chiffre (un « 0 » seul ne le peut pas).
      if (current === '0') return ignored;
      const completed = { ...zones, [zone]: `0${current}` };
      return withClamp(completed, advance(completed, order, zone));
    }
    accepted = next;
  }
  const updated = { ...zones, [zone]: accepted };
  const done = accepted.length === SIZE[zone];
  return withClamp(updated, done ? advance(updated, order, zone) : zone);
}

/** Flèche haut (+1) ou bas (-1) : en boucle, sans toucher aux autres zones ; une zone vide part d'aujourd'hui. */
export function step(zones: Zones, zone: Zone, delta: 1 | -1, today: Zones): MaskChange {
  const [low, high] = limitsOf(zones, zone);
  const base = isComplete(zones, zone) ? Number(zones[zone]) : Number(digitsOf(today, zone)) - delta;
  const value = base + delta > high ? low : base + delta < low ? high : base + delta;
  return withClamp({ ...zones, [zone]: String(value).padStart(SIZE[zone], '0') }, zone);
}

export const clear = (zones: Zones, zone: Zone): Zones => ({ ...zones, [zone]: '' });

/** Texte collé ou rempli : `jj/mm/aaaa` dans l'ordre de la locale (séparateurs `/`, `.`, `-`) ou ISO ; `null` si illisible. */
export function parsePaste(text: string, order: readonly Zone[]): MaskChange | null {
  const iso = ISO_DATE.exec(text.trim());
  const local = iso ? null : LOCAL_DATE.exec(text.trim());
  const raw: Record<DateZone, string> | null = iso
    ? { year: iso[1], month: iso[2], day: iso[3] }
    : local
      ? (Object.fromEntries(order.slice(0, 3).map((zone, index) => [zone, local[index + 1]])) as Record<DateZone, string>)
      : null;
  if (!raw) return null;
  const zones: Zones = {
    day: raw.day.padStart(2, '0'),
    month: raw.month.padStart(2, '0'),
    year: raw.year,
  };
  if (Number(zones.month) < 1 || Number(zones.month) > 12 || Number(zones.day) < 1 || Number(zones.day) > 31 || zones.year < '1000')
    return null;
  return withClamp(zones, order[2]);
}

const PASTED_TIME = /^(.*?)(?:T|\s*,?\s+(?:à\s+)?|^)(\d{1,2})(?:\s?[:hH]\s?(\d{2})(?::\d{2}(?:\.\d+)?)?|\s?[hH])$/;

/**
 * Collage dans un champ de date et heure : « 12/11/2026 14:30 », « 12/11/2026 à 14 h 30 », « 14h », ISO avec ou sans secondes, une date seule
 * (l'heure reste) ou une heure seule (la date reste ; ignorée en journée entière, où `order` n'a pas l'heure). Un fuseau (`Z`, `+01:00`) rend le texte illisible : l'heure locale ne s'en déduit pas.
 */
export function parsePasteDateTime(text: string, order: readonly Zone[], zones: Zones): MaskChange | null {
  const match = PASTED_TIME.exec(text.trim());
  const date = match ? match[1] : text;
  if (!date && order.length === 3) return null;
  const parsed = date ? parsePaste(date, order) : { zones, zone: order[2] };
  if (!parsed || !match) return parsed && { ...parsed, zones: { ...zones, ...parsed.zones } };
  const [hour, minute] = [match[2].padStart(2, '0'), match[3] ?? '00'];
  if (Number(hour) > 23 || Number(minute) > 59) return null;
  return { ...parsed, zones: { ...parsed.zones, hour, minute }, zone: order[order.length - 1] };
}

/** Texte affiché et position de chaque zone dans ce texte (`end` exclu). */
export function render(
  zones: Zones,
  order: readonly Zone[],
  letters: Zones,
): { text: string; ranges: Record<Zone, readonly [number, number]> } {
  let text = '';
  const ranges = {} as Record<Zone, readonly [number, number]>;
  for (const zone of order) {
    if (text) text += zone === 'hour' ? ' ' : zone === 'minute' ? ':' : '/';
    // Un chiffre de jour ou de mois en attente s'affiche « 0n », un « 0 » seul « 0j » : un jour 00 ne s'affiche jamais (une heure 00, si).
    const digits = digitsOf(zones, zone);
    const letter = digitsOf(letters, zone);
    const shown =
      !digits ? letter : digits === '0' && zone !== 'year' && !isTime(zone) ? `0${letter[0]}` : zone === 'year' ? digits : digits.padStart(2, '0');
    ranges[zone] = [text.length, text.length + shown.length];
    text += shown;
  }
  return { text, ranges };
}

/** Zone sous une position du curseur dans le texte (une position entre deux zones va à la première). */
export function zoneAt(ranges: Record<Zone, readonly [number, number]>, order: readonly Zone[], offset: number): Zone {
  return order.find((zone) => offset <= ranges[zone][1]) ?? order[order.length - 1];
}

// Dates « AAAA-MM-JJ » calculées en UTC : un jour sauté ou doublé par un fuseau ne décale rien. Années 1000 à 9999.
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Minuit UTC du jour ; les valeurs hors bornes débordent comme avec `Date`. */
function utc(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

function parts(iso: string): [number, number, number] {
  return [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10))];
}

function format(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

/** `AAAA-MM-JJ` qui existe au calendrier (le 30 février est refusé). */
export function lcIsValidIsoDate(iso: string): boolean {
  return ISO_DATE.test(iso) && iso >= '1000' && format(utc(...parts(iso))) === iso;
}

/** La date `days` jours plus tard (plus tôt si négatif). */
export function lcAddDays(iso: string, days: number): string {
  const [year, month, day] = parts(iso);
  return format(utc(year, month, day + days));
}

/** Le jour est gardé, ou ramené au dernier jour du mois d'arrivée (31 janvier + 1 mois = 28 ou 29 février). */
export function lcAddMonths(iso: string, months: number): string {
  const [year, month, day] = parts(iso);
  const last = utc(year, month + months + 1, 0);
  return format(utc(year, month + months, Math.min(day, last.getUTCDate())));
}

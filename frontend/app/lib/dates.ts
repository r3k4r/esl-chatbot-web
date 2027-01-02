/** The last second of a 'yyyy-MM-dd' day on this device's clock, so that day itself is included. */
export const endOfDay = (day: string) => new Date(`${day}T23:59:59`)

/** The 'yyyy-MM-dd' day an ISO time falls on here (`toISOString` would give the day in UTC). */
export function localDay(iso: string): string {
  const d = new Date(iso)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

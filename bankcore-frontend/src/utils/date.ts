/** Formats an ISO date with offset, in the browser time zone unless one is given. */
export function formatDateTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso))
}

const monthFormats = {
  short: { month: 'short' },
  long: { month: 'long' },
  full: { month: 'long', year: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>

/** "2026-12" becomes "dez", "dezembro" or "dezembro de 2026". */
export function formatMonth(month: string, style: keyof typeof monthFormats): string {
  const [year, number] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', monthFormats[style])
    .format(new Date(year, number - 1))
    .replace('.', '')
}

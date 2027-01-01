const milesFormat = new Intl.NumberFormat('pt-BR')

/** 96500 becomes "96.500 milhas". */
export function formatMiles(miles: number): string {
  return `${milesFormat.format(miles)} ${miles === 1 ? 'milha' : 'milhas'}`
}

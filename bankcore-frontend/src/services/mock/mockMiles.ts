import type { MilesEntry, MilesSummary } from '@/features/travel/types'

/** Pacote.java */
const packages: { codigo: string; milhas: number; destino: string }[] = [
  { codigo: 'paris', milhas: 78_000, destino: 'Paris, França' },
  { codigo: 'santorini', milhas: 92_000, destino: 'Santorini, Grécia' },
  { codigo: 'nova-york', milhas: 64_000, destino: 'Nova York, Estados Unidos' },
  { codigo: 'maldivas', milhas: 145_000, destino: 'Maldivas, Oceano Índico' },
  { codigo: 'roma', milhas: 70_000, destino: 'Roma, Itália' },
  { codigo: 'dubai', milhas: 110_000, destino: 'Dubai, Emirados Árabes Unidos' },
  { codigo: 'toquio', milhas: 128_000, destino: 'Tóquio, Japão' },
  { codigo: 'londres', milhas: 72_000, destino: 'Londres, Inglaterra' },
]

export const packagePrices = packages.map(({ codigo, milhas }) => ({ codigo, milhas }))

export function findPackage(codigo: unknown) {
  return packages.find((item) => item.codigo === codigo)
}

/** MilhasService.BONUS_DE_BOAS_VINDAS */
export const WELCOME_BONUS = 75_000

/** Ten miles for each real. Fractions are dropped. */
export function milesFor(cents: number): number {
  return Math.floor(cents / 10)
}

const DAY = 24 * 60 * 60 * 1000

type NewEntry = Pick<MilesEntry, 'tipo' | 'descricao' | 'milhas'> & { pacote?: string }

/** Miles of one account. Newest first. */
export class MockMiles {
  readonly entries: MilesEntry[] = []

  get balance(): number {
    return totalOf(this.entries, false) - totalOf(this.entries, true)
  }

  add({ pacote, ...entry }: NewEntry, date = new Date()): MilesEntry {
    const added: MilesEntry = {
      ...entry,
      id: crypto.randomUUID(),
      data: date.toISOString(),
      pacote: pacote ?? null,
      codigo: pacote ? `DEMO-${crypto.randomUUID().slice(0, 6).toUpperCase()}` : null,
    }
    this.entries.unshift(added)
    return added
  }

  summary(days: number): MilesSummary {
    const since = Date.now() - days * DAY
    const recent = this.entries.filter(({ data }) => Date.parse(data) >= since)
    return {
      saldo: this.balance,
      acumuladas: totalOf(recent, false),
      utilizadas: totalOf(recent, true),
    }
  }

  get rewards(): MilesEntry[] {
    return this.entries.filter(({ tipo }) => tipo === 'RESGATE')
  }
}

function totalOf(entries: MilesEntry[], spent: boolean): number {
  return entries
    .filter(({ tipo }) => (tipo === 'RESGATE') === spent)
    .reduce((total, { milhas }) => total + milhas, 0)
}

/** Days ago, description and miles, oldest first. Only the demonstration has a past. */
const pastYear: [number, string, number][] = [
  [345, 'Bônus de boas-vindas', 30_000],
  [315, 'Bônus mensal', 9_200],
  [284, 'Bônus mensal', 10_400],
  [262, 'Promoção de milhas em dobro', 15_000],
  [254, 'Bônus mensal', 8_700],
  [223, 'Bônus mensal', 11_300],
  [193, 'Bônus mensal', 9_800],
  [162, 'Bônus mensal', 12_100],
  [140, 'Bônus de aniversário', 10_000],
  [131, 'Bônus mensal', 8_600],
  [101, 'Bônus mensal', 12_900],
  [78, 'Bônus mensal', 10_500],
]

/** A year of history that reaches some packages, but not all of them. */
export function addPastYear(miles: MockMiles) {
  const daysAgo = (days: number) => new Date(Date.now() - days * DAY)
  for (const [days, descricao, milhas] of pastYear) {
    miles.add({ tipo: 'BONUS', descricao, milhas }, daysAgo(days))
  }
  miles.add(
    { tipo: 'RESGATE', descricao: 'Resgate: Roma, Itália', milhas: 70_000, pacote: 'roma' },
    daysAgo(62),
  )
  miles.add({ tipo: 'BONUS', descricao: 'Bônus mensal', milhas: 9_400 }, daysAgo(48))
  miles.add({ tipo: 'BONUS', descricao: 'Bônus mensal', milhas: 8_600 }, daysAgo(18))
}

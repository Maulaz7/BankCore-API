import type { PricePoint, Quotes, Stock, StockPeriod } from '@/features/stocks/types'
import { centsToDecimal } from '@/utils/money'

type Company = { nome: string; setor: string; base: number; volatility: number }

/** Same made-up companies as Acao.java. Prices are also simulated, but not the same. */
const companies: Record<string, Company> = {
  CDRO: { nome: 'Cedro Construções', setor: 'Construção', base: 18.4, volatility: 1.1 },
  FARL: { nome: 'Farol Seguros', setor: 'Seguros', base: 33.75, volatility: 0.7 },
  GRNL: { nome: 'Grão Nobre Alimentos', setor: 'Alimentos', base: 27.1, volatility: 0.8 },
  JTBA: { nome: 'Jatobá Saúde', setor: 'Saúde', base: 46.3, volatility: 0.9 },
  NUVM: { nome: 'Nuvem Alta Tecnologia', setor: 'Tecnologia', base: 92.6, volatility: 1.6 },
  ONDM: { nome: 'Ondamar Telecom', setor: 'Telecomunicações', base: 14.85, volatility: 0.9 },
  PTMR: { nome: 'Porto Maré Logística', setor: 'Logística', base: 21.55, volatility: 1 },
  SRBL: { nome: 'Serra Bela Mineração', setor: 'Mineração', base: 61.2, volatility: 1.4 },
  TRLH: { nome: 'Trilha Varejo', setor: 'Varejo', base: 9.7, volatility: 1.5 },
  VLUZ: { nome: 'Vale da Luz Energia', setor: 'Energia', base: 38.9, volatility: 0.7 },
}

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
/** São Paulo is three hours behind UTC all year. */
const OFFSET = 3 * 60 * MINUTE

const periodDays: Record<Exclude<StockPeriod, 'DIA'>, number> = { SEMANA: 7, MES: 30, ANO: 365 }

export function isStock(codigo: string): boolean {
  return Object.hasOwn(companies, codigo)
}

export function quote(favorites: ReadonlySet<string>): Quotes {
  const now = currentMinute()
  const acoes = Object.entries(companies).map(([codigo, { nome, setor }]): Stock => {
    const cents = priceAt(codigo, now)
    const opening = priceAt(codigo, startOfDay(now))
    return {
      codigo,
      nome,
      setor,
      preco: centsToDecimal(cents),
      variacao: (((cents - opening) / opening) * 100).toFixed(2),
      favorita: favorites.has(codigo),
    }
  })
  return { atualizadoEm: new Date(now).toISOString(), acoes }
}

export function history(codigo: string, period: StockPeriod = 'DIA'): { pontos: PricePoint[] } {
  const end = currentMinute()
  const start = period === 'DIA' ? startOfDay(end) : end - periodDays[period] * DAY
  const pontos = Array.from({ length: 61 }, (_, i) => {
    const time = start + ((end - start) * i) / 60
    return {
      data: new Date(time).toISOString(),
      preco: centsToDecimal(priceAt(codigo, time)),
    }
  })
  return { pontos }
}

function currentMinute(): number {
  return Math.floor(Date.now() / MINUTE) * MINUTE
}

function startOfDay(time: number): number {
  return Math.floor((time - OFFSET) / DAY) * DAY + OFFSET
}

/** Same idea as Simulador.java: smooth waves, from a quarter of an hour to a year long. */
function priceAt(codigo: string, time: number): number {
  const { base, volatility } = companies[codigo]
  const seed = [...codigo].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7)
  const sum = [0.0104, 0.083, 1, 5, 20, 90, 360].reduce(
    (total, days, i) => total + Math.sqrt(days) * wave(seed + i, time / DAY / days),
    0,
  )
  return Math.round(base * Math.exp(sum * 0.012 * volatility) * 100)
}

function wave(seed: number, position: number): number {
  const start = Math.floor(position)
  const weight = (1 - Math.cos(Math.PI * (position - start))) / 2
  return random(seed, start) * (1 - weight) + random(seed, start + 1) * weight
}

/** From -1 to 1, always the same for the same input. */
function random(seed: number, index: number): number {
  let z = Math.imul(seed, 0x9e3779b1) ^ Math.imul(index, 0x85ebca77)
  z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d)
  z = Math.imul(z ^ (z >>> 12), 0x297a2d39)
  z ^= z >>> 15
  return ((z >>> 0) / 2 ** 32) * 2 - 1
}

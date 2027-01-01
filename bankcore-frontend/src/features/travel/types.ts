export type TravelPackage = {
  /** Code in the API. Also used in the URL and in the file names of the photos. */
  slug: string
  city: string
  country: string
  airline: string
  nights: number
  hotelStars: 4 | 5
  /** One sentence, for the catalog. */
  summary: string
  description: string
  highlights: string[]
  photo: PhotoCredit
}

export type PhotoCredit = {
  alt: string
  author: string
  license: string
  licenseUrl: string
  source: string
}

/** Miles needed for each package, by slug. */
export type PackagePrices = Record<string, number>

export type MilesEntry = {
  id: string
  tipo: 'BONUS' | 'COMPRA' | 'RESGATE'
  descricao: string
  /** Always positive: the type tells whether they were earned or spent. */
  milhas: number
  /** ISO 8601. */
  data: string
  /** Slug of the package. Only redemptions have it, as `codigo`. */
  pacote: string | null
  /** Made-up voucher. */
  codigo: string | null
}

export type MilesSummary = {
  saldo: number
  /** In the requested period, as `utilizadas`. */
  acumuladas: number
  utilizadas: number
}

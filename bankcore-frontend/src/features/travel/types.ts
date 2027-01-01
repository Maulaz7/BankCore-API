export type TravelPackage = {
  /** Used in the URL and in the file names of the photos. */
  slug: string
  city: string
  country: string
  miles: number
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

export type MilesEntry = {
  id: string
  description: string
  /** Always positive. */
  miles: number
  /** ISO 8601. */
  date: string
  /** Present when the miles were spent. Without it, they were earned. */
  reward?: { slug: string; code: string }
}

export type Reward = MilesEntry & Required<Pick<MilesEntry, 'reward'>>

export type MilesSummary = {
  balance: number
  /** In the requested period, as `redeemed`. */
  earned: number
  redeemed: number
}

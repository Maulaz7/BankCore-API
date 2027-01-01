import { Moon, Plane, Star } from 'lucide-react'
import styles from './PackageFacts.module.css'
import type { TravelPackage } from './types'

/** Airline, nights and hotel. */
export function PackageFacts({ travelPackage }: { travelPackage: TravelPackage }) {
  const { airline, nights, hotelStars } = travelPackage
  const facts = [
    { icon: Plane, name: 'Companhia aérea fictícia', value: airline },
    { icon: Moon, name: 'Duração', value: `${nights} noites` },
    { icon: Star, name: 'Hotel', value: `Hotel ${hotelStars} estrelas` },
  ]

  return (
    <dl className={styles.facts}>
      {facts.map(({ icon: Icon, name, value }) => (
        <div key={name} className={styles.fact}>
          <dt>
            <Icon size={16} aria-hidden="true" />
            <span className="visually-hidden">{name}</span>
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

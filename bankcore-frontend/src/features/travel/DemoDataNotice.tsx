import { Info } from 'lucide-react'
import styles from './DemoDataNotice.module.css'

/** Goes wherever a package is offered: nothing here can be booked. */
export function DemoDataNotice() {
  return (
    <p className={styles.notice}>
      <Info size={18} aria-hidden="true" className={styles.icon} />
      <span>
        <strong>Dados demonstrativos.</strong> Pacotes, companhias aéreas, preços e disponibilidade
        são fictícios. Nenhuma reserva é feita.
      </span>
    </p>
  )
}

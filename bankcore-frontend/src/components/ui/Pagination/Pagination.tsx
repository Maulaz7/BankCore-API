import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import styles from './Pagination.module.css'

type PaginationProps = {
  /** One-based. */
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Paginação" className={styles.pagination}>
      <IconButton
        icon={ChevronLeft}
        label="Página anterior"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      />
      <span aria-live="polite">
        Página {page} de {totalPages}
      </span>
      <IconButton
        icon={ChevronRight}
        label="Próxima página"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      />
    </nav>
  )
}

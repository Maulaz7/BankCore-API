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

  const isFirst = page <= 1
  const isLast = page >= totalPages

  // aria-disabled instead of disabled: reaching the last page must not drop keyboard focus
  return (
    <nav aria-label="Paginação" className={styles.pagination}>
      <IconButton
        icon={ChevronLeft}
        label="Página anterior"
        aria-disabled={isFirst || undefined}
        onClick={() => !isFirst && onPageChange(page - 1)}
      />
      <span aria-live="polite">
        Página {page} de {totalPages}
      </span>
      <IconButton
        icon={ChevronRight}
        label="Próxima página"
        aria-disabled={isLast || undefined}
        onClick={() => !isLast && onPageChange(page + 1)}
      />
    </nav>
  )
}

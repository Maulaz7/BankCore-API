import { Menu } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Brand } from './Brand'
import styles from './Header.module.css'

type HeaderProps = {
  onOpenMenu: () => void
}

/** Mobile top bar. Wider screens already show the brand and navigation in the Sidebar. */
export function Header({ onOpenMenu }: HeaderProps) {
  return (
    <header className={styles.header}>
      <IconButton icon={Menu} label="Abrir menu" aria-haspopup="dialog" onClick={onOpenMenu} />
      <Brand />
    </header>
  )
}

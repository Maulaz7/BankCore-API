import { useRef } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { useFocusOnNavigation } from '@/hooks/useFocusOnNavigation'
import { Header } from './Header'
import { MobileMenu } from './MobileMenu'
import { Sidebar } from './Sidebar'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const menuRef = useRef<HTMLDialogElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  useFocusOnNavigation(mainRef)

  return (
    <div className={styles.layout}>
      <a href="#conteudo" className={styles.skipLink}>
        Pular para o conteúdo
      </a>
      <Sidebar />
      <MobileMenu ref={menuRef} />
      <div className={styles.body}>
        <Header onOpenMenu={() => menuRef.current?.showModal()} />
        <main ref={mainRef} id="conteudo" tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}

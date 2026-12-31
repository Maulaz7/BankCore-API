import { useRef, type ReactNode } from 'react'
import { Brand } from '@/components/layout/Brand'
import { useFocusOnNavigation } from '@/hooks/useFocusOnNavigation'
import styles from './AuthPage.module.css'

type AuthPageProps = {
  /** Browser tab title. */
  title: string
  heading: string
  children: ReactNode
}

/** Centered panel for the screens shown before signing in. */
export function AuthPage({ title, heading, children }: AuthPageProps) {
  const pageRef = useRef<HTMLElement>(null)
  useFocusOnNavigation(pageRef)

  return (
    <main ref={pageRef} className={styles.page}>
      <title>{`${title} | BankCore`}</title>
      <div className={styles.panel}>
        <Brand />
        <h1 tabIndex={-1} className={styles.title}>
          {heading}
        </h1>
        {children}
      </div>
    </main>
  )
}

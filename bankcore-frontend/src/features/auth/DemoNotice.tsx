import styles from './AuthPage.module.css'

/** Shown only in the public demonstration. */
export function DemoNotice() {
  return (
    <aside aria-label="Sobre esta demonstração" className={styles.demo}>
      <p>
        <strong>Demonstração com dinheiro fictício.</strong> Entre com a conta <strong>1001</strong>{' '}
        e a senha <strong>123456</strong>, ou abra uma conta. Para transferir, use a conta{' '}
        <strong>1002</strong>.
      </p>
      <p>Tudo fica no seu navegador e recomeça quando a página é recarregada. As milhas recomeçam ao fechar a aba.</p>
    </aside>
  )
}

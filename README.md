# BankCore

[![Testes](https://github.com/Maulaz7/BankCore-API/actions/workflows/testes.yml/badge.svg)](https://github.com/Maulaz7/BankCore-API/actions/workflows/testes.yml)

Banco digital completo, com API em Java e Spring Boot e aplicação web em React. O cliente abre uma conta, deposita, saca, transfere, consulta o extrato, usa um cartão de crédito, acompanha ações da bolsa e troca milhas por viagens.

**[Abrir a demonstração](https://maulaz7.github.io/BankCore-API/)**: entre com a conta `1001` e a senha `123456`. Ela roda só no navegador, com dados simulados; a API em Java está neste repositório.

> Projeto de portfólio. As contas, o dinheiro, o cartão, as empresas da bolsa, suas cotações, as milhas e os pacotes de viagem são fictícios.

![Dashboard com o saldo, o gráfico de entradas e saídas, a bolsa, o cartão de crédito e as últimas movimentações](docs/imagens/dashboard.png)

## O que há de interessante no código

**O saldo continua certo sob concorrência.** Cada operação bloqueia as contas envolvidas, sempre na mesma ordem. Vinte saques simultâneos não passam do saldo, vinte compras não passam do limite do cartão, vinte resgates não gastam milhas que não existem, e transferências cruzadas não travam uma à outra.
[Serviço](src/main/java/br/com/bankcore/conta/ContaService.java) · [Teste](src/test/java/br/com/bankcore/conta/ContaServiceConcorrenciaTest.java) · [Teste do cartão](src/test/java/br/com/bankcore/cartao/CartaoTest.java) · [Teste das milhas](src/test/java/br/com/bankcore/milhas/MilhasTest.java)

**Reenviar não duplica a operação.** Se a conexão cai no meio de uma transferência e o cliente tenta de novo, o frontend envia a mesma chave de idempotência, e a API devolve o resultado da primeira vez.
[Frontend](bankcore-frontend/src/hooks/useOperation.ts) · [Teste da API](src/test/java/br/com/bankcore/ApiTest.java)

**Dinheiro nunca passa por ponto flutuante.** A API usa `BigDecimal`, os valores trafegam como texto e o frontend calcula em centavos inteiros.
[API](src/main/java/br/com/bankcore/conta/Dinheiro.java) · [Frontend](bankcore-frontend/src/utils/money.ts)

**A segurança vai além da senha com hash.** A sessão fica em um cookie que o JavaScript não lê, com proteção contra CSRF. As tentativas de login são limitadas por conta e por IP, e trocar a senha encerra as outras sessões.
[Sessão](src/main/java/br/com/bankcore/sessao/SessaoController.java) · [Testes](src/test/java/br/com/bankcore/CadastroESenhaTest.java)

**A interface funciona pelo teclado.** O foco acompanha a navegação, os erros levam ao campo certo e nenhuma tela tem violações das regras WCAG verificadas pelo axe-core, no Edge, no Firefox e no WebKit.
[Foco na navegação](bankcore-frontend/src/hooks/useFocusOnNavigation.ts)

**Os gráficos são SVG próprio, sem biblioteca.** Dá para lê-los com o mouse, o toque, o teclado ou um leitor de tela. Os preços da bolsa se atualizam sozinhos, mas param quando ninguém usa a página, para a sessão poder expirar.
[Gráfico de preços](bankcore-frontend/src/features/stocks/PriceChart.tsx) · [Atualização](bankcore-frontend/src/hooks/useAutoRefresh.ts)

**Os testes usam o banco da produção.** A API é testada em um PostgreSQL real, que o Maven baixa e inicia sozinho. São 105 testes no backend e 124 no frontend, executados a cada envio.
[Configuração](src/test/java/br/com/bankcore/PostgresDeTeste.java)

## Telas

| Cartão de crédito | Bolsa de valores |
| --- | --- |
| ![Página do cartão com o limite, a fatura atual e as compras](docs/imagens/cartao.png) | ![Página da bolsa com o gráfico de uma ação e a lista de cotações](docs/imagens/bolsa.png) |

| BankCore Travel | Resgate de milhas |
| --- | --- |
| ![Página do programa de milhas com o saldo, o movimento do período e os destinos](docs/imagens/viagens.png) | ![Confirmação do resgate com o custo em milhas e o saldo antes e depois](docs/imagens/resgate.png) |

| Transferência com confirmação | Extrato com filtro e paginação |
| --- | --- |
| ![Confirmação de transferência com valor, destinatário e conta de origem](docs/imagens/transferencia.png) | ![Extrato com a lista de movimentações e o filtro por tipo](docs/imagens/extrato.png) |

No celular:

<p>
  <img src="docs/imagens/celular-dashboard.png" width="240" alt="Dashboard no celular">
  <img src="docs/imagens/celular-menu.png" width="240" alt="Menu de navegação no celular">
  <img src="docs/imagens/celular-abrir-conta.png" width="240" alt="Formulário de abertura de conta no celular">
</p>

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Flyway |
| Banco de dados | PostgreSQL 18; H2 no desenvolvimento |
| Frontend | React 19, TypeScript, Vite, React Router, Axios, CSS Modules |
| Testes | JUnit, AssertJ, MockMvc, Vitest, Testing Library, GitHub Actions |

## Como rodar

### Só a interface, com dados simulados

O caminho mais rápido. Requer apenas o Node.js 26 (ou 24.15+ ou 22.22.2+).

```bash
cd bankcore-frontend
npm install
npm run dev
```

### Aplicação completa

Requer também o Java 21 ou superior. Não é preciso instalar banco de dados nem Maven.

```bash
# Terminal 1, na raiz: API em http://localhost:8080
./mvnw spring-boot:run

# Terminal 2: interface ligada à API
cd bankcore-frontend
npm install
npm run dev:api
```

No PowerShell, use `.\mvnw` no lugar de `./mvnw`.

Nos dois casos, abra http://localhost:5173. Abra uma conta nova ou entre com a conta `1001` ou `1002`, senha `123456`.

### Testes

```bash
./mvnw verify                        # backend

cd bankcore-frontend && npm test     # frontend
```

## Arquitetura

```mermaid
flowchart LR
    web["Aplicação web<br/>React"] -- "JSON, cookie de sessão" --> controllers
    subgraph api["API Spring Boot"]
        controllers["Controllers<br/>validação e limites"] --> service["Serviço<br/>transações e bloqueios"]
        service --> dominio["Domínio<br/>regras da conta"]
    end
    service --> banco[("PostgreSQL")]
```

```text
├── src/main/java/br/com/bankcore/
│   ├── conta/     # contas, movimentações, transferências e cadastro
│   ├── cartao/    # cartão de crédito e fatura
│   ├── bolsa/     # cotações simuladas e favoritas
│   ├── milhas/    # BankCore Travel: milhas, preços e resgates
│   ├── sessao/    # login, troca de senha e saída
│   ├── limite/    # limite de tentativas
│   ├── erro/      # erros previstos pelo contrato da API
│   └── config/    # segurança e contas de desenvolvimento
├── src/main/resources/db/migration/   # esquema do banco
└── bankcore-frontend/                 # aplicação web
```

## Limites conhecidos

Por ser uma demonstração, o cliente deposita qualquer valor na própria conta, não há verificação de identidade e não é possível recuperar uma senha esquecida. A fatura do cartão não tem vencimento nem juros, e a bolsa é só para acompanhar: não há compra nem venda. O resgate de milhas não faz nenhuma reserva.

## Mais detalhes

- [README do frontend](bankcore-frontend/README.md): comandos e organização da interface.
- [Contexto do projeto](bankcore-frontend/PROJECT_CONTEXT.md): contrato da API, decisões técnicas e problemas resolvidos.

## Licença

Distribuído sob a [licença MIT](LICENSE). As fotos dos destinos vêm do Wikimedia Commons e seguem as próprias licenças, listadas nos [créditos](bankcore-frontend/src/features/travel/CREDITOS.md).

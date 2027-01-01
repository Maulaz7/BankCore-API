# BankCore: frontend

Aplicação web do BankCore. O cliente abre uma conta, entra com o número dela e a senha, vê o saldo, deposita, saca, transfere, consulta o extrato, usa um cartão de crédito simulado, acompanha ações fictícias da bolsa, troca milhas demonstrativas por viagens e troca a senha.

Feita com React, TypeScript e Vite. Consome a API em Spring Boot que fica na raiz deste repositório, mas também roda sozinha, com dados simulados.

## Como rodar

Requisito: Node.js 22.22.2 ou superior na linha 22, 24.15 ou superior na linha 24, ou 26 em diante.

```bash
cd bankcore-frontend
npm install
npm run dev
```

Abra http://localhost:5173 e entre com uma das contas de teste:

| Conta | Titular | Senha |
| --- | --- | --- |
| `1001` | Sophia | `123456` |
| `1002` | Guilherme | `123456` |

Nesse modo não é preciso ter a API. Ao recarregar a página, a sessão continua, mas saldos, movimentações e senhas voltam ao início, e as contas abertas ali desaparecem.

### Com a API real

Requisito adicional: Java 21 ou superior.

1. Na raiz do repositório, inicie a API, que usa a porta 8080:

   ```bash
   ./mvnw spring-boot:run
   ```

   No PowerShell, use `.\mvnw spring-boot:run`.

2. Em outro terminal, inicie o frontend. Se o `npm run dev` estiver aberto, encerre-o antes.

   ```bash
   cd bankcore-frontend
   npm run dev:api
   ```

As contas de teste são as mesmas. Os dados ficam gravados na pasta `data/`, na raiz do repositório. Para recomeçar do zero, pare a API e apague essa pasta.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Desenvolvimento com dados simulados |
| `npm run dev:api` | Desenvolvimento com a API real |
| `npm test` | Executa os testes uma vez |
| `npm run test:watch` | Executa os testes a cada alteração |
| `npm run lint` | Verifica o código com o oxlint |
| `npm run build` | Checa os tipos e gera a versão de produção em `dist/` |
| `npm run build:demo` | Gera a demonstração pública, com dados simulados e sem API |
| `npm run preview` | Abre a versão de produção em http://localhost:4173; precisa da API rodando |

## Organização do código

```text
src/
├── app/          # rotas, página de erro e 404
├── features/     # uma pasta por funcionalidade: auth, accounts, cards, dashboard, stocks, transactions, transfers, travel
├── components/   # ui/ (botões, campos, modal...) e layout/ (sidebar, header...)
├── services/     # cliente HTTP, erros e dados simulados (mock/)
├── hooks/        # consultas, operações, foco e preferências
├── utils/        # dinheiro, datas, milhas e classes CSS
├── styles/       # cores, espaçamentos e estilos globais
├── config/       # caminhos das rotas
└── test/         # apoio aos testes
```

O fluxo dos dados é página → hook → service → Axios. A exceção é `features/travel`: a API não tem milhas, então o service usa o `sessionStorage`.

## Ao alterar o código

- **Dinheiro:** valores são textos decimais (`"1500.00"`) e as contas são feitas em centavos inteiros, com `src/utils/money.ts`. Não use `number` com casas decimais.
- **Operações:** depósito, saque e transferência passam pelo `useOperation`, que evita envios duplicados.
- **Cores e espaçamentos:** use as variáveis de `src/styles/tokens.css`.
- **Páginas novas:** use o `PageHeader`, que define o título da aba e recebe o foco do teclado ao navegar.
- **Contrato da API:** se ele mudar, atualize também os services, os tipos e os dados simulados em `src/services/mock/`.

O contrato da API, as decisões técnicas e as próximas tarefas estão em [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

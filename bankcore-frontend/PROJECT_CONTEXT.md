# BankCore: contexto do projeto

Referência para retomar o desenvolvimento em outra sessão. Atualizado em **01/01/2027**.

**Situação:** etapas 0 a 17 concluídas; falta conferir com um leitor de tela real. O código está na branch `master` de [Maulaz7/BankCore-API](https://github.com/Maulaz7/BankCore-API), repositório público, e a demonstração em https://maulaz7.github.io/BankCore-API/.

Caminhos começando com `src/` são relativos a `bankcore-frontend/`. Os do backend estão indicados como "raiz do repositório".

## 1. Objetivo

Construir uma aplicação bancária profissional, com código limpo, organizado, reutilizável e de fácil manutenção, para servir de **portfólio**. O dinheiro é fictício. Este repositório reúne:

- **Backend** (raiz do repositório): API REST em Java.
- **Frontend** (`bankcore-frontend/`): aplicação React separada, que consome a API.

O que o usuário já consegue fazer: abrir uma conta, entrar com número da conta e senha, ver o saldo e o resumo de 12 meses, depositar, sacar, transferir, consultar o extrato, pedir e usar um cartão de crédito simulado, acompanhar ações fictícias da bolsa, acumular milhas com o cartão e trocá-las por pacotes de viagem fictícios, trocar a senha e sair.

### Como rodar

| Objetivo | Comando | Onde |
| --- | --- | --- |
| Frontend com dados simulados | `npm run dev` | `bankcore-frontend/` |
| API com banco H2 local | `.\mvnw spring-boot:run` | raiz do repositório |
| Frontend com a API real | `npm run dev:api` | `bankcore-frontend/` |
| Testes, lint e build do frontend | `npm test`, `npm run lint`, `npm run build` | `bankcore-frontend/` |
| Testes do backend | `.\mvnw clean verify` | raiz do repositório |

- Contas de desenvolvimento: `1001` e `1002`, senha `123456` (nos mocks e na API).
- Só é possível manter um servidor Vite por vez neste projeto. Encerre o `dev` antes de abrir o `dev:api`.
- O backend usa Java 21. No IntelliJ, recarregue o Maven e ative o perfil `dev` na configuração do `Main`.

## 2. Identidade visual

Digital Bank / Institutional Banking: dark mode, azul-marinho predominante, sidebar solta e fixa na tela, cards azul-escuros, cantos arredondados e detalhes em azul-claro. O layout segue uma imagem de referência do usuário, mantendo estas cores. Aparência moderna, minimalista, profissional e responsiva.

| Papel | Cor | Token |
| --- | --- | --- |
| Background | `#101B2D` | `--color-bg` |
| Surface | `#1B2B42` | `--color-surface` |
| Accent | `#4B91E2` | `--color-accent` |
| Text | `#F5F7FA` | `--color-text` |
| Secondary Text | `#9AABC3` | `--color-text-secondary` |

Os demais tokens (bordas, status, tipografia, espaçamento, raios) derivam dessa paleta e ficam em `src/styles/tokens.css`. Componentes usam tokens, nunca cores fixas.

- **Contraste:** texto claro sobre o Accent não passa em AA (3,03:1). Botões preenchidos usam texto azul-marinho, `--color-on-accent` (5,30:1).
- **Item ativo do menu:** preenchido com o Accent e texto `--color-on-accent`.
- **Gráfico:** entradas em `--color-accent`, saídas em `--color-text`.
- **Sidebar:** completa a partir de 1024 px; só ícones entre 640 e 1023 px; até 639 px dá lugar ao Header com menu móvel.

## 3. Tecnologias

**Frontend:** React 19.3, TypeScript 7.1 (strict), Vite 8.4, React Router 8.5, Axios 1.23, Lucide React 1.98, CSS Modules. Testes com Vitest 5.1, Testing Library e jsdom; lint com oxlint.

**Backend:** Java 21, Spring Boot 4.2.1 (Web MVC, Data JPA, Security, Flyway), PostgreSQL 18 em produção e nos testes, H2 no desenvolvimento, Maven Wrapper.

## 4. Estrutura de pastas

### Frontend

```text
bankcore-frontend/
├── .env.development      # npm run dev: mocks ligados
├── .env.api              # npm run dev:api: API real
├── vite.config.ts        # alias, proxy /api → localhost:8080, testes
└── src/
    ├── main.tsx
    ├── app/              # App, rotas, páginas de erro e 404
    ├── components/
    │   ├── ui/           # Button, Card, Input, Modal, Toast, Pagination...
    │   └── layout/       # AppLayout, Sidebar, Header, MobileMenu, PageHeader...
    ├── features/
    │   ├── auth/         # login, abertura de conta, senha, sessão, proteção de rotas
    │   ├── accounts/     # conta e saldo
    │   ├── cards/        # cartão, fatura, compra simulada e pagamento
    │   ├── dashboard/    # página inicial, totais do mês e gráfico
    │   ├── stocks/       # bolsa: cotações, gráfico e favoritas
    │   ├── transactions/ # extrato, depósito e saque
    │   ├── transfers/    # transferência com confirmação
    │   └── travel/       # BankCore Travel: milhas, destinos e resgates
    ├── services/         # Axios, erros, idempotência e mock/
    ├── hooks/            # useQuery, useOperation, useStoredFlag
    ├── utils/            # dinheiro, datas, classes CSS
    ├── config/paths.ts   # rotas
    ├── styles/           # tokens.css, global.css
    └── test/             # setup e renderPage
```

Rotas: `/entrar`, `/abrir-conta`, `/` (dashboard), `/transferencias`, `/cartao`, `/bolsa`, `/extrato`, `/viagens`, `/viagens/:slug`, `/recompensas`, `/alterar-senha`.

### Backend (raiz do repositório)

```text
src/main/java/br/com/bankcore/
├── Main.java    # inicia o Spring Boot
├── conta/       # entidades, repositórios, serviço, controllers, regras de nome e senha
├── cartao/      # cartão, fatura e lançamentos
├── bolsa/       # ações fictícias, simulador de preços e favoritas
├── milhas/      # BankCore Travel: milhas, preços dos pacotes e resgates
├── sessao/      # entrar, consultar, trocar a senha e sair
├── limite/      # limite de tentativas
├── erro/        # códigos e tratamento de erros
└── config/      # segurança e contas de desenvolvimento
src/main/resources/
├── application.yml       # base; exige as variáveis do banco
├── application-dev.yml   # H2 em ./data, só para desenvolvimento
└── db/migration/         # esquema do banco (Flyway)
```

### Contrato da API

| Método e rota | Uso |
| --- | --- |
| `GET`, `POST`, `DELETE /api/sessao` | consultar, entrar, sair |
| `PUT /api/sessao/senha` | `{senhaAtual, novaSenha}`; encerra as outras sessões |
| `POST /api/contas` | abrir conta, sem sessão: `{titular, senha}`; devolve o número |
| `GET /api/contas/{numero}` | conta e saldo |
| `GET /api/contas/{numero}/titular` | nome do destinatário |
| `GET /api/contas/{numero}/movimentacoes?pagina&tamanho&tipo` | extrato: `{itens, pagina, tamanho, total}`, página a partir de 0 |
| `GET /api/contas/{numero}/resumo` | últimos 12 meses, do mais antigo ao atual: `{meses: [{mes: "2026-12", entradas, saidas}]}` |
| `POST /api/contas/{numero}/depositos` | `{valor}` |
| `POST /api/contas/{numero}/saques` | `{valor}` |
| `POST /api/transferencias` | `{contaOrigem, contaDestino, valor}` |
| `GET`, `POST /api/contas/{numero}/cartao` | consultar (204 se não houver) e pedir; pedir de novo devolve o mesmo |
| `GET /api/contas/{numero}/cartao/numero` | número completo |
| `PUT /api/contas/{numero}/cartao/bloqueio` | `{bloqueado}` |
| `GET /api/contas/{numero}/cartao/lancamentos?pagina&tamanho` | compras e pagamentos |
| `POST /api/contas/{numero}/cartao/compras` | `{estabelecimento, valor}`; a resposta traz as `milhas` ganhas |
| `POST /api/contas/{numero}/cartao/pagamentos` | `{valor}`; sai do saldo e aparece no extrato |
| `GET /api/bolsa/acoes` | `{atualizadoEm, acoes: [{codigo, nome, setor, preco, variacao, favorita}]}` |
| `GET /api/bolsa/acoes/{codigo}/historico?periodo` | 61 pontos; `DIA`, `SEMANA`, `MES` ou `ANO` |
| `PUT`, `DELETE /api/bolsa/favoritas/{codigo}` | favoritas da conta conectada |
| `GET /api/viagens` | `[{codigo, milhas}]`, o preço de cada pacote |
| `GET /api/contas/{numero}/milhas?dias` | `{saldo, acumuladas, utilizadas}`; de 1 a 365 dias, 30 se omitido |
| `GET /api/contas/{numero}/milhas/movimentacoes?pagina&tamanho` | histórico de milhas |
| `GET /api/contas/{numero}/milhas/resgates?pagina&tamanho` | só os resgates |
| `POST /api/contas/{numero}/milhas/resgates` | `{pacote}`; gasta só milhas |

Depósito, saque, transferência, compra, pagamento e resgate levam o cabeçalho `Idempotency-Key`. Erros seguem `{codigo, mensagem}`; os códigos estão em `erro/CodigoErro.java`.

**Ao mudar o contrato, atualize a API, os services e tipos do frontend e os mocks em `src/services/mock/`.**

## 5. Etapas concluídas

| Etapa | Entrega |
| --- | --- |
| 0. Preparação | limpeza do template, alias `@/`, estrutura de pastas |
| 1. Design system | tokens e componentes de `components/ui` |
| 2. Layout e rotas | sidebar, menu móvel, rotas, páginas de erro e 404 |
| 3. Dados | Axios, tratamento de erros, mocks, `useQuery`, testes |
| 4. Dashboard | saldo com opção de ocultar, ações e últimas movimentações |
| 5. Operações | depósito, saque, transferência e extrato com filtro e paginação |
| 6. Autenticação | login, rotas protegidas, expiração e saída |
| 7. Integração | API em Spring Boot e frontend funcionando com ela |
| 8.1 Acessibilidade | auditoria WCAG 2.2 AA com axe-core e teclado; foco corrigido na navegação, nas operações e na paginação |
| 8.2 Desempenho | bundle e carregamento medidos; bibliotecas em arquivo próprio |
| 8.3 README | guia do frontend, com os passos testados em um clone limpo |
| 8.4 Revisão final | limite da senha corrigido, novos testes, Firefox e WebKit conferidos |
| Limite de login por IP | falhas de um mesmo endereço contam juntas, qualquer que seja a conta |
| 9. PostgreSQL | driver e migrações; testes de integração em um PostgreSQL real |
| 10. Cadastro e senha | abertura de conta com número sorteado; troca de senha que encerra as outras sessões |
| 11. Apresentação | `README.md` na raiz, com capturas em `docs/imagens/`; refaça-as se o visual mudar |
| 12. Demonstração | interface com dados simulados no GitHub Pages, publicada a cada envio para `master` depois que os testes passam |
| 13. Novo layout | sidebar solta, titular no topo, totais do mês com variação, gráfico de 12 meses e consulta `resumo` na API |
| 14. Cartão de crédito | cartão, limite, fatura, bloqueio, compra simulada e pagamento com o saldo, na API e nas telas |
| 15. Bolsa de valores | cotações simuladas, gráfico por período, favoritas e resumo no dashboard; `README.md` e capturas atualizados |
| 16. BankCore Travel | seção Experiências na sidebar, saldo e histórico de milhas, 8 destinos, resgate com confirmação e Minhas Recompensas; backend sem mudanças |
| 17. Milhas na API | pacote `milhas`, acúmulo com o cartão, bônus de boas-vindas, preços e resgates na API; o frontend deixou de guardar milhas |

**Última verificação (01/01/2027):**

- Frontend: 124 de 124 testes, lint e checagem de tipos sem erros.
- Backend: 105 de 105 testes no Java 21: 76 no PostgreSQL 18.7, incluindo operações simultâneas, 3 no H2 e 26 sem banco.
- Etapas 13 a 17: Edge, Firefox e WebKit, de 320 a 1600 px com os mocks (nenhuma violação no axe-core) e em 1366 px com a API real no H2.
- Modo de produção com PostgreSQL local e usuário sem privilégios: migração, operações, reinício após encerramento forçado e recuperação depois de queda do banco.
- `npm audit`: nenhuma vulnerabilidade conhecida.
- GitHub Actions (Linux): testes do backend e do frontend, lint e build passaram. Rodam a cada envio para `master` e em pull requests (`.github/workflows/testes.yml`).
- Ponta a ponta no Edge, no Firefox e no WebKit (motor do Safari), com a versão de produção (`npm run preview`) e a API real: login, depósito, saque, transferência, extrato e saída. No console, só o 401 esperado da checagem de sessão antes do login.
- Layout conferido no Edge em 1280, 800 e 360 px, com os mocks.
- Acessibilidade no Edge, no Firefox e no WebKit em 1280, 800, 360 e 320 px, com os mocks: nenhuma violação no axe-core, incluindo contraste.
- Abertura de conta e troca de senha no Edge, no Firefox e no WebKit em 1280, 800 e 320 px, com a API real no PostgreSQL, também sem violações.
- Carregamento da versão de produção no Edge, com API simulada, em celular simulado (1,6 Mbps, 150 ms de latência, CPU 4x mais lenta): login em 1,2 s na primeira visita, 0,27 s com cache e 0,45 s após uma atualização. Nenhum salto de layout.

**Não testado:** Safari em um Mac ou iPhone e leitor de tela real (NVDA, VoiceOver).

## 6. Etapa atual

A etapa 17, Milhas na API, está concluída. Escolha a próxima entre as pendências abaixo.

## 7. Próximas tarefas

**Etapa 8, Qualidade**

- [x] 8.1 Auditoria de acessibilidade (teclado, contraste, estrutura).
- [ ] Conferir com um leitor de tela real, como o NVDA.
- [x] 8.2 Análise de desempenho e do tamanho do bundle.
- [x] 8.3 Trocar o `README.md` do frontend, que era o do template do Vite.
- [x] 8.4 Revisão final do código e dos testes, com Firefox e WebKit.

**Pendências conhecidas, fora das etapas planejadas**

- [ ] Só para uso real: recuperação de senha e do número da conta. Exige um contato confirmado, como e-mail. Hoje, quem esquecer perde o acesso.
- [ ] CPF e verificação de identidade. Hoje qualquer pessoa abre quantas contas quiser, até 10 por hora por IP.
- [ ] Depósito real: hoje o cliente credita qualquer valor na própria conta.
- [ ] Banco de produção: criar o servidor, com backup e conexão criptografada. A API já está pronta e cria as tabelas ao iniciar.
- [ ] Publicação: HTTPS, variáveis `BANKCORE_DB_URL`, `BANKCORE_DB_USER` e `BANKCORE_DB_PASSWORD`, e frontend e API na mesma origem. O servidor precisa enviar gzip ou Brotli, `Cache-Control: max-age=31536000, immutable` para `/assets/` e `no-cache` para o `index.html`.
- [ ] Atrás de um proxy, definir `SERVER_FORWARD_HEADERS_STRATEGY=native`. **Sem isso, todos os clientes parecem ter o mesmo IP, e 30 senhas erradas bloqueiam o login de todos.** Testado com proxy local; o Tomcat só confia em proxies de rede privada, então outro caso exige ajustar `server.tomcat.remoteip.internal-proxies`.
- [ ] Limite de tentativas compartilhado, se houver mais de um servidor. Hoje fica na memória e se perde ao reiniciar.

## 8. Decisões técnicas

**Organização**

- Código por funcionalidade (`features/`). O fluxo é página → hook → service → Axios; páginas e componentes não chamam o Axios diretamente.
- Frontend com código em inglês; textos da interface e campos da API em português. Backend em português.
- CSS Modules com tokens, sem biblioteca de componentes.
- Sem biblioteca de estado global ou de cache: `useQuery` e contextos próprios atendem ao tamanho atual.

**Desempenho**

- As páginas ficam no mesmo arquivo, sem carregamento sob demanda. React, React Router e Axios são cerca de 90% do JavaScript: dividir por página economizaria só 5 kB e deixou a primeira visita de 0,1 a 0,3 s mais lenta. Reavalie se uma página trouxer uma biblioteca pesada, como a de gráficos.
- As bibliotecas ficam em `vendor`, separadas do código do app (`vite.config.ts`). Após uma atualização, quem já usou o sistema baixa cerca de 33 kB em vez de 160 kB, desde que o servidor envie os cabeçalhos de cache.

**Dinheiro e operações**

- No frontend, valores são strings decimais e as contas são feitas em centavos inteiros (`src/utils/money.ts`). Nunca use `number` com casas decimais para dinheiro. No backend, `BigDecimal`.
- `useOperation` bloqueia o clique duplo. Se o resultado for desconhecido (queda de rede, erro 5xx), reenviar os mesmos dados reutiliza a chave de idempotência, e a API não repete a operação.
- A API bloqueia as contas em ordem fixa durante a operação: saques simultâneos não passam do saldo, e transferências cruzadas não travam.

**Banco de dados**

- Os testes de integração usam o mesmo banco da produção. O `embedded-postgres` baixa o PostgreSQL pelo Maven na primeira execução e o encerra no fim; nada é instalado. A versão fica em `postgres-de-teste.version`, no `pom.xml`: mantenha igual à de produção.
- O desenvolvimento continua no H2, que não exige instalação. Por isso, cada migração precisa funcionar nos dois bancos; `PerfilDeDesenvolvimentoTest` confere o H2.
- Exemplo de `BANKCORE_DB_URL`: `jdbc:postgresql://servidor:5432/bankcore`. O usuário só precisa ser dono do banco.

**Cartão de crédito**

- Um cartão por conta, com limite de R$ 3.000,00 (`CartaoService.LIMITE_INICIAL`) e uma única fatura aberta, sem fechamento, vencimento nem juros.
- O número é fictício, começa com 9000 e só sai da API por uma rota própria. Não há código de segurança: nem um cartão real pode guardá-lo.
- Toda operação do cartão bloqueia a linha da conta (`ContaService.bloquear`), então compras simultâneas não passam do limite.
- O pagamento debita a conta e abate a fatura na mesma transação. Compras não aparecem no extrato, só o pagamento.
- Depois de uma operação, os botões de pagar e bloquear esperam os dados novos: antes, a fatura podia abrir com o valor antigo.
- `EntryList` desenha as listas do extrato e da fatura.

**Bolsa**

- As empresas ficam no enum `Acao` e são fictícias; os códigos não têm número, para não parecerem com os da B3. A tela avisa que as cotações são simuladas.
- `Simulador` calcula o preço a partir do código e do horário: nada é guardado, e todos os servidores concordam. Os mocks usam a mesma ideia, com outros preços.
- A variação do dia conta desde a meia-noite de Brasília. Os preços mudam a cada minuto.
- `useAutoRefresh` atualiza a cada 30 segundos e para após 5 minutos sem uso ou com a página oculta. **Sem isso, a sessão nunca expiraria em um computador abandonado.**
- Se uma atualização falha, os últimos preços continuam na tela, com um aviso.

**BankCore Travel**

- O saldo é sempre a soma de `movimentacao_milhas`, nunca um número à parte. Toda saída bloqueia a linha da conta antes de somar.
- A compra no cartão rende 10 milhas por real, sem frações, na mesma transação (`MilhasService.acumular`). Pagar a fatura não rende. A resposta da compra informa as milhas ganhas, então o frontend não conhece a regra.
- **O preço dos pacotes fica só na API** (enum `Pacote`). Textos e fotos ficam em `travelData.ts`, ligados pelo código, como `nova-york`. Um destino novo precisa dos dois e do mock.
- O bônus de 75.000 milhas sai de um evento, `ContaAberta`, na transação que abre a conta: assim, `conta` não depende de `milhas`. A migração V5 premiou as contas que já existiam.
- No frontend, `useOperation` do resgate fica na página, não no diálogo: fechar a confirmação depois de uma resposta perdida não pode descartar a chave de idempotência.
- Só a demonstração tem um ano de histórico (`mockMiles.ts`). Com a API, a conta 1001 começa com o bônus e as três compras iniciais.
- Companhias aéreas são inventadas e não há nome de hotel. `DemoDataNotice` precisa aparecer onde um pacote for oferecido.
- As fotos têm licença livre (`CREDITOS.md`) e dois tamanhos, 640 e 1280 px. **CC BY exige o crédito visível**: ele fica sob a foto, na página do destino. Ao trocar uma foto, atualize os dois lugares.
- O resgate não passa pela conta: o saldo em reais nunca muda.

**Resumo mensal**

- Os meses começam no horário de Brasília (`ContaService.FUSO`), seja qual for o fuso do servidor ou do navegador. O SQL de `somarPorMes` funciona no PostgreSQL e no H2.
- O gráfico é SVG próprio (`features/dashboard/MonthlyChart.tsx`), sem biblioteca. A curva nunca passa dos valores que une (`curve.ts`). Cada mês é um botão, que informa os valores a leitores de tela.
- O dashboard usa container queries: a disposição depende da largura da página, não da janela.

**Segurança**

- Sessão em cookie `HttpOnly`, de 15 minutos. O JavaScript nunca lê nem guarda credenciais.
- CSRF pelo cookie `XSRF-TOKEN` e cabeçalho `X-XSRF-TOKEN`, que o Axios envia sozinho por estar na mesma origem. Por isso o desenvolvimento usa o proxy do Vite, sem CORS.
- Senhas com BCrypt. Cada sessão só opera a própria conta.
- Senhas novas: 8 caracteres ou mais, até 72 bytes, fora da lista `senhas-comuns.txt` (cerca de 100). Regras em `PoliticaDeSenha`; as contas de desenvolvimento não passam por elas.
- Trocar a senha aumenta `versao_da_senha`. `SenhaAtualFilter` compara essa versão com a da sessão a cada requisição, então as outras sessões caem em todos os servidores.
- Senha atual errada na troca responde 422, não 401: 401 faria o frontend tratar a sessão como expirada.
- O número da conta é sorteado, com 8 dígitos. A abertura usa `persist`, nunca `save`: com um número repetido, `save` sobrescreveria a conta existente.
- Limites: 10 aberturas de conta por hora por IP; 5 erros de senha atual em 15 minutos por conta.
- Limites de login em 15 minutos: 5 tentativas por IP e conta e 30 falhas por IP, somando todas as contas. Entrar com sucesso não gasta nem renova o limite por IP. No IPv6, vale a rede /64 (`EnderecoDeOrigem`). Consultas de titular: 30 em 10 minutos.
- Fora do perfil `dev`, a API não inicia sem um banco configurado. É proposital: evita publicar as contas de teste.

**Mocks**

- Ficam no adapter do Axios, então telas e services são os mesmos com ou sem API. Só entram com `VITE_USE_MOCKS=true` em desenvolvimento ou no modo `demo`. O `npm run build` normal não os inclui.
- O modo `demo` (`npm run build:demo`, `config/demo.ts`) gera a demonstração pública: mostra o aviso de dinheiro fictício e usa a subpasta `/BankCore-API/`. Se o repositório mudar de nome, atualize o script no `package.json`.

**Interface**

- Filtro e página do extrato ficam na URL e sobrevivem à recarga.
- O modal usa o `<dialog>` nativo, que já cuida do foco e da tecla Esc.
- Ao trocar de página, `useFocusOnNavigation` leva o foco ao `h1`. Toda página precisa de um `h1` com `tabIndex={-1}`; o `PageHeader` já traz.
- Um botão que pode ficar inativo enquanto tem o foco usa `aria-disabled` e ignora o clique. Com `disabled`, o navegador descarta o foco.

## 9. Problemas encontrados e soluções

| Problema | Solução |
| --- | --- |
| Texto claro sobre o Accent com contraste insuficiente | Texto azul-marinho nos botões preenchidos |
| Usar "Voltar" após uma falha sem confirmação podia duplicar a transferência | `useOperation` fica em `TransfersPage`, acima do formulário e da confirmação; há teste |
| Falha de login sugeria "confira o extrato" | A mensagem só aparece em requisições com `Idempotency-Key` |
| Lista do dashboard saltava 19 px ao terminar de carregar | Alturas do esqueleto igualadas às do conteúdo |
| H2 perdeu um depósito já confirmado após encerramento forçado | `WRITE_DELAY=0` na URL do banco de desenvolvimento |
| Foco do teclado se perdia após operação recusada e no fim da paginação | `aria-disabled` no lugar de `disabled` em `Button` (com `loading`) e `Pagination` |
| Senha com acentos no limite do BCrypt aceitava texto a mais no fim | `SessaoController` mede a senha em bytes, não em caracteres; há teste |
| Com o banco fora do ar, o login respondia "senha incorreta" | `SessaoController` trata só `BadCredentialsException`; o resto vira erro interno e vai para o log |
| O foco ia para o título até 30 ms depois da troca de página e podia sair do campo em que o cliente já digitava | `useFocusOnNavigation` usa `useLayoutEffect`: o foco muda junto com a página |
| Um clique duplo no resgate podia gastar as milhas duas vezes: o diálogo ainda aceitava cliques até a troca de página | `PackagePage` ignora cliques depois do sucesso; há teste |
| `ButtonLink` secundário saía com a cor padrão de link do navegador | Cor definida em `.secondary`, no `Button.module.css` |
| Um teste da bolsa falhava de vez em quando: o gráfico também podia falhar, com a mesma mensagem | O teste espera o gráfico antes de simular a queda da conexão |
| O jsdom não implementa `showModal` | Substituto em `src/test/setup.ts`; comportamento real conferido no Edge |
| O MockMvc não devolvia o cookie `XSRF-TOKEN` | `SessaoHttpTest` testa a sessão por HTTP real |
| Dependência circular entre os pacotes `conta` e `sessao` | Limitador movido para o pacote `limite` |

**Aviso conhecido:** ao iniciar, o Flyway informa que a versão do H2 é mais nova que a verificada por ele. Não causou falhas.

**Código anterior do backend:** `ContaBancaria` e `Movimentacao` foram reescritas no pacote `conta`, e `Main` deixou de ser a demonstração no console. `Depósito.java` (vazio) e `org/example/Main.java` (exemplo do IntelliJ) foram removidos.

## Como retomar

1. Leia este arquivo, confira `git status` e o resultado dos testes no GitHub (`gh run list`).
2. Rode `npm test` e `npm run lint` no frontend e `.\mvnw clean verify` na raiz do repositório.
3. Confirme a próxima etapa antes de alterar código.
4. Trabalhe uma etapa por vez, com aprovação antes de cada uma, e atualize este documento ao concluir.

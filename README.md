# Sistema de Frota

Sistema de gestão da frota de ônibus da Prefeitura de Corumbá. Ele controla os veículos, as ordens de serviço (OS) da oficina e o estoque de peças.

## Funcionalidades

- **Login** com três perfis de acesso: Administrador, Gestor e Mecânico.
- **Dashboard** com resumo da frota, alertas de estoque baixo e de troca de óleo vencida.
- **Veículos**: ônibus, trator, marruá, van, caminhão, veículo leve e caminhonete, com foto opcional, status, quilometragem e histórico de OS.
- **Ordens de serviço**: manutenção preventiva, preditiva ou corretiva; abertura, edição, mudança de status, peças usadas, observações e histórico. A troca de óleo é marcada na OS e registrada no veículo automaticamente ao finalizar.
- **Peças**: catálogo com categorias fixas, estoque mínimo e histórico de cada peça (compras, saídas e usos em OS). A baixa no estoque é automática quando uma OS usa peças.
- **Compras**: entrada de várias peças de uma nota fiscal de uma vez, com fornecedor e preço pago. Também dá para registrar a compra direto na OS, quando a peça foi comprada para ela.
- **Pedidos de peças**: registra na OS uma peça encomendada antes de ela chegar, só com descrição, quantidade, fornecedor e previsão. Quando a peça chega, o gestor recebe o pedido e informa código, fabricante e aplicação: a peça entra no catálogo e no estoque e vai para a OS. A lista de OS e o menu mostram o que está aguardando entrega.
- **Notas fiscais**: lista das notas de compra, com a comparação entre o valor da nota e o que já entrou no estoque (campos ainda em versão de demonstração).
- **Usuários** e **configurações do sistema**, só para o perfil Administrador.
- Pesquisa rápida (Ctrl+K) e layout responsivo; o menu lateral vira um botão em telas pequenas.

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Front-end (raiz do projeto) | React 19, TypeScript, Vite, React Bootstrap, React Router, React Hook Form |
| API (pasta [api/](api/)) | Node.js, Express 5, Prisma 7, MySQL, JWT, Zod |

## Requisitos

- Node.js **22.12 ou mais novo**
- MySQL 8 (ou MariaDB)

## Como rodar

### 1. Banco de dados e API

Crie um banco vazio no MySQL (por exemplo, `frota`). Depois:

```bash
cd api
npm install
cp .env.example .env    # preencha DATABASE_URL, JWT_SECRET e os dados do admin
npm run db:migrate      # cria as tabelas
npm run db:seed         # cria o administrador e os dados de exemplo
npm run dev             # API em http://localhost:3333
```

Mais detalhes da API (rotas, perfis, regras) estão em [api/README.md](api/README.md).

### 2. Front-end

Em outro terminal, na raiz do projeto:

```bash
npm install
npm run dev             # http://localhost:5173
```

Em desenvolvimento, o Vite repassa as chamadas `/api` para a API na porta 3333. Para usar outro endereço, defina `VITE_API_URL`.

Para entrar, use o e-mail e a senha definidos em `ADMIN_EMAIL` e `ADMIN_SENHA` no `api/.env`.

## Comandos

| Onde | Comando | O que faz |
| --- | --- | --- |
| raiz | `npm run dev` | Front-end em modo de desenvolvimento |
| raiz | `npm run build` | Gera a versão de produção em `dist/` |
| raiz | `npm run lint` | Verifica o código com o ESLint |
| `api/` | `npm run dev` | API em modo de desenvolvimento |
| `api/` | `npm run build` / `npm start` | Compila e roda a API em produção |
| `api/` | `npm run db:migrate` | Aplica mudanças do schema no banco |
| `api/` | `npm run db:seed` | Cria o admin e os dados de exemplo |
| `api/` | `npm run db:studio` | Abre o Prisma Studio para ver o banco |

## Perfis de acesso

| Perfil | Pode fazer |
| --- | --- |
| Administrador | Tudo, inclusive usuários e configurações |
| Gestor | Cadastrar ônibus e peças, movimentar estoque, receber pedidos de peças, excluir OS |
| Mecânico | Consultar, abrir e editar OS, mudar status, registrar observações, troca de óleo, compras e pedidos de peças |

## Estrutura

```
api/                 API (Express + Prisma)
  prisma/            schema, migrações e seed
  src/routes/        rotas da API
docs/                documentação (arquitetura, diagrama de dados, backlog)
src/                 front-end
  api/               cliente HTTP e conversores
  auth/              login e rotas protegidas
  components/        componentes reutilizáveis
  data/              estado global (FrotaProvider)
  pages/             telas
```

## Documentação

- [Arquitetura e guia de estudo](docs/arquitetura.md)
- [Diagrama de dados](docs/diagrama-de-dados.md)
- [Backlog de funcionalidades](docs/backlog.md)
- [README da API](api/README.md)

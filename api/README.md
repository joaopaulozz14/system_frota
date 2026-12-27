# API do Sistema de Frota

Node.js + TypeScript + Express + Prisma + MySQL.
Estrutura do banco: [docs/diagrama-de-dados.md](../docs/diagrama-de-dados.md).

## Requisitos

- **Node.js 22.12 ou mais novo** (o Prisma não funciona em versões anteriores). Confira com `node --version`.
- **MySQL 8** ou mais novo.

## Primeira vez

**1. Crie o banco** (no MySQL Workbench, HeidiSQL ou no terminal do MySQL):

```sql
CREATE DATABASE frota CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

**2. Configure o `.env`:** copie `.env.example` para `.env` e preencha:

- `DATABASE_URL`: usuário, senha e nome do banco do MySQL.
- `JWT_SECRET`: uma chave longa e aleatória. Para gerar uma:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_EMAIL` e `ADMIN_SENHA`: o primeiro usuário administrador.

**3. Instale e crie as tabelas** (dentro da pasta `api`):

```bash
npm install
npm run db:migrate -- --name inicial
npm run db:seed
```

- `db:migrate` cria as tabelas. O usuário do MySQL precisa poder criar bancos, porque o Prisma usa um banco temporário para comparar as mudanças (com o `root` funciona).
- `db:seed` cria o administrador, as configurações e, se o banco estiver vazio, importa os dados de exemplo do front-end.

**4. Rode a API:**

```bash
npm run dev
```

A API sobe em `http://localhost:3333/api`. Teste com `http://localhost:3333/api/health`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda a API e reinicia ao salvar um arquivo |
| `npm run build` / `npm start` | Compila para `dist/` e roda a versão compilada (produção) |
| `npm run db:migrate -- --name x` | Depois de mudar o `schema.prisma`: cria a migração e aplica no banco |
| `npm run db:deploy` | Aplica as migrações pendentes (produção) |
| `npm run db:seed` | Cria o admin, as configurações e os dados de exemplo |
| `npm run db:studio` | Abre o Prisma Studio para ver e editar os dados no navegador |
| `npm test` | Roda os testes uma vez |
| `npm run test:watch` | Roda os testes de novo a cada arquivo salvo |
| `npm run typecheck` | Confere os tipos do código e dos testes |

## Testes

Os testes ficam em `test/` e usam **Vitest** com **Supertest**: chamam as rotas de verdade, num banco MySQL só de testes.

- O banco de testes é o mesmo servidor do `DATABASE_URL`, com `_teste` no fim do nome (`frota` → `frota_teste`). Para usar outro, defina `DATABASE_URL_TESTE` no `.env`.
- Antes de rodar, o banco de testes é criado (se não existir) e recebe as migrações. Não precisa fazer nada à mão.
- **Todas as tabelas do banco de testes são apagadas antes de cada teste.** Por segurança, os testes se recusam a rodar num banco cujo nome não termine em `_teste`.
- `test/fabricas.ts` tem funções para criar os dados de cada teste (`criarUsuario("MECANICO")`, `criarPeca({ quantidade: 5 })`, `criarOS(...)`) e `api(token)` para fazer requisições já autenticadas.

| Arquivo | O que cobre |
|---|---|
| `ordens.test.ts` | Baixa e devolução de estoque nas OS, estoque insuficiente, KM, permissões, troca de óleo |
| `pedidos.test.ts` | Pedir, receber (peça nova ou do catálogo, OS fechada, recebimento duplo ou simultâneo, falha no meio) e cancelar pedidos de peça |
| `formatos.test.ts` | Exemplo de teste unitário (status da peça), sem banco |

## Login

`POST /api/auth/login` com `{ "email": "...", "senha": "..." }` devolve `{ token, usuario }`.
As outras rotas exigem o cabeçalho `Authorization: Bearer <token>`.
O token vale pelo tempo definido em `JWT_EXPIRA_EM` (padrão 8h).

## Perfis

| Ação | ADMIN | GESTOR | MECANICO |
|---|:-:|:-:|:-:|
| Ver ônibus, peças, OS e configurações | ✔ | ✔ | ✔ |
| Criar e editar OS, mudar status, observações | ✔ | ✔ | ✔ |
| Registrar troca de óleo | ✔ | ✔ | ✔ |
| Cadastrar, editar e excluir ônibus e peças | ✔ | ✔ | |
| Registrar compra (entrada de estoque) | ✔ | ✔ | ✔ |
| Pedir peça para uma OS / cancelar o próprio pedido | ✔ | ✔ | ✔ |
| Receber pedido de peça / cancelar qualquer pedido | ✔ | ✔ | |
| Saída de estoque e entrada avulsa | ✔ | ✔ | |
| Excluir OS | ✔ | ✔ | |
| Usuários e configurações | ✔ | | |

## Rotas

Todas começam com `/api`.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Usuário logado |
| PUT | `/auth/me/senha` | Trocar a própria senha `{ senha_atual, nova_senha }` |
| GET/POST | `/usuarios` | Listar / criar |
| GET/PUT/DELETE | `/usuarios/:id` | Ver / editar / excluir (com registros no sistema: só desativar) |
| GET/POST | `/onibus` | Listar (`?busca=&status=`) / criar |
| GET/PUT/DELETE | `/onibus/:id` | Ver / editar / excluir (com OS: só inativar) |
| GET | `/uploads/...` | Fotos dos veículos (públicas; salvas em `api/uploads`, fora do Git) |
| POST | `/onibus/:id/troca-oleo` | Registra troca de óleo no km atual (ou `{ km }`) |
| GET/POST | `/pecas` | Listar (`?busca=&categoria=&status=`) / criar (`quantidade_inicial`) |
| GET/PUT/DELETE | `/pecas/:id` | Ver / editar cadastro / excluir |
| GET/POST | `/pecas/:id/movimentacoes` | Histórico (com compra e OS) / entrada ou saída `{ tipo, quantidade, observacao? }` |
| POST | `/compras` | Compra de uma ou várias peças `{ nota_fiscal_id? \| nota_fiscal?: {...}, fornecedor?, observacao?, os_id?, atualizar_valor, itens: [{ peca_id, quantidade, valor_unitario? }] }`. Liberado para todos os perfis. |
| GET/POST | `/pedidos` | Pedidos de peça (`?status=PENDENTE\|RECEBIDO\|CANCELADO&os_id=`) / pedir `{ os_id, descricao, quantidade, unidade?, fornecedor?, previsao_entrega?, observacao? }` (a OS não pode estar fechada) |
| POST | `/pedidos/:id/receber` | A peça chegou: `{ peca_id \| peca: {...cadastro sem valor}, quantidade, valor_unitario, nota_fiscal_id? \| nota_fiscal?, fornecedor?, atualizar_valor }`. Numa transação: cataloga a peça (se nova), registra a compra e coloca a peça na OS (se ela não estiver fechada). ADMIN e GESTOR |
| PATCH | `/pedidos/:id/cancelar` | Cancela um pedido pendente (quem pediu, ADMIN ou GESTOR) |
| GET/POST | `/notas-fiscais` | Listar (`?busca=`, com valor lançado e situação) / cadastrar (todos os perfis) |
| GET/PUT/DELETE | `/notas-fiscais/:id` | Detalhes com itens lançados / editar / excluir (só sem itens) — editar e excluir: ADMIN e GESTOR |
| GET/POST | `/ordens` | Listar (`?status=&tipo_manutencao=&onibus_id=&busca=`) / criar `{ ..., tipo_manutencao, troca_oleo }` |
| GET/PUT/DELETE | `/ordens/:id` | Detalhes completos / editar / excluir (devolve as peças ao estoque) |
| PATCH | `/ordens/:id/status` | `{ status: ABERTO \| EM_ANDAMENTO \| FECHADO }`. Ao finalizar uma OS com `troca_oleo`, o km dela vira o km da última troca de óleo do veículo. |
| POST | `/ordens/:id/observacoes` | `{ texto }` |
| GET/PUT | `/config` | Ver / alterar configurações |

Erros vêm como `{ "erro": "mensagem" }`. Erros de validação trazem também `detalhes: [{ campo, mensagem }]`.

## Regras importantes

- **Estoque:** a quantidade de uma peça só muda por movimentação (entrada, saída, uso em OS, devolução), e cada uma fica registrada com usuário e data. Uma OS nunca deixa o estoque negativo, nem com duas pessoas salvando ao mesmo tempo.
- **OS:** criar, editar e excluir uma OS ajusta o estoque na mesma transação: ou tudo é gravado, ou nada. OS fechada precisa ser reaberta antes de ser editada.
- **KM:** uma OS nova não aceita km menor que o km atual do ônibus, e um km maior atualiza o ônibus.
- **Exclusões:** ônibus com OS, peças usadas em OS e usuários com registros não podem ser excluídos. Use o status Inativo ou desative o usuário.

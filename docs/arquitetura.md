# Arquitetura do system_frota

Guia de estudo: como o sistema está organizado e onde encontrar cada conceito no código.

## Visão geral

O sistema é uma aplicação web em duas camadas:
- um **front-end SPA** (*Single Page Application*), em React;
- uma **API REST** em Express, que grava os dados num banco **MySQL** por meio do Prisma.

A API é um único programa (um **monólito**), organizado por recurso: veículos, peças, OS, compras, notas fiscais e usuários.

```
┌──────────────────────┐   HTTP + JSON     ┌──────────────────────┐   Prisma   ┌─────────┐
│  Navegador           │  (token JWT no    │  API Express         │ ─────────▶ │  MySQL  │
│  React SPA  (src/)   │ ─────────────────▶│  (api/src/)          │            │ "frota" │
└──────────────────────┘   cabeçalho)      └──────────────────────┘            └─────────┘
```

Em desenvolvimento, o Vite serve o front-end e repassa as chamadas `/api` para a API em `localhost:3333` (veja [vite.config.ts](../vite.config.ts)). Assim, front e API parecem estar no mesmo endereço.

### O caminho de uma ação: registrar uma compra

1. O usuário preenche o formulário em [compraModal.tsx](../src/components/compraModal.tsx).
2. O modal chama `registrarCompra`, a função do contexto em [FrotaProvider.tsx](../src/data/FrotaProvider.tsx).
3. O provider faz um `POST /api/compras` por meio do cliente HTTP em [api.ts](../src/api/api.ts), enviando o token.
4. Na API, o middleware [autenticacao.ts](../api/src/middlewares/autenticacao.ts) confere o token.
5. A rota em [compras.routes.ts](../api/src/routes/compras.routes.ts) valida os dados com Zod e abre uma **transação**. Dentro dela, o serviço [compras.ts](../api/src/services/compras.ts) cria a nota (se for nova), a compra, a entrada no estoque e o histórico. O recebimento de um pedido de peça ([pedidos.routes.ts](../api/src/routes/pedidos.routes.ts)) usa o mesmo serviço.
6. A API responde em JSON. O provider recarrega as peças e as notas, e a tela se atualiza.

---

## Front-end (`src/`)

| Pasta / arquivo | Responsabilidade | Conceitos |
|---|---|---|
| [main.tsx](../src/main.tsx), [App.tsx](../src/App.tsx) | Ponto de entrada; monta os *providers* e o roteador | Árvore de componentes, *providers* |
| [router.tsx](../src/router.tsx) | Liga cada URL a uma página, por exemplo `/notas-fiscais/:id` | **Roteamento no cliente** (React Router), parâmetros de rota |
| [auth/](../src/auth/) | Login, usuário logado e [RotaProtegida.tsx](../src/auth/RotaProtegida.tsx) | **Rotas protegidas**, sessão com token |
| [layouts/DefaultLayout.tsx](../src/layouts/DefaultLayout.tsx) | Moldura comum: menu lateral e cabeçalho | **Layout** compartilhado entre páginas |
| [pages/](../src/pages/) | Uma pasta por tela (OS, veículos, notas fiscais...) | **Componentes de página** |
| [components/](../src/components/) | Peças reutilizáveis: tabelas, modais, menu | **Componentização**, *props*, composição |
| [data/frotaContext.ts](../src/data/frotaContext.ts) + [FrotaProvider.tsx](../src/data/FrotaProvider.tsx) | Guarda os dados carregados e oferece as ações (`salvarNota`, `registrarCompra`...) | **Estado global com Context API**, padrão *Provider*, `useCallback` |
| [api/api.ts](../src/api/api.ts) | Cliente HTTP único, que coloca o token e trata os erros | **Camada de acesso a dados** |
| [api/conversores.ts](../src/api/conversores.ts) | Converte o formato da API para o da tela e o contrário (`osDaApi`, `osParaApi`, `notaDaApi`) | **DTO e mapeamento**, padrão *Adapter* |
| [types/](../src/types/) | Tipos das entidades (OS, peça, nota fiscal...) | **TypeScript**, modelagem de domínio, *union types* |
| [utils/](../src/utils/) | Funções puras: formatadores, cálculo de manutenção ([manutencao.ts](../src/utils/manutencao.ts)), paginação ([usePaginacao.ts](../src/utils/usePaginacao.ts)) | **Funções puras**, **custom hooks** |

### Conceitos que valem destaque
- **Formulários:** o React Hook Form (`useForm`, `useFieldArray`, `useWatch`) cuida da lista dinâmica de peças em [novaOS.tsx](../src/pages/novaOS/novaOS.tsx).
- **Efeitos e carregamento de dados:** veja o `useEffect` com a variável `ativo` em [detalhesNota.tsx](../src/pages/notasFiscais/detalhesNota.tsx). Ele evita atualizar o estado depois que a página já foi trocada. O `key={id}` reinicia o componente quando o id da URL muda.
- **Estado na URL:** a tela de OS abre já preenchida a partir de parâmetros de busca, como `/novaOS?onibus=3&tipo=preventiva&oleo=1`.
- **Layout responsivo** com Bootstrap e react-bootstrap: grid, *offcanvas* no celular.

---

## API (`api/src/`)

| Pasta / arquivo | Responsabilidade | Conceitos |
|---|---|---|
| [server.ts](../api/src/server.ts) / [app.ts](../api/src/app.ts) | Sobe o servidor e registra os middlewares e as rotas | **Express**, ordem dos middlewares |
| [env.ts](../api/src/env.ts) | Lê e valida o `.env`. Os segredos nunca vão para o Git | **Configuração por ambiente** (*12-factor*) |
| [routes/](../api/src/routes/) | Um arquivo por recurso, com `GET / POST / PUT / PATCH / DELETE` | **REST**: recursos, verbos e códigos de status HTTP |
| [middlewares/autenticacao.ts](../api/src/middlewares/autenticacao.ts) | `autenticar` confere o JWT; `exigirPerfil(...)` restringe por perfil | **Middleware**, **autenticação com JWT**, **autorização por perfil (RBAC)** |
| [middlewares/erros.ts](../api/src/middlewares/erros.ts) + [lib/http.ts](../api/src/lib/http.ts) | `HttpError` e tratamento central de erros | **Tratamento de erros centralizado** |
| [services/estoque.ts](../api/src/services/estoque.ts) | Entrada e saída de peças das OS | **Camada de serviço** (regra de negócio fora da rota) |
| [services/fotos.ts](../api/src/services/fotos.ts) | Salva e apaga as fotos enviadas | **Upload de arquivos**, validação de tipo e tamanho |
| [lib/prisma.ts](../api/src/lib/prisma.ts) | Instância única do cliente do banco | Padrão *Singleton* |
| [prisma/schema.prisma](../api/prisma/schema.prisma) | Tabelas, relações e *enums* | **ORM**, **modelagem relacional** (1:N, chave estrangeira, `@unique`, índices) |
| [prisma/migrations/](../api/prisma/migrations/) | Histórico de mudanças no banco | **Migrações** versionadas |

### Conceitos que valem destaque

**Validação na fronteira (Zod).** Tudo que chega do cliente é validado e normalizado antes de ser usado. Exemplo: `notaFiscalSchema` em [notas.routes.ts](../api/src/routes/notas.routes.ts) deixa só os dígitos do CNPJ e recusa datas futuras. A regra é nunca confiar no front-end.

**Transações (ACID).** Quando uma operação mexe em várias tabelas, ou tudo é gravado ou nada é. Exemplos:
- `prisma.$transaction` na compra ([compras.routes.ts](../api/src/routes/compras.routes.ts)) e no recebimento de pedido de peça ([pedidos.routes.ts](../api/src/routes/pedidos.routes.ts));
- `prisma.$transaction` ao finalizar a OS ([ordens.routes.ts](../api/src/routes/ordens.routes.ts)).

**Concorrência e *race conditions*.** A saída de estoque usa uma atualização condicional: só baixa se a quantidade em estoque for maior ou igual à pedida.

```ts
// api/src/services/estoque.ts
const { count } = await tx.peca.updateMany({
  where: { id: peca_id, quantidade: { gte: saida } },
  data: { quantidade: { decrement: saida } },
});
if (count === 0) { /* não havia saldo: erro */ }
```

Se dois mecânicos tentarem retirar a última peça ao mesmo tempo, o banco garante que só um consegue. O mesmo padrão impede que a troca de óleo volte para um km menor ([ordens.routes.ts](../api/src/routes/ordens.routes.ts)).

**Segurança.**
- As senhas são guardadas com hash `bcryptjs`, em [auth.routes.ts](../api/src/routes/auth.routes.ts) e [usuarios.routes.ts](../api/src/routes/usuarios.routes.ts).
- Os tokens JWT têm validade.
- Os perfis ADMIN, GESTOR e MECANICO são conferidos na API, não só escondendo botões na tela.

**Regras de negócio que valem como estudo de caso:**
- **Auditoria:** toda movimentação de estoque e toda mudança de OS registra o usuário e a data.
- **Efeito colateral de domínio:** finalizar uma OS marcada com troca de óleo atualiza o veículo.
- **Integridade:**
  - uma nota fiscal com itens lançados não pode ser excluída;
  - notas duplicadas são recusadas (código 409);
  - a situação da nota (conferida, valores diferentes ou sem itens) é calculada, não digitada.

---

## Limitações e próximos passos

- **Regras dentro das rotas.** Parte das regras de negócio fica direto nos arquivos de [routes/](../api/src/routes/). Só o estoque e as fotos já têm serviço próprio. Se o sistema crescer, vale separar em três camadas:
  - **rotas**: só recebem e respondem o HTTP;
  - **serviços**: aplicam as regras de negócio;
  - **repositórios**: acessam o banco.
- **Testes automatizados.** Hoje a verificação é feita com scripts manuais. O próximo passo seria usar **Vitest** com **Supertest** na API e **Testing Library** no front.
- **Carregamento de dados.** O provider carrega listas inteiras. Com muitos dados, vale usar paginação no servidor e uma biblioteca de cache como o **TanStack Query**.

---

## Roteiro de estudo sugerido

1. **HTTP e REST**: verbos, códigos de status, JSON, cabeçalhos.
2. **JavaScript moderno**: `async/await`, Promises, desestruturação, módulos.
3. **TypeScript**: tipos, interfaces, *union types*, *generics* (como `usePaginacao<T>`).
4. **React**: componentes, props, estado, `useEffect`, Context e custom hooks.
5. **React Router** e **React Hook Form**.
6. **Banco relacional**: SQL básico, chaves, relações, índices, depois **Prisma** e migrações.
7. **Express**: rotas, middlewares, tratamento de erros.
8. **Autenticação com JWT** e **autorização por perfil**.
9. **Transações e concorrência** em banco de dados.
10. **Arquitetura em camadas** e **testes automatizados**.

Documentos relacionados:
- [diagrama-de-dados.md](diagrama-de-dados.md): tabelas e relações;
- [api/README.md](../api/README.md): rotas e permissões;
- [backlog.md](backlog.md): o que vem a seguir.

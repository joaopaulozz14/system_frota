# Diagrama de dados

Estrutura do banco MySQL usada pela API. A fonte da verdade é [api/prisma/schema.prisma](../api/prisma/schema.prisma): se mudar o schema, atualize este diagrama também.

```mermaid
erDiagram
    USUARIO {
        int id PK
        varchar nome
        varchar email UK
        varchar senha_hash "bcrypt"
        enum perfil "ADMIN | GESTOR | MECANICO"
        boolean ativo
        datetime criado_em
        datetime atualizado_em
    }

    ONIBUS {
        int id PK
        enum tipo "ONIBUS | TRATOR | MARRUA | VAN | CAMINHAO | VEICULO_LEVE | CAMINHONETE"
        varchar placa UK
        varchar modelo
        varchar marca
        int ano
        int km_atual
        int proxima_revisao "km da proxima revisao"
        int km_ultima_troca_oleo
        enum status "ATIVO | EM_REVISAO | EM_MANUTENCAO | INATIVO"
        varchar foto "arquivo em api/uploads (opcional)"
        datetime criado_em
        datetime atualizado_em
    }

    ORDEM_SERVICO {
        int id PK
        int onibus_id FK
        int autor_abertura_id FK
        varchar descricao
        enum status "ABERTO | EM_ANDAMENTO | FECHADO"
        enum tipo_manutencao "PREVENTIVA | PREDITIVA | CORRETIVA"
        boolean troca_oleo "ao finalizar, atualiza o veiculo"
        int km_registrado
        datetime data_abertura
        datetime data_fechamento "nulo enquanto aberta"
        datetime atualizado_em
    }

    PECA {
        int id PK
        varchar nome
        varchar codigo UK
        varchar fabricante
        varchar categoria
        text descricao
        varchar unidade "un, par, jogo, L, kg, m"
        decimal valor
        int quantidade "status calculado pela quantidade"
        int estoque_minimo
        datetime criado_em
        datetime atualizado_em
    }

    PECA_APLICACAO {
        int peca_id PK, FK
        varchar modelo PK "modelo de onibus"
    }

    OS_PECA {
        int os_id PK, FK
        int peca_id PK, FK
        int quantidade
    }

    MOVIMENTACAO_ESTOQUE {
        int id PK
        int peca_id FK
        int usuario_id FK
        int os_id FK "opcional"
        int compra_id FK "opcional"
        enum tipo "ENTRADA | SAIDA | USO_OS | DEVOLUCAO_OS"
        int quantidade
        decimal valor_unitario "preco pago (compras)"
        varchar observacao
        datetime data
    }

    COMPRA {
        int id PK
        int usuario_id FK
        int nota_fiscal_id FK "opcional: ha compras sem nota"
        int os_id FK "opcional: compra feita para uma OS"
        varchar fornecedor "so quando nao ha nota"
        varchar observacao
        datetime data
    }

    PEDIDO_PECA {
        int id PK
        int os_id FK
        int usuario_id FK "quem pediu"
        varchar descricao "texto livre: ainda sem codigo"
        int quantidade
        varchar unidade
        varchar fornecedor
        date previsao_entrega
        enum status "PENDENTE RECEBIDO CANCELADO"
        datetime data_pedido
        int peca_id FK "preenchido no recebimento"
        int compra_id FK "preenchido no recebimento"
        int recebido_por_id FK
        datetime data_conclusao
    }

    NOTA_FISCAL {
        int id PK
        varchar numero
        varchar serie
        char chave_acesso UK "44 digitos"
        varchar fornecedor
        varchar cnpj_fornecedor
        date data_emissao
        decimal valor_total
        varchar observacao
        int usuario_id FK
        datetime criado_em
    }

    OBSERVACAO {
        int id PK
        int os_id FK
        int usuario_id FK
        text texto
        datetime data
    }

    HISTORICO_OS {
        int id PK
        int os_id FK
        int usuario_id FK
        varchar acao
        datetime data
    }

    CONFIGURACAO {
        int id PK "sempre 1"
        varchar nome_organizacao
        int intervalo_troca_oleo_km
        int aviso_antecedencia_km
        int itens_por_pagina
    }

    ONIBUS ||--o{ ORDEM_SERVICO : possui
    USUARIO ||--o{ ORDEM_SERVICO : abre
    ORDEM_SERVICO ||--o{ OS_PECA : contem
    PECA ||--o{ OS_PECA : "usada em"
    ORDEM_SERVICO ||--o{ OBSERVACAO : registra
    ORDEM_SERVICO ||--o{ HISTORICO_OS : gera
    USUARIO ||--o{ OBSERVACAO : escreve
    USUARIO ||--o{ HISTORICO_OS : executa
    PECA ||--o{ PECA_APLICACAO : "serve em"
    PECA ||--o{ MOVIMENTACAO_ESTOQUE : movimenta
    USUARIO ||--o{ MOVIMENTACAO_ESTOQUE : registra
    ORDEM_SERVICO |o--o{ MOVIMENTACAO_ESTOQUE : origina
    COMPRA |o--o{ MOVIMENTACAO_ESTOQUE : "traz (entradas)"
    NOTA_FISCAL |o--o{ COMPRA : "lancada por"
    USUARIO ||--o{ NOTA_FISCAL : cadastra
    USUARIO ||--o{ COMPRA : registra
    ORDEM_SERVICO |o--o{ COMPRA : "motiva"
    ORDEM_SERVICO ||--o{ PEDIDO_PECA : aguarda
    USUARIO ||--o{ PEDIDO_PECA : pede
    PECA |o--o{ PEDIDO_PECA : "vira (ao receber)"
    COMPRA |o--o{ PEDIDO_PECA : recebe
```

## O que mudou em relação ao diagrama antigo

| Tabela | Mudança | Por quê |
|---|---|---|
| `USUARIO` | **nova** | Login com senha e perfis. Quem abriu a OS, escreveu observações e mexeu no estoque passa a ser um usuário, não um nome em texto. |
| `ONIBUS` | + `proxima_revisao`, `km_ultima_troca_oleo` | Alertas de manutenção preventiva. |
| `ONIBUS` | + `tipo`, `foto` | A frota tem outros veículos além de ônibus; foto opcional (sem ela, o sistema usa uma imagem padrão). |
| `ORDEM_SERVICO` | + `autor_abertura_id`; datas viraram `datetime` | Saber quem abriu; datas de verdade permitem filtrar e ordenar. |
| `PECA` | + `categoria`, `descricao`, `unidade`, `quantidade`, `estoque_minimo`; **`status` saiu** | O status (Em estoque / Baixo / Esgotado) é calculado pela quantidade, então não pode ficar desatualizado. |
| `PECA_APLICACAO` | **nova** | Em quais modelos de ônibus a peça serve. |
| `MOVIMENTACAO_ESTOQUE` | **nova** | Toda entrada e saída de peça fica registrada: quem, quando, quanto e em qual OS. |
| `NOTA_FISCAL` | **nova** (campos de demonstração) | Lista de notas de compra; compara o valor da nota com o que já entrou no estoque. |
| `ORDEM_SERVICO` | + `tipo_manutencao`, `troca_oleo` | Classificar a OS (preventiva, preditiva, corretiva) e registrar a troca de óleo no veículo ao finalizar. |
| `COMPRA` | **nova** | Uma nota fiscal pode trazer várias peças. Cada peça vira uma entrada em `MOVIMENTACAO_ESTOQUE` com o preço pago. |
| `PEDIDO_PECA` | **nova** | Peça encomendada para uma OS antes de chegar, ainda sem código nem fabricante. Não mexe no catálogo nem no estoque; ao ser recebida, vira uma `COMPRA` e a peça entra na OS. |
| `OBSERVACAO`, `HISTORICO_OS` | `autor` (texto) → `usuario_id`; ganharam `id` e `os_id` | Ligação real com o usuário e com a OS. |
| `CONFIGURACAO` | **nova** | Intervalo de troca de óleo, antecedência dos avisos, nome da organização. |
| Status | viraram `enum` | O banco só aceita os valores válidos. |

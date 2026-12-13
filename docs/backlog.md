# Backlog de funcionalidades

Funcionalidades planejadas para depois. Cada item diz o que fazer, o motivo e o que já se sabe tecnicamente.

**Prioridade:** 🔴 alta · 🟡 média · 🟢 baixa
**Status:** 💡 ideia · 📋 definido · 🚧 em andamento

Quando um item for feito, remova-o daqui e registre-o no README e na mensagem do commit.

---

## Manutenção

### 🔴 📋 Revisão geral automática pela OS
- **O que:** uma opção "Revisão realizada" na OS, como a de troca de óleo. Ao **finalizar** a OS, o sistema atualiza a próxima revisão do veículo (`proxima_revisao`).
- **Por quê:** hoje a próxima revisão é atualizada à mão e fica desatualizada com facilidade.
- **Notas técnicas:**
  - Precisa de um intervalo de revisão configurável, em km e/ou dias. Pode ser por tipo de veículo (`TipoVeiculo`) ou por veículo.
  - Seguir o mesmo padrão da troca de óleo:
    - Campo booleano na `OrdemServico`.
    - Aplicar no `PATCH /ordens/:id/status` quando a OS for para FECHADO, dentro da transação.
    - Registrar o resultado no histórico da OS.
    - Não regredir: só aplicar se for mais recente que o valor já registrado.

### 🔴 📋 Alerta "Preventiva atrasada" com botão
- **O que:** no dashboard e na lista de veículos, cada alerta de preventiva atrasada (óleo ou revisão) ganha um botão que abre a OS preventiva já preenchida.
- **Por quê:** encurta o caminho entre ver o problema e agir.
- **Notas técnicas:**
  - A URL já existe: `/novaOS?onibus=ID&tipo=preventiva&oleo=1`.
  - Se já houver uma OS desse tipo em aberto, mostrar "Ver OS #n", como já é feito em `detalhesOnibus.tsx`.

### 🟡 💡 Dashboard: preventiva × corretiva
- **O que:** gráfico ou cards com a quantidade e o custo de OS por tipo de manutenção, por período.
- **Por quê:** muitas corretivas indicam que a prevenção está falhando.
- **Notas técnicas:** o filtro `tipo_manutencao` já existe em `GET /ordens`.

### 🟡 💡 Ranking de veículos com mais corretivas
- **O que:** uma lista dos veículos com mais OS corretivas e maior custo.
- **Por quê:** ajuda a decidir entre reformar ou substituir o veículo.

### 🟢 💡 Medições na OS preditiva
- **O que:** registrar medições na OS preditiva (espessura de pastilha, sulco de pneu, pressão etc.), com limites que geram alerta.
- **Por quê:** a preditiva só tem valor se as medições forem acompanhadas ao longo do tempo.

---

## Notas fiscais

> Os campos atuais são de **demonstração**. Ajustar quando chegarem as informações reais da nota.

### 🔴 💡 Importar o XML da NF-e
- **O que:** enviar o XML da nota para preencher automaticamente os dados da nota e os itens (peças e quantidades).
- **Por quê:** é o maior ganho de tempo, porque elimina a digitação.
- **Notas técnicas:** associar cada item do XML a uma peça do catálogo, ou criar a peça se ela não existir.

### 🟡 💡 Anexar PDF ou foto da DANFE
- **O que:** guardar o arquivo da nota junto do cadastro.
- **Notas técnicas:**
  - O envio de arquivos já existe (`api/src/services/fotos.ts`).
  - Falta aceitar PDF e criar uma pasta própria.

### 🟡 💡 Nota de serviço de terceiros na OS
- **O que:** lançar serviços externos (retífica, guincho, mão de obra) com nota de serviço ligada à OS.
- **Por quê:** hoje o custo da OS conta só as peças.

### 🟢 💡 Garantia de peças
- **O que:** um prazo de garantia na compra ou no item. O sistema avisa quando uma peça falhar ou for trocada dentro da garantia.
- **Notas técnicas:** a data de emissão da nota é a base do cálculo.

---

## Outros

### 🔴 📋 Rever permissões de compra
- **O que:** hoje **todos os perfis** podem registrar compras e cadastrar notas. Isso foi decidido "por enquanto" e precisa ser revisto.

### 🟡 💡 Controle de combustível
- **O que:** registrar os abastecimentos por veículo (litros, valor, km, nota fiscal).
- **Por quê:** permite calcular o consumo (km/l) e detectar desvios.

### 🟢 📋 Atualizar o `docs/diagrama-er.html`
- **O que:** incluir `COMPRA` e `NOTA_FISCAL`, e os campos novos de `MOVIMENTACAO_ESTOQUE`, `ONIBUS` (tipo, foto) e `ORDEM_SERVICO` (tipo_manutencao, troca_oleo).
- **Notas técnicas:** o `docs/diagrama-de-dados.md` já está atualizado.

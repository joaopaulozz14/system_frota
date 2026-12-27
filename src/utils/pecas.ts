/** Unidades aceitas no cadastro de peça e nos pedidos */
export const unidades = ["un", "par", "jogo", "L", "kg", "m"];

/** Categorias de peça aceitas no cadastro */
export const categoriasPeca = [
  "Arrefecimento",
  "Carroceria",
  "Direção",
  "Elétrica",
  "Freios",
  "Iluminação",
  "Lubrificantes",
  "Motor",
  "Sensores",
  "Suspensão",
  "Transmissão",
  "Outros",
];

/** Situação do pedido de peça, com o texto e a cor do selo */
export const statusPedido = {
  pendente: { rotulo: "Aguardando entrega", classe: "bg-warning text-dark" },
  recebido: { rotulo: "Recebido", classe: "bg-success" },
  cancelado: { rotulo: "Cancelado", classe: "bg-secondary" },
} as const;

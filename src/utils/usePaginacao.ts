import { useState } from "react";

/** Divide uma lista em páginas. Se a lista diminuir (ex.: por um filtro), a página é ajustada. */
export function usePaginacao<T>(lista: T[], porPagina: number) {
  const [pagina, setPagina] = useState(1);
  const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * porPagina;

  return {
    itens: lista.slice(inicio, inicio + porPagina),
    paginaAtual,
    totalPaginas,
    setPagina,
  };
}

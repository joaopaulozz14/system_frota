import { describe, expect, it } from "vitest";
import { categoriasPeca, statusPedido, unidades } from "./pecas";

describe("pecas", () => {
  it("contém as unidades esperadas sem duplicatas", () => {
    expect(unidades).toEqual(["un", "par", "jogo", "L", "kg", "m"]);
    expect(new Set(unidades).size).toBe(unidades.length);
  });

  it("contém categorias sem duplicatas e inclui 'Outros'", () => {
    expect(categoriasPeca.length).toBeGreaterThan(0);
    expect(new Set(categoriasPeca).size).toBe(categoriasPeca.length);
    expect(categoriasPeca).toContain("Outros");
  });

  it("define rótulo e classe Bootstrap para todos os status de pedido", () => {
    expect(Object.keys(statusPedido)).toEqual(["pendente", "recebido", "cancelado"]);
    for (const status of Object.values(statusPedido)) {
      expect(status.rotulo.length).toBeGreaterThan(0);
      expect(status.classe).toMatch(/^bg-/);
    }
  });
});

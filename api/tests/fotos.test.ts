import { describe, expect, it } from "vitest";
import { apagarFoto, salvarFoto } from "../src/services/fotos.js";

describe("serviço de fotos", () => {
  it("rejeita data URL inválida ou formato não suportado", async () => {
    await expect(salvarFoto("texto-qualquer", "onibus")).rejects.toThrow(
      "A foto deve ser JPG, PNG ou WEBP",
    );
    await expect(salvarFoto("data:image/gif;base64,R0lGODlh", "onibus")).rejects.toThrow(
      "A foto deve ser JPG, PNG ou WEBP",
    );
  });

  it("rejeita imagem maior que 2 MB", async () => {
    const grande = Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64");
    await expect(salvarFoto(`data:image/jpeg;base64,${grande}`, "onibus")).rejects.toThrow(
      "A foto deve ter no máximo 2 MB",
    );
  });

  it("apagarFoto ignora vazio, arquivo inexistente e tentativa de sair da pasta uploads", async () => {
    await expect(apagarFoto(null)).resolves.toBeUndefined();
    await expect(apagarFoto(undefined)).resolves.toBeUndefined();
    await expect(apagarFoto("onibus/nao-existe.jpg")).resolves.toBeUndefined();
    await expect(apagarFoto("../../package.json")).resolves.toBeUndefined();
  });
});

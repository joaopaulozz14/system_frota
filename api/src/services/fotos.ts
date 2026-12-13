import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HttpError } from "../lib/http.js";

/** Pasta onde as fotos ficam salvas: api/uploads (fora do Git) */
export const PASTA_UPLOADS = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../uploads",
);

const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB
const extensoes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Salva uma foto recebida como data URL ("data:image/jpeg;base64,...").
 * Devolve o caminho relativo a api/uploads, ex.: "onibus/3f2a....jpg".
 */
export async function salvarFoto(dataUrl: string, pasta: string): Promise<string> {
  const partes = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  const extensao = partes ? extensoes[partes[1]] : undefined;
  if (!partes || !extensao) throw new HttpError(400, "A foto deve ser JPG, PNG ou WEBP");

  const bytes = Buffer.from(partes[2], "base64");
  if (bytes.length > TAMANHO_MAXIMO) throw new HttpError(400, "A foto deve ter no máximo 2 MB");

  const relativo = `${pasta}/${randomUUID()}.${extensao}`;
  await mkdir(path.join(PASTA_UPLOADS, pasta), { recursive: true });
  await writeFile(path.join(PASTA_UPLOADS, relativo), bytes);
  return relativo;
}

/** Apaga uma foto salva. Se o arquivo já não existir, ignora. */
export async function apagarFoto(relativo: string | null | undefined) {
  if (!relativo) return;
  const destino = path.resolve(PASTA_UPLOADS, relativo);
  // nunca apaga nada fora da pasta de uploads
  if (!destino.startsWith(PASTA_UPLOADS + path.sep)) return;
  await unlink(destino).catch(() => undefined);
}

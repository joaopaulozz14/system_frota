import fotoPadrao from "../assets/onibusfoto.jpeg";
import { urlArquivo } from "../api/api";

export const tiposVeiculo = [
  { valor: "onibus", rotulo: "Ônibus" },
  { valor: "trator", rotulo: "Trator" },
  { valor: "marrua", rotulo: "Marruá" },
  { valor: "van", rotulo: "Van" },
  { valor: "caminhao", rotulo: "Caminhão" },
  { valor: "veiculo_leve", rotulo: "Veículo leve" },
  { valor: "caminhonete", rotulo: "Caminhonete" },
] as const;

export function formatarTipoVeiculo(tipo: string) {
  return tiposVeiculo.find((t) => t.valor === tipo)?.rotulo ?? "Ônibus";
}

/** Foto do veículo; sem foto cadastrada, usa a imagem padrão */
export function fotoDoVeiculo(veiculo?: { foto?: string }) {
  return veiculo?.foto ? urlArquivo(veiculo.foto) : fotoPadrao;
}

const LADO_MAXIMO = 1280;
const ACEITOS = ["image/jpeg", "image/png", "image/webp"];

/**
 * Lê a imagem escolhida e devolve uma versão reduzida (no máximo 1280 px) em JPEG,
 * como data URL, pronta para enviar à API. Assim fotos de celular não pesam vários MB.
 */
export async function prepararFoto(arquivo: File): Promise<string> {
  if (!ACEITOS.includes(arquivo.type)) throw new Error("Escolha uma imagem JPG, PNG ou WEBP");

  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(imagem.width * escala);
  canvas.height = Math.round(imagem.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem");
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

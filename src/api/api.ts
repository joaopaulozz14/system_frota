/**
 * Cliente HTTP da API (pasta api/).
 * - Em desenvolvimento, "/api" é encaminhado para http://localhost:3333 pelo Vite (vite.config.ts).
 * - Em produção, defina VITE_API_URL se a API estiver em outro endereço.
 */
const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";
const CHAVE_TOKEN = "sistema_frota_token";

/** Endereço de um arquivo enviado (ex.: foto), a partir do caminho salvo pela API */
export function urlArquivo(caminho: string) {
  return `${BASE_URL}/uploads/${caminho}`;
}

/** Erro devolvido pela API: { erro, detalhes? } */
export class ApiErro extends Error {
  status: number;
  detalhes?: { campo: string; mensagem: string }[];

  constructor(status: number, message: string, detalhes?: { campo: string; mensagem: string }[]) {
    super(message);
    this.status = status;
    this.detalhes = detalhes;
  }
}

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function salvarToken(token: string | null) {
  if (token) localStorage.setItem(CHAVE_TOKEN, token);
  else localStorage.removeItem(CHAVE_TOKEN);
}

/** Chamado quando a API responde 401 (sessão expirou ou usuário foi desativado) */
let aoPerderSessao: (() => void) | null = null;
export function definirAoPerderSessao(fn: (() => void) | null) {
  aoPerderSessao = fn;
}

export async function api<T = unknown>(
  metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  rota: string,
  corpo?: unknown,
): Promise<T> {
  const token = lerToken();

  let resposta: Response;
  try {
    resposta = await fetch(BASE_URL + rota, {
      method: metodo,
      headers: {
        ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ApiErro(0, "Não foi possível conectar à API. Verifique se ela está rodando.");
  }

  if (resposta.status === 204) return undefined as T;

  const texto = await resposta.text();
  let dados: unknown = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    // resposta que não é JSON (ex.: proxy sem API rodando)
  }

  if (!resposta.ok) {
    const corpoErro = dados as { erro?: string; detalhes?: { campo: string; mensagem: string }[] } | null;

    if (resposta.status === 401 && rota !== "/auth/login") aoPerderSessao?.();

    const mensagem =
      corpoErro?.erro ??
      (resposta.status >= 500
        ? "Erro no servidor. Verifique se a API está rodando."
        : `Erro ${resposta.status}`);
    // Erros de validação: junta as mensagens dos campos
    const detalhes = corpoErro?.detalhes;
    throw new ApiErro(
      resposta.status,
      detalhes?.length ? `${mensagem}: ${detalhes.map((d) => d.mensagem).join("; ")}` : mensagem,
      detalhes,
    );
  }

  return dados as T;
}

/** Mensagem legível de qualquer erro */
export function mensagemDeErro(erro: unknown) {
  if (erro instanceof ApiErro || erro instanceof Error) return erro.message;
  return "Erro inesperado";
}

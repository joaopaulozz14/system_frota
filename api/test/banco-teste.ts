import "dotenv/config";

/**
 * URL do banco de testes: o mesmo servidor do .env, com o nome do banco trocado
 * para "<banco>_teste" (ou o que estiver em DATABASE_URL_TESTE).
 * Recusa qualquer banco cujo nome não termine em "_teste": as tabelas dele são apagadas.
 */
export function urlDoBancoDeTeste() {
  let url: URL;
  if (process.env.DATABASE_URL_TESTE) {
    url = new URL(process.env.DATABASE_URL_TESTE);
  } else {
    if (!process.env.DATABASE_URL) {
      throw new Error("Defina DATABASE_URL (ou DATABASE_URL_TESTE) no api/.env");
    }
    url = new URL(process.env.DATABASE_URL);
    if (!url.pathname.endsWith("_teste")) url.pathname = `${url.pathname.slice(1)}_teste`;
  }

  const nome = url.pathname.slice(1);
  if (!nome.endsWith("_teste")) {
    throw new Error(`O banco de testes precisa terminar em "_teste" (recebido: "${nome}")`);
  }
  return url.toString();
}

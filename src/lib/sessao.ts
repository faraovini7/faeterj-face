export const COOKIE_SESSAO = "facecheck_sessao"

const SEGREDO = "facecheck-faeterj-barra-mansa-sessao-v1"
const DURACAO_MS = 12 * 60 * 60 * 1000

export const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: DURACAO_MS / 1000,
}

function paraBase64Url(bytes: Uint8Array) {
  let texto = ""
  for (const byte of bytes) texto += String.fromCharCode(byte)
  return btoa(texto).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "")
}

function deBase64Url(texto: string) {
  const base = texto.replaceAll("-", "+").replaceAll("_", "/")
  const preenchido = base + "=".repeat((4 - (base.length % 4)) % 4)
  const binario = atob(preenchido)
  const bytes = new Uint8Array(binario.length)
  for (let indice = 0; indice < binario.length; indice += 1) bytes[indice] = binario.charCodeAt(indice)
  return bytes
}

async function chave() {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SEGREDO),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
}

async function assinar(corpo: string) {
  const assinatura = await crypto.subtle.sign("HMAC", await chave(), new TextEncoder().encode(corpo))
  return paraBase64Url(new Uint8Array(assinatura))
}

function assinaturasIguais(a: string, b: string) {
  if (a.length !== b.length) return false
  let diferenca = 0
  for (let indice = 0; indice < a.length; indice += 1) diferenca |= a.charCodeAt(indice) ^ b.charCodeAt(indice)
  return diferenca === 0
}

export async function emitirSessao(login: string, agora = Date.now()) {
  const corpo = paraBase64Url(new TextEncoder().encode(JSON.stringify({ login, exp: agora + DURACAO_MS })))
  return `${corpo}.${await assinar(corpo)}`
}

export async function lerSessao(token: string | undefined, agora = Date.now()) {
  if (!token) return null
  const ponto = token.lastIndexOf(".")
  if (ponto <= 0) return null
  const corpo = token.slice(0, ponto)
  const assinatura = token.slice(ponto + 1)
  if (!assinaturasIguais(assinatura, await assinar(corpo))) return null
  try {
    const dados = JSON.parse(new TextDecoder().decode(deBase64Url(corpo))) as { login?: unknown; exp?: unknown }
    if (typeof dados.login !== "string" || dados.login.length === 0) return null
    if (typeof dados.exp !== "number" || dados.exp < agora) return null
    return { login: dados.login }
  } catch {
    return null
  }
}

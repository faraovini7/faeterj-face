import { cookies } from "next/headers"
import { connection } from "next/server"
import { credencialValida } from "@/lib/acesso"
import { COOKIE_SESSAO, emitirSessao, OPCOES_COOKIE } from "@/lib/sessao"

export async function POST(request: Request) {
  await connection()
  const corpo = (await request.json().catch(() => null)) as { login?: unknown; senha?: unknown } | null
  const login = typeof corpo?.login === "string" ? corpo.login : ""
  const senha = typeof corpo?.senha === "string" ? corpo.senha : ""
  if (!credencialValida(login, senha)) {
    return Response.json({ erro: "Login ou senha incorretos." }, { status: 401 })
  }
  const jar = await cookies()
  jar.set(COOKIE_SESSAO, await emitirSessao(login.trim().toLowerCase()), OPCOES_COOKIE)
  return Response.json({ ok: true })
}

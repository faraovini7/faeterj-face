import { cookies } from "next/headers"
import { connection } from "next/server"
import { COOKIE_SESSAO } from "@/lib/sessao"

export async function POST() {
  await connection()
  const jar = await cookies()
  jar.delete(COOKIE_SESSAO)
  return Response.json({ ok: true })
}

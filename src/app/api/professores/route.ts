import { connection } from "next/server"
import { montarVisaoDocentes, validarProfessor } from "@/lib/docentes"
import { alterarBase, lerBase } from "@/lib/store"

export async function GET() {
  await connection()
  const db = await lerBase()
  return Response.json(montarVisaoDocentes(db.professores, db.docencias))
}

export async function POST(request: Request) {
  await connection()
  const corpo = await request.json().catch(() => null)
  const resultado = await alterarBase((db) => {
    const validado = validarProfessor(corpo, db.professores)
    if (!validado.ok) return { ok: false as const, status: 400, erro: validado.erro }
    db.professores.push({
      id: crypto.randomUUID(),
      nome: validado.dados.nome,
      email: validado.dados.email,
      cadastradoEm: new Date().toISOString(),
    })
    return { ok: true as const, visao: montarVisaoDocentes(db.professores, db.docencias) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao, { status: 201 })
}

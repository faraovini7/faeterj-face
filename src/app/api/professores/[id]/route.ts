import { connection } from "next/server"
import { montarVisaoDocentes, validarProfessor } from "@/lib/docentes"
import { alterarBase } from "@/lib/store"

type Contexto = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const corpo = await request.json().catch(() => null)
  const resultado = await alterarBase((db) => {
    const indice = db.professores.findIndex((professor) => professor.id === id)
    if (indice < 0) return { ok: false as const, status: 404, erro: "Professor não encontrado." }
    const validado = validarProfessor(corpo, db.professores, id)
    if (!validado.ok) return { ok: false as const, status: 400, erro: validado.erro }
    db.professores[indice] = {
      ...db.professores[indice],
      nome: validado.dados.nome,
      email: validado.dados.email,
    }
    return { ok: true as const, visao: montarVisaoDocentes(db.professores, db.docencias) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao)
}

export async function DELETE(_request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const resultado = await alterarBase((db) => {
    const existe = db.professores.some((professor) => professor.id === id)
    if (!existe) return { ok: false as const, status: 404, erro: "Professor não encontrado." }
    db.professores = db.professores.filter((professor) => professor.id !== id)
    db.docencias = db.docencias.filter((docencia) => docencia.professorId !== id)
    return { ok: true as const, visao: montarVisaoDocentes(db.professores, db.docencias) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao)
}

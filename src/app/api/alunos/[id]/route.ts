import { connection } from "next/server"
import { alunoPublico, validarAluno } from "@/lib/alunos"
import { alterarBase } from "@/lib/store"
import { relogioBarraMansa } from "@/lib/tempo"

type Contexto = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const corpo = await request.json().catch(() => null)
  const hoje = relogioBarraMansa().data
  const resultado = await alterarBase((db) => {
    const indice = db.alunos.findIndex((aluno) => aluno.id === id)
    if (indice < 0) return { ok: false as const, status: 404, erro: "Aluno não encontrado." }
    const validado = validarAluno(corpo, db.alunos, hoje, id)
    if (!validado.ok) return { ok: false as const, status: 400, erro: validado.erro }
    db.alunos[indice] = { ...db.alunos[indice], ...validado.dados }
    return { ok: true as const, aluno: alunoPublico(db.alunos[indice]) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado)
}

export async function DELETE(_request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const resultado = await alterarBase((db) => {
    const existe = db.alunos.some((aluno) => aluno.id === id)
    if (!existe) return { ok: false as const, erro: "Aluno não encontrado." }
    db.alunos = db.alunos.filter((aluno) => aluno.id !== id)
    db.presencas = db.presencas.filter((presenca) => presenca.alunoId !== id)
    db.notas = db.notas.filter((nota) => nota.alunoId !== id)
    return { ok: true as const }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: 404 })
  return Response.json(resultado)
}

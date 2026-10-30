import { connection } from "next/server"
import { definirDocencia, montarVisaoDocentes, periodoInformado } from "@/lib/docentes"
import { alterarBase } from "@/lib/store"

export async function PUT(request: Request) {
  await connection()
  const corpo = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const periodo = periodoInformado(corpo?.periodo)
  const disciplina = typeof corpo?.disciplina === "string" ? corpo.disciplina : ""
  const professorId = corpo?.professorId === null ? null : typeof corpo?.professorId === "string" ? corpo.professorId : undefined
  if (!periodo || !disciplina || professorId === undefined) {
    return Response.json({ erro: "Informe a matéria e o professor." }, { status: 400 })
  }

  const resultado = await alterarBase((db) => {
    const definido = definirDocencia(db.docencias, db.professores, periodo, disciplina, professorId)
    if (!definido.ok) return { ok: false as const, status: 400, erro: definido.erro }
    db.docencias = definido.docencias
    return { ok: true as const, visao: montarVisaoDocentes(db.professores, db.docencias) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao)
}

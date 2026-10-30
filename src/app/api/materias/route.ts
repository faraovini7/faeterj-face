import { connection } from "next/server"
import { incluirMarcosDaDisciplina, removerMarcosDaDisciplina } from "@/lib/calendario"
import { gradeDaBase, periodoInformado, retirarMateria, validarNovaMateria, visaoDaBase } from "@/lib/docentes"
import { alterarBase } from "@/lib/store"
import type { AulaExtra } from "@/lib/tipos"

export async function POST(request: Request) {
  await connection()
  const corpo = await request.json().catch(() => null)
  const resultado = await alterarBase((db) => {
    const validado = validarNovaMateria(corpo, db.aulasExtras)
    if (!validado.ok) return { ok: false as const, status: 400, erro: validado.erro }
    const materia: AulaExtra = {
      id: crypto.randomUUID(),
      ...validado.dados,
      cadastradaEm: new Date().toISOString(),
    }
    db.aulasExtras.push(materia)
    if (materia.diaSemana && materia.bloco) {
      const aulas = gradeDaBase(db).filter(
        (aula) => aula.periodo === materia.periodo && aula.disciplina === materia.disciplina,
      )
      db.calendario = incluirMarcosDaDisciplina(db.calendario, materia.periodo, aulas, db.periodoLetivo)
    }
    return { ok: true as const, visao: visaoDaBase(db) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao, { status: 201 })
}

export async function DELETE(request: Request) {
  await connection()
  const corpo = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const periodo = periodoInformado(corpo?.periodo)
  const disciplina = typeof corpo?.disciplina === "string" ? corpo.disciplina : ""
  if (!periodo || !disciplina) {
    return Response.json({ erro: "Informe a matéria que sai da grade." }, { status: 400 })
  }
  const resultado = await alterarBase((db) => {
    const retirado = retirarMateria(db.aulasExtras, db.docencias, periodo, disciplina)
    if (!retirado.ok) return { ok: false as const, status: 400, erro: retirado.erro }
    db.aulasExtras = retirado.aulasExtras
    db.docencias = retirado.docencias
    db.calendario = removerMarcosDaDisciplina(db.calendario, periodo, retirado.disciplina)
    return { ok: true as const, visao: visaoDaBase(db) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado.visao)
}

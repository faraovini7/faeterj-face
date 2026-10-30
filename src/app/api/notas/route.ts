import { connection } from "next/server"
import { disciplinasDoPeriodo } from "@/lib/calendario"
import { gradeDaBase } from "@/lib/docentes"
import { validarNota } from "@/lib/notas"
import { alterarBase } from "@/lib/store"
import type { Nota } from "@/lib/tipos"

export async function POST(request: Request) {
  await connection()
  const corpo = (await request.json().catch(() => null)) as { alunoId?: unknown } | null
  const alunoId = typeof corpo?.alunoId === "string" ? corpo.alunoId : ""
  const resultado = await alterarBase((db) => {
    const aluno = db.alunos.find((item) => item.id === alunoId)
    if (!aluno) return { ok: false as const, status: 404, erro: "Aluno não encontrado." }
    const disciplinas = disciplinasDoPeriodo(aluno.periodo, gradeDaBase(db)).map((item) => item.disciplina)
    const validado = validarNota(corpo, disciplinas)
    if (!validado.ok) return { ok: false as const, status: 400, erro: validado.erro }

    const indice = db.notas.findIndex(
      (nota) =>
        nota.alunoId === aluno.id &&
        nota.disciplina === validado.dados.disciplina &&
        nota.avaliacao === validado.dados.avaliacao,
    )
    const nota: Nota = {
      id: indice >= 0 ? db.notas[indice].id : crypto.randomUUID(),
      alunoId: aluno.id,
      periodo: aluno.periodo,
      disciplina: validado.dados.disciplina,
      avaliacao: validado.dados.avaliacao,
      valor: validado.dados.valor,
      lancadaEm: new Date().toISOString(),
    }
    if (indice >= 0) db.notas[indice] = nota
    else db.notas.push(nota)
    return { ok: true as const, nota }
  })

  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado)
}

import { connection } from "next/server"
import { alunoPublico } from "@/lib/alunos"
import { gradeComDocentes } from "@/lib/docentes"
import { lerBase } from "@/lib/store"

export async function GET() {
  await connection()
  const db = await lerBase()
  const porAula = new Map(gradeComDocentes(db.professores, db.docencias).map((aula) => [aula.id, aula.professor]))
  const presencas = [...db.presencas].reverse().map((presenca) => {
    const aluno = db.alunos.find((item) => item.id === presenca.alunoId)
    return {
      ...presenca,
      aluno: aluno ? alunoPublico(aluno) : null,
      professor: porAula.get(presenca.aulaId) ?? null,
    }
  })
  return Response.json({ presencas })
}

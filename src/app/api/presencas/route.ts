import { connection } from "next/server"
import { alunoPublico } from "@/lib/alunos"
import { lerBase } from "@/lib/store"

export async function GET() {
  await connection()
  const db = await lerBase()
  const presencas = [...db.presencas].reverse().map((presenca) => {
    const aluno = db.alunos.find((item) => item.id === presenca.alunoId)
    return {
      ...presenca,
      aluno: aluno ? alunoPublico(aluno) : null,
    }
  })
  return Response.json({ presencas })
}

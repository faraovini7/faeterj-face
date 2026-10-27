import { connection } from "next/server"
import { alunoPublico, validarAluno } from "@/lib/alunos"
import { alterarBase, lerBase } from "@/lib/store"
import { relogioBarraMansa } from "@/lib/tempo"

export async function GET() {
  await connection()
  const db = await lerBase()
  return Response.json({ alunos: db.alunos.map(alunoPublico) })
}

export async function POST(request: Request) {
  await connection()
  const corpo = await request.json().catch(() => null)
  const hoje = relogioBarraMansa().data
  const resultado = await alterarBase((db) => {
    const validado = validarAluno(corpo, db.alunos, hoje)
    if (!validado.ok) return validado
    const aluno = {
      id: crypto.randomUUID(),
      ...validado.dados,
      descritor: null,
      foto: null,
      cadastradoEm: new Date().toISOString(),
    }
    db.alunos.push(aluno)
    return { ok: true as const, aluno: alunoPublico(aluno) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: 400 })
  return Response.json(resultado, { status: 201 })
}

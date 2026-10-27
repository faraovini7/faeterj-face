import { connection } from "next/server"
import { alunoPublico, fotoValida } from "@/lib/alunos"
import { descritorValido } from "@/lib/biometria/comparar"
import { alterarBase } from "@/lib/store"

type Contexto = { params: Promise<{ id: string }> }

export async function PUT(request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const corpo = (await request.json().catch(() => null)) as { descritor?: unknown; foto?: unknown } | null
  if (!corpo || !descritorValido(corpo.descritor)) {
    return Response.json({ erro: "A biometria recebida é inválida. Capture o rosto novamente." }, { status: 400 })
  }
  if (!fotoValida(corpo.foto)) {
    return Response.json({ erro: "A foto do rosto precisa ser uma imagem pequena." }, { status: 400 })
  }
  const resultado = await alterarBase((db) => {
    const aluno = db.alunos.find((item) => item.id === id)
    if (!aluno) return { ok: false as const, erro: "Aluno não encontrado." }
    aluno.descritor = corpo.descritor as number[]
    aluno.foto = corpo.foto as string
    return { ok: true as const, aluno: alunoPublico(aluno) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: 404 })
  return Response.json(resultado)
}

export async function DELETE(_request: Request, contexto: Contexto) {
  await connection()
  const { id } = await contexto.params
  const resultado = await alterarBase((db) => {
    const aluno = db.alunos.find((item) => item.id === id)
    if (!aluno) return { ok: false as const, erro: "Aluno não encontrado." }
    aluno.descritor = null
    aluno.foto = null
    return { ok: true as const, aluno: alunoPublico(aluno) }
  })
  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: 404 })
  return Response.json(resultado)
}

import { connection } from "next/server"
import { montarAcompanhamento } from "@/lib/acompanhamento"
import { lerBase } from "@/lib/store"
import { relogioBarraMansa } from "@/lib/tempo"

function inteiro(valor: string | null) {
  if (!valor) return null
  const numero = Number(valor)
  return Number.isInteger(numero) ? numero : null
}

export async function GET(request: Request) {
  await connection()
  const db = await lerBase()
  const relogio = relogioBarraMansa()
  const url = new URL(request.url)
  const ano = inteiro(url.searchParams.get("ano")) ?? Number(relogio.data.slice(0, 4))
  const mes = inteiro(url.searchParams.get("mes")) ?? Number(relogio.data.slice(5, 7))
  if (mes < 1 || mes > 12 || ano < 2000 || ano > 2100) {
    return Response.json({ erro: "Mês inválido." }, { status: 400 })
  }

  const pedido = url.searchParams.get("alunoId")
  const aluno = pedido ? db.alunos.find((item) => item.id === pedido) ?? null : db.alunos[0] ?? null
  if (pedido && !aluno) return Response.json({ erro: "Aluno não encontrado." }, { status: 404 })

  return Response.json(
    montarAcompanhamento({
      db,
      aluno,
      ano,
      mes,
      hoje: relogio.data,
      minutosAgora: relogio.minutos,
      hora: relogio.hora,
    }),
  )
}

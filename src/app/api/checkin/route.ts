import { connection } from "next/server"
import { alunoPublico } from "@/lib/alunos"
import { descritorValido, identificarAluno } from "@/lib/biometria/comparar"
import { gradeComDocentes } from "@/lib/docentes"
import { MODULOS, resolverCheckin, resultadoDaPresenca } from "@/lib/grade"
import { calcularIdade, idadePorExtenso } from "@/lib/idade"
import { alterarBase } from "@/lib/store"
import { relogioBarraMansa } from "@/lib/tempo"
import type { Presenca } from "@/lib/tipos"

export async function POST(request: Request) {
  await connection()
  const corpo = (await request.json().catch(() => null)) as { descritor?: unknown } | null
  if (!corpo || !descritorValido(corpo.descritor)) {
    return Response.json({ erro: "A leitura biométrica é inválida. Tente de novo." }, { status: 400 })
  }

  const relogio = relogioBarraMansa()
  const resultado = await alterarBase((db) => {
    const comBiometria = db.alunos.filter((aluno) => aluno.descritor)
    if (comBiometria.length === 0) {
      return {
        ok: false as const,
        status: 409,
        erro: "Nenhum aluno tem biometria cadastrada. Capture o rosto em Alunos.",
      }
    }
    const identificado = identificarAluno(corpo.descritor as number[], comBiometria)
    if (!identificado.reconhecido || !identificado.aluno) {
      return {
        ok: false as const,
        status: 404,
        erro: "Rosto não cadastrado. A biometria não corresponde a nenhum aluno.",
      }
    }

    const aluno = identificado.aluno
    const gradeAtual = gradeComDocentes(db.professores, db.docencias)
    const grade = resolverCheckin(aluno.periodo, relogio, gradeAtual)
    const idade = calcularIdade(aluno.nascimento, relogio.data)
    let presenca: Presenca | null = null
    let jaRegistrada = false

    if (grade.registraPresenca && grade.aula) {
      const existente = db.presencas.find(
        (item) => item.alunoId === aluno.id && item.aulaId === grade.aula!.id && item.data === relogio.data,
      )
      if (existente) {
        presenca = existente
        jaRegistrada = true
      } else {
        presenca = {
          id: crypto.randomUUID(),
          alunoId: aluno.id,
          aulaId: grade.aula.id,
          disciplina: grade.aula.disciplina,
          sala: grade.aula.sala,
          periodo: aluno.periodo,
          data: relogio.data,
          hora: relogio.hora,
          inicioAula: grade.aula.inicio,
          fimAula: grade.aula.fim,
          situacao: grade.situacao === "atraso" ? "atraso" : "pontual",
          minutosAtraso: grade.minutosAtraso,
          mensagem: grade.mensagem,
          distancia: identificado.distancia,
        }
        db.presencas.push(presenca)
      }
    }

    const gradeExibida = jaRegistrada && presenca ? resultadoDaPresenca(presenca, gradeAtual) : grade
    const mensagem = jaRegistrada && presenca
      ? `${presenca.mensagem} Presença já registrada às ${presenca.hora}.`
      : grade.mensagem

    return {
      ok: true as const,
      aluno: {
        ...alunoPublico(aluno),
        idade,
        idadeTexto: idadePorExtenso(idade),
        modulo: MODULOS[aluno.periodo],
      },
      grade: gradeExibida,
      presenca,
      jaRegistrada,
      mensagem,
      distancia: identificado.distancia,
      relogio,
    }
  })

  if (!resultado.ok) return Response.json({ erro: resultado.erro }, { status: resultado.status })
  return Response.json(resultado)
}

import { connection } from "next/server"
import { gradeDaBase, visaoDaBase } from "@/lib/docentes"
import { MODULOS, PERIODOS, resolverCheckin } from "@/lib/grade"
import { lerBase } from "@/lib/store"
import { formatarData, relogioBarraMansa, rotuloDia } from "@/lib/tempo"

export async function GET() {
  await connection()
  const db = await lerBase()
  const grade = gradeDaBase(db)
  const visao = visaoDaBase(db)
  const relogio = relogioBarraMansa()
  const nomes = new Map(db.professores.map((professor) => [professor.id, professor.nome]))
  return Response.json({
    relogio: {
      ...relogio,
      dia: rotuloDia(relogio.diaSemana),
      dataFormatada: formatarData(relogio.data),
    },
    periodos: PERIODOS.map((periodo) => ({
      periodo,
      modulo: MODULOS[periodo],
      aulas: grade.filter((aula) => aula.periodo === periodo),
      semHorario: visao.materias
        .filter((materia) => materia.periodo === periodo && materia.horarios.length === 0)
        .map((materia) => ({
          disciplina: materia.disciplina,
          professor: materia.professorId ? nomes.get(materia.professorId) ?? null : null,
          sala: materia.sala,
          cargaHoraria: materia.cargaHoraria,
        })),
      agora: resolverCheckin(periodo, relogio, grade),
    })),
  })
}

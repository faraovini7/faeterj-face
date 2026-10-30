import { connection } from "next/server"
import { gradeComDocentes } from "@/lib/docentes"
import { MODULOS, PERIODOS, resolverCheckin } from "@/lib/grade"
import { lerBase } from "@/lib/store"
import { formatarData, relogioBarraMansa, rotuloDia } from "@/lib/tempo"

export async function GET() {
  await connection()
  const db = await lerBase()
  const grade = gradeComDocentes(db.professores, db.docencias)
  const relogio = relogioBarraMansa()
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
      agora: resolverCheckin(periodo, relogio, grade),
    })),
  })
}

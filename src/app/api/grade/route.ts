import { connection } from "next/server"
import { GRADE, MODULOS, PERIODOS, resolverCheckin } from "@/lib/grade"
import { formatarData, relogioBarraMansa, rotuloDia } from "@/lib/tempo"

export async function GET() {
  await connection()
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
      aulas: GRADE.filter((aula) => aula.periodo === periodo),
      agora: resolverCheckin(periodo, relogio),
    })),
  })
}

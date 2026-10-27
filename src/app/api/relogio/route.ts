import { connection } from "next/server"
import { formatarData, relogioBarraMansa, rotuloDia } from "@/lib/tempo"

export async function GET() {
  await connection()
  const relogio = relogioBarraMansa()
  return Response.json({
    ...relogio,
    dia: rotuloDia(relogio.diaSemana),
    dataFormatada: formatarData(relogio.data),
  })
}

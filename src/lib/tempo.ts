import type { Relogio } from "./tipos"

const DIAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

const ROTULOS = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
]

export function relogioBarraMansa(agora = new Date()): Relogio {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(agora)

  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? ""

  let hora = Number(valor("hour"))
  const minuto = Number(valor("minute"))
  if (hora === 24) hora = 0

  const dia = DIAS.indexOf(valor("weekday") as (typeof DIAS)[number])

  return {
    diaSemana: dia < 0 ? 0 : dia,
    data: `${valor("year")}-${valor("month")}-${valor("day")}`,
    hora: `${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`,
    minutos: hora * 60 + minuto,
  }
}

export function rotuloDia(diaSemana: number) {
  return ROTULOS[diaSemana] ?? "dia"
}

export function formatarData(dataIso: string) {
  const [ano, mes, dia] = dataIso.split("-").map(Number)
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(ano, mes - 1, dia, 15)))
}

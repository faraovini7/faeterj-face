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

export function partesData(dataIsoValor: string) {
  const [ano, mes, dia] = dataIsoValor.split("-").map(Number)
  return { ano, mes, dia }
}

export function dataIso(ano: number, mes: number, dia: number) {
  return `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`
}

export function diaSemanaDaData(dataIsoValor: string) {
  const { ano, mes, dia } = partesData(dataIsoValor)
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
}

export function somarDias(dataIsoValor: string, dias: number) {
  const { ano, mes, dia } = partesData(dataIsoValor)
  const data = new Date(Date.UTC(ano, mes - 1, dia))
  data.setUTCDate(data.getUTCDate() + dias)
  return dataIso(data.getUTCFullYear(), data.getUTCMonth() + 1, data.getUTCDate())
}

export function dataEmBarraMansa(iso: string) {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ""
  return relogioBarraMansa(data).data
}

export function formatarData(dataIsoValor: string) {
  const { ano, mes, dia } = partesData(dataIsoValor)
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(ano, mes - 1, dia, 15)))
}

export function formatarMes(ano: number, mes: number) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(ano, mes - 1, 1, 15)))
}

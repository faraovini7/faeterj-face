import { aulasDoPeriodo, PERIODOS } from "./grade.ts"
import { dataIso, diaSemanaDaData, partesData, somarDias } from "./tempo.ts"
import type { Aula, EventoAcademico, Periodo, PeriodoLetivo, Presenca } from "./tipos"

export const PERIODO_LETIVO_PADRAO: PeriodoLetivo = {
  rotulo: "2026.2",
  inicio: "2026-08-03",
  fim: "2026-12-04",
  mediaAprovacao: 6,
  frequenciaMinima: 75,
}

const FERIADOS = [
  { data: "2026-09-07", nome: "Independência do Brasil" },
  { data: "2026-10-12", nome: "Nossa Senhora Aparecida" },
  { data: "2026-11-02", nome: "Finados" },
  { data: "2026-11-20", nome: "Consciência Negra" },
] as const

const SEMANAS = {
  trabalho1: "2026-09-14",
  av1: "2026-09-21",
  trabalho2: "2026-10-19",
  av2: "2026-11-09",
} as const

const AV3: Record<Periodo, string> = {
  1: "2026-11-30",
  2: "2026-12-01",
  3: "2026-12-02",
  4: "2026-12-03",
  5: "2026-12-04",
}

export type FrequenciaDia = "presente" | "ausente" | "parcial" | "pendente"
export type SituacaoAula = "presente" | "falta" | "pendente" | "agendada"

export type AulaDoDia = {
  aulaId: string
  disciplina: string
  professor: string | null
  sala: string
  inicio: string
  fim: string
  situacao: SituacaoAula
  horaCheckin: string | null
  atraso: boolean
}

export type DiaClassificado = {
  data: string
  diaSemana: number
  feriado: string | null
  letivo: boolean
  antesDoCadastro: boolean
  frequencia: FrequenciaDia | null
  aulas: AulaDoDia[]
  marcos: EventoAcademico[]
}

export type DiaCalendario = DiaClassificado & {
  dia: number
  noMes: boolean
  ehHoje: boolean
}

export function disciplinasDoPeriodo(periodo: Periodo, grade?: Aula[]) {
  const nomes: string[] = []
  const aulas = new Map<string, Aula[]>()
  for (const aula of aulasDoPeriodo(periodo, grade)) {
    const lista = aulas.get(aula.disciplina)
    if (!lista) {
      nomes.push(aula.disciplina)
      aulas.set(aula.disciplina, [aula])
    } else {
      lista.push(aula)
    }
  }
  return nomes.map((disciplina) => {
    const encontros = aulas.get(disciplina) ?? []
    const dias = [...new Set(encontros.map((aula) => aula.diaSemana))].sort((a, b) => a - b)
    return { disciplina, professor: encontros[0]?.professor ?? null, aulas: encontros, dias }
  })
}

export function feriadosDe(eventos: EventoAcademico[]) {
  return new Set(eventos.filter((evento) => evento.tipo === "feriado").map((evento) => evento.data))
}

export function ehDiaDeAula(data: string, periodoLetivo: PeriodoLetivo, feriados: Set<string>) {
  if (data < periodoLetivo.inicio || data > periodoLetivo.fim) return false
  const dia = diaSemanaDaData(data)
  if (dia === 0 || dia === 6) return false
  return !feriados.has(data)
}

function slug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function encontro(segunda: string, dias: number[], feriados: Set<string>, periodo: PeriodoLetivo) {
  for (const dia of dias) {
    const data = somarDias(segunda, dia - 1)
    if (feriados.has(data) || data < periodo.inicio || data > periodo.fim) continue
    return data
  }
  return null
}

function aulaNoDia(aulas: Aula[], diaSemana: number) {
  return aulas
    .filter((aula) => aula.diaSemana === diaSemana)
    .sort((a, b) => a.inicioMin - b.inicioMin)[0] ?? null
}

export function calendarioInstitucional(periodoLetivo = PERIODO_LETIVO_PADRAO): EventoAcademico[] {
  const feriados = new Set<string>(FERIADOS.map((item) => item.data))
  const eventos: EventoAcademico[] = FERIADOS.map((item) => ({
    id: `feriado-${item.data}`,
    tipo: "feriado",
    periodo: null,
    data: item.data,
    disciplina: null,
    titulo: item.nome,
    detalhe: item.nome,
    inicio: null,
    fim: null,
    sala: null,
  }))

  const etapas = [
    { segunda: SEMANAS.trabalho1, tipo: "entrega" as const, codigo: "trabalho-1", titulo: "Trabalho 1" },
    { segunda: SEMANAS.av1, tipo: "prova" as const, codigo: "av1", titulo: "AV1" },
    { segunda: SEMANAS.trabalho2, tipo: "entrega" as const, codigo: "trabalho-2", titulo: "Trabalho 2" },
    { segunda: SEMANAS.av2, tipo: "prova" as const, codigo: "av2", titulo: "AV2" },
  ]

  for (const periodo of PERIODOS) {
    for (const item of disciplinasDoPeriodo(periodo)) {
      for (const etapa of etapas) {
        const data = encontro(etapa.segunda, item.dias, feriados, periodoLetivo)
        if (!data) continue
        const aula = aulaNoDia(item.aulas, diaSemanaDaData(data))
        eventos.push({
          id: `${etapa.codigo}-p${periodo}-${slug(item.disciplina)}`,
          tipo: etapa.tipo,
          periodo,
          data,
          disciplina: item.disciplina,
          titulo: etapa.titulo,
          detalhe:
            etapa.tipo === "prova"
              ? `Prova ${etapa.titulo} de ${item.disciplina}`
              : `Entrega do ${etapa.titulo.toLowerCase()} de ${item.disciplina}`,
          inicio: aula?.inicio ?? null,
          fim: aula?.fim ?? null,
          sala: aula?.sala ?? null,
        })
      }
    }
    eventos.push({
      id: `av3-p${periodo}`,
      tipo: "prova",
      periodo,
      data: AV3[periodo],
      disciplina: null,
      titulo: "AV3",
      detalhe: "Prova substitutiva (AV3) do período",
      inicio: "19:00",
      fim: "22:30",
      sala: null,
    })
  }

  return eventos.sort((a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, "pt-BR"))
}

const ETAPAS_MATERIA = [
  { segunda: SEMANAS.trabalho1, tipo: "entrega" as const, codigo: "trabalho-1", titulo: "Trabalho 1" },
  { segunda: SEMANAS.av1, tipo: "prova" as const, codigo: "av1", titulo: "AV1" },
  { segunda: SEMANAS.trabalho2, tipo: "entrega" as const, codigo: "trabalho-2", titulo: "Trabalho 2" },
  { segunda: SEMANAS.av2, tipo: "prova" as const, codigo: "av2", titulo: "AV2" },
]

export function incluirMarcosDaDisciplina(
  eventos: EventoAcademico[],
  periodo: Periodo,
  aulas: Aula[],
  periodoLetivo: PeriodoLetivo,
) {
  if (aulas.length === 0) return eventos
  const disciplina = aulas[0].disciplina
  const dias = [...new Set(aulas.map((aula) => aula.diaSemana))].sort((a, b) => a - b)
  const feriados = feriadosDe(eventos)
  const proximos = [...eventos]
  for (const etapa of ETAPAS_MATERIA) {
    const id = `${etapa.codigo}-p${periodo}-${slug(disciplina)}`
    if (proximos.some((evento) => evento.id === id)) continue
    const data = encontro(etapa.segunda, dias, feriados, periodoLetivo)
    if (!data) continue
    const aula = aulaNoDia(aulas, diaSemanaDaData(data))
    proximos.push({
      id,
      tipo: etapa.tipo,
      periodo,
      data,
      disciplina,
      titulo: etapa.titulo,
      detalhe:
        etapa.tipo === "prova"
          ? `Prova ${etapa.titulo} de ${disciplina}`
          : `Entrega do ${etapa.titulo.toLowerCase()} de ${disciplina}`,
      inicio: aula?.inicio ?? null,
      fim: aula?.fim ?? null,
      sala: aula?.sala ?? null,
    })
  }
  return proximos.sort((a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, "pt-BR"))
}

export function removerMarcosDaDisciplina(eventos: EventoAcademico[], periodo: Periodo, disciplina: string) {
  const ids = new Set(ETAPAS_MATERIA.map((etapa) => `${etapa.codigo}-p${periodo}-${slug(disciplina)}`))
  return eventos.filter((evento) => !ids.has(evento.id))
}

function frequenciaDas(aulas: AulaDoDia[]): FrequenciaDia | null {
  const relevantes = aulas.filter((aula) => aula.situacao !== "agendada")
  if (relevantes.length === 0) return null
  const presentes = relevantes.filter((aula) => aula.situacao === "presente").length
  const faltas = relevantes.filter((aula) => aula.situacao === "falta").length
  const pendentes = relevantes.filter((aula) => aula.situacao === "pendente").length
  if (faltas > 0 && (presentes > 0 || pendentes > 0)) return "parcial"
  if (faltas > 0) return "ausente"
  if (presentes > 0) return "presente"
  if (pendentes > 0) return "pendente"
  return null
}

export function classificarDia(opcoes: {
  data: string
  hoje: string
  minutosAgora: number
  periodo: Periodo
  inicioFrequencia: string
  periodoLetivo: PeriodoLetivo
  eventos: EventoAcademico[]
  presencas: Pick<Presenca, "data" | "aulaId" | "hora" | "situacao">[]
  grade?: Aula[]
}): DiaClassificado {
  const diaSemana = diaSemanaDaData(opcoes.data)
  const feriados = feriadosDe(opcoes.eventos)
  const feriado = opcoes.eventos.find((evento) => evento.tipo === "feriado" && evento.data === opcoes.data)?.titulo ?? null
  const dentroDoPeriodo = ehDiaDeAula(opcoes.data, opcoes.periodoLetivo, feriados)
  const letivo = dentroDoPeriodo && opcoes.data >= opcoes.inicioFrequencia
  const antesDoCadastro = dentroDoPeriodo && opcoes.data < opcoes.inicioFrequencia
  const marcos = opcoes.eventos.filter(
    (evento) =>
      evento.data === opcoes.data &&
      evento.periodo === opcoes.periodo &&
      (evento.tipo === "prova" || evento.tipo === "entrega"),
  )
  const aulasGrade =
    diaSemana >= 1 && diaSemana <= 5
      ? aulasDoPeriodo(opcoes.periodo, opcoes.grade)
          .filter((aula) => aula.diaSemana === diaSemana && (!aula.contaDesde || opcoes.data >= aula.contaDesde))
          .sort((a, b) => a.inicioMin - b.inicioMin)
      : []

  const aulas: AulaDoDia[] = letivo
    ? aulasGrade.map((aula) => {
        const presenca = opcoes.presencas.find((item) => item.data === opcoes.data && item.aulaId === aula.id)
        if (presenca) {
          return {
            aulaId: aula.id,
            disciplina: aula.disciplina,
            professor: aula.professor,
            sala: aula.sala,
            inicio: aula.inicio,
            fim: aula.fim,
            situacao: "presente",
            horaCheckin: presenca.hora,
            atraso: presenca.situacao === "atraso",
          }
        }
        const encerrada = opcoes.data < opcoes.hoje || (opcoes.data === opcoes.hoje && opcoes.minutosAgora > aula.fimMin)
        const situacao: SituacaoAula = opcoes.data > opcoes.hoje ? "agendada" : encerrada ? "falta" : "pendente"
        return {
          aulaId: aula.id,
          disciplina: aula.disciplina,
          professor: aula.professor,
          sala: aula.sala,
          inicio: aula.inicio,
          fim: aula.fim,
          situacao,
          horaCheckin: null,
          atraso: false,
        }
      })
    : []

  return {
    data: opcoes.data,
    diaSemana,
    feriado,
    letivo,
    antesDoCadastro,
    frequencia: letivo && opcoes.data <= opcoes.hoje ? frequenciaDas(aulas) : null,
    aulas,
    marcos,
  }
}

export function montarMes(opcoes: {
  ano: number
  mes: number
  hoje: string
  minutosAgora: number
  periodo: Periodo
  inicioFrequencia: string
  periodoLetivo: PeriodoLetivo
  eventos: EventoAcademico[]
  presencas: Pick<Presenca, "data" | "aulaId" | "hora" | "situacao">[]
  grade?: Aula[]
}): DiaCalendario[] {
  const primeiro = dataIso(opcoes.ano, opcoes.mes, 1)
  const inicio = somarDias(primeiro, -diaSemanaDaData(primeiro))
  let datas = Array.from({ length: 42 }, (_, indice) => somarDias(inicio, indice))
  const prefixo = primeiro.slice(0, 7)
  const noMes = (data: string) => data.startsWith(prefixo)
  if (datas.slice(35).every((data) => !noMes(data))) datas = datas.slice(0, 35)
  return datas.map((data) => ({
    ...classificarDia({ ...opcoes, data }),
    dia: partesData(data).dia,
    noMes: noMes(data),
    ehHoje: data === opcoes.hoje,
  }))
}

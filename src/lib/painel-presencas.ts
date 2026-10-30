import type { Periodo } from "./tipos.ts"

export type RegistroPainel = {
  id: string
  periodo: Periodo
  data: string
  situacao: "pontual" | "atraso"
  minutosAtraso: number
  alunoNome: string
  matricula: string
  disciplina: string
}

export type FiltroPainel = {
  busca: string
  periodo: Periodo | null
  situacao: "pontual" | "atraso" | null
  data: string | null
}

export const FILTRO_INICIAL: FiltroPainel = {
  busca: "",
  periodo: null,
  situacao: null,
  data: null,
}

export type ResumoPainel = {
  total: number
  pontuais: number
  atrasos: number
  alunos: number
  mediaAtraso: number
  porPeriodo: { periodo: Periodo; total: number }[]
  porDia: { data: string; total: number; atrasos: number }[]
}

export type PontoSerie = { data: string; total: number; pontuais: number; atrasos: number }

function buscaConfere(registro: RegistroPainel, busca: string) {
  const texto = busca.trim().toLowerCase()
  if (!texto) return true
  return [registro.alunoNome, registro.matricula, registro.disciplina].some((campo) =>
    campo.toLowerCase().includes(texto),
  )
}

export function filtrarPresencas(registros: RegistroPainel[], filtro: FiltroPainel) {
  return registros.filter((registro) => {
    if (!buscaConfere(registro, filtro.busca)) return false
    if (filtro.periodo && registro.periodo !== filtro.periodo) return false
    if (filtro.situacao && registro.situacao !== filtro.situacao) return false
    if (filtro.data && registro.data !== filtro.data) return false
    return true
  })
}

function resumir(registros: RegistroPainel[], dias: number): ResumoPainel {
  const alunos = new Set<string>()
  const porPeriodo = new Map<Periodo, number>()
  const porDia = new Map<string, { total: number; atrasos: number }>()
  let pontuais = 0
  let atrasos = 0
  let somaAtraso = 0
  for (const registro of registros) {
    alunos.add(`${registro.matricula}|${registro.alunoNome}`)
    if (registro.situacao === "atraso") {
      atrasos += 1
      somaAtraso += registro.minutosAtraso
    } else pontuais += 1
    porPeriodo.set(registro.periodo, (porPeriodo.get(registro.periodo) ?? 0) + 1)
    const dia = porDia.get(registro.data) ?? { total: 0, atrasos: 0 }
    dia.total += 1
    if (registro.situacao === "atraso") dia.atrasos += 1
    porDia.set(registro.data, dia)
  }
  return {
    total: registros.length,
    pontuais,
    atrasos,
    alunos: alunos.size,
    mediaAtraso: atrasos === 0 ? 0 : Math.round(somaAtraso / atrasos),
    porPeriodo: ([1, 2, 3, 4, 5] as Periodo[]).map((periodo) => ({
      periodo,
      total: porPeriodo.get(periodo) ?? 0,
    })),
    porDia: [...porDia.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, dias)
      .map(([data, contagem]) => ({ data, ...contagem })),
  }
}

export function resumoDoRecorte(registros: RegistroPainel[], filtro: FiltroPainel) {
  const base = filtrarPresencas(registros, { ...filtro, situacao: null, periodo: null, data: null })
  const semSituacao = filtrarPresencas(registros, { ...filtro, situacao: null })
  const semPeriodo = filtrarPresencas(registros, { ...filtro, periodo: null })
  const semDia = filtrarPresencas(registros, { ...filtro, data: null })
  const dias = resumir(semDia, 14).porDia
  const serie: PontoSerie[] = [...dias].reverse().map((dia) => ({
    data: dia.data,
    total: dia.total,
    atrasos: dia.atrasos,
    pontuais: dia.total - dia.atrasos,
  }))
  return {
    cartoes: resumir(semSituacao, 1),
    periodos: resumir(semPeriodo, 1).porPeriodo,
    dias: dias.slice(0, 8),
    serie,
    base: base.length,
  }
}

import { gradeComDocentes } from "./docentes.ts"
import { calcularIdade, idadePorExtenso } from "./idade.ts"
import { disciplinasDoPeriodo, feriadosDe, montarMes, type DiaCalendario } from "./calendario.ts"
import {
  analisarMateria,
  avisoResumoNotas,
  contarFrequencia,
  formatarNota,
  inicioFrequenciaAluno,
  juntar,
  resumirFrequencia,
  ROTULO_AVALIACAO,
  textoPercentual,
  type FrequenciaVisao,
} from "./desempenho.ts"
import { MODULOS } from "./grade.ts"
import { formatarData, formatarMes } from "./tempo.ts"
import type { Aluno, Avaliacao, Database, EventoAcademico, Periodo } from "./tipos"

const AVALIACOES_EXIBIDAS: Avaliacao[] = ["trabalho-1", "av1", "trabalho-2", "av2", "av3"]

export type MateriaVisao = {
  disciplina: string
  professor: string | null
  notas: { avaliacao: Avaliacao; rotulo: string; valor: number | null; valorTexto: string }[]
  media: number | null
  mediaTexto: string
  situacao: "na-media" | "abaixo" | "sem-nota"
  faltamPontos: number | null
  aviso: string
  frequencia: FrequenciaVisao
}

export type RespostaAcompanhamento = {
  relogio: { data: string; hora: string }
  criterioTexto: string
  periodoTexto: string
  avaliacoes: { id: Avaliacao; rotulo: string }[]
  alunos: { id: string; nome: string; matricula: string; periodo: Periodo }[]
  aluno: {
    id: string
    nome: string
    matricula: string
    email: string
    periodo: Periodo
    modulo: string
    idadeTexto: string
  } | null
  frequencia: FrequenciaVisao | null
  avisoMaterias: string | null
  resumoNotas: { naMedia: number; abaixo: number; semNota: number; aviso: string }
  materias: MateriaVisao[]
  proximos: EventoAcademico[]
  calendario: {
    ano: number
    mes: number
    rotuloMes: string
    podeAnterior: boolean
    podeProximo: boolean
    dias: DiaCalendario[]
    resumo: { presentes: number; ausentes: number; parciais: number }
  }
}

function indiceMes(ano: number, mes: number) {
  return ano * 12 + mes
}

function temPresenca(presencas: { data: string; aulaId: string }[]) {
  const chaves = new Set(presencas.map((presenca) => `${presenca.data}|${presenca.aulaId}`))
  return (data: string, aulaId: string) => chaves.has(`${data}|${aulaId}`)
}

export function montarAcompanhamento(opcoes: {
  db: Database
  aluno: Aluno | null
  ano: number
  mes: number
  hoje: string
  minutosAgora: number
  hora: string
}): RespostaAcompanhamento {
  const periodo = opcoes.db.periodoLetivo
  const eventos = opcoes.db.calendario
  const [anoInicio, mesInicio] = periodo.inicio.split("-").map(Number)
  const [anoFim, mesFim] = periodo.fim.split("-").map(Number)
  const indice = indiceMes(opcoes.ano, opcoes.mes)
  const diasVazios = montarMes({
    ano: opcoes.ano,
    mes: opcoes.mes,
    hoje: opcoes.hoje,
    minutosAgora: opcoes.minutosAgora,
    periodo: 1,
    inicioFrequencia: "9999-12-31",
    periodoLetivo: periodo,
    eventos,
    presencas: [],
  }).map((dia) => ({ ...dia, letivo: false, frequencia: null, aulas: [], marcos: [] }))

  const base: RespostaAcompanhamento = {
    relogio: { data: opcoes.hoje, hora: opcoes.hora },
    criterioTexto: `Média de aprovação ${formatarNota(periodo.mediaAprovacao)} e frequência mínima de ${textoPercentual(periodo.frequenciaMinima)}%.`,
    periodoTexto: `${periodo.rotulo} · ${formatarData(periodo.inicio)} a ${formatarData(periodo.fim)}`,
    avaliacoes: AVALIACOES_EXIBIDAS.map((id) => ({ id, rotulo: ROTULO_AVALIACAO[id] })),
    alunos: opcoes.db.alunos.map((aluno) => ({
      id: aluno.id,
      nome: aluno.nome,
      matricula: aluno.matricula,
      periodo: aluno.periodo,
    })),
    aluno: null,
    frequencia: null,
    avisoMaterias: null,
    resumoNotas: { naMedia: 0, abaixo: 0, semNota: 0, aviso: "Nenhum aluno cadastrado na base da instituição." },
    materias: [],
    proximos: [],
    calendario: {
      ano: opcoes.ano,
      mes: opcoes.mes,
      rotuloMes: formatarMes(opcoes.ano, opcoes.mes),
      podeAnterior: indice > indiceMes(anoInicio, mesInicio),
      podeProximo: indice < indiceMes(anoFim, mesFim),
      dias: diasVazios,
      resumo: { presentes: 0, ausentes: 0, parciais: 0 },
    },
  }

  if (!opcoes.aluno) return base

  const aluno = opcoes.aluno
  const feriados = feriadosDe(eventos)
  const inicio = inicioFrequenciaAluno(aluno.cadastradoEm, periodo)
  const presencas = opcoes.db.presencas.filter((presenca) => presenca.alunoId === aluno.id)
  const consulta = temPresenca(presencas)
  const grade = gradeComDocentes(opcoes.db.professores ?? [], opcoes.db.docencias ?? [])
  const frequencia = resumirFrequencia(
    contarFrequencia({
      aulas: disciplinasDoPeriodo(aluno.periodo, grade).flatMap((item) => item.aulas),
      inicio,
      fim: periodo.fim,
      hoje: opcoes.hoje,
      minutosAgora: opcoes.minutosAgora,
      feriados,
      temPresenca: consulta,
    }),
    periodo.frequenciaMinima,
  )

  const notas = opcoes.db.notas.filter((nota) => nota.alunoId === aluno.id && nota.periodo === aluno.periodo)
  const materias = disciplinasDoPeriodo(aluno.periodo, grade).map((item) => {
    const valores: Partial<Record<Avaliacao, number>> = {}
    for (const nota of notas) {
      if (nota.disciplina === item.disciplina) valores[nota.avaliacao] = nota.valor
    }
    const analise = analisarMateria(valores, periodo.mediaAprovacao)
    return {
      disciplina: item.disciplina,
      professor: item.professor,
      notas: AVALIACOES_EXIBIDAS.map((id) => ({
        avaliacao: id,
        rotulo: ROTULO_AVALIACAO[id],
        valor: valores[id] ?? null,
        valorTexto: valores[id] == null ? "—" : formatarNota(valores[id]),
      })),
      media: analise.media,
      mediaTexto: analise.media == null ? "—" : formatarNota(analise.media),
      situacao: analise.situacao,
      faltamPontos: analise.faltamPontos,
      aviso: analise.aviso,
      frequencia: resumirFrequencia(
        contarFrequencia({
          aulas: item.aulas,
          inicio,
          fim: periodo.fim,
          hoje: opcoes.hoje,
          minutosAgora: opcoes.minutosAgora,
          feriados,
          temPresenca: consulta,
        }),
        periodo.frequenciaMinima,
      ),
    }
  })

  const naMedia = materias.filter((materia) => materia.situacao === "na-media").length
  const abaixo = materias.filter((materia) => materia.situacao === "abaixo").length
  const semNota = materias.filter((materia) => materia.situacao === "sem-nota").length
  const criticas = materias.filter(
    (materia) => materia.frequencia.situacao === "abaixo" || materia.frequencia.situacao === "irrecuperavel",
  )
  const dias = montarMes({
    ano: opcoes.ano,
    mes: opcoes.mes,
    hoje: opcoes.hoje,
    minutosAgora: opcoes.minutosAgora,
    periodo: aluno.periodo,
    inicioFrequencia: inicio,
    periodoLetivo: periodo,
    eventos,
    presencas,
    grade,
  })
  const doMes = dias.filter((dia) => dia.noMes)
  const marcosPeriodo = eventos.filter(
    (evento) => evento.periodo === aluno.periodo && (evento.tipo === "prova" || evento.tipo === "entrega"),
  )

  return {
    ...base,
    aluno: {
      id: aluno.id,
      nome: aluno.nome,
      matricula: aluno.matricula,
      email: aluno.email,
      periodo: aluno.periodo,
      modulo: MODULOS[aluno.periodo],
      idadeTexto: idadePorExtenso(calcularIdade(aluno.nascimento, opcoes.hoje)),
    },
    frequencia,
    avisoMaterias:
      criticas.length > 0
        ? `Frequência abaixo de ${textoPercentual(periodo.frequenciaMinima)}% em ${juntar(criticas.map((materia) => materia.disciplina))}.`
        : null,
    resumoNotas: { naMedia, abaixo, semNota, aviso: avisoResumoNotas(naMedia, abaixo, semNota) },
    materias,
    proximos: marcosPeriodo.filter((evento) => evento.data >= opcoes.hoje).slice(0, 6),
    calendario: {
      ...base.calendario,
      dias,
      resumo: {
        presentes: doMes.filter((dia) => dia.frequencia === "presente").length,
        ausentes: doMes.filter((dia) => dia.frequencia === "ausente").length,
        parciais: doMes.filter((dia) => dia.frequencia === "parcial").length,
      },
    },
  }
}

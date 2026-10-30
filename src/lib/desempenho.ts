import { dataEmBarraMansa, diaSemanaDaData, somarDias } from "./tempo.ts"
import type { Aula, Avaliacao, PeriodoLetivo } from "./tipos"

export const AVALIACOES_MEDIA: Avaliacao[] = ["trabalho-1", "av1", "trabalho-2", "av2"]

export const ROTULO_AVALIACAO: Record<Avaliacao, string> = {
  "trabalho-1": "Trabalho 1",
  av1: "AV1",
  "trabalho-2": "Trabalho 2",
  av2: "AV2",
  av3: "AV3",
}

export type SituacaoFrequencia = "ok" | "abaixo" | "irrecuperavel" | "aguardando"
export type SituacaoNota = "na-media" | "abaixo" | "sem-nota"

export type ContagemFrequencia = {
  presentes: number
  faltas: number
  encerradas: number
  restantes: number
  total: number
}

export type FrequenciaVisao = ContagemFrequencia & {
  percentual: number | null
  percentualTexto: string
  faltasAindaPermitidas: number | null
  situacao: SituacaoFrequencia
  aviso: string
}

export type AnaliseMateria = {
  media: number | null
  situacao: SituacaoNota
  faltamPontos: number | null
  aviso: string
}

export function arredondarNota(valor: number) {
  return Math.round(valor * 10) / 10
}

export function formatarNota(valor: number) {
  return arredondarNota(valor).toFixed(1).replace(".", ",")
}

export function formatarPontos(valor: number) {
  const texto = formatarNota(valor)
  return Math.abs(arredondarNota(valor) - 1) < 0.001 ? `${texto} ponto` : `${texto} pontos`
}

export function formatarPercentualMedido(parte: number, total: number) {
  if (total <= 0) return 0
  return Math.round((parte * 1000) / total) / 10
}

export function textoPercentual(valor: number) {
  const arredondado = arredondarNota(valor)
  return Number.isInteger(arredondado) ? String(arredondado) : arredondado.toFixed(1).replace(".", ",")
}

export function juntar(itens: string[]) {
  if (itens.length === 0) return ""
  if (itens.length === 1) return itens[0]
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`
}

export function inicioFrequenciaAluno(cadastradoEm: string, periodo: PeriodoLetivo) {
  const data = dataEmBarraMansa(cadastradoEm)
  if (!data || data < periodo.inicio) return periodo.inicio
  return data
}

export function contarFrequencia(opcoes: {
  aulas: Aula[]
  inicio: string
  fim: string
  hoje: string
  minutosAgora: number
  feriados: ReadonlySet<string>
  temPresenca: (data: string, aulaId: string) => boolean
}): ContagemFrequencia {
  let presentes = 0
  let encerradas = 0
  let total = 0
  if (opcoes.inicio <= opcoes.fim) {
    for (const aula of opcoes.aulas) {
      const inicio = aula.contaDesde && aula.contaDesde > opcoes.inicio ? aula.contaDesde : opcoes.inicio
      if (inicio > opcoes.fim) continue
      const delta = (aula.diaSemana - diaSemanaDaData(inicio) + 7) % 7
      let data = somarDias(inicio, delta)
      while (data <= opcoes.fim) {
        if (!opcoes.feriados.has(data)) {
          total += 1
          const acabou = data < opcoes.hoje || (data === opcoes.hoje && opcoes.minutosAgora > aula.fimMin)
          const presente = opcoes.temPresenca(data, aula.id)
          if (presente || acabou) {
            encerradas += 1
            if (presente) presentes += 1
          }
        }
        data = somarDias(data, 7)
      }
    }
  }
  return {
    presentes,
    faltas: encerradas - presentes,
    encerradas,
    restantes: total - encerradas,
    total,
  }
}

function aulasTexto(quantidade: number) {
  return quantidade === 1 ? "1 aula" : `${quantidade} aulas`
}

function textoMinima(minima: number) {
  return textoPercentual(minima)
}

export function resumirFrequencia(contagem: ContagemFrequencia, minima = 75): FrequenciaVisao {
  const percentual = contagem.encerradas === 0 ? null : formatarPercentualMedido(contagem.presentes, contagem.encerradas)
  const necessarias = contagem.total === 0 ? 0 : Math.ceil((contagem.total * minima) / 100)
  const faltasAindaPermitidas = contagem.total === 0 ? null : contagem.total - necessarias - contagem.faltas
  const maximo =
    contagem.total === 0 ? null : formatarPercentualMedido(contagem.presentes + contagem.restantes, contagem.total)
  let situacao: SituacaoFrequencia = "aguardando"
  if (contagem.total > 0 && contagem.encerradas > 0) {
    if ((faltasAindaPermitidas ?? 0) < 0) situacao = "irrecuperavel"
    else if ((percentual ?? 0) < minima) situacao = "abaixo"
    else situacao = "ok"
  }

  const limite = textoMinima(minima)
  let aviso = `A frequência ainda não tem aula encerrada. O mínimo no período é ${limite}%.`
  if (situacao === "ok" && percentual !== null && faltasAindaPermitidas !== null) {
    const folga =
      faltasAindaPermitidas === 0
        ? "Não pode mais faltar nenhuma aula."
        : `Pode faltar mais ${aulasTexto(faltasAindaPermitidas)} sem ficar abaixo de ${limite}%.`
    aviso = `Frequência de ${textoPercentual(percentual)}%, dentro do mínimo de ${limite}%. ${folga}`
  } else if (situacao === "abaixo" && percentual !== null && faltasAindaPermitidas !== null) {
    const folga =
      faltasAindaPermitidas === 0
        ? "Para chegar ao mínimo até o fim do período, não pode mais faltar nenhuma aula."
        : `Para chegar ao mínimo até o fim do período, pode faltar no máximo mais ${aulasTexto(faltasAindaPermitidas)}.`
    aviso = `Frequência de ${textoPercentual(percentual)}%, abaixo do mínimo de ${limite}%. ${folga}`
  } else if (situacao === "irrecuperavel" && percentual !== null && maximo !== null) {
    aviso = `Frequência de ${textoPercentual(percentual)}%, abaixo do mínimo de ${limite}%. Mesmo com presença em todas as aulas restantes, a frequência ficaria em no máximo ${textoPercentual(maximo)}%, sem atingir ${limite}%.`
  }

  return {
    ...contagem,
    percentual,
    percentualTexto: percentual === null ? "—" : `${textoPercentual(percentual)}%`,
    faltasAindaPermitidas,
    situacao,
    aviso,
  }
}

function notaNecessaria(valor: number) {
  if (valor <= 0) return 0
  return Math.ceil(valor * 10 - 1e-9) / 10
}

function aplicarAv3(valores: Partial<Record<Avaliacao, number>>) {
  const av1 = valores.av1
  const av2 = valores.av2
  const av3 = valores.av3
  if (av1 == null || av2 == null || av3 == null) return { valores, substituiu: null as "AV1" | "AV2" | null }
  if (av1 <= av2 && av3 > av1) return { valores: { ...valores, av1: av3 }, substituiu: "AV1" as const }
  if (av2 < av1 && av3 > av2) return { valores: { ...valores, av2: av3 }, substituiu: "AV2" as const }
  return { valores, substituiu: null }
}

export function analisarMateria(valores: Partial<Record<Avaliacao, number>>, mediaAlvo = 6): AnaliseMateria {
  const efetivo = aplicarAv3(valores)
  const lancadas = AVALIACOES_MEDIA.filter((id) => efetivo.valores[id] != null)
  if (lancadas.length === 0) {
    return {
      media: null,
      situacao: "sem-nota",
      faltamPontos: null,
      aviso: "Sem notas lançadas nesta matéria.",
    }
  }

  const soma = lancadas.reduce((total, id) => total + (efetivo.valores[id] ?? 0), 0)
  const media = arredondarNota(soma / lancadas.length)
  const restantes = AVALIACOES_MEDIA.filter((id) => valores[id] == null)
  const alvo = formatarNota(mediaAlvo)
  const mediaTexto = formatarNota(media)
  const substituicao = efetivo.substituiu ? ` A AV3 substituiu a ${efetivo.substituiu}.` : ""
  const dentro = media + 1e-9 >= mediaAlvo
  const parcial = restantes.length > 0
  const rotuloMedia = parcial ? `Média parcial ${mediaTexto}` : `Média ${mediaTexto}`

  if (dentro) {
    return {
      media,
      situacao: "na-media",
      faltamPontos: null,
      aviso: `${rotuloMedia}, dentro da média de ${alvo}.${substituicao}`,
    }
  }

  const faltamPontos = arredondarNota(mediaAlvo - media)
  const faltaTexto =
    Math.abs(faltamPontos - 1) < 0.001
      ? `Falta ${formatarPontos(faltamPontos)}`
      : `Faltam ${formatarPontos(faltamPontos)}`
  let complemento = ""
  if (restantes.length > 0) {
    const necessaria = notaNecessaria((mediaAlvo * AVALIACOES_MEDIA.length - soma) / restantes.length)
    const rotulos = restantes.map((id) => ROTULO_AVALIACAO[id])
    if (necessaria > 10) {
      complemento = " Mesmo com 10,0 nas avaliações restantes, a média não chega ao mínimo."
    } else if (restantes.length === 1) {
      complemento = ` Na ${rotulos[0]}, precisa tirar pelo menos ${formatarNota(necessaria)}.`
    } else {
      complemento = ` Nas avaliações que faltam (${juntar(rotulos)}), precisa tirar em média pelo menos ${formatarNota(necessaria)}.`
    }
  } else if (!efetivo.substituiu) {
    const pior = (valores.av1 ?? 0) <= (valores.av2 ?? 0) ? (valores.av1 ?? 0) : (valores.av2 ?? 0)
    const necessaria = notaNecessaria(mediaAlvo * AVALIACOES_MEDIA.length - (soma - pior))
    complemento =
      necessaria > 10
        ? " Nem a AV3 com 10,0 alcança a média."
        : ` Na AV3, precisa tirar pelo menos ${formatarNota(necessaria)} para substituir a menor prova.`
  }

  return {
    media,
    situacao: "abaixo",
    faltamPontos,
    aviso: `${rotuloMedia}. ${faltaTexto} para a média de ${alvo}.${complemento}${substituicao}`,
  }
}

export function avisoResumoNotas(naMedia: number, abaixo: number, semNota: number) {
  const partes: string[] = []
  if (naMedia === 1) partes.push("1 matéria está dentro da média")
  else if (naMedia > 1) partes.push(`${naMedia} matérias estão dentro da média`)
  if (abaixo === 1) partes.push("1 matéria ainda não chega à média")
  else if (abaixo > 1) partes.push(`${abaixo} matérias ainda não chegam à média`)
  if (semNota === 1) partes.push("1 matéria está sem nota")
  else if (semNota > 1) partes.push(`${semNota} matérias estão sem nota`)
  if (partes.length === 0) return "Nenhuma matéria em curso neste período."
  if (abaixo > 0) partes.push("o detalhe mostra quantos pontos faltam")
  const texto = juntar(partes)
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`
}

import type { Aula, Periodo, Relogio, ResultadoGrade } from "./tipos"

export const ANTECEDENCIA_MINUTOS = 15

export const MODULOS: Record<Periodo, string> = {
  1: "Módulo Básico",
  2: "Módulo Web Design",
  3: "Módulo Gestão de Negócios",
  4: "Módulo Empreendedorismo Digital",
  5: "Módulo Desenvolvimento de Sistemas Web",
}

export const PERIODOS: Periodo[] = [1, 2, 3, 4, 5]

const BLOCOS = {
  1: { inicio: "19:00", fim: "20:40", inicioMin: 19 * 60, fimMin: 20 * 60 + 40 },
  2: { inicio: "20:50", fim: "22:30", inicioMin: 20 * 60 + 50, fimMin: 22 * 60 + 30 },
} as const

type Bloco = keyof typeof BLOCOS

function aula(
  periodo: Periodo,
  diaSemana: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  cargaHoraria: string,
  professor: string | null = null,
): Aula {
  const faixa = BLOCOS[bloco]
  return {
    id: `p${periodo}-d${diaSemana}-b${bloco}`,
    periodo,
    diaSemana,
    disciplina,
    professor,
    sala,
    cargaHoraria,
    modulo: MODULOS[periodo],
    ...faixa,
  }
}

const p1 = (
  dia: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  carga: string,
  professor: string | null = null,
) => aula(1, dia, bloco, disciplina, sala, carga, professor)
const p2 = (
  dia: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  carga: string,
  professor: string | null = null,
) => aula(2, dia, bloco, disciplina, sala, carga, professor)
const p3 = (
  dia: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  carga: string,
  professor: string | null = null,
) => aula(3, dia, bloco, disciplina, sala, carga, professor)
const p4 = (
  dia: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  carga: string,
  professor: string | null = null,
) => aula(4, dia, bloco, disciplina, sala, carga, professor)
const p5 = (
  dia: Aula["diaSemana"],
  bloco: Bloco,
  disciplina: string,
  sala: string,
  carga: string,
  professor: string | null = null,
) => aula(5, dia, bloco, disciplina, sala, carga, professor)

export const GRADE: Aula[] = [
  p1(1, 1, "Metodologia da Pesquisa Científico-Tecnológica", "Sala 2", "60 horas"),
  p1(1, 2, "Português Instrumental", "Sala 2", "60 horas"),
  p1(2, 1, "Inglês Instrumental", "Sala 4", "40 horas", "Pablo Cotrim"),
  p1(2, 2, "Algoritmos e Linguagem de Programação I", "Laboratório de Informática", "120 horas", "Vinicius Almeida"),
  p1(3, 1, "Algoritmos e Linguagem de Programação I", "Laboratório de Informática", "120 horas", "Vinicius Almeida"),
  p1(3, 2, "Introdução à Lógica", "Sala 2", "60 horas", "Ana Claudia Valentin"),
  p1(4, 1, "Organização de Computadores", "Laboratório de Redes", "40 horas"),
  p1(4, 2, "Matemática Aplicada", "Sala 4", "60 horas", "Alini Reis"),
  p1(5, 1, "Fundamentos de Sistemas Operacionais", "Laboratório de Redes", "60 horas", "Diogo Toral"),
  p1(5, 2, "Matemática Aplicada", "Sala 4", "60 horas", "Alini Reis"),

  p2(1, 1, "Algoritmos e Linguagem de Programação II", "Laboratório de Informática", "60 horas"),
  p2(1, 2, "Engenharia de Software e da Usabilidade", "Sala 4", "60 horas"),
  p2(2, 1, "Modelagem conceitual de dados", "Laboratório de Informática", "60 horas", "Paulo Canedo"),
  p2(2, 2, "Programação e Design para Web I", "Laboratório de Informática", "60 horas"),
  p2(3, 1, "Estatística Aplicada", "Sala 2", "40 horas"),
  p2(3, 2, "Gestão Ambiental e responsabilidade Social", "Sala 6", "40 horas"),
  p2(4, 1, "Fundamentos de Redes de computadores", "Laboratório de Redes", "80 horas", "Edgar"),
  p2(4, 2, "Fundamentos de Estruturas de Dados", "Laboratório de Informática", "40 horas"),
  p2(5, 1, "Introdução à Administração", "Sala 4", "60 horas"),
  p2(5, 2, "Programação e Design para Web I", "Laboratório de Informática", "60 horas"),

  p3(1, 1, "Programação e Design para Web II", "Laboratório de Informática", "80 horas"),
  p3(1, 2, "Mídias Digitais", "Laboratório de Informática", "60 horas"),
  p3(2, 1, "Gestão de Projetos Inovadores", "Sala 4", "60 horas"),
  p3(2, 2, "Gestão de Projeto de Banco de Dados", "Laboratório de Informática", "60 horas"),
  p3(3, 1, "Análise e Projeto de Sistemas", "Sala 2", "120 horas"),
  p3(3, 2, "Análise e Projeto de Sistemas", "Sala 2", "120 horas"),
  p3(4, 1, "Gestão de Processos", "Sala 6", "60 horas"),
  p3(4, 2, "Ética e Cidadania", "Sala 4", "60 horas", "Claudinéia"),
  p3(5, 1, "Programação e Design para Web II", "Laboratório de Informática", "80 horas"),
  p3(5, 2, "Gestão de Projetos Inovadores", "Sala 4", "60 horas"),

  p4(1, 1, "Empreendedorismo Digital", "Sala 2", "60 horas"),
  p4(1, 2, "Programação Cliente/Servidor", "Laboratório de Informática", "60 horas"),
  p4(2, 1, "Eletiva I", "Sala 6", "40 horas"),
  p4(2, 2, "Gestão de Sistemas Digitais na WEB", "Laboratório de Informática", "60 horas"),
  p4(3, 1, "Projeto Integrador I", "Laboratório de Informática", "80 horas", "Laila Alves"),
  p4(3, 2, "Programação para Dispositivos Móveis", "Laboratório de Informática", "80 horas"),
  p4(4, 1, "Comércio Eletrônico e Marketing Digital", "Sala 4", "60 horas"),
  p4(4, 2, "Segurança em Sistemas Computacionais", "Laboratório de Redes", "60 horas"),
  p4(5, 1, "Projeto Integrador I", "Laboratório de Informática", "80 horas", "Laila Alves"),
  p4(5, 2, "Programação para Dispositivos Móveis", "Laboratório de Informática", "80 horas"),

  p5(1, 1, "Programação e Design para Web III", "Laboratório de Informática", "80 horas"),
  p5(1, 2, "Legislação em negócios digitais", "Sala 4", "40 horas"),
  p5(2, 1, "Logística e Economia Digital", "Sala 6", "40 horas"),
  p5(2, 2, "Governança de TI", "Sala 2", "60 horas"),
  p5(3, 1, "Projeto Integrador II", "Laboratório de Informática", "80 horas", "Laila Alves"),
  p5(3, 2, "Eletiva II", "Sala 6", "40 horas"),
  p5(4, 1, "Qualidade e Testes de Software", "Laboratório de Informática", "60 horas", "Diogo Toral"),
  p5(4, 2, "Programação e Design para Web III", "Laboratório de Informática", "80 horas"),
  p5(5, 1, "Governança de TI", "Sala 2", "60 horas"),
  p5(5, 2, "Projeto Integrador II", "Laboratório de Informática", "80 horas", "Laila Alves"),
]

export function aulaAgendada(entrada: {
  id: string
  periodo: Periodo
  diaSemana: Aula["diaSemana"]
  bloco: 1 | 2
  disciplina: string
  sala: string
  cargaHoraria: string
  professor?: string | null
  contaDesde?: string
}): Aula {
  const faixa = BLOCOS[entrada.bloco]
  return {
    id: entrada.id,
    periodo: entrada.periodo,
    diaSemana: entrada.diaSemana,
    disciplina: entrada.disciplina,
    professor: entrada.professor ?? null,
    sala: entrada.sala,
    cargaHoraria: entrada.cargaHoraria,
    modulo: MODULOS[entrada.periodo],
    ...(entrada.contaDesde ? { contaDesde: entrada.contaDesde } : {}),
    ...faixa,
  }
}

export function faixaDoBloco(bloco: 1 | 2) {
  return BLOCOS[bloco]
}

export function aulasDoPeriodo(periodo: Periodo, grade: Aula[] = GRADE) {
  return grade.filter((aulaAtual) => aulaAtual.periodo === periodo)
}

function textoAtraso(minutos: number) {
  return minutos === 1 ? "1 minuto" : `${minutos} minutos`
}

export function resolverCheckin(periodo: Periodo, relogio: Relogio, grade: Aula[] = GRADE): ResultadoGrade {
  const aulasDia = grade.filter(
    (aulaAtual) => aulaAtual.periodo === periodo && aulaAtual.diaSemana === relogio.diaSemana,
  ).sort((a, b) => a.inicioMin - b.inicioMin)

  if (relogio.diaSemana === 0 || relogio.diaSemana === 6) {
    return {
      situacao: "sem-aula",
      aula: null,
      minutosAtraso: 0,
      registraPresenca: false,
      rotuloAula: "Sem aula na grade",
      mensagem: "Não há aula na grade aos sábados e domingos.",
    }
  }

  if (aulasDia.length === 0) {
    return {
      situacao: "sem-aula",
      aula: null,
      minutosAtraso: 0,
      registraPresenca: false,
      rotuloAula: "Sem aula na grade",
      mensagem: "Não há aula na grade deste período hoje.",
    }
  }

  const emAndamento = aulasDia.find(
    (aulaAtual) => relogio.minutos >= aulaAtual.inicioMin && relogio.minutos <= aulaAtual.fimMin,
  )

  if (emAndamento) {
    const minutosAtraso = relogio.minutos - emAndamento.inicioMin
    if (minutosAtraso > 0) {
      return {
        situacao: "atraso",
        aula: emAndamento,
        minutosAtraso,
        registraPresenca: true,
        rotuloAula: "Aula deste horário",
        mensagem: `Atraso de ${textoAtraso(minutosAtraso)}. A aula de ${emAndamento.disciplina} começou às ${emAndamento.inicio} e o check-in foi feito depois do início.`,
      }
    }
    return {
      situacao: "pontual",
      aula: emAndamento,
      minutosAtraso: 0,
      registraPresenca: true,
      rotuloAula: "Aula deste horário",
      mensagem: `Check-in no horário. A aula de ${emAndamento.disciplina} está começando às ${emAndamento.inicio}.`,
    }
  }

  const antecipada = [...aulasDia]
    .reverse()
    .find(
      (aulaAtual) =>
        relogio.minutos >= aulaAtual.inicioMin - ANTECEDENCIA_MINUTOS &&
        relogio.minutos < aulaAtual.inicioMin,
    )

  if (antecipada) {
    return {
      situacao: "pontual",
      aula: antecipada,
      minutosAtraso: 0,
      registraPresenca: true,
      rotuloAula: "Aula deste horário",
      mensagem: `Check-in no horário, antes do início. A aula de ${antecipada.disciplina} começa às ${antecipada.inicio}.`,
    }
  }

  const proxima = aulasDia.find((aulaAtual) => aulaAtual.inicioMin > relogio.minutos)
  if (proxima) {
    return {
      situacao: "sem-aula",
      aula: proxima,
      minutosAtraso: 0,
      registraPresenca: false,
      rotuloAula: "Próxima aula de hoje",
      mensagem: `Não há aula em andamento neste horário. A próxima aula de hoje é ${proxima.disciplina}, com início às ${proxima.inicio}.`,
    }
  }

  const ultima = aulasDia[aulasDia.length - 1]
  return {
    situacao: "encerrado",
    aula: ultima,
    minutosAtraso: 0,
    registraPresenca: false,
    rotuloAula: "Última aula de hoje",
    mensagem: `A grade de hoje já encerrou. A última aula foi ${ultima.disciplina}, até ${ultima.fim}.`,
  }
}

export function resultadoDaPresenca(
  presenca: {
    aulaId: string
    situacao: "pontual" | "atraso"
    minutosAtraso: number
    mensagem: string
  },
  grade: Aula[] = GRADE,
): ResultadoGrade {
  return {
    situacao: presenca.situacao,
    aula: grade.find((aulaAtual) => aulaAtual.id === presenca.aulaId) ?? null,
    minutosAtraso: presenca.minutosAtraso,
    registraPresenca: true,
    rotuloAula: "Aula deste horário",
    mensagem: presenca.mensagem,
  }
}

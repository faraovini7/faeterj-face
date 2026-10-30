export type Periodo = 1 | 2 | 3 | 4 | 5

export type Aluno = {
  id: string
  nome: string
  matricula: string
  email: string
  nascimento: string
  periodo: Periodo
  descritor: number[] | null
  foto: string | null
  cadastradoEm: string
}

export type AlunoPublico = Omit<Aluno, "descritor"> & {
  temBiometria: boolean
}

export type SituacaoCheckin = "pontual" | "atraso" | "sem-aula" | "encerrado"

export type Presenca = {
  id: string
  alunoId: string
  aulaId: string
  disciplina: string
  sala: string
  periodo: Periodo
  data: string
  hora: string
  inicioAula: string
  fimAula: string
  situacao: "pontual" | "atraso"
  minutosAtraso: number
  mensagem: string
  distancia: number
}

export type Avaliacao = "trabalho-1" | "av1" | "trabalho-2" | "av2" | "av3"

export type Nota = {
  id: string
  alunoId: string
  periodo: Periodo
  disciplina: string
  avaliacao: Avaliacao
  valor: number
  lancadaEm: string
}

export type TipoEvento = "prova" | "entrega" | "feriado"

export type EventoAcademico = {
  id: string
  tipo: TipoEvento
  periodo: Periodo | null
  data: string
  disciplina: string | null
  titulo: string
  detalhe: string
  inicio: string | null
  fim: string | null
  sala: string | null
}

export type PeriodoLetivo = {
  rotulo: string
  inicio: string
  fim: string
  mediaAprovacao: number
  frequenciaMinima: number
}

export type Professor = {
  id: string
  nome: string
  email: string
  cadastradoEm: string
}

export type Docencia = {
  professorId: string
  periodo: Periodo
  disciplina: string
}

export type AulaExtra = {
  id: string
  periodo: Periodo
  diaSemana: 1 | 2 | 3 | 4 | 5 | null
  bloco: 1 | 2 | null
  disciplina: string
  sala: string
  cargaHoraria: string
  cadastradaEm: string
}

export type Database = {
  periodoLetivo: PeriodoLetivo
  alunos: Aluno[]
  presencas: Presenca[]
  notas: Nota[]
  calendario: EventoAcademico[]
  professores: Professor[]
  docencias: Docencia[]
  aulasExtras: AulaExtra[]
}

export type Relogio = {
  diaSemana: number
  data: string
  hora: string
  minutos: number
}

export type Aula = {
  id: string
  periodo: Periodo
  diaSemana: 1 | 2 | 3 | 4 | 5
  inicio: string
  fim: string
  inicioMin: number
  fimMin: number
  disciplina: string
  professor: string | null
  sala: string
  cargaHoraria: string
  modulo: string
  contaDesde?: string
}

export type ResultadoGrade = {
  situacao: SituacaoCheckin
  aula: Aula | null
  minutosAtraso: number
  registraPresenca: boolean
  mensagem: string
  rotuloAula: string
}

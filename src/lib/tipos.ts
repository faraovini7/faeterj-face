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

export type Database = {
  alunos: Aluno[]
  presencas: Presenca[]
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
  sala: string
  cargaHoraria: string
  modulo: string
}

export type ResultadoGrade = {
  situacao: SituacaoCheckin
  aula: Aula | null
  minutosAtraso: number
  registraPresenca: boolean
  mensagem: string
  rotuloAula: string
}

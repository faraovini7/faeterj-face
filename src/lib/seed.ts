import { calendarioInstitucional, disciplinasDoPeriodo, ehDiaDeAula, feriadosDe, PERIODO_LETIVO_PADRAO } from "./calendario.ts"
import { docentesPadrao } from "./docentes.ts"
import { ROTULO_AVALIACAO } from "./desempenho.ts"
import { aulasDoPeriodo } from "./grade.ts"
import { dataEmBarraMansa, relogioBarraMansa, somarDias } from "./tempo.ts"
import type { Aluno, Avaliacao, Database, Nota, Presenca } from "./tipos"

const NOTAS_FIXAS: Record<string, number> = {
  "alu-lucas|Português Instrumental|trabalho-1": 8,
  "alu-lucas|Português Instrumental|av1": 8.5,
  "alu-lucas|Português Instrumental|trabalho-2": 9,
  "alu-lucas|Algoritmos e Linguagem de Programação I|trabalho-1": 4,
  "alu-lucas|Algoritmos e Linguagem de Programação I|av1": 5,
  "alu-lucas|Algoritmos e Linguagem de Programação I|trabalho-2": 4.5,
  "alu-juliana|Introdução à Administração|trabalho-1": 5,
  "alu-juliana|Introdução à Administração|av1": 6,
  "alu-juliana|Introdução à Administração|trabalho-2": 5,
  "alu-pedro|Empreendedorismo Digital|trabalho-1": 7.5,
  "alu-pedro|Empreendedorismo Digital|av1": 8,
  "alu-pedro|Empreendedorismo Digital|trabalho-2": 7,
}

const LANCADAS: Avaliacao[] = ["trabalho-1", "av1", "trabalho-2"]

function notaVariada(chave: string) {
  let hash = 2166136261
  for (let indice = 0; indice < chave.length; indice += 1) {
    hash ^= chave.charCodeAt(indice)
    hash = Math.imul(hash, 16777619)
  }
  return (50 + ((hash >>> 0) % 46)) / 10
}

function faltaDemonstracao(alunoId: string, data: string, diaSemana: number, inicio: string) {
  if (alunoId === "alu-lucas" && diaSemana === 3) return true
  if (alunoId === "alu-juliana" && diaSemana === 5) return true
  if (alunoId === "alu-ana" && (data === "2026-10-05" || data === "2026-10-06")) return true
  if (alunoId === "alu-pedro" && diaSemana === 1 && inicio === "19:00") return true
  if (alunoId === "alu-marina" && data.endsWith("-15")) return true
  return false
}

function slug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function alunosIniciais(): Aluno[] {
  return [
    {
      id: "alu-lucas",
      nome: "Lucas Henrique Dias",
      matricula: "20251002",
      email: "lucas.dias@aluno.faeterjbm.edu.br",
      nascimento: "2006-11-02",
      periodo: 1,
      descritor: null,
      foto: null,
      cadastradoEm: "2026-02-10T22:00:00.000Z",
    },
    {
      id: "alu-juliana",
      nome: "Juliana Ferreira Costa",
      matricula: "20243015",
      email: "juliana.costa@aluno.faeterjbm.edu.br",
      nascimento: "2005-09-08",
      periodo: 2,
      descritor: null,
      foto: null,
      cadastradoEm: "2026-02-10T22:00:00.000Z",
    },
    {
      id: "alu-ana",
      nome: "Ana Beatriz Carvalho",
      matricula: "20241018",
      email: "ana.carvalho@aluno.faeterjbm.edu.br",
      nascimento: "2004-03-12",
      periodo: 3,
      descritor: null,
      foto: null,
      cadastradoEm: "2026-02-10T22:00:00.000Z",
    },
    {
      id: "alu-pedro",
      nome: "Pedro Augusto Lima",
      matricula: "20241077",
      email: "pedro.lima@aluno.faeterjbm.edu.br",
      nascimento: "2003-01-28",
      periodo: 4,
      descritor: null,
      foto: null,
      cadastradoEm: "2026-02-10T22:00:00.000Z",
    },
    {
      id: "alu-marina",
      nome: "Marina Souza Pinto",
      matricula: "20232044",
      email: "marina.pinto@aluno.faeterjbm.edu.br",
      nascimento: "2002-07-19",
      periodo: 5,
      descritor: null,
      foto: null,
      cadastradoEm: "2026-02-10T22:00:00.000Z",
    },
  ]
}

function presencasDemonstracao(alunos: Aluno[], calendario: Database["calendario"], hoje: string): Presenca[] {
  const feriados = feriadosDe(calendario)
  const limite = somarDias(hoje, -1)
  const fim = limite < PERIODO_LETIVO_PADRAO.fim ? limite : PERIODO_LETIVO_PADRAO.fim
  const presencas: Presenca[] = []
  let data = PERIODO_LETIVO_PADRAO.inicio
  while (data <= fim) {
    if (ehDiaDeAula(data, PERIODO_LETIVO_PADRAO, feriados)) {
      const diaSemana = new Date(`${data}T12:00:00.000Z`).getUTCDay()
      for (const aluno of alunos) {
        const ingresso = dataEmBarraMansa(aluno.cadastradoEm)
        if (ingresso && data < ingresso) continue
        for (const aula of aulasDoPeriodo(aluno.periodo)) {
          if (aula.diaSemana !== diaSemana) continue
          if (faltaDemonstracao(aluno.id, data, diaSemana, aula.inicio)) continue
          presencas.push({
            id: `pre-${aluno.id}-${data}-${aula.id}`,
            alunoId: aluno.id,
            aulaId: aula.id,
            disciplina: aula.disciplina,
            sala: aula.sala,
            periodo: aluno.periodo,
            data,
            hora: aula.inicio,
            inicioAula: aula.inicio,
            fimAula: aula.fim,
            situacao: "pontual",
            minutosAtraso: 0,
            mensagem: `Check-in no horário. A aula de ${aula.disciplina} está começando às ${aula.inicio}.`,
            distancia: 0.2,
          })
        }
      }
    }
    data = somarDias(data, 1)
  }
  return presencas
}

function notasDemonstracao(alunos: Aluno[], calendario: Database["calendario"]): Nota[] {
  const notas: Nota[] = []
  for (const aluno of alunos) {
    for (const item of disciplinasDoPeriodo(aluno.periodo)) {
      for (const avaliacao of LANCADAS) {
        const chave = `${aluno.id}|${item.disciplina}|${avaliacao}`
        const valor = NOTAS_FIXAS[chave] ?? notaVariada(chave)
        const titulo = ROTULO_AVALIACAO[avaliacao]
        const marco = calendario.find(
          (evento) => evento.periodo === aluno.periodo && evento.disciplina === item.disciplina && evento.titulo === titulo,
        )
        notas.push({
          id: `nota-${aluno.id}-${slug(item.disciplina)}-${avaliacao}`,
          alunoId: aluno.id,
          periodo: aluno.periodo,
          disciplina: item.disciplina,
          avaliacao,
          valor,
          lancadaEm: `${marco?.data ?? PERIODO_LETIVO_PADRAO.inicio}T22:00:00.000Z`,
        })
      }
    }
  }
  return notas
}

export function seedDatabase(): Database {
  const calendario = calendarioInstitucional()
  const alunos = alunosIniciais()
  const hoje = relogioBarraMansa().data
  const docentes = docentesPadrao()
  return {
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    alunos,
    presencas: presencasDemonstracao(alunos, calendario, hoje),
    notas: notasDemonstracao(alunos, calendario),
    calendario,
    professores: docentes.professores,
    docencias: docentes.docencias,
    aulasExtras: [],
  }
}

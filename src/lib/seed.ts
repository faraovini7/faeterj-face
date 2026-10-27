import type { Database } from "./tipos"

export function seedDatabase(): Database {
  return {
    alunos: [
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
    ],
    presencas: [],
  }
}

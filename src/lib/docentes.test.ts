import assert from "node:assert/strict"
import test from "node:test"
import { definirDocencia, docentesPadrao, gradeComDocentes, montarVisaoDocentes, validarProfessor } from "./docentes.ts"

test("o cadastro inicial traz Claudinéia em Ética e Edgar em Redes", () => {
  const { professores, docencias } = docentesPadrao()
  const claudineia = professores.find((professor) => professor.nome === "Claudinéia")
  const edgar = professores.find((professor) => professor.nome === "Edgar")
  assert.ok(claudineia)
  assert.ok(edgar)
  assert.ok(docencias.some((docencia) => docencia.professorId === claudineia.id && docencia.disciplina === "Ética e Cidadania"))
  assert.ok(
    docencias.some(
      (docencia) => docencia.professorId === edgar.id && docencia.disciplina === "Fundamentos de Redes de computadores",
    ),
  )
})

test("a mesma pessoa reúne as matérias em que já leciona", () => {
  const { professores, docencias } = docentesPadrao()
  const laila = professores.find((professor) => professor.nome === "Laila Alves")
  assert.ok(laila)
  const materias = docencias.filter((docencia) => docencia.professorId === laila.id).map((docencia) => docencia.disciplina)
  assert.deepEqual(materias.sort(), ["Projeto Integrador I", "Projeto Integrador II"])
})

test("atribuir um professor troca o docente em todos os horários da matéria", () => {
  const { professores, docencias } = docentesPadrao()
  const pablo = professores.find((professor) => professor.nome === "Pablo Cotrim")
  assert.ok(pablo)
  const definido = definirDocencia(docencias, professores, 1, "Algoritmos e Linguagem de Programação I", pablo.id)
  assert.equal(definido.ok, true)
  if (!definido.ok) return
  const grade = gradeComDocentes(professores, definido.docencias)
  const horarios = grade.filter((aula) => aula.periodo === 1 && aula.disciplina === "Algoritmos e Linguagem de Programação I")
  assert.equal(horarios.length, 2)
  assert.ok(horarios.every((aula) => aula.professor === "Pablo Cotrim"))
  const ingles = grade.find((aula) => aula.disciplina === "Inglês Instrumental")
  assert.equal(ingles?.professor, "Pablo Cotrim")
})

test("retirar o docente deixa a matéria sem professor", () => {
  const { professores, docencias } = docentesPadrao()
  const definido = definirDocencia(docencias, professores, 3, "Ética e Cidadania", null)
  assert.equal(definido.ok, true)
  if (!definido.ok) return
  const etica = gradeComDocentes(professores, definido.docencias).find((aula) => aula.disciplina === "Ética e Cidadania")
  assert.equal(etica?.professor, null)
})

test("a matéria sem docente no padrão continua sem professor", () => {
  const { professores, docencias } = docentesPadrao()
  const visao = montarVisaoDocentes(professores, docencias)
  const metodologia = visao.materias.find((materia) => materia.disciplina.startsWith("Metodologia"))
  assert.equal(metodologia?.professorId, null)
  const aula = gradeComDocentes(professores, docencias).find((item) => item.disciplina.startsWith("Metodologia"))
  assert.equal(aula?.professor, null)
})

test("rejeita professor sem nome e nome repetido", () => {
  const { professores } = docentesPadrao()
  assert.equal(validarProfessor({ nome: "A", email: "" }, professores).ok, false)
  assert.equal(validarProfessor({ nome: "claudinéia", email: "" }, professores).ok, false)
  const novo = validarProfessor({ nome: "Marina Lopes", email: "marina.lopes@faeterjbm.edu.br" }, professores)
  assert.equal(novo.ok, true)
})

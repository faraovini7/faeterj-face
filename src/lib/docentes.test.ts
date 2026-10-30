import assert from "node:assert/strict"
import test from "node:test"
import { incluirMarcosDaDisciplina, PERIODO_LETIVO_PADRAO, removerMarcosDaDisciplina } from "./calendario.ts"
import { definirDocencia, docentesPadrao, gradeComDocentes, montarVisaoDocentes, retirarMateria, validarNovaMateria, validarProfessor } from "./docentes.ts"
import { aulaAgendada } from "./grade.ts"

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

test("acrescenta matéria com horário em aberto e recusa horário ocupado", () => {
  const aberta = validarNovaMateria(
    {
      disciplina: "Inteligência Artificial",
      periodo: 1,
      diaSemana: null,
      bloco: null,
      sala: "Sala 8",
      cargaHoraria: "40 horas",
    },
    [],
  )
  assert.equal(aberta.ok, true)
  if (!aberta.ok) return
  const extra = { id: "extra-ia", cadastradaEm: "2026-10-30T18:00:00.000Z", ...aberta.dados }
  const { professores } = docentesPadrao()
  const pablo = professores.find((professor) => professor.nome === "Pablo Cotrim")
  assert.ok(pablo)
  const definido = definirDocencia([], professores, 1, extra.disciplina, pablo.id, [extra])
  assert.equal(definido.ok, true)
  if (!definido.ok) return
  const visao = montarVisaoDocentes(professores, definido.docencias, [extra])
  const materia = visao.materias.find((item) => item.disciplina === "Inteligência Artificial")
  assert.equal(materia?.acrescentada, true)
  assert.equal(materia?.horarios.length, 0)
  assert.equal(materia?.professorId, pablo.id)

  const ocupado = validarNovaMateria(
    { disciplina: "Computação Gráfica", periodo: 1, diaSemana: 1, bloco: 1, sala: "", cargaHoraria: "" },
    [],
  )
  assert.equal(ocupado.ok, false)
  if (ocupado.ok) return
  assert.match(ocupado.erro, /Metodologia/)

  const repetida = validarNovaMateria(
    {
      disciplina: "metodologia da pesquisa científico-tecnológica",
      periodo: 1,
      diaSemana: null,
      bloco: null,
    },
    [],
  )
  assert.equal(repetida.ok, false)
})

test("matéria com horário entra na grade e a oficial não sai", () => {
  const extra = {
    id: "extra-ia",
    periodo: 1 as const,
    diaSemana: 1 as const,
    bloco: 1 as const,
    disciplina: "Inteligência Artificial",
    sala: "Sala 8",
    cargaHoraria: "40 horas",
    cadastradaEm: "2026-10-30T18:00:00.000Z",
  }
  const { professores } = docentesPadrao()
  const pablo = professores.find((professor) => professor.nome === "Pablo Cotrim")
  assert.ok(pablo)
  const grade = gradeComDocentes(
    professores,
    [{ professorId: pablo.id, periodo: 1, disciplina: extra.disciplina }],
    [extra],
  )
  const aula = grade.find((item) => item.id === extra.id)
  assert.equal(aula?.professor, "Pablo Cotrim")
  assert.equal(aula?.inicio, "19:00")
  assert.ok(aula?.contaDesde)
  const retirada = retirarMateria([extra], [{ professorId: pablo.id, periodo: 1, disciplina: extra.disciplina }], 1, extra.disciplina)
  assert.equal(retirada.ok, true)
  if (!retirada.ok) return
  assert.equal(retirada.aulasExtras.length, 0)
  assert.equal(retirada.docencias.length, 0)
  assert.equal(retirarMateria([], [], 3, "Ética e Cidadania").ok, false)

  const marcada = aulaAgendada({
    id: extra.id,
    periodo: 1,
    diaSemana: 1,
    bloco: 1,
    disciplina: extra.disciplina,
    sala: extra.sala,
    cargaHoraria: extra.cargaHoraria,
  })
  const eventos = incluirMarcosDaDisciplina([], 1, [marcada], PERIODO_LETIVO_PADRAO)
  assert.equal(eventos.find((evento) => evento.titulo === "AV1")?.data, "2026-09-21")
  assert.equal(removerMarcosDaDisciplina(eventos, 1, extra.disciplina).length, 0)
})

test("rejeita professor sem nome e nome repetido", () => {
  const { professores } = docentesPadrao()
  assert.equal(validarProfessor({ nome: "A", email: "" }, professores).ok, false)
  assert.equal(validarProfessor({ nome: "claudinéia", email: "" }, professores).ok, false)
  const novo = validarProfessor({ nome: "Marina Lopes", email: "marina.lopes@faeterjbm.edu.br" }, professores)
  assert.equal(novo.ok, true)
})

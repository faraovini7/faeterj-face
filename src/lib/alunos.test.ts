import assert from "node:assert/strict"
import test from "node:test"
import { dataCalendarioValida, validarAluno } from "./alunos.ts"

const aluno = {
  nome: "Ana Clara Souza",
  matricula: "20260001",
  email: "ana@aluno.faeterjbm.edu.br",
  nascimento: "2004-03-12",
  periodo: 3,
}

test("rejeita dia que não existe no calendário", () => {
  assert.equal(dataCalendarioValida("2004-02-31"), false)
  assert.equal(dataCalendarioValida("2004-03-12"), true)
  const invalido = validarAluno({ ...aluno, nascimento: "2004-02-31" }, [], "2026-10-27")
  assert.equal(invalido.ok, false)
})

test("aceita aluno com nascimento real", () => {
  const valido = validarAluno(aluno, [], "2026-10-27")
  assert.equal(valido.ok, true)
  if (valido.ok) assert.equal(valido.dados.periodo, 3)
})

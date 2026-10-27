import assert from "node:assert/strict"
import test from "node:test"
import {
  LIMIAR_RECONHECIMENTO,
  descritorValido,
  distanciaEuclidiana,
  identificarAluno,
  mediaDescritores,
} from "./comparar.ts"

function vetor(preenchimento: number, indice = 0, valor = 1) {
  const base = Array<number>(128).fill(preenchimento)
  base[indice] = valor
  return base
}

test("descritor precisa ter 128 números finitos", () => {
  assert.equal(descritorValido(vetor(0)), true)
  assert.equal(descritorValido(vetor(0).slice(0, 127)), false)
  assert.equal(descritorValido([...vetor(0).slice(0, 127), Number.NaN]), false)
})

test("identifica o aluno quando a distância fica no limiar", () => {
  const base = vetor(0, 0, 0)
  const perto = vetor(0, 0, LIMIAR_RECONHECIMENTO)
  const longe = vetor(0, 0, LIMIAR_RECONHECIMENTO + 0.05)
  const alunos = [
    { id: "ana", descritor: base },
    { id: "sem-face", descritor: null },
  ]
  const certo = identificarAluno(perto, alunos)
  assert.equal(certo.reconhecido, true)
  assert.equal(certo.aluno?.id, "ana")
  const errado = identificarAluno(longe, alunos)
  assert.equal(errado.reconhecido, false)
  assert.ok(distanciaEuclidiana(base, perto) <= LIMIAR_RECONHECIMENTO)
})

test("a média de descritores normaliza o vetor", () => {
  const media = mediaDescritores([vetor(0, 0, 2), vetor(0, 1, 2)])
  const norma = Math.sqrt(media.reduce((soma, valor) => soma + valor * valor, 0))
  assert.ok(Math.abs(norma - 1) < 0.0001)
})

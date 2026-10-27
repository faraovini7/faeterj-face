import assert from "node:assert/strict"
import test from "node:test"
import { calcularIdade, idadePorExtenso } from "./idade.ts"

test("idade desconta o aniversário que ainda não chegou", () => {
  assert.equal(calcularIdade("2006-11-02", "2026-10-27"), 19)
  assert.equal(calcularIdade("2006-11-02", "2026-11-02"), 20)
  assert.equal(calcularIdade("2004-03-12", "2026-10-27"), 22)
})

test("idade por extenso", () => {
  assert.equal(idadePorExtenso(1), "1 ano")
  assert.equal(idadePorExtenso(21), "21 anos")
})

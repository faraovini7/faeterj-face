import assert from "node:assert/strict"
import test from "node:test"
import { filtrarPresencas, resumoDoRecorte, type RegistroPainel } from "./painel-presencas.ts"

const registros: RegistroPainel[] = [
  {
    id: "1",
    periodo: 1,
    data: "2026-10-26",
    situacao: "pontual",
    minutosAtraso: 0,
    alunoNome: "Lucas Henrique Dias",
    matricula: "20251002",
    disciplina: "Português Instrumental",
  },
  {
    id: "2",
    periodo: 1,
    data: "2026-10-26",
    situacao: "atraso",
    minutosAtraso: 8,
    alunoNome: "Lucas Henrique Dias",
    matricula: "20251002",
    disciplina: "Metodologia da Pesquisa Científico-Tecnológica",
  },
  {
    id: "3",
    periodo: 2,
    data: "2026-10-23",
    situacao: "pontual",
    minutosAtraso: 0,
    alunoNome: "Juliana Ferreira Costa",
    matricula: "20243015",
    disciplina: "Fundamentos de Redes de computadores",
  },
]

test("o recorte conta horário, atraso e alunos sem duplicar a pessoa", () => {
  const resumo = resumoDoRecorte(registros, { busca: "", periodo: null, situacao: null, data: null })
  assert.equal(resumo.cartoes.total, 3)
  assert.equal(resumo.cartoes.pontuais, 2)
  assert.equal(resumo.cartoes.atrasos, 1)
  assert.equal(resumo.cartoes.alunos, 2)
  assert.equal(resumo.periodos.find((item) => item.periodo === 1)?.total, 2)
  assert.equal(resumo.dias[0]?.data, "2026-10-26")
  assert.equal(resumo.cartoes.mediaAtraso, 8)
  assert.deepEqual(
    resumo.serie.map((ponto) => ponto.data),
    ["2026-10-23", "2026-10-26"],
  )
  assert.equal(resumo.serie[1]?.pontuais, 1)
  assert.equal(resumo.serie[1]?.atrasos, 1)
})

test("busca, período, situação e dia filtram o controle", () => {
  const atraso = filtrarPresencas(registros, { busca: "lucas", periodo: 1, situacao: "atraso", data: "2026-10-26" })
  assert.deepEqual(atraso.map((item) => item.id), ["2"])
  const redes = filtrarPresencas(registros, {
    busca: "redes",
    periodo: null,
    situacao: null,
    data: null,
  })
  assert.deepEqual(redes.map((item) => item.id), ["3"])
})

test("o cartão de atraso não zera a contagem do outro lado", () => {
  const resumo = resumoDoRecorte(registros, { busca: "", periodo: null, situacao: "atraso", data: null })
  assert.equal(resumo.cartoes.pontuais, 2)
  assert.equal(resumo.cartoes.atrasos, 1)
  assert.equal(filtrarPresencas(registros, { busca: "", periodo: null, situacao: "atraso", data: null }).length, 1)
})

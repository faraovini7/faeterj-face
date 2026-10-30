import assert from "node:assert/strict"
import test from "node:test"
import { GRADE } from "./grade.ts"
import { analisarMateria, contarFrequencia, resumirFrequencia } from "./desempenho.ts"
import { validarNota } from "./notas.ts"

test("média parcial dentro de 6 não pede pontos", () => {
  const analise = analisarMateria({ "trabalho-1": 8, av1: 8.5, "trabalho-2": 9 })
  assert.equal(analise.situacao, "na-media")
  assert.equal(analise.faltamPontos, null)
  assert.match(analise.aviso, /Média parcial 8,5, dentro da média de 6,0/)
  assert.doesNotMatch(analise.aviso, /Faltam/)
})

test("diz quantos pontos faltam e a nota da AV2", () => {
  const analise = analisarMateria({ "trabalho-1": 5, av1: 6, "trabalho-2": 5 })
  assert.equal(analise.situacao, "abaixo")
  assert.equal(analise.faltamPontos, 0.7)
  assert.match(analise.aviso, /Média parcial 5,3/)
  assert.match(analise.aviso, /Faltam 0,7 pontos para a média de 6,0/)
  assert.match(analise.aviso, /Na AV2, precisa tirar pelo menos 8,0/)
})

test("avisa quando nem 10 nas avaliações restantes alcança a média", () => {
  const analise = analisarMateria({ "trabalho-1": 4, av1: 5, "trabalho-2": 4.5 })
  assert.match(analise.aviso, /não chega ao mínimo/)
})

test("com as quatro notas, a AV3 substitui a menor prova", () => {
  const salva = analisarMateria({ "trabalho-1": 7, av1: 3, "trabalho-2": 7, av2: 5 })
  assert.match(salva.aviso, /Faltam 0,5 pontos/)
  assert.match(salva.aviso, /Na AV3, precisa tirar pelo menos 5,0/)
  const insuficiente = analisarMateria({ "trabalho-1": 4, av1: 4, "trabalho-2": 4, av2: 4 })
  assert.match(insuficiente.aviso, /Nem a AV3 com 10,0/)
  const aplicada = analisarMateria({ "trabalho-1": 7, av1: 3, "trabalho-2": 7, av2: 5, av3: 8 })
  assert.equal(aplicada.situacao, "na-media")
  assert.match(aplicada.aviso, /A AV3 substituiu a AV1/)
})

test("a média de aprovação vem do critério informado", () => {
  const analise = analisarMateria({ "trabalho-1": 6, av1: 6, "trabalho-2": 6, av2: 6 }, 7)
  assert.equal(analise.situacao, "abaixo")
  assert.match(analise.aviso, /média de 7,0/)
  assert.equal(analise.faltamPontos, 1)
  assert.match(analise.aviso, /Falta 1,0 ponto/)
})

test("frequência dentro, abaixo e irrecuperável", () => {
  const ok = resumirFrequencia({ presentes: 18, faltas: 2, encerradas: 20, restantes: 20, total: 40 })
  assert.equal(ok.situacao, "ok")
  assert.equal(ok.percentual, 90)
  assert.match(ok.aviso, /dentro do mínimo de 75%/)
  assert.equal(ok.faltasAindaPermitidas, 8)

  const abaixo = resumirFrequencia({ presentes: 10, faltas: 10, encerradas: 20, restantes: 20, total: 40 })
  assert.equal(abaixo.situacao, "abaixo")
  assert.match(abaixo.aviso, /não pode mais faltar nenhuma aula/)

  const perdida = resumirFrequencia({ presentes: 9, faltas: 11, encerradas: 20, restantes: 20, total: 40 })
  assert.equal(perdida.situacao, "irrecuperavel")
  assert.match(perdida.aviso, /no máximo 72,5%/)

  const aguardando = resumirFrequencia({ presentes: 0, faltas: 0, encerradas: 0, restantes: 10, total: 10 })
  assert.equal(aguardando.situacao, "aguardando")
})

test("aula acrescentada só conta a partir do dia em que entrou", () => {
  const base = GRADE.find((aula) => aula.periodo === 1 && aula.diaSemana === 1)
  assert.ok(base)
  const contagem = contarFrequencia({
    aulas: [{ ...base, id: "extra-1", contaDesde: "2026-10-26" }],
    inicio: "2026-08-03",
    fim: "2026-10-30",
    hoje: "2026-10-30",
    minutosAgora: 23 * 60,
    feriados: new Set(),
    temPresenca: () => false,
  })
  assert.equal(contagem.total, 1)
})

test("feriado não entra na conta da frequência", () => {
  const aula = GRADE.find((item) => item.id === "p1-d1-b2")
  assert.ok(aula)
  const contagem = contarFrequencia({
    aulas: [aula],
    inicio: "2026-10-05",
    fim: "2026-10-19",
    hoje: "2026-10-20",
    minutosAgora: 0,
    feriados: new Set(["2026-10-12"]),
    temPresenca: () => false,
  })
  assert.equal(contagem.total, 2)
  assert.equal(contagem.faltas, 2)
})

test("valida nota de 0 a 10 na matéria do período", () => {
  const materias = ["Português Instrumental"]
  assert.equal(validarNota({ disciplina: "Outra", avaliacao: "av1", valor: 8 }, materias).ok, false)
  assert.equal(validarNota({ disciplina: "Português Instrumental", avaliacao: "av1", valor: 11 }, materias).ok, false)
  const valida = validarNota({ disciplina: "Português Instrumental", avaliacao: "av2", valor: "8,25" }, materias)
  assert.equal(valida.ok, true)
  if (valida.ok) assert.equal(valida.dados.valor, 8.3)
})

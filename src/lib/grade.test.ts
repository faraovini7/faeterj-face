import assert from "node:assert/strict"
import test from "node:test"
import { GRADE, resolverCheckin, resultadoDaPresenca } from "./grade.ts"
import type { Relogio } from "./tipos.ts"

function relogio(diaSemana: number, hora: string): Relogio {
  const [h, m] = hora.split(":").map(Number)
  return { diaSemana, data: "2026-10-26", hora, minutos: h * 60 + m }
}

test("a grade cobre os blocos noturnos e a Eletiva II fica na quinta", () => {
  for (const periodo of [1, 2, 3, 4]) {
    const aulas = GRADE.filter((aula) => aula.periodo === periodo)
    assert.equal(aulas.length, 10)
    assert.ok(aulas.every((aula) => aula.inicio === "19:00" || aula.inicio === "20:50"))
  }
  const quinto = GRADE.filter((aula) => aula.periodo === 5)
  assert.equal(quinto.length, 9)
  assert.deepEqual(
    quinto.filter((aula) => aula.diaSemana === 3).map((aula) => `${aula.inicio} ${aula.disciplina}`),
    ["19:00 Projeto Integrador II"],
  )
  const eletiva = quinto.find((aula) => aula.disciplina === "Eletiva II")
  assert.equal(eletiva?.diaSemana, 4)
  assert.equal(eletiva?.inicio, "20:50")
  assert.equal(eletiva?.fim, "22:30")
  assert.equal(eletiva?.sala, "Sala 6")
})

test("check-in no minuto de início é pontual", () => {
  const resultado = resolverCheckin(1, relogio(1, "19:00"))
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.minutosAtraso, 0)
  assert.equal(resultado.aula?.disciplina, "Metodologia da Pesquisa Científico-Tecnológica")
  assert.equal(resultado.registraPresenca, true)
})

test("check-in depois do início avisa o atraso", () => {
  const resultado = resolverCheckin(1, relogio(1, "19:16"))
  assert.equal(resultado.situacao, "atraso")
  assert.equal(resultado.minutosAtraso, 16)
  assert.match(resultado.mensagem, /Atraso de 16 minutos/)
  assert.match(resultado.mensagem, /depois do início/)
  assert.equal(resultado.aula?.disciplina, "Metodologia da Pesquisa Científico-Tecnológica")
})

test("um minuto de atraso usa o singular", () => {
  const resultado = resolverCheckin(3, relogio(2, "19:01"))
  assert.equal(resultado.situacao, "atraso")
  assert.match(resultado.mensagem, /Atraso de 1 minuto\./)
  assert.equal(resultado.aula?.disciplina, "Gestão de Projetos Inovadores")
})

test("chegada até 15 minutos antes conta como horário", () => {
  const resultado = resolverCheckin(1, relogio(1, "18:50"))
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.registraPresenca, true)
  assert.match(resultado.mensagem, /antes do início/)
})

test("cedo demais mostra a próxima aula e não registra presença", () => {
  const resultado = resolverCheckin(2, relogio(1, "18:20"))
  assert.equal(resultado.situacao, "sem-aula")
  assert.equal(resultado.registraPresenca, false)
  assert.equal(resultado.rotuloAula, "Próxima aula de hoje")
  assert.equal(resultado.aula?.disciplina, "Algoritmos e Linguagem de Programação II")
})

test("intervalo entre os blocos antecipa a segunda aula", () => {
  const resultado = resolverCheckin(5, relogio(2, "20:45"))
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.aula?.inicio, "20:50")
  assert.equal(resultado.aula?.disciplina, "Governança de TI")
})

test("segundo bloco depois do início também é atraso", () => {
  const resultado = resolverCheckin(4, relogio(4, "21:05"))
  assert.equal(resultado.situacao, "atraso")
  assert.equal(resultado.minutosAtraso, 15)
  assert.equal(resultado.aula?.disciplina, "Segurança em Sistemas Computacionais")
})

test("depois das 22:30 a grade do dia encerrou", () => {
  const resultado = resolverCheckin(1, relogio(5, "22:40"))
  assert.equal(resultado.situacao, "encerrado")
  assert.equal(resultado.registraPresenca, false)
  assert.match(resultado.mensagem, /já encerrou/)
})

test("uma presença já gravada não vira atraso numa leitura seguinte", () => {
  const resultado = resultadoDaPresenca({
    aulaId: "p1-d1-b1",
    situacao: "pontual",
    minutosAtraso: 0,
    mensagem: "Check-in no horário. A aula de Metodologia da Pesquisa Científico-Tecnológica está começando às 19:00.",
  })
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.aula?.disciplina, "Metodologia da Pesquisa Científico-Tecnológica")
  assert.equal(resultado.minutosAtraso, 0)
})

test("Ética e Cidadania é da docente Claudinéia", () => {
  const resultado = resolverCheckin(3, relogio(4, "20:50"))
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.aula?.disciplina, "Ética e Cidadania")
  assert.equal(resultado.aula?.professor, "Claudinéia")
})

test("Fundamentos de Redes de Computadores é do docente Edgar", () => {
  const resultado = resolverCheckin(2, relogio(4, "19:00"))
  assert.equal(resultado.situacao, "pontual")
  assert.equal(resultado.aula?.disciplina, "Fundamentos de Redes de computadores")
  assert.equal(resultado.aula?.professor, "Edgar")
})

test("disciplina sem docente informado fica sem professor", () => {
  const resultado = resolverCheckin(1, relogio(1, "19:00"))
  assert.equal(resultado.aula?.professor, null)
})

test("cada docente fica em todos os horários da disciplina", () => {
  const esperados: Record<string, string> = {
    "Inglês Instrumental": "Pablo Cotrim",
    "Algoritmos e Linguagem de Programação I": "Vinicius Almeida",
    "Introdução à Lógica": "Ana Claudia Valentin",
    "Matemática Aplicada": "Alini Reis",
    "Fundamentos de Sistemas Operacionais": "Diogo Toral",
    "Modelagem conceitual de dados": "Paulo Canedo",
    "Fundamentos de Redes de computadores": "Edgar",
    "Ética e Cidadania": "Claudinéia",
    "Projeto Integrador I": "Laila Alves",
    "Projeto Integrador II": "Laila Alves",
    "Qualidade e Testes de Software": "Diogo Toral",
  }
  for (const [disciplina, professor] of Object.entries(esperados)) {
    const aulas = GRADE.filter((aula) => aula.disciplina === disciplina)
    assert.ok(aulas.length > 0, disciplina)
    assert.ok(
      aulas.every((aula) => aula.professor === professor),
      `${disciplina} deveria ser de ${professor}`,
    )
  }
})

test("fim de semana não tem aula", () => {
  const resultado = resolverCheckin(1, relogio(0, "19:30"))
  assert.equal(resultado.situacao, "sem-aula")
  assert.equal(resultado.aula, null)
})

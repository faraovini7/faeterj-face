import assert from "node:assert/strict"
import test from "node:test"
import {
  calendarioInstitucional,
  classificarDia,
  disciplinasDoPeriodo,
  ehDiaDeAula,
  feriadosDe,
  montarMes,
  PERIODO_LETIVO_PADRAO,
} from "./calendario.ts"
import { diaSemanaDaData, somarDias } from "./tempo.ts"

test("soma dias atravessa o mês e 27 de outubro de 2026 é terça", () => {
  assert.equal(somarDias("2026-10-31", 1), "2026-11-01")
  assert.equal(diaSemanaDaData("2026-10-27"), 2)
  assert.equal(diaSemanaDaData("2026-09-07"), 1)
})

test("feriado e fim de semana não são dia de aula", () => {
  const feriados = feriadosDe(calendarioInstitucional())
  assert.equal(ehDiaDeAula("2026-09-07", PERIODO_LETIVO_PADRAO, feriados), false)
  assert.equal(ehDiaDeAula("2026-10-12", PERIODO_LETIVO_PADRAO, feriados), false)
  assert.equal(ehDiaDeAula("2026-10-11", PERIODO_LETIVO_PADRAO, feriados), false)
  assert.equal(ehDiaDeAula("2026-10-13", PERIODO_LETIVO_PADRAO, feriados), true)
})

test("docentes informados acompanham a disciplina no calendário", () => {
  const etica = disciplinasDoPeriodo(3).find((item) => item.disciplina === "Ética e Cidadania")
  const redes = disciplinasDoPeriodo(2).find((item) => item.disciplina === "Fundamentos de Redes de computadores")
  assert.equal(etica?.professor, "Claudinéia")
  assert.equal(redes?.professor, "Edgar")
  const quinta = classificarDia({
    data: "2026-10-29",
    hoje: "2026-10-28",
    minutosAgora: 12 * 60,
    periodo: 3,
    inicioFrequencia: "2026-02-10",
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    eventos: [],
    presencas: [],
  })
  assert.equal(quinta.aulas.find((aula) => aula.disciplina === "Ética e Cidadania")?.professor, "Claudinéia")
  const quarta = classificarDia({
    data: "2026-10-28",
    hoje: "2026-10-28",
    minutosAgora: 12 * 60,
    periodo: 1,
    inicioFrequencia: "2026-02-10",
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    eventos: [],
    presencas: [],
  })
  assert.equal(quarta.aulas.find((aula) => aula.disciplina === "Introdução à Lógica")?.professor, "Ana Claudia Valentin")
  assert.equal(
    quarta.aulas.find((aula) => aula.disciplina === "Algoritmos e Linguagem de Programação I")?.professor,
    "Vinicius Almeida",
  )
  const modelagem = disciplinasDoPeriodo(2).find((item) => item.disciplina === "Modelagem conceitual de dados")
  const qualidade = disciplinasDoPeriodo(5).find((item) => item.disciplina === "Qualidade e Testes de Software")
  const integrador = disciplinasDoPeriodo(4).find((item) => item.disciplina === "Projeto Integrador I")
  assert.equal(modelagem?.professor, "Paulo Canedo")
  assert.equal(qualidade?.professor, "Diogo Toral")
  assert.equal(integrador?.professor, "Laila Alves")
})

test("provas e entregas caem no dia de aula da matéria", () => {
  const eventos = calendarioInstitucional()
  const feriados = feriadosDe(eventos)
  assert.equal(eventos.filter((evento) => evento.tipo === "feriado").length, 4)
  for (const periodo of [1, 2, 3, 4, 5] as const) {
    for (const item of disciplinasDoPeriodo(periodo)) {
      for (const titulo of ["Trabalho 1", "AV1", "Trabalho 2", "AV2"]) {
        const marco = eventos.find(
          (evento) => evento.periodo === periodo && evento.disciplina === item.disciplina && evento.titulo === titulo,
        )
        assert.ok(marco, `${titulo} de ${item.disciplina}`)
        assert.equal(feriados.has(marco.data), false)
        assert.equal(item.dias.includes(diaSemanaDaData(marco.data) as 1), true)
      }
    }
    const av3 = eventos.find((evento) => evento.id === `av3-p${periodo}`)
    assert.equal(av3?.data, ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"][periodo - 1])
  }
  const metodologia = eventos.find((evento) => evento.id === "av1-p1-metodologia-da-pesquisa-cientifico-tecnologica")
  assert.equal(metodologia?.data, "2026-09-21")
  const algoritmos = eventos.find((evento) => evento.id === "av1-p1-algoritmos-e-linguagem-de-programacao-i")
  assert.equal(algoritmos?.data, "2026-09-22")
})

function dia(data: string, presencas: { aulaId: string }[] = [], hoje = "2026-10-27", minutos = 23 * 60) {
  return classificarDia({
    data,
    hoje,
    minutosAgora: minutos,
    periodo: 1,
    inicioFrequencia: PERIODO_LETIVO_PADRAO.inicio,
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    eventos: calendarioInstitucional(),
    presencas: presencas.map((item) => ({ ...item, data, hora: "19:00", situacao: "pontual" as const })),
  })
}

test("dia de aula sem check-in fica ausente e com as duas presenças fica presente", () => {
  const ausente = dia("2026-08-03")
  assert.equal(ausente.frequencia, "ausente")
  assert.equal(ausente.aulas.length, 2)
  const presente = dia("2026-08-03", [{ aulaId: "p1-d1-b1" }, { aulaId: "p1-d1-b2" }])
  assert.equal(presente.frequencia, "presente")
  const parcial = dia("2026-08-03", [{ aulaId: "p1-d1-b1" }])
  assert.equal(parcial.frequencia, "parcial")
})

test("feriado não vira falta e dia futuro não é vermelho", () => {
  assert.equal(dia("2026-09-07").frequencia, null)
  assert.equal(dia("2026-09-07").feriado, "Independência do Brasil")
  assert.equal(dia("2026-12-01", [], "2026-10-27").frequencia, null)
  assert.equal(dia("2026-12-01", [], "2026-10-27").aulas[0]?.situacao, "agendada")
})

test("aula de hoje só vira falta depois do fim", () => {
  const emAndamento = dia("2026-08-03", [], "2026-08-03", 19 * 60 + 10)
  assert.equal(emAndamento.frequencia, "pendente")
  const primeiroEncerrado = dia("2026-08-03", [], "2026-08-03", 21 * 60)
  assert.equal(primeiroEncerrado.aulas[0]?.situacao, "falta")
  assert.equal(primeiroEncerrado.aulas[1]?.situacao, "pendente")
  assert.equal(primeiroEncerrado.frequencia, "parcial")
  const encerrado = dia("2026-08-03", [], "2026-08-03", 22 * 60 + 40)
  assert.equal(encerrado.frequencia, "ausente")
  const comCheckin = dia("2026-08-03", [{ aulaId: "p1-d1-b1" }], "2026-08-03", 19 * 60 + 30)
  assert.equal(comCheckin.frequencia, "presente")
})

test("antes do cadastro o dia não conta como falta", () => {
  const resultado = classificarDia({
    data: "2026-08-03",
    hoje: "2026-10-27",
    minutosAgora: 23 * 60,
    periodo: 1,
    inicioFrequencia: "2026-10-01",
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    eventos: calendarioInstitucional(),
    presencas: [],
  })
  assert.equal(resultado.antesDoCadastro, true)
  assert.equal(resultado.frequencia, null)
})

test("outubro de 2026 começa no domingo e marca o trabalho 2", () => {
  const dias = montarMes({
    ano: 2026,
    mes: 10,
    hoje: "2026-10-27",
    minutosAgora: 22 * 60,
    periodo: 1,
    inicioFrequencia: PERIODO_LETIVO_PADRAO.inicio,
    periodoLetivo: PERIODO_LETIVO_PADRAO,
    eventos: calendarioInstitucional(),
    presencas: [],
  })
  assert.equal(diaSemanaDaData(dias[0].data), 0)
  const entrega = dias.find((item) => item.data === "2026-10-19")
  assert.equal(entrega?.marcos.some((marco) => marco.titulo === "Trabalho 2"), true)
})

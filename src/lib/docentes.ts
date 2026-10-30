import { aulaAgendada, faixaDoBloco, GRADE } from "./grade.ts"
import { rotuloDia, dataEmBarraMansa } from "./tempo.ts"
import type { Aula, AulaExtra, Docencia, Periodo, Professor } from "./tipos"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function slugDocente(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export function chaveMateria(periodo: Periodo, disciplina: string) {
  return `${periodo}|${disciplina}`
}

export type MateriaGrade = {
  periodo: Periodo
  disciplina: string
  aulas: Aula[]
  acrescentada: boolean
}

function mesmoNome(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "accent" }) === 0
}

function nomeMateria(valor: unknown) {
  return typeof valor === "string" ? valor.trim().replace(/\s+/g, " ") : ""
}

export function aulasDasExtras(extras: AulaExtra[]) {
  const aulas: Aula[] = []
  for (const extra of extras) {
    if (extra.diaSemana == null || extra.bloco == null) continue
    const contaDesde = dataEmBarraMansa(extra.cadastradaEm)
    aulas.push(
      aulaAgendada({
        id: extra.id,
        periodo: extra.periodo,
        diaSemana: extra.diaSemana,
        bloco: extra.bloco,
        disciplina: extra.disciplina,
        sala: extra.sala,
        cargaHoraria: extra.cargaHoraria,
        ...(contaDesde ? { contaDesde } : {}),
      }),
    )
  }
  return aulas
}

export function materiasDaGrade(extras: AulaExtra[] = []): MateriaGrade[] {
  const materias: MateriaGrade[] = []
  for (const aula of GRADE) {
    const existente = materias.find(
      (item) => item.periodo === aula.periodo && item.disciplina === aula.disciplina,
    )
    if (!existente) materias.push({ periodo: aula.periodo, disciplina: aula.disciplina, aulas: [aula], acrescentada: false })
    else existente.aulas.push(aula)
  }
  for (const extra of extras) {
    const existente = materias.find(
      (item) => item.periodo === extra.periodo && mesmoNome(item.disciplina, extra.disciplina),
    )
    const aula = aulasDasExtras([extra])[0]
    if (!existente) {
      materias.push({
        periodo: extra.periodo,
        disciplina: extra.disciplina,
        aulas: aula ? [aula] : [],
        acrescentada: true,
      })
    } else if (aula && existente.acrescentada) {
      existente.aulas.push(aula)
    }
  }
  return materias
}

export function docentesPadrao(): { professores: Professor[]; docencias: Docencia[] } {
  const porNome = new Map<string, Professor>()
  const docencias: Docencia[] = []
  const vistas = new Set<string>()
  for (const aula of GRADE) {
    if (!aula.professor) continue
    const chave = chaveMateria(aula.periodo, aula.disciplina)
    if (vistas.has(chave)) continue
    vistas.add(chave)
    let professor = porNome.get(aula.professor)
    if (!professor) {
      professor = {
        id: `prof-${slugDocente(aula.professor)}`,
        nome: aula.professor,
        email: "",
        cadastradoEm: "2026-02-10T22:00:00.000Z",
      }
      porNome.set(aula.professor, professor)
    }
    docencias.push({
      professorId: professor.id,
      periodo: aula.periodo,
      disciplina: aula.disciplina,
    })
  }
  return {
    professores: [...porNome.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    docencias,
  }
}

export function gradeComDocentes(professores: Professor[], docencias: Docencia[], extras: AulaExtra[] = []) {
  const nomes = new Map(professores.map((professor) => [professor.id, professor.nome]))
  const porMateria = new Map<string, string | null>()
  for (const docencia of docencias) {
    porMateria.set(chaveMateria(docencia.periodo, docencia.disciplina), nomes.get(docencia.professorId) ?? null)
  }
  return [...GRADE, ...aulasDasExtras(extras)].map((aula) => ({
    ...aula,
    professor: porMateria.get(chaveMateria(aula.periodo, aula.disciplina)) ?? null,
  }))
}

export function gradeDaBase(db: { professores: Professor[]; docencias: Docencia[]; aulasExtras?: AulaExtra[] }) {
  return gradeComDocentes(db.professores, db.docencias, db.aulasExtras ?? [])
}

export function validarProfessor(entrada: unknown, professores: Professor[], ignorarId?: string) {
  if (!entrada || typeof entrada !== "object") {
    return { ok: false as const, erro: "Envie os dados do professor." }
  }
  const dados = entrada as Record<string, unknown>
  const nome = typeof dados.nome === "string" ? dados.nome.trim().replace(/\s+/g, " ") : ""
  const email = typeof dados.email === "string" ? dados.email.trim().toLowerCase() : ""
  if (nome.length < 3 || nome.length > 120) {
    return { ok: false as const, erro: "Informe o nome do professor." }
  }
  if (email && !EMAIL.test(email)) {
    return { ok: false as const, erro: "Informe um e-mail válido ou deixe o campo em branco." }
  }
  const nomeUsado = professores.some(
    (professor) => professor.id !== ignorarId && professor.nome.localeCompare(nome, "pt-BR", { sensitivity: "accent" }) === 0,
  )
  if (nomeUsado) return { ok: false as const, erro: "Já existe um professor com esse nome." }
  if (email) {
    const emailUsado = professores.some((professor) => professor.id !== ignorarId && professor.email === email)
    if (emailUsado) return { ok: false as const, erro: "Já existe um professor com esse e-mail." }
  }
  return { ok: true as const, dados: { nome, email } }
}

export function materiaExiste(periodo: Periodo, disciplina: string, extras: AulaExtra[] = []) {
  return (
    GRADE.some((aula) => aula.periodo === periodo && mesmoNome(aula.disciplina, disciplina)) ||
    extras.some((extra) => extra.periodo === periodo && mesmoNome(extra.disciplina, disciplina))
  )
}

function numeroPedido(valor: unknown) {
  if (typeof valor === "number") return valor
  if (typeof valor === "string" && valor.trim() !== "") return Number(valor)
  return Number.NaN
}

export function validarNovaMateria(entrada: unknown, extras: AulaExtra[]) {
  if (!entrada || typeof entrada !== "object") {
    return { ok: false as const, erro: "Envie os dados da matéria." }
  }
  const dados = entrada as Record<string, unknown>
  const disciplina = nomeMateria(dados.disciplina)
  const periodo = periodoInformado(dados.periodo)
  if (!periodo) return { ok: false as const, erro: "Escolha o período da matéria." }
  if (disciplina.length < 3 || disciplina.length > 120) {
    return { ok: false as const, erro: "Informe o nome da matéria." }
  }
  if (materiaExiste(periodo, disciplina, extras)) {
    return { ok: false as const, erro: "Essa matéria já está na grade deste período." }
  }

  const diaBruto = dados.diaSemana
  const blocoBruto = dados.bloco
  const diaAberto = diaBruto === null || diaBruto === "" || diaBruto === "sem-horario"
  const blocoAberto = blocoBruto === null || blocoBruto === "" || blocoBruto === "sem-horario"
  let diaSemana: 1 | 2 | 3 | 4 | 5 | null = null
  let bloco: 1 | 2 | null = null
  if (!diaAberto || !blocoAberto) {
    const dia = numeroPedido(diaBruto)
    const blocoNumero = numeroPedido(blocoBruto)
    if (![1, 2, 3, 4, 5].includes(dia) || (blocoNumero !== 1 && blocoNumero !== 2)) {
      return { ok: false as const, erro: "Escolha o dia e o bloco, ou deixe o horário em aberto." }
    }
    diaSemana = dia as 1 | 2 | 3 | 4 | 5
    bloco = blocoNumero
    const ocupada = disciplinaNoHorario(periodo, diaSemana, bloco, extras)
    if (ocupada) {
      const faixa = faixaDoBloco(bloco)
      return {
        ok: false as const,
        erro: `${rotuloDia(diaSemana)}, ${faixa.inicio}–${faixa.fim}, já tem ${ocupada}.`,
      }
    }
  }

  const sala = typeof dados.sala === "string" ? dados.sala.trim().replace(/\s+/g, " ") : ""
  const cargaHoraria = typeof dados.cargaHoraria === "string" ? dados.cargaHoraria.trim().replace(/\s+/g, " ") : ""
  if (sala.length > 80 || cargaHoraria.length > 40) {
    return { ok: false as const, erro: "A sala ou a carga horária passou do tamanho aceito." }
  }
  return {
    ok: true as const,
    dados: {
      periodo,
      diaSemana,
      bloco,
      disciplina,
      sala: sala || "A definir",
      cargaHoraria: cargaHoraria || "A definir",
    },
  }
}

export function disciplinaNoHorario(
  periodo: Periodo,
  diaSemana: 1 | 2 | 3 | 4 | 5,
  bloco: 1 | 2,
  extras: AulaExtra[],
) {
  const faixa = faixaDoBloco(bloco)
  const oficial = GRADE.find(
    (aula) => aula.periodo === periodo && aula.diaSemana === diaSemana && aula.inicio === faixa.inicio,
  )
  if (oficial) return oficial.disciplina
  return extras.find((extra) => extra.periodo === periodo && extra.diaSemana === diaSemana && extra.bloco === bloco)?.disciplina ?? null
}

export function retirarMateria(extras: AulaExtra[], docencias: Docencia[], periodo: Periodo, disciplina: string) {
  const suas = extras.filter((extra) => extra.periodo === periodo && mesmoNome(extra.disciplina, disciplina))
  if (suas.length === 0) {
    if (GRADE.some((aula) => aula.periodo === periodo && mesmoNome(aula.disciplina, disciplina))) {
      return { ok: false as const, erro: "A matriz oficial permanece. Só dá para remover uma matéria acrescentada." }
    }
    return { ok: false as const, erro: "Matéria não encontrada." }
  }
  const nome = suas[0].disciplina
  return {
    ok: true as const,
    disciplina: nome,
    aulasExtras: extras.filter((extra) => !(extra.periodo === periodo && mesmoNome(extra.disciplina, nome))),
    docencias: docencias.filter((docencia) => !(docencia.periodo === periodo && mesmoNome(docencia.disciplina, nome))),
  }
}

export type HorarioMateria = {
  diaSemana: number
  inicio: string
  fim: string
  sala: string
}

export type MateriaVisao = {
  periodo: Periodo
  disciplina: string
  professorId: string | null
  horarios: HorarioMateria[]
  acrescentada: boolean
  sala: string
  cargaHoraria: string
}

export type ProfessorVisao = Professor & {
  materias: { periodo: Periodo; disciplina: string }[]
}

export function periodoInformado(valor: unknown): Periodo | null {
  const numero = typeof valor === "number" ? valor : typeof valor === "string" && valor.trim() !== "" ? Number(valor) : Number.NaN
  if (numero === 1 || numero === 2 || numero === 3 || numero === 4 || numero === 5) return numero
  return null
}

export function montarVisaoDocentes(professores: Professor[], docencias: Docencia[], extras: AulaExtra[] = []) {
  const ids = new Set(professores.map((professor) => professor.id))
  const materias: MateriaVisao[] = materiasDaGrade(extras).map((materia) => {
    const docencia = docencias.find(
      (item) => item.periodo === materia.periodo && mesmoNome(item.disciplina, materia.disciplina) && ids.has(item.professorId),
    )
    const referencia = materia.aulas[0]
    const extra = extras.find((item) => item.periodo === materia.periodo && mesmoNome(item.disciplina, materia.disciplina))
    return {
      periodo: materia.periodo,
      disciplina: materia.disciplina,
      professorId: docencia?.professorId ?? null,
      horarios: materia.aulas.map((aula) => ({
        diaSemana: aula.diaSemana,
        inicio: aula.inicio,
        fim: aula.fim,
        sala: aula.sala,
      })),
      acrescentada: materia.acrescentada,
      sala: referencia?.sala ?? extra?.sala ?? "",
      cargaHoraria: referencia?.cargaHoraria ?? extra?.cargaHoraria ?? "",
    }
  })
  const lista: ProfessorVisao[] = [...professores]
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .map((professor) => ({
      ...professor,
      materias: docencias
        .filter((docencia) => docencia.professorId === professor.id && materiaExiste(docencia.periodo, docencia.disciplina, extras))
        .map((docencia) => ({ periodo: docencia.periodo, disciplina: docencia.disciplina }))
        .sort((a, b) => a.periodo - b.periodo || a.disciplina.localeCompare(b.disciplina, "pt-BR")),
    }))
  return { professores: lista, materias }
}

export function visaoDaBase(db: { professores: Professor[]; docencias: Docencia[]; aulasExtras?: AulaExtra[] }) {
  return montarVisaoDocentes(db.professores, db.docencias, db.aulasExtras ?? [])
}

export function definirDocencia(
  docencias: Docencia[],
  professores: Professor[],
  periodo: Periodo,
  disciplina: string,
  professorId: string | null,
  extras: AulaExtra[] = [],
) {
  if (!materiaExiste(periodo, disciplina, extras)) {
    return { ok: false as const, erro: "Essa disciplina não está na grade do período." }
  }
  if (professorId && !professores.some((professor) => professor.id === professorId)) {
    return { ok: false as const, erro: "Professor não encontrado." }
  }
  const restantes = docencias.filter((docencia) => !(docencia.periodo === periodo && docencia.disciplina === disciplina))
  if (professorId) restantes.push({ professorId, periodo, disciplina })
  return { ok: true as const, docencias: restantes }
}

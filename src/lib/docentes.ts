import { GRADE } from "./grade.ts"
import type { Aula, Docencia, Periodo, Professor } from "./tipos"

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

export function materiasDaGrade() {
  const vistas = new Set<string>()
  const materias: { periodo: Periodo; disciplina: string; aulas: Aula[] }[] = []
  for (const aula of GRADE) {
    const chave = chaveMateria(aula.periodo, aula.disciplina)
    const existente = materias.find((item) => chaveMateria(item.periodo, item.disciplina) === chave)
    if (!existente) {
      if (vistas.has(chave)) continue
      vistas.add(chave)
      materias.push({ periodo: aula.periodo, disciplina: aula.disciplina, aulas: [aula] })
    } else {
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

export function gradeComDocentes(professores: Professor[], docencias: Docencia[]) {
  const nomes = new Map(professores.map((professor) => [professor.id, professor.nome]))
  const porMateria = new Map<string, string | null>()
  for (const docencia of docencias) {
    porMateria.set(chaveMateria(docencia.periodo, docencia.disciplina), nomes.get(docencia.professorId) ?? null)
  }
  return GRADE.map((aula) => ({
    ...aula,
    professor: porMateria.get(chaveMateria(aula.periodo, aula.disciplina)) ?? null,
  }))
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

export function materiaExiste(periodo: Periodo, disciplina: string) {
  return GRADE.some((aula) => aula.periodo === periodo && aula.disciplina === disciplina)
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
}

export type ProfessorVisao = Professor & {
  materias: { periodo: Periodo; disciplina: string }[]
}

export function periodoInformado(valor: unknown): Periodo | null {
  const numero = typeof valor === "number" ? valor : typeof valor === "string" && valor.trim() !== "" ? Number(valor) : Number.NaN
  if (numero === 1 || numero === 2 || numero === 3 || numero === 4 || numero === 5) return numero
  return null
}

export function montarVisaoDocentes(professores: Professor[], docencias: Docencia[]) {
  const ids = new Set(professores.map((professor) => professor.id))
  const materias: MateriaVisao[] = materiasDaGrade().map((materia) => {
    const docencia = docencias.find(
      (item) => item.periodo === materia.periodo && item.disciplina === materia.disciplina && ids.has(item.professorId),
    )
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
    }
  })
  const lista: ProfessorVisao[] = [...professores]
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .map((professor) => ({
      ...professor,
      materias: docencias
        .filter((docencia) => docencia.professorId === professor.id && materiaExiste(docencia.periodo, docencia.disciplina))
        .map((docencia) => ({ periodo: docencia.periodo, disciplina: docencia.disciplina }))
        .sort((a, b) => a.periodo - b.periodo || a.disciplina.localeCompare(b.disciplina, "pt-BR")),
    }))
  return { professores: lista, materias }
}

export function definirDocencia(
  docencias: Docencia[],
  professores: Professor[],
  periodo: Periodo,
  disciplina: string,
  professorId: string | null,
) {
  if (!materiaExiste(periodo, disciplina)) {
    return { ok: false as const, erro: "Essa disciplina não está na grade do período." }
  }
  if (professorId && !professores.some((professor) => professor.id === professorId)) {
    return { ok: false as const, erro: "Professor não encontrado." }
  }
  const restantes = docencias.filter((docencia) => !(docencia.periodo === periodo && docencia.disciplina === disciplina))
  if (professorId) restantes.push({ professorId, periodo, disciplina })
  return { ok: true as const, docencias: restantes }
}

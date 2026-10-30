import { promises as fs } from "node:fs"
import path from "node:path"
import { calendarioInstitucional, PERIODO_LETIVO_PADRAO } from "./calendario.ts"
import { docentesPadrao } from "./docentes.ts"
import { seedDatabase } from "./seed.ts"
import type { Database, PeriodoLetivo } from "./tipos"

const arquivo = path.join(process.cwd(), "data", "academico.json")

let fila: Promise<unknown> = Promise.resolve()

function periodoLetivoDe(valor: PeriodoLetivo | undefined): PeriodoLetivo {
  return {
    rotulo: typeof valor?.rotulo === "string" ? valor.rotulo : PERIODO_LETIVO_PADRAO.rotulo,
    inicio: typeof valor?.inicio === "string" ? valor.inicio : PERIODO_LETIVO_PADRAO.inicio,
    fim: typeof valor?.fim === "string" ? valor.fim : PERIODO_LETIVO_PADRAO.fim,
    mediaAprovacao: typeof valor?.mediaAprovacao === "number" ? valor.mediaAprovacao : PERIODO_LETIVO_PADRAO.mediaAprovacao,
    frequenciaMinima:
      typeof valor?.frequenciaMinima === "number" ? valor.frequenciaMinima : PERIODO_LETIVO_PADRAO.frequenciaMinima,
  }
}

function docentesDe(bruto: Partial<Database> | null) {
  if (Array.isArray(bruto?.professores) && Array.isArray(bruto?.docencias)) {
    return { professores: bruto.professores, docencias: bruto.docencias }
  }
  return docentesPadrao()
}

function normalizar(bruto: Partial<Database> | null): Database {
  const docentes = docentesDe(bruto)
  return {
    periodoLetivo: periodoLetivoDe(bruto?.periodoLetivo),
    alunos: Array.isArray(bruto?.alunos) ? bruto.alunos : [],
    presencas: Array.isArray(bruto?.presencas) ? bruto.presencas : [],
    notas: Array.isArray(bruto?.notas) ? bruto.notas : [],
    calendario: Array.isArray(bruto?.calendario) ? bruto.calendario : calendarioInstitucional(),
    professores: docentes.professores,
    docencias: docentes.docencias,
    aulasExtras: Array.isArray(bruto?.aulasExtras) ? bruto.aulasExtras : [],
  }
}

async function ler(): Promise<Database> {
  try {
    const conteudo = await fs.readFile(arquivo, "utf8")
    return normalizar(JSON.parse(conteudo) as Partial<Database>)
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT") throw erro
    const inicial = seedDatabase()
    await fs.mkdir(path.dirname(arquivo), { recursive: true })
    await fs.writeFile(arquivo, JSON.stringify(inicial, null, 2))
    return inicial
  }
}

async function gravar(db: Database) {
  const temporario = `${arquivo}.tmp`
  await fs.writeFile(temporario, JSON.stringify(db, null, 2))
  await fs.rename(temporario, arquivo)
}

export function alterarBase<T>(alterar: (db: Database) => T) {
  const execucao = fila.then(async () => {
    const db = await ler()
    const resultado = alterar(db)
    await gravar(db)
    return resultado
  })
  fila = execucao.then(
    () => undefined,
    () => undefined,
  )
  return execucao
}

export function lerBase() {
  const execucao = fila.then(() => ler())
  fila = execucao.then(
    () => undefined,
    () => undefined,
  )
  return execucao
}

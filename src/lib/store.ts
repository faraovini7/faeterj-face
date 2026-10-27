import { promises as fs } from "node:fs"
import path from "node:path"
import { seedDatabase } from "./seed"
import type { Database } from "./tipos"

const arquivo = path.join(process.cwd(), "data", "academico.json")

let fila: Promise<unknown> = Promise.resolve()

async function ler(): Promise<Database> {
  try {
    const conteudo = await fs.readFile(arquivo, "utf8")
    return JSON.parse(conteudo) as Database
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

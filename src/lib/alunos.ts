import { calcularIdade } from "./idade.ts"
import type { Aluno, AlunoPublico, Periodo } from "./tipos"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATA = /^\d{4}-\d{2}-\d{2}$/

export function alunoPublico(aluno: Aluno): AlunoPublico {
  return {
    id: aluno.id,
    nome: aluno.nome,
    matricula: aluno.matricula,
    email: aluno.email,
    nascimento: aluno.nascimento,
    periodo: aluno.periodo,
    foto: aluno.foto,
    cadastradoEm: aluno.cadastradoEm,
    temBiometria: Array.isArray(aluno.descritor) && aluno.descritor.length === 128,
  }
}

export function validarAluno(
  entrada: unknown,
  alunos: Aluno[],
  hoje: string,
  ignorarId?: string,
) {
  if (!entrada || typeof entrada !== "object") {
    return { ok: false as const, erro: "Envie os dados do aluno." }
  }
  const dados = entrada as Record<string, unknown>
  const nome = typeof dados.nome === "string" ? dados.nome.trim() : ""
  const matricula = typeof dados.matricula === "string" ? dados.matricula.trim() : ""
  const email = typeof dados.email === "string" ? dados.email.trim().toLowerCase() : ""
  const nascimento = typeof dados.nascimento === "string" ? dados.nascimento : ""
  const periodo = Number(dados.periodo)

  if (nome.length < 5 || nome.length > 120) {
    return { ok: false as const, erro: "Informe o nome completo do aluno." }
  }
  if (!/^\d{6,12}$/.test(matricula)) {
    return { ok: false as const, erro: "A matrícula precisa ter de 6 a 12 dígitos." }
  }
  if (!EMAIL.test(email)) {
    return { ok: false as const, erro: "Informe um e-mail institucional válido." }
  }
  if (!dataCalendarioValida(nascimento)) {
    return { ok: false as const, erro: "Informe a data de nascimento." }
  }
  const idade = calcularIdade(nascimento, hoje)
  if (idade < 15 || idade > 100) {
    return { ok: false as const, erro: "A data de nascimento não corresponde a um aluno da graduação." }
  }
  if (![1, 2, 3, 4, 5].includes(periodo)) {
    return { ok: false as const, erro: "Escolha o período que o aluno está cursando." }
  }
  const matriculaUsada = alunos.some(
    (aluno) => aluno.matricula === matricula && aluno.id !== ignorarId,
  )
  if (matriculaUsada) {
    return { ok: false as const, erro: "Já existe um aluno com essa matrícula." }
  }

  return {
    ok: true as const,
    dados: {
      nome,
      matricula,
      email,
      nascimento,
      periodo: periodo as Periodo,
    },
  }
}

export function dataCalendarioValida(valor: string) {
  if (!DATA.test(valor)) return false
  const [ano, mes, dia] = valor.split("-").map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, dia))
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia
}

export function fotoValida(foto: unknown): foto is string {
  return (
    typeof foto === "string" &&
    /^data:image\/(jpeg|png);base64,/.test(foto) &&
    foto.length < 250_000
  )
}

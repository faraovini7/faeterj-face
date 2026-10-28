import type { Avaliacao } from "./tipos"

const AVALIACOES = new Set<Avaliacao>(["trabalho-1", "av1", "trabalho-2", "av2", "av3"])

export function validarNota(entrada: unknown, disciplinas: string[]) {
  if (!entrada || typeof entrada !== "object") {
    return { ok: false as const, erro: "Envie a nota da matéria." }
  }
  const dados = entrada as Record<string, unknown>
  const disciplina = typeof dados.disciplina === "string" ? dados.disciplina.trim() : ""
  const avaliacao = typeof dados.avaliacao === "string" ? dados.avaliacao : ""
  const bruto =
    typeof dados.valor === "number"
      ? dados.valor
      : typeof dados.valor === "string"
        ? Number(dados.valor.replace(",", "."))
        : Number.NaN
  if (!disciplinas.includes(disciplina)) {
    return { ok: false as const, erro: "Escolha uma matéria do período do aluno." }
  }
  if (!AVALIACOES.has(avaliacao as Avaliacao)) {
    return { ok: false as const, erro: "Escolha a avaliação." }
  }
  if (!Number.isFinite(bruto) || bruto < 0 || bruto > 10) {
    return { ok: false as const, erro: "A nota vai de 0 a 10." }
  }
  return {
    ok: true as const,
    dados: {
      disciplina,
      avaliacao: avaliacao as Avaliacao,
      valor: Math.round(bruto * 10) / 10,
    },
  }
}

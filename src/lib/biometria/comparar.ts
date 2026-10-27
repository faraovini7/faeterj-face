export const LIMIAR_RECONHECIMENTO = 0.6
export const TAMANHO_DESCRITOR = 128

export function distanciaEuclidiana(a: number[], b: number[]) {
  let soma = 0
  for (let i = 0; i < a.length; i += 1) {
    const delta = a[i] - b[i]
    soma += delta * delta
  }
  return Math.sqrt(soma)
}

export function mediaDescritores(amostras: number[][]) {
  const tamanho = amostras[0]?.length ?? 0
  const acumulado = Array<number>(tamanho).fill(0)
  for (const amostra of amostras) {
    for (let i = 0; i < tamanho; i += 1) acumulado[i] += amostra[i]
  }
  for (let i = 0; i < tamanho; i += 1) acumulado[i] /= amostras.length
  let norma = 0
  for (const valor of acumulado) norma += valor * valor
  norma = Math.sqrt(norma) || 1
  return acumulado.map((valor) => valor / norma)
}

export function descritorValido(descritor: unknown): descritor is number[] {
  return (
    Array.isArray(descritor) &&
    descritor.length === TAMANHO_DESCRITOR &&
    descritor.every((valor) => typeof valor === "number" && Number.isFinite(valor))
  )
}

export type Candidato = {
  id: string
  descritor: number[] | null
}

export function identificarAluno<T extends Candidato>(
  descritor: number[],
  alunos: T[],
  limiar = LIMIAR_RECONHECIMENTO,
) {
  let melhor: { aluno: T; distancia: number } | null = null
  for (const aluno of alunos) {
    if (!aluno.descritor || aluno.descritor.length !== descritor.length) continue
    const distancia = distanciaEuclidiana(descritor, aluno.descritor)
    if (!melhor || distancia < melhor.distancia) melhor = { aluno, distancia }
  }
  if (melhor !== null && melhor.distancia <= limiar) {
    return { reconhecido: true as const, aluno: melhor.aluno, distancia: melhor.distancia }
  }
  return {
    reconhecido: false as const,
    aluno: null,
    distancia: melhor === null ? null : melhor.distancia,
  }
}

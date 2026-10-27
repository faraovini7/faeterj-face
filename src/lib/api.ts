export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const resposta = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })
  const dados = (await resposta.json().catch(() => ({}))) as T & { erro?: string }
  if (!resposta.ok) {
    throw new Error(dados.erro || "Não foi possível concluir a operação.")
  }
  return dados
}

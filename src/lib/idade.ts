export function calcularIdade(nascimento: string, hoje: string) {
  const [ano, mes, dia] = nascimento.split("-").map(Number)
  const [anoHoje, mesHoje, diaHoje] = hoje.split("-").map(Number)
  let idade = anoHoje - ano
  if (mesHoje < mes || (mesHoje === mes && diaHoje < dia)) idade -= 1
  return idade
}

export function idadePorExtenso(idade: number) {
  if (idade === 1) return "1 ano"
  return `${idade} anos`
}

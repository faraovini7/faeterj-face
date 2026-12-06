const ANO_MINIMO = 1888;

export function lerId(valor) {
  if (typeof valor !== "string" || !/^\d+$/.test(valor.trim())) return null;
  const id = Number(valor.trim());
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return id;
}

export function validarTitulo(campos) {
  const nome = typeof campos.nome === "string" ? campos.nome.trim() : "";
  const tipo = typeof campos.tipo === "string" ? campos.tipo.trim() : "";
  const genero = typeof campos.genero === "string" ? campos.genero.trim() : "";
  const anoTexto = typeof campos.ano === "string" ? campos.ano.trim() : "";
  const notaTexto = typeof campos.nota === "string" ? campos.nota.trim() : "";

  if (!nome) {
    return { erro: "O nome é obrigatório." };
  }
  if (nome.length > 150) {
    return { erro: "O nome pode ter no máximo 150 caracteres." };
  }
  if (tipo !== "filme" && tipo !== "serie") {
    return { erro: "Escolha Filme ou Série." };
  }
  if (!genero) {
    return { erro: "O gênero é obrigatório." };
  }
  if (genero.length > 60) {
    return { erro: "O gênero pode ter no máximo 60 caracteres." };
  }
  if (!/^\d{4}$/.test(anoTexto)) {
    return { erro: "Informe um ano válido." };
  }

  const ano = Number(anoTexto);
  const anoMaximo = new Date().getFullYear() + 1;
  if (ano < ANO_MINIMO || ano > anoMaximo) {
    return { erro: "Informe um ano válido." };
  }

  let nota = null;
  if (notaTexto !== "") {
    const normalizada = notaTexto.replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(normalizada)) {
      return { erro: "A nota deve ficar entre 0 e 10, ou vazia." };
    }
    const arredondada = Math.round(Number(normalizada) * 10) / 10;
    if (arredondada < 0 || arredondada > 10) {
      return { erro: "A nota deve ficar entre 0 e 10, ou vazia." };
    }
    nota = arredondada;
  }

  return { erro: "", nome, tipo, genero, ano, nota };
}

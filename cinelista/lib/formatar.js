export function texto(valor) {
  const bruto = Array.isArray(valor) ? (valor[0] ?? "") : (valor ?? "");
  if (typeof bruto !== "string") return "";
  return bruto.slice(0, 300);
}

export function formatarNota(nota) {
  if (nota === null || nota === undefined || nota === "") return "—";
  const numero = Number(nota);
  if (!Number.isFinite(numero)) return "—";
  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function rotuloTipo(tipo) {
  return tipo === "serie" ? "Série" : "Filme";
}

export function estaAssistido(valor) {
  return valor === true || valor === "t" || valor === "true" || valor === 1;
}

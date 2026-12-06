import assert from "node:assert/strict";
import test from "node:test";
import { lerId, validarTitulo } from "./validar.js";

const base = {
  nome: "Central do Brasil",
  tipo: "filme",
  genero: "Drama",
  ano: "1998",
  nota: "8,5",
};

test("aceita um filme com nota em vírgula", () => {
  const resultado = validarTitulo(base);
  assert.equal(resultado.erro, "");
  assert.equal(resultado.nota, 8.5);
  assert.equal(resultado.ano, 1998);
});

test("aceita nota vazia", () => {
  const resultado = validarTitulo({ ...base, nota: "  " });
  assert.equal(resultado.erro, "");
  assert.equal(resultado.nota, null);
});

test("exige o nome", () => {
  const resultado = validarTitulo({ ...base, nome: "   " });
  assert.match(resultado.erro, /nome/i);
});

test("rejeita nota fora de 0 a 10", () => {
  assert.match(validarTitulo({ ...base, nota: "11" }).erro, /nota/i);
  assert.match(validarTitulo({ ...base, nota: "-1" }).erro, /nota/i);
  assert.match(validarTitulo({ ...base, nota: "dez" }).erro, /nota/i);
});

test("aceita as pontas 0 e 10", () => {
  assert.equal(validarTitulo({ ...base, nota: "0" }).nota, 0);
  assert.equal(validarTitulo({ ...base, nota: "10" }).nota, 10);
});

test("rejeita ano inválido", () => {
  assert.match(validarTitulo({ ...base, ano: "abc" }).erro, /ano/i);
  assert.match(validarTitulo({ ...base, ano: "1800" }).erro, /ano/i);
  assert.match(validarTitulo({ ...base, ano: "1998.5" }).erro, /ano/i);
  const futuro = String(new Date().getFullYear() + 2);
  assert.match(validarTitulo({ ...base, ano: futuro }).erro, /ano/i);
});

test("rejeita tipo fora de filme e série", () => {
  assert.match(validarTitulo({ ...base, tipo: "livro" }).erro, /Filme ou Série/);
});

test("lê id numérico e recusa texto", () => {
  assert.equal(lerId("12"), 12);
  assert.equal(lerId("0"), null);
  assert.equal(lerId("3abc"), null);
  assert.equal(lerId(12), null);
});

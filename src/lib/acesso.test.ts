import assert from "node:assert/strict"
import test from "node:test"
import { credencialValida } from "./acesso.ts"
import { LOGIN_INSTITUCIONAL, SENHA_INSTITUCIONAL } from "./credenciais.ts"
import { emitirSessao, lerSessao } from "./sessao.ts"

test("aceita o login institucional e rejeita senha ou login errados", () => {
  assert.equal(credencialValida(LOGIN_INSTITUCIONAL, SENHA_INSTITUCIONAL), true)
  assert.equal(credencialValida("  FAETERJ  ", SENHA_INSTITUCIONAL), true)
  assert.equal(credencialValida(LOGIN_INSTITUCIONAL, "outra"), false)
  assert.equal(credencialValida("aluno", SENHA_INSTITUCIONAL), false)
  assert.equal(credencialValida("", ""), false)
})

test("a sessão assinada identifica o login e recusa token alterado ou vencido", async () => {
  const agora = Date.parse("2026-10-28T15:00:00.000Z")
  const token = await emitirSessao("faeterj", agora)
  assert.equal((await lerSessao(token, agora + 1000))?.login, "faeterj")
  assert.equal(await lerSessao(`${token}x`, agora + 1000), null)
  assert.equal(await lerSessao(token, agora + 13 * 60 * 60 * 1000), null)
  assert.equal(await lerSessao(undefined, agora), null)
})

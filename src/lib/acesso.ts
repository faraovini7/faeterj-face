import { scryptSync, timingSafeEqual } from "node:crypto"
import { LOGIN_INSTITUCIONAL } from "./credenciais.ts"

export { LOGIN_INSTITUCIONAL } from "./credenciais.ts"

const SAL = "faeterj-bm-login"
const HASH_SENHA = "16fc2a7ba6f092c82b20b7301b2f0fc12e6e3fb8624b5740edf3ea7d2b591ac5"

export function credencialValida(login: string, senha: string) {
  if (login.trim().toLowerCase() !== LOGIN_INSTITUCIONAL) return false
  const calculado = scryptSync(senha, SAL, 32)
  const esperado = Buffer.from(HASH_SENHA, "hex")
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado)
}

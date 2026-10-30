"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/lib/api"
import { LOGIN_INSTITUCIONAL, SENHA_INSTITUCIONAL } from "@/lib/credenciais"
import { SimboloFaceCheck } from "@/components/simbolo-facecheck"

export function LoginPainel() {
  const [login, setLogin] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function entrar(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErro(null)
    try {
      await api("/api/login", {
        method: "POST",
        body: JSON.stringify({ login, senha }),
      })
      window.location.assign("/")
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível entrar.")
      setEnviando(false)
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex flex-col items-center text-center">
        <SimboloFaceCheck alt="FaceCheck" className="h-auto w-full max-w-xs" />
        <p className="mt-4 text-xs font-semibold tracking-[0.16em] text-[#026bbf] uppercase">
          FAETERJ Barra Mansa
        </p>
        <h1 className="mt-2 text-3xl font-semibold">Entrar no sistema</h1>
        <p className="mt-2 text-sm leading-6 text-[#3e5a73]">
          O acesso com login e senha abre a página inicial.
        </p>
      </div>
      <form onSubmit={entrar} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#d3e2f0]">
        <div className="grid gap-2">
          <Label htmlFor="login">Login</Label>
          <Input
            id="login"
            name="login"
            autoComplete="username"
            value={login}
            onChange={(evento) => setLogin(evento.target.value)}
            className="h-11 bg-white"
            required
          />
        </div>
        <div className="mt-4 grid gap-2">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            className="h-11 bg-white"
            required
          />
        </div>
        {erro ? (
          <p role="alert" className="mt-4 text-sm font-medium text-[#9f2d2d]">
            {erro}
          </p>
        ) : null}
        <Button type="submit" className="mt-5 h-11 w-full" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Button>
        <p className="mt-4 text-center text-xs leading-5 text-[#3e5a73]">
          Acesso de demonstração: login {LOGIN_INSTITUCIONAL}, senha {SENHA_INSTITUCIONAL}.
        </p>
      </form>
    </div>
  )
}

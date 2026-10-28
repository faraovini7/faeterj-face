"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api"
import { MODULOS } from "@/lib/grade"
import { formatarData } from "@/lib/tempo"
import type { AlunoPublico, Presenca } from "@/lib/tipos"

type Item = Presenca & { aluno: AlunoPublico | null }

export function PresencasPainel() {
  const [presencas, setPresencas] = useState<Item[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    api<{ presencas: Item[] }>("/api/presencas")
      .then((dados) => setPresencas(dados.presencas))
      .catch((falha) => setErro(falha instanceof Error ? falha.message : "Não foi possível carregar as presenças."))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Frequência</p>
        <h1 className="mt-1 text-3xl font-semibold">Presenças do check-in</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#3e5a73]">
          Cada registro guarda a aula da grade e marca atraso quando a biometria chega depois do início. O calendário e
          a frequência de cada aluno ficam no{" "}
          <Link href="/acompanhamento" className="font-semibold text-[#026bbf] underline-offset-2 hover:underline">
            acompanhamento
          </Link>
          .
        </p>
      </div>
      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {presencas === null && !erro ? <p className="text-sm text-[#3e5a73]">Carregando presenças…</p> : null}
      {presencas?.length === 0 ? (
        <p className="rounded-2xl bg-white px-5 py-8 text-sm ring-1 ring-[#d3e2f0]">
          Nenhuma presença registrada. O primeiro check-in com rosto cadastrado aparece aqui.
        </p>
      ) : null}
      <div className="grid gap-3">
        {presencas?.map((presenca) => (
          <article key={presenca.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold">{presenca.aluno?.nome ?? "Aluno removido"}</h2>
                <p className="text-sm text-[#3e5a73]">
                  {presenca.periodo}º período · {MODULOS[presenca.periodo]} · matrícula{" "}
                  {presenca.aluno?.matricula ?? "—"}
                </p>
                <p className="mt-2 font-medium">{presenca.disciplina}</p>
                <p className="text-sm text-[#3e5a73]">
                  {formatarData(presenca.data)} · check-in às {presenca.hora} · aula {presenca.inicioAula}–
                  {presenca.fimAula} · {presenca.sala}
                </p>
              </div>
              {presenca.situacao === "atraso" ? (
                <Badge className="bg-[#01304f] text-white">Atraso de {presenca.minutosAtraso} min</Badge>
              ) : (
                <Badge variant="secondary">No horário</Badge>
              )}
            </div>
            <p className="mt-3 text-sm leading-6">{presenca.mensagem}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
